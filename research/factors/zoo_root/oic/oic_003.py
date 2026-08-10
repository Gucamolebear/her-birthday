
# ============================================================
# OIC #3 — Material-Gap Confirmation
# Only counts days whose overnight move was large for that particular stock,
# so ordinary open-auction noise is excluded from the confirmation tally.
# ============================================================
"""Overnight/Intraday Conflict — material-gap variant.

Most overnight moves are noise: an open-auction imbalance of a few basis
points that means nothing. Counting those dilutes the confirmation signal with
bars that carried no information to confirm in the first place.

This variant gates on gap materiality — a day only enters the tally when its
absolute gap exceeds that stock's own trailing 60-day mean absolute gap. The
threshold is per-name and adaptive, so a quiet utility and a biotech are held
to their own standards rather than one global cutoff.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.factors.base import decay_linear, rank, ts_mean, ts_std

ALPHA_ID = "oic_003"

__alpha_meta__ = {
    'id': 'oic_003',
    'nickname': 'Material-Gap Confirmation',
    'theme': ['microstructure', 'momentum'],
    'formula_latex': r'rank\left(\frac{decay\_linear(sign(gap)\sqrt{|gap \cdot day|} \cdot 1[gap \cdot day>0] \cdot 1[|gap| > ts\_mean(|gap|,60)],\ 10)}{ts\_std(ret, 20)}\right) - 0.5',
    'columns_required': ['open', 'close'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 10,
    'min_warmup_bars': 75,
    'notes': 'OIC core restricted to bars whose gap exceeds the name-specific 60d mean absolute gap.',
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
    agree = (product > 0).astype(np.float64).where(valid)

    abs_gap = gap.abs()
    threshold = ts_mean(abs_gap, 60)
    material = (abs_gap > threshold).astype(np.float64).where(valid & threshold.notna())

    confirmed = np.sign(gap) * np.sqrt(product.abs()) * agree * material

    returns = close.pct_change(fill_method=None)
    vol = ts_std(returns, 20)

    raw = decay_linear(confirmed, 10) / vol.where(vol > 0)
    raw = raw.replace([np.inf, -np.inf], np.nan)

    return rank(raw) - 0.5
