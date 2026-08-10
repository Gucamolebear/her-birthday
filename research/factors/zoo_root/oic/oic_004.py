
# ============================================================
# OIC #4 — Fade Rate (undirected quality score)
# How often does this stock's overnight move get reversed by the session that
# follows it? Names that are constantly faded are structurally noisy.
# ============================================================
"""Overnight/Intraday Conflict — fade-rate variant.

The other three variants are directional: they say which way to lean. This one
is a pure *quality* measure and carries no directional view of its own.

It asks a single question over a 20-day window: what fraction of days did the
gap and the session disagree? A name whose gaps are routinely faded is one
where overnight prints are dominated by noise rather than information — the
open is unreliable, and any signal derived from it is weak. A name whose gaps
are usually ratified has an informative open.

The factor is signed so that a LOW fade rate ranks HIGH, making it directly
comparable with the other variants (higher = better) and usable as a filter or
a combination weight rather than only as a standalone signal.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.factors.base import rank, ts_mean

ALPHA_ID = "oic_004"

__alpha_meta__ = {
    'id': 'oic_004',
    'nickname': 'Fade Rate',
    'theme': ['microstructure', 'quality'],
    'formula_latex': r'rank\left(-ts\_mean(1[gap \cdot day < 0],\ 20)\right) - 0.5',
    'columns_required': ['open', 'close'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 20,
    'min_warmup_bars': 25,
    'notes': 'Undirected. Fraction of the last 20 bars where the gap and session disagreed, sign-flipped.',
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
    conflict = (product < 0).astype(np.float64).where(valid)

    fade_rate = ts_mean(conflict, 20)

    return rank(-fade_rate) - 0.5
