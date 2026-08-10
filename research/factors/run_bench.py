"""Information-coefficient bench for the OIC family, its controls, and the zoo.

Three questions, answered in one pass per window:

1. Does OIC predict anything? -> IC mean / IR / t-stat against next-day returns.
2. Is it just momentum or reversal in disguise? -> same numbers for the two
   pre-registered controls, plus OIC's correlation to each of them.
3. Is it actually new? -> the same numbers for every alpha in the upstream
   Vibe-Trading zoo (Kakushadze 101, GTJA 191, Qlib158, academic, fundamental),
   plus OIC's average cross-sectional correlation to each one.

The IC math is upstream's (``src.factors.factor_analysis_core.compute_ic_series``)
so these numbers sit on the same scale as the zoo's own published bench.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import vt_bootstrap  # noqa: E402

vt_bootstrap.install()

from pipeline.build_panel import load_panel  # noqa: E402
from pipeline.universe import select, slice_panel  # noqa: E402
from src.factors.factor_analysis_core import compute_ic_series  # noqa: E402
from src.factors.registry import Registry, RegistryError, SkipAlpha  # noqa: E402

OWN_ZOO = Path(__file__).resolve().parent / "zoo_root"

# Module-level worker state; populated once per process by the initializer so
# the 1500-column panel is not pickled for every one of ~470 tasks.
_PANEL: dict[str, pd.DataFrame] | None = None
_FWD: pd.DataFrame | None = None
_ZOO_ROOT: str | None = None


def _init_worker(panel, fwd, zoo_root) -> None:
    global _PANEL, _FWD, _ZOO_ROOT
    _PANEL, _FWD, _ZOO_ROOT = panel, fwd, zoo_root


def _registry_for(zoo_root: str | None) -> Registry:
    return Registry(zoo_root=Path(zoo_root)) if zoo_root else Registry()


def _score(alpha_id: str, factor: pd.DataFrame, fwd: pd.DataFrame) -> dict | None:
    ic = compute_ic_series(factor, fwd)
    if ic.empty:
        return None
    ic_mean = float(ic.mean())
    ic_std = float(ic.std())
    n = int(len(ic))
    ir = ic_mean / ic_std if ic_std > 0 else 0.0
    t = ic_mean / (ic_std / math.sqrt(n)) if (ic_std > 0 and n > 0) else 0.0
    return {
        "id": alpha_id,
        "ic_mean": round(ic_mean, 6),
        "ic_std": round(ic_std, 6),
        "ir": round(ir, 4),
        "t_stat": round(t, 3),
        "ic_positive_ratio": round(float((ic > 0).mean()), 4),
        "ic_count": n,
    }


def _work(alpha_id: str) -> dict:
    """Compute one alpha and score it. Never raises — failures come back tagged."""
    try:
        reg = _registry_for(_ZOO_ROOT)
        factor = reg.compute(alpha_id, _PANEL)
        row = _score(alpha_id, factor, _FWD)
        if row is None:
            return {"skip": {"id": alpha_id, "reason": "empty IC series"}}
        row["theme"] = reg.get(alpha_id).meta.get("theme", [])
        return {"row": row}
    except (SkipAlpha, RegistryError, KeyError, ValueError, RuntimeError) as exc:
        return {"skip": {"id": alpha_id, "reason": str(exc)[:200]}}
    except Exception as exc:  # noqa: BLE001 - a single bad alpha must not kill the bench
        return {"skip": {"id": alpha_id, "reason": f"unexpected: {str(exc)[:200]}"}}


def forward_returns(panel: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Next-bar simple returns aligned to the signal timestamp."""
    return panel["close"].pct_change(fill_method=None).shift(-1)


def build_window_panel(
    panel: dict[str, pd.DataFrame],
    start: str,
    end: str,
    top_n: int,
    warmup: int,
) -> tuple[dict[str, pd.DataFrame], list[str]]:
    """Universe-screen at ``start`` and slice the panel with warmup attached."""
    asof = pd.Timestamp(start)
    tickers = select(panel, asof, top_n=top_n)
    sub = slice_panel(panel, tickers, asof, pd.Timestamp(end), warmup=warmup)
    # Several zoo alphas want vwap; the corpus has no turnover field, so use the
    # same typical-price fallback upstream uses for its own US universe.
    sub["vwap"] = (sub["open"] + sub["high"] + sub["low"] + sub["close"]) / 4.0
    return sub, tickers


