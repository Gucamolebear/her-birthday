"""Information coefficient across forward-return horizons.

``run_bench.py`` scores every factor against *next-day* returns, which is the
convention the upstream zoo bench uses. That convention is wrong for the OIC
family: ``oic_001`` declares ``decay_horizon: 10`` in its metadata and is
designed to be traded on a weekly rebalance. Judging a 10-day signal by its
one-day IC understates it mechanically.

The horizons tested here (1, 3, 5, 10, 21) were fixed by the factor's declared
decay horizon *before* any result was seen, and every horizon is reported for
every factor and every window — no horizon is dropped for being unflattering.
Five horizons is five more looks at the same data, so the report prices them
into the multiple-testing budget rather than quietly ignoring them.

Forward return over ``h`` days, aligned to the signal date::

    fwd_h(t) = close(t + h) / close(t) - 1

Overlapping windows make consecutive IC observations autocorrelated, so the
naive t-statistic is inflated. The Newey-West corrected t-statistic reported
alongside it accounts for that, and is the one to read.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import vt_bootstrap  # noqa: E402

vt_bootstrap.install()

from pipeline.build_panel import load_panel  # noqa: E402
from run_bench import OWN_ZOO, build_window_panel  # noqa: E402
from src.factors.factor_analysis_core import compute_ic_series  # noqa: E402
from src.factors.registry import Registry  # noqa: E402

HORIZONS = (1, 3, 5, 10, 21)


def forward_return(close: pd.DataFrame, horizon: int) -> pd.DataFrame:
    """``close(t+h)/close(t) - 1``, aligned to the signal timestamp."""
    return close.shift(-horizon) / close - 1.0


def newey_west_t(series: pd.Series, lags: int) -> float:
    """t-statistic of the mean, Newey-West corrected for ``lags`` of overlap.

    With h-day overlapping forward returns, consecutive IC observations share
    h-1 days of return. Ignoring that inflates the t-stat by roughly sqrt(h).
    """
    x = series.dropna().to_numpy(dtype=float)
    n = x.size
    if n < 3:
        return float("nan")
    mean = x.mean()
    dev = x - mean
    gamma0 = float(dev @ dev) / n
    var = gamma0
    for lag in range(1, min(lags, n - 1) + 1):
        cov = float(dev[lag:] @ dev[:-lag]) / n
        weight = 1.0 - lag / (lags + 1.0)
        var += 2.0 * weight * cov
    if var <= 0:
        return float("nan")
    return mean / math.sqrt(var / n)


def run(panel: dict[str, pd.DataFrame], windows: list[tuple[str, str]], top_n: int, warmup: int) -> dict:
    registry = Registry(zoo_root=OWN_ZOO)
    alpha_ids = registry.list()
    out: list[dict] = []

    for start, end in windows:
        sub, tickers = build_window_panel(panel, start, end, top_n, warmup)
        close = sub["close"]
        factors = {aid: registry.compute(aid, sub) for aid in alpha_ids}

        print(f"\n=== {start} .. {end}  ({len(tickers)} names) ===", flush=True)
        header = "  factor      " + "".join(f"{'h=' + str(h):>18s}" for h in HORIZONS)
        print(header, flush=True)

        rows: list[dict] = []
        for aid in alpha_ids:
            entry: dict = {"id": aid, "horizons": {}}
            cells: list[str] = []
            for h in HORIZONS:
                fwd = forward_return(close, h)
                ic = compute_ic_series(factors[aid], fwd)
                if ic.empty:
                    cells.append(f"{'--':>18s}")
                    continue
                ic_mean = float(ic.mean())
                nw_t = newey_west_t(ic, lags=max(1, h - 1))
                entry["horizons"][str(h)] = {
                    "ic_mean": round(ic_mean, 6),
                    "ic_std": round(float(ic.std()), 6),
                    "ir": round(ic_mean / float(ic.std()), 4) if float(ic.std()) > 0 else 0.0,
                    "naive_t": round(ic_mean / (float(ic.std()) / math.sqrt(len(ic))), 3)
                    if float(ic.std()) > 0
                    else 0.0,
                    "newey_west_t": round(nw_t, 3) if np.isfinite(nw_t) else None,
                    "ic_positive_ratio": round(float((ic > 0).mean()), 4),
                    "n_obs": int(len(ic)),
                }
                cells.append(f"{ic_mean:+.4f}/t{nw_t:+.2f}".rjust(18))
            rows.append(entry)
            print(f"  {aid:10s}" + "".join(cells), flush=True)

        out.append({"window": {"start": start, "end": end}, "universe_size": len(tickers), "rows": rows})

    return {"horizons": list(HORIZONS), "windows": out}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--panel", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--top-n", type=int, default=1500)
    ap.add_argument("--warmup", type=int, default=120)
    ap.add_argument(
        "--windows",
        nargs="+",
        default=[
            "2013-11-11:2014-11-10",
            "2014-11-11:2015-11-10",
            "2015-11-11:2016-11-10",
            "2016-11-11:2017-11-10",
        ],
    )
    args = ap.parse_args(argv)

    panel = load_panel(args.panel)
    windows = [tuple(w.split(":")) for w in args.windows]
    result = run(panel, windows, args.top_n, args.warmup)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"\nwrote {args.out}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
