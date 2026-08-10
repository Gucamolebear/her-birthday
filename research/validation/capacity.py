"""How much money can this strategy hold before it eats its own edge?

This is the "can it handle $10k a month?" question, answered properly.

Capacity is not about the strategy's returns — it is about whether your own
orders move the price against you. Two quantities decide it:

``participation``
    the fraction of a stock's average daily dollar volume that your rebalance
    has to trade. Desks generally keep this under 1%; above ~5% you are the
    market and the fill you backtested no longer exists.

``impact``
    the cost of that participation. Modelled here with the square-root law,
    which is the standard empirical form across equity markets:

        impact_bps = COEFFICIENT * daily_volatility_bps * sqrt(participation)

    A coefficient near 1.0 is the usual calibration. It is a *model*, not a
    measurement — the absolute numbers should be read as an order of
    magnitude, while the way cost scales with account size is the robust part.

Because impact grows with sqrt(size) while the edge per dollar stays flat,
every strategy has a size at which the two cross. This module finds it.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import vt_bootstrap  # noqa: E402

vt_bootstrap.install()

from portfolio.run_backtest import GROSS, build_weights  # noqa: E402
from pipeline.build_panel import load_panel  # noqa: E402
from pipeline.universe import select, slice_panel  # noqa: E402
from src.factors.registry import Registry  # noqa: E402

OWN_ZOO = Path(__file__).resolve().parent.parent / "factors" / "zoo_root"

IMPACT_COEFFICIENT = 1.0
ADV_WINDOW = 20
# Account sizes to price, in dollars. Spans a retail account through the point
# where a 1000-name US universe stops being able to absorb the orders.
ACCOUNT_SIZES = (10_000, 100_000, 1_000_000, 10_000_000, 100_000_000, 1_000_000_000)
# Desk convention: above this share of ADV your own order is the print.
PARTICIPATION_LIMIT = 0.01


def analyse(
    panel: dict[str, pd.DataFrame],
    start: str,
    end: str,
    alpha_id: str,
    top_n: int,
    warmup: int,
) -> dict:
    asof = pd.Timestamp(start)
    codes = select(panel, asof, top_n=top_n)
    sub = slice_panel(panel, codes, asof, pd.Timestamp(end), warmup=warmup)
    sub["vwap"] = (sub["open"] + sub["high"] + sub["low"] + sub["close"]) / 4.0

    trade_dates = sub["close"].index[sub["close"].index >= asof]
    factor = Registry(zoo_root=OWN_ZOO).compute(alpha_id, sub)
    weights = build_weights(factor, trade_dates, long_short=False)

    # Fraction of the book turned over per name per day.
    delta_w = weights.diff().abs().fillna(0.0)

    adv = sub["amount"].rolling(ADV_WINDOW, min_periods=5).median().reindex(trade_dates)
    daily_vol = (
        sub["close"].pct_change(fill_method=None).rolling(60, min_periods=20).std().reindex(trade_dates)
    )

    traded_mask = delta_w > 1e-9
    n_trades = int(traded_mask.to_numpy().sum())
    annual_turnover = float(delta_w.to_numpy().sum() / len(trade_dates) * 252)

    rows = []
    for account in ACCOUNT_SIZES:
        # Dollars this account must trade in each name on each day.
        traded_dollars = delta_w * account
        participation = (traded_dollars / adv.where(adv > 0)).where(traded_mask)

        part_values = participation.to_numpy()
        part_values = part_values[np.isfinite(part_values)]
        if part_values.size == 0:
            continue

        impact_frac = (
            IMPACT_COEFFICIENT * daily_vol * np.sqrt(participation.clip(lower=0))
        ).where(traded_mask)
        # Cost in dollars = impact rate x dollars traded, summed over the window
        # then annualised and expressed against the account.
        cost_dollars = (impact_frac * traded_dollars).to_numpy()
        cost_dollars = cost_dollars[np.isfinite(cost_dollars)]
        annual_cost_frac = float(cost_dollars.sum() / account / len(trade_dates) * 252)

        rows.append(
            {
                "account_usd": account,
                "median_participation": round(float(np.median(part_values)), 6),
                "p95_participation": round(float(np.percentile(part_values, 95)), 6),
                "max_participation": round(float(part_values.max()), 6),
                "pct_trades_over_limit": round(
                    float((part_values > PARTICIPATION_LIMIT).mean()), 4
                ),
                "modelled_annual_impact_cost": round(annual_cost_frac, 6),
                "modelled_annual_impact_bps": round(annual_cost_frac * 10_000, 1),
            }
        )

    # Largest account whose 95th-percentile trade still clears the limit.
    within = [r for r in rows if r["p95_participation"] <= PARTICIPATION_LIMIT]
    comfortable = max((r["account_usd"] for r in within), default=None)

    return {
        "window": {"start": start, "end": end},
        "alpha": alpha_id,
        "universe_size": len(codes),
        "gross_exposure": GROSS,
        "annual_turnover_x": round(annual_turnover, 2),
        "n_name_days_traded": n_trades,
        "participation_limit": PARTICIPATION_LIMIT,
        "impact_model": {
            "form": "impact = coefficient * daily_vol * sqrt(participation)",
            "coefficient": IMPACT_COEFFICIENT,
            "adv_window": ADV_WINDOW,
        },
        "by_account_size": rows,
        "largest_comfortable_account_usd": comfortable,
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--panel", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--alpha", default="oic_001")
    ap.add_argument("--top-n", type=int, default=1000)
    ap.add_argument("--warmup", type=int, default=120)
    ap.add_argument("--window", default="2016-11-11:2017-11-10")
    args = ap.parse_args(argv)

    panel = load_panel(args.panel)
    start, end = args.window.split(":")
    result = analyse(panel, start, end, args.alpha, args.top_n, args.warmup)

    print(f"\n=== capacity: {args.alpha}, {start} .. {end} ===")
    print(f"universe {result['universe_size']} names, annual turnover {result['annual_turnover_x']}x")
    print(f"{'account':>14s} {'med part':>10s} {'p95 part':>10s} {'>1% ADV':>9s} {'impact/yr':>11s}")
    for r in result["by_account_size"]:
        print(
            f"{r['account_usd']:>14,} {r['median_participation']:>10.5f} "
            f"{r['p95_participation']:>10.5f} {r['pct_trades_over_limit']:>8.1%} "
            f"{r['modelled_annual_impact_bps']:>10.1f}bp"
        )
    print(f"largest comfortable account: ${result['largest_comfortable_account_usd']:,}"
          if result["largest_comfortable_account_usd"] else "no size clears the limit")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