def mean_cross_sectional_corr(a: pd.DataFrame, b: pd.DataFrame) -> float:
    """Average daily cross-sectional Spearman-equivalent correlation.

    Both inputs are already cross-sectional percentile ranks, so a plain
    Pearson correlation per row *is* the rank correlation.
    """
    common_cols = a.columns.intersection(b.columns)
    common_idx = a.index.intersection(b.index)
    if len(common_cols) < 10 or len(common_idx) < 5:
        return float("nan")
    x = a.loc[common_idx, common_cols]
    y = b.loc[common_idx, common_cols]
    corr = x.corrwith(y, axis=1)
    return float(corr.mean(skipna=True))


def run_window(
    panel: dict[str, pd.DataFrame],
    start: str,
    end: str,
    top_n: int,
    warmup: int,
    include_zoo: bool,
    workers: int,
) -> dict:
    sub, tickers = build_window_panel(panel, start, end, top_n, warmup)
    fwd = forward_returns(sub)

    own = Registry(zoo_root=OWN_ZOO)
    own_ids = own.list()

    print(f"\n=== window {start} .. {end} ===", flush=True)
    print(f"universe {len(tickers)} names, panel {sub['close'].shape}", flush=True)

    # --- our factors + controls (sequential; there are only six) ---
    own_factors: dict[str, pd.DataFrame] = {}
    own_rows: list[dict] = []
    for aid in own_ids:
        factor = own.compute(aid, sub)
        own_factors[aid] = factor
        row = _score(aid, factor, fwd)
        if row is not None:
            row["theme"] = own.get(aid).meta.get("theme", [])
            own_rows.append(row)
            print(
                f"  {aid:10s} IC={row['ic_mean']:+.5f} IR={row['ir']:+.4f} "
                f"t={row['t_stat']:+.2f} pos={row['ic_positive_ratio']:.3f}",
                flush=True,
            )

    result: dict = {
        "window": {"start": start, "end": end},
        "universe_size": len(tickers),
        "trading_days": int(len(sub["close"].loc[sub["close"].index >= pd.Timestamp(start)])),
        "own": own_rows,
        "own_cross_correlation": {
            f"{a}~{b}": round(mean_cross_sectional_corr(own_factors[a], own_factors[b]), 4)
            for i, a in enumerate(own_ids)
            for b in own_ids[i + 1 :]
        },
    }

    if not include_zoo:
        return result

    # --- the full upstream zoo ---
    zoo = Registry()
    zoo_ids = zoo.list()
    print(f"  benching {len(zoo_ids)} upstream zoo alphas on {workers} workers ...", flush=True)

    zoo_rows: list[dict] = []
    skipped: list[dict] = []
    done = 0
    with ProcessPoolExecutor(
        max_workers=workers, initializer=_init_worker, initargs=(sub, fwd, None)
    ) as pool:
        futures = {pool.submit(_work, aid): aid for aid in zoo_ids}
        for fut in as_completed(futures):
            done += 1
            out = fut.result()
            if "row" in out:
                zoo_rows.append(out["row"])
            else:
                skipped.append(out["skip"])
            if done % 100 == 0:
                print(f"    {done}/{len(zoo_ids)}", flush=True)

    result["zoo"] = {
        "n_tested": len(zoo_rows),
        "n_skipped": len(skipped),
        "rows": sorted(zoo_rows, key=lambda r: r["ir"], reverse=True),
        "skipped_examples": skipped[:10],
    }
    print(f"  zoo: {len(zoo_rows)} scored, {len(skipped)} skipped", flush=True)
    return result


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--panel", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--top-n", type=int, default=1500)
    ap.add_argument("--warmup", type=int, default=120)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument(
        "--windows",
        nargs="+",
        default=[
            "2013-11-11:2014-11-10",
            "2014-11-11:2015-11-10",
            "2015-11-11:2016-11-10",
            "2016-11-11:2017-11-10",
        ],
        help="START:END pairs. The last one is treated as the primary window.",
    )
    ap.add_argument(
        "--zoo-on",
        default="last",
        choices=["last", "all", "none"],
        help="Which windows also bench the full upstream zoo.",
    )
    args = ap.parse_args(argv)

    panel = load_panel(args.panel)
    print(f"panel: {panel['close'].shape[1]} tickers, {len(panel['close'])} days", flush=True)

    windows = [tuple(w.split(":")) for w in args.windows]
    results = []
    for i, (start, end) in enumerate(windows):
        include_zoo = args.zoo_on == "all" or (args.zoo_on == "last" and i == len(windows) - 1)
        results.append(
            run_window(panel, start, end, args.top_n, args.warmup, include_zoo, args.workers)
        )

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps({"windows": results}, indent=2), encoding="utf-8")
    print(f"\nwrote {args.out}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
