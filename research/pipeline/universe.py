"""Point-in-time liquidity screen.

Every selection decision here uses data strictly *before* the date it applies
to. Nothing in this module may see the future — that is the whole point of it.

The screen answers: "on date ``asof``, which US names were liquid enough that
a real account could have traded them, and cheap enough in impact terms to
matter for capacity?"
"""

from __future__ import annotations

import numpy as np
import pandas as pd

# A $5 floor is the conventional penny-stock cut. Below it, tick size is a
# large fraction of price and quoted spreads swamp any daily-bar signal.
MIN_PRICE = 5.0
# Names must actually trade. $1M/day median is the low end of "an individual
# can get filled without moving the tape".
MIN_DOLLAR_VOLUME = 1_000_000.0
# Lookback for the liquidity estimate (~3 months).
LOOKBACK = 60
# Require this much history so warmup-hungry factors are not fed stubs.
MIN_HISTORY = 250


def select(
    panel: dict[str, pd.DataFrame],
    asof: pd.Timestamp,
    top_n: int = 1500,
    min_price: float = MIN_PRICE,
    min_dollar_volume: float = MIN_DOLLAR_VOLUME,
    lookback: int = LOOKBACK,
    min_history: int = MIN_HISTORY,
) -> list[str]:
    """Return the tickers that pass the screen as of ``asof``.

    Args:
        panel: Wide OHLCV panel (``close``, ``amount`` required).
        asof: Selection date. Only bars strictly before this date are read.
        top_n: Cap on universe size, ranked by median dollar volume.
        min_price: Minimum last close.
        min_dollar_volume: Minimum median daily dollar volume over ``lookback``.
        lookback: Window for the liquidity estimate.
        min_history: Minimum non-NaN closes required before ``asof``.

    Returns:
        Sorted list of qualifying tickers (most liquid first).
    """
    close = panel["close"]
    amount = panel["amount"]

    # Strictly-before slice. `< asof`, never `<=`, so the selection cannot
    # peek at the bar it is about to trade on.
    hist_close = close.loc[close.index < asof]
    hist_amount = amount.loc[amount.index < asof]
    if hist_close.empty:
        return []

    window_close = hist_close.tail(lookback)
    window_amount = hist_amount.tail(lookback)

    last_price = window_close.ffill().iloc[-1]
    med_dollar = window_amount.median(axis=0, skipna=True)
    history = hist_close.notna().sum(axis=0)
    # Reject names that stopped printing bars before asof (halts, delistings)
    # even if their older history looks fine.
    recent_coverage = window_close.notna().mean(axis=0)

    ok = (
        (last_price >= min_price)
        & (med_dollar >= min_dollar_volume)
        & (history >= min_history)
        & (recent_coverage >= 0.9)
    )
    ok = ok.fillna(False)

    qualifying = med_dollar[ok].sort_values(ascending=False)
    return list(qualifying.head(top_n).index)


def slice_panel(
    panel: dict[str, pd.DataFrame],
    tickers: list[str],
    start: pd.Timestamp,
    end: pd.Timestamp,
    warmup: int = 0,
) -> dict[str, pd.DataFrame]:
    """Restrict a panel to ``tickers`` and a date window, with optional warmup.

    ``warmup`` extra trading rows are prepended so rolling operators are fully
    converged by ``start``. Those rows exist to seed indicators, and every
    downstream evaluation trims back to ``start`` before scoring, so they never
    contribute a tradeable signal.
    """
    ref = panel["close"]
    idx = ref.index
    start_pos = int(idx.searchsorted(start, side="left"))
    from_pos = max(0, start_pos - warmup)
    window = idx[from_pos : idx.searchsorted(end, side="right")]

    out: dict[str, pd.DataFrame] = {}
    for field, wide in panel.items():
        cols = [t for t in tickers if t in wide.columns]
        out[field] = wide.loc[window, cols].astype(np.float64)
    return out
