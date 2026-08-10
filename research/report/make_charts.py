"""Render the figures for the OIC study.

Four panels, each answering one question a reader will actually ask:

1. Did it make money?              equity curves vs buy-and-hold
2. Did it predict anything?        IC by forward horizon, per window
3. Is the zoo any better here?     t-statistic distribution of 438 upstream alphas
4. How much can it hold?           modelled impact cost vs account size

Charts are written as SVG so they stay crisp inside the report and carry no
raster weight.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

INK = "#1c1917"
MUTED = "#78716c"
GRID = "#e7e5e4"
SERIES = {
    "oic": "#b45309",
    "control": "#0369a1",
    "benchmark": "#166534",
    "null": "#9f1239",
}


def _style(ax) -> None:
    ax.set_facecolor("white")
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    for side in ("left", "bottom"):
        ax.spines[side].set_color(GRID)
    ax.tick_params(colors=MUTED, labelsize=9)
    ax.grid(True, color=GRID, linewidth=0.8, alpha=0.9)
    ax.set_axisbelow(True)
    ax.title.set_color(INK)
    ax.xaxis.label.set_color(MUTED)
    ax.yaxis.label.set_color(MUTED)


def _save(fig, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, format="svg", bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"  wrote {path}")


def chart_equity(run_root: Path, window_tag: str, out: Path) -> bool:
    """Equity curves for the primary window."""
    wanted = {
        f"{window_tag}__oic_001__long": ("OIC #1 (top decile, weekly)", SERIES["oic"]),
        f"{window_tag}__ctl_001__long": ("Control: momentum", SERIES["control"]),
        f"{window_tag}__benchmark__equalweight": ("Buy & hold, equal weight", SERIES["benchmark"]),
    }
    fig, ax = plt.subplots(figsize=(9, 4.6))
    plotted = 0
    for label, (name, colour) in wanted.items():
        path = run_root / label / "artifacts" / "equity.csv"
        if not path.is_file():
            continue
        frame = pd.read_csv(path)
        col = next((c for c in ("equity", "total_equity", "value") if c in frame.columns), None)
        if col is None:
            continue
        equity = frame[col].to_numpy(dtype=float)
        growth = equity / equity[0]
        xs = pd.to_datetime(frame["timestamp"]) if "timestamp" in frame.columns else np.arange(len(growth))
        width = 2.4 if "benchmark" in label else 1.8
        ax.plot(xs, growth, label=name, color=colour, linewidth=width)
        plotted += 1

    if plotted == 0:
        plt.close(fig)
        return False

    ax.axhline(1.0, color=MUTED, linewidth=1, linestyle=":")
    _style(ax)
    ax.set_title("Growth of $1 — out-of-sample window (Nov 2016 – Nov 2017)", fontsize=12, pad=12)
    ax.set_ylabel("growth of $1")
    ax.legend(frameon=False, fontsize=9, labelcolor=INK)
    _save(fig, out)
    return True


def chart_horizon_ic(horizon_json: Path, out: Path) -> None:
    """IC by forward horizon, one line per window, for the headline factor."""
    data = json.loads(horizon_json.read_text(encoding="utf-8"))
    horizons = data["horizons"]

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharey=True)
    for ax, factor in zip(axes, ("oic_001", "ctl_001")):
        for window in data["windows"]:
            label = window["window"]["start"][:7]
            row = next((r for r in window["rows"] if r["id"] == factor), None)
            if row is None:
                continue
            ys = [row["horizons"].get(str(h), {}).get("ic_mean", np.nan) for h in horizons]
            ax.plot(horizons, ys, marker="o", markersize=4, linewidth=1.6, label=label)
        ax.axhline(0.0, color=INK, linewidth=1.2)
        ax.axhline(0.02, color=SERIES["null"], linewidth=1, linestyle="--")
        ax.axhline(-0.02, color=SERIES["null"], linewidth=1, linestyle="--")
        _style(ax)
        ax.set_title(factor, fontsize=11)
        ax.set_xlabel("forward horizon (trading days)")
        ax.set_xticks(horizons)

    axes[0].set_ylabel("mean information coefficient")
    axes[0].legend(frameon=False, fontsize=8, labelcolor=INK, title="window", ncols=2)
    fig.suptitle(
        "Information coefficient by horizon — dashed lines mark the ±0.02 'alive' threshold",
        fontsize=12, color=INK, y=1.02,
    )
    _save(fig, out)


def chart_zoo_tstats(bench_json: Path, out: Path) -> None:
    """Where OIC sits in the distribution of 438 upstream alphas."""
    data = json.loads(bench_json.read_text(encoding="utf-8"))
    window = data["windows"][-1]
    zoo_t = np.array([abs(r["t_stat"]) for r in window["zoo"]["rows"]], dtype=float)
    own = {r["id"]: abs(r["t_stat"]) for r in window["own"]}

    fig, ax = plt.subplots(figsize=(9, 4.4))
    ax.hist(zoo_t, bins=40, color="#d6d3d1", edgecolor="white", linewidth=0.6,
            label=f"{len(zoo_t)} upstream zoo alphas")
    ax.axvline(1.96, color=SERIES["null"], linewidth=1.5, linestyle="--",
               label="|t| = 1.96 (nominal 5%)")
    ax.axvline(own.get("oic_001", 0), color=SERIES["oic"], linewidth=2.2,
               label=f"OIC #1  |t| = {own.get('oic_001', 0):.2f}")
    _style(ax)
    ax.set_title(
        "Nobody clears the bar: |t| of every alpha on 1,500 US names, Nov 2016 – Nov 2017",
        fontsize=12, pad=12,
    )
    ax.set_xlabel("|t-statistic| of the information coefficient")
    ax.set_ylabel("number of alphas")
    ax.legend(frameon=False, fontsize=9, labelcolor=INK)
    _save(fig, out)


def chart_capacity(capacity_json: Path, out: Path) -> None:
    """Modelled impact cost and ADV participation against account size."""
    data = json.loads(capacity_json.read_text(encoding="utf-8"))
    rows = data["by_account_size"]
    sizes = [r["account_usd"] for r in rows]
    impact = [r["modelled_annual_impact_bps"] / 100.0 for r in rows]
    p95 = [r["p95_participation"] * 100 for r in rows]

    fig, ax = plt.subplots(figsize=(9, 4.4))
    ax.plot(sizes, impact, marker="o", color=SERIES["oic"], linewidth=2, label="modelled impact cost / yr")
    ax.set_xscale("log")
    ax.set_yscale("log")
    _style(ax)
    ax.set_xlabel("account size (USD, log scale)")
    ax.set_ylabel("annual impact cost (%)", color=SERIES["oic"])

    twin = ax.twinx()
    twin.plot(sizes, p95, marker="s", color=SERIES["control"], linewidth=1.8,
              linestyle="--", label="95th pct ADV participation")
    twin.axhline(1.0, color=SERIES["null"], linewidth=1.2, linestyle=":")
    twin.set_yscale("log")
    twin.set_ylabel("95th pct participation (% of ADV)", color=SERIES["control"])
    twin.tick_params(colors=MUTED, labelsize=9)
    for side in ("top",):
        twin.spines[side].set_visible(False)

    lines = ax.get_lines() + twin.get_lines()[:1]
    ax.legend(lines, [ln.get_label() for ln in lines], frameon=False, fontsize=9,
              labelcolor=INK, loc="upper left")
    ax.set_title(
        f"Capacity: comfortable up to ~${data['largest_comfortable_account_usd']:,} "
        f"(turnover {data['annual_turnover_x']}x/yr)",
        fontsize=12, pad=12,
    )
    _save(fig, out)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--bench-json", type=Path)
    ap.add_argument("--horizon-json", type=Path)
    ap.add_argument("--capacity-json", type=Path)
    ap.add_argument("--run-root", type=Path)
    ap.add_argument("--window-tag", default="2016-11_2017-11")
    ap.add_argument("--out-dir", required=True, type=Path)
    args = ap.parse_args(argv)

    print("rendering charts ...")
    if args.horizon_json and args.horizon_json.is_file():
        chart_horizon_ic(args.horizon_json, args.out_dir / "horizon_ic.svg")
    if args.bench_json and args.bench_json.is_file():
        chart_zoo_tstats(args.bench_json, args.out_dir / "zoo_tstats.svg")
    if args.capacity_json and args.capacity_json.is_file():
        chart_capacity(args.capacity_json, args.out_dir / "capacity.svg")
    if args.run_root and args.run_root.is_dir():
        if not chart_equity(args.run_root, args.window_tag, args.out_dir / "equity.svg"):
            print("  (equity curves skipped — backtest artifacts not present yet)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
