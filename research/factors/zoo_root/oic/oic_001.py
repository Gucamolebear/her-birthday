
# ============================================================
# OIC #1 — Confirmed Directional Flow (core)
# Splits each bar into its overnight leg and its intraday leg, keeps only the
# days where the two agree, and accumulates that confirmed movement.
# ============================================================
"""Overnight/Intraday Conflict — core variant.

A daily bar is two regimes glued together:

  ``gap_t = open_t / close_{t-1} - 1``   the move made while the market was
                                         SHUT (news, earnings, overseas flow)
  ``day_t = close_t / open_t - 1``       the move made while it was OPEN
                                         (liquidity provision, reaction)

Standard close-to-close factors add these together and destroy the
distinction. The hypothesis here is that the distinction is the signal:

  * gap and session AGREE  -> the overnight information was ratified by a full
    day of two-sided trading; the move carries real information and persists.
  * gap and session CONFLICT -> the gap was an overreaction that liquidity
    providers spent the session fading; it tends to give itself back.

So the factor scores only the *confirmed* portion of recent movement, signed by
the direction of the gap that started it:

    S_t   = sign(gap_t) * sqrt(|gap_t * day_t|)   when gap_t * day_t > 0, else 0
    raw   = decay_linear(S, 10) / ts_std(returns, 20)
    alpha = rank(raw) - 0.5

The geometric mean ``sqrt(|gap*day|)`` requires *both* legs to be substantial:
a large gap followed by a flat session scores near zero, which is exactly the
"nobody confirmed it" case the hypothesis cares about. Volatility normalisation
stops the score from simply ranking high-beta names.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.factors.base import decay_linear, rank, ts_std

ALPHA_ID = "oic_001"

__alpha_meta__ = {
    'id': 'oic_001',
    'nickname': 'Confirmed Directional Flow',
    'theme': ['microstructure', 'momentum'],
    'formula_latex': r'rank\left(\frac{decay\_linear(sign(gap)\sqrt{|gap \cdot day|} \cdot 1[gap \cdot day>0],\ 10)}{ts\_std(ret, 20)}\right) - 0.5',
    'columns_required': ['open', 'close'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 10,
    'min_warmup_bars': 35,
    'notes': 'Overnight/intraday decomposition. Scores only bars where the two legs agree.',
}


def compute(panel: dict) -> pd.DataFrame:
    """Compute the alpha on the OHLCV panel and return a wide DataFrame."""
    close = panel["close"]
    open_ = panel["open"]

    prev_close = close.shift(1)
    gap = open_ / prev_close - 1.0
    day = close / open_ - 1.0

    product = gap * day
    valid = gap.notna() & day.notna()
    # Agreement gate. Kept as a NaN-preserving float mask: where either leg is
    # missing the day contributes NaN, never a silent zero.
    agree = (product > 0).astype(np.float64).where(valid)

    confirmed = np.sign(gap) * np.sqrt(product.abs()) * agree

    returns = close.pct_change(fill_method=None)
    vol = ts_std(returns, 20)

    raw = decay_linear(confirmed, 10) / vol.where(vol > 0)
    raw = raw.replace([np.inf, -np.inf], np.nan)

    return rank(raw) - 0.5
