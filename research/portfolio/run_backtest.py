"""Portfolio backtest of the OIC family through Vibe-Trading's US equity engine.

Execution, position accounting, slippage, commission and the artifact writer
are all upstream's ``backtest.engines.global_equity.GlobalEquityEngine`` — this
module only supplies data and signals. That keeps the P&L honest: the fill
logic was not written by the same person grading the result.

Signal construction (weekly rebalance):

* rank the universe by the factor each day
* on every 5th trading day, go long the top decile at equal weight
* ``long_short=True`` additionally shorts the bottom decile at equal weight
* hold between rebalances

A buy-and-hold equal-weight portfolio of the same universe is run through the
same engine as the benchmark, so the comparison shares one cost model.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import vt_bootstrap  # noqa: E402

vt_bootstrap.install()

from pipeline.build_panel import load_panel  # noqa: E402
from pipeline.universe import select, slice_panel  # noqa: E402
from src.factors.registry import Registry  # noqa: E402

OWN_ZOO = Path(__file__).resolve().parent.parent / "factors" / "zoo_root"

REBALANCE_EVERY = 5      # trading days ~ weekly
DECILE = 0.10
# Target gross exposure. Held below 1.0 deliberately: fills happen at slipped
# prices, so a portfolio targeting exactly 100% of equity cannot pay for its
# own rebalance and the engine (correctly) rejects the order. A few percent of
# cash is what a real account carries anyway.
GROSS = 0.95


class PanelLoader:
    """Adapts a wide panel to the ``loader.fetch()`` contract the engine expects."""

    def __init__(self, panel: dict[str, pd.DataFrame]) -> None:
        self._panel = panel

    def fetch(self, codes, start_date, end_date, fields=None, interval="1D"):  # noqa: ARG002
        close = self._panel["close"]
        mask = (close.index >= pd.Timestamp(start_date)) & (close.index <= pd.Timestamp(end_date))
        idx = close.index[mask]
        out: dict[str, pd.DataFrame] = {}
        for code in codes:
            if code not in close.columns:
                continue
            frame = pd.DataFrame(
                {
                    field: self._panel[field].loc[idx, code]
                    for field in ("open", "high", "low", "close", "volume")
                }
            )
            # The engine reads pre_close for its price-limit base; supply it
            # rather than letting the engine fall back to a NaN column.
            frame["pre_close"] = self._panel["close"][code].reindex(idx).shift(1)
            frame = frame.dropna(subset=["open", "high", "low", "close"])
            if len(frame) >= 2:
                out[code] = frame
        return out


class PrecomputedSignals:
    """SignalEngine whose weights were computed ahead of time."""

    def __init__(self, signals: dict[str, pd.Series] | None = None) -> None:
        self._signals = signals or {}

    def generate(self, data_map):
        # Align each signal to the bars the engine actually loaded.
        out: dict[str, pd.Series] = {}
        for code, frame in data_map.items():
            sig = self._signals.get(code)
            if sig is None:
                continue
            out[code] = sig.reindex(frame.index).fillna(0.0)
        return out


def build_weights(
    factor: pd.DataFrame,
    trade_dates: pd.DatetimeIndex,
    long_short: bool,
    decile: float = DECILE,
    rebalance_every: int = REBALANCE_EVERY,
    gross: float = GROSS,
) -> pd.DataFrame:
    """Turn a factor panel into held target weights, one column per symbol.

    The factor computed on bar ``t`` is acted on at bar ``t+1``. Without that
    shift the portfolio would be trading on a score that used bar ``t``'s own
    close, which is not knowable until the bar is over.
    """
    scores = factor.reindex(trade_dates)
    weights = pd.DataFrame(0.0, index=trade_dates, columns=factor.columns)

    rebalance_positions = range(0, len(trade_dates), rebalance_every)
    last: pd.Series | None = None

    for i, date in enumerate(trade_dates):
        if i in rebalance_positions:
            row = scores.iloc[i].dropna()
            n_side = int(len(row) * decile)
            if n_side >= 5:
                ordered = row.sort_values(ascending=False)
                target = pd.Series(0.0, index=factor.columns)
                longs = ordered.head(n_side).index
                if long_short:
                    # Split the gross budget across both sides so the book is
                    # dollar-neutral and gross exposure still lands on `gross`.
                    target[longs] = 0.5 * gross / n_side
                    shorts = ordered.tail(n_side).index
                    target[shorts] = -0.5 * gross / n_side
                else:
                    target[longs] = gross / n_side
                last = target
        if last is not None:
            weights.iloc[i] = last.to_numpy()

    # Act on the next bar, never the one that produced the score.
    return weights.shift(1).fillna(0.0)


def equal_weight_benchmark(
    trade_dates: pd.DatetimeIndex, columns: pd.Index, gross: float = GROSS
) -> pd.DataFrame:
    """Buy-and-hold equal weight across the whole universe.

    Carries the same gross exposure as the strategies so the comparison is not
    quietly a leverage comparison.
    """
    weights = pd.DataFrame(gross / len(columns), index=trade_dates, columns=columns)
    weights.iloc[0] = 0.0  # enter on the second bar, same as the strategies
    return weights


def weights_to_signals(weights: pd.DataFrame) -> dict[str, pd.Series]:
    """Split a weight matrix into the per-symbol Series the engine wants."""
    # The engine reads signals in [-1, 1] as fraction-of-equity targets.
    scaled = weights.clip(-1.0, 1.0)
    return {code: scaled[code] for code in scaled.columns if scaled[code].abs().sum() > 0}


def run_one(
    label: str,
    signals: dict[str, pd.Series],
    codes: list[str],
    sub: dict[str, pd.DataFrame],
    start: str,
    end: str,
    run_root: Path,
    initial_cash: float,
    slippage: float,
) -> dict:
    """Run one strategy variant through the upstream engine."""
    from backtest.engines.global_equity import GlobalEquityEngine

    run_dir = run_root / label
    (run_dir / "artifacts").mkdir(parents=True, exist_ok=True)

    config = {
        "codes": codes,
        "start_date": start,
        "end_date": end,
        "source": "yfinance",
        "interval": "1D",
        "engine": "daily",
        "position_adjustment": "rebalance",
        "initial_cash": initial_cash,
        "slippage_us": slippage,
        "leverage": 1.0,
    }

    engine = GlobalEquityEngine(config, market="us")
    metrics = engine.run_backtest(
        config, PanelLoader(sub), PrecomputedSignals(signals), run_dir, bars_per_year=252
    )
    scalar = {k: v for k, v in (metrics or {}).items() if isinstance(v, (int, float, str, bool))}
    print(
        f"    {label:22s} ret={scalar.get('total_return')} "
        f"sharpe={scalar.get('sharpe')} maxdd={scalar.get('max_drawdown')}",
        flush=True,
    )
    return {"label": label, "metrics": scalar, "run_dir": str(run_dir)}


def run_window(
    panel: dict[str, pd.DataFrame],
    start: str,
    end: str,
    alpha_ids: list[str],
    top_n: int,
    warmup: int,
    run_root: Path,
    initial_cash: float,
    slippage: float,
    long_short: bool,
) -> dict:
    asof = pd.Timestamp(start)
    codes = select(panel, asof, top_n=top_n)
    sub = slice_panel(panel, codes, asof, pd.Timestamp(end), warmup=warmup)
    sub["vwap"] = (sub["open"] + sub["high"] + sub["low"] + sub["close"]) / 4.0

    trade_dates = sub["close"].index[sub["close"].index >= asof]
    print(f"\n=== backtest {start} .. {end} — {len(codes)} names, {len(trade_dates)} bars ===", flush=True)

    registry = Registry(zoo_root=OWN_ZOO)
    results: list[dict] = []

    tag = f"{start[:7]}_{end[:7]}"
    for alpha_id in alpha_ids:
        factor = registry.compute(alpha_id, sub)
        weights = build_weights(factor, trade_dates, long_short=False)
        results.append(
            run_one(
                f"{tag}__{alpha_id}__long",
                weights_to_signals(weights),
                codes, sub, start, end, run_root, initial_cash, slippage,
            )
        )
        if long_short:
            ls = build_weights(factor, trade_dates, long_short=True)
            results.append(
                run_one(
                    f"{tag}__{alpha_id}__longshort",
                    weights_to_signals(ls),
                    codes, sub, start, end, run_root, initial_cash, slippage,
                )
            )

    bench = equal_weight_benchmark(trade_dates, sub["close"].columns)
    results.append(
        run_one(
            f"{tag}__benchmark__equalweight",
            weights_to_signals(bench),
            codes, sub, start, end, run_root, initial_cash, slippage,
        )
    )

    return {
        "window": {"start": start, "end": end},
        "universe_size": len(codes),
        "trading_days": int(len(trade_dates)),
        "slippage_us": slippage,
        "results": results,
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--panel", required=True, type=Path)
    ap.add_argument("--run-root", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--top-n", type=int, default=1000)
    ap.add_argument("--warmup", type=int, default=120)
    ap.add_argument("--initial-cash", type=float, default=100_000.0)
    ap.add_argument("--slippage", type=float, default=0.0005)
    ap.add_argument("--alphas", nargs="+", default=["oic_001", "ctl_001"])
    ap.add_argument("--long-short", action="store_true")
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

    args.run_root.mkdir(parents=True, exist_ok=True)
    # The engine's artifact writer validates run dirs against this allowlist.
    os.environ.setdefault("VIBE_TRADING_ALLOWED_RUN_ROOTS", str(args.run_root.resolve()))

    panel = load_panel(args.panel)
    windows = [tuple(w.split(":")) for w in args.windows]

    out = []
    for start, end in windows:
        out.append(
            run_window(
                panel, start, end, args.alphas, args.top_n, args.warmup,
                args.run_root, args.initial_cash, args.slippage, args.long_short,
            )
        )

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps({"windows": out}, indent=2), encoding="utf-8")
    print(f"\nwrote {args.out}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
