
# ============================================================
# OIC #2 — Volume-Weighted Confirmation
# Same confirmation score as OIC #1, but each day is weighted by how much
# trading actually took place relative to the name's own normal volume.
# ============================================================
"""Overnight/Intraday Conflict — volume-conviction variant.

OIC #1 treats a confirmation on a sleepy 40%-of-normal-volume day the same as
one on a 3x-volume day. That is wrong under the hypothesis: confirmation is
supposed to mean "a full day of two-sided trading ratified the gap", and a day
with almost no participants ratifies very little.

This variant scales each day's confirmation score by relative volume,

    relvol_t = volume_t / ts_mean(volume, 20)

clipped at 3.0 so a single halt-reopen or index-rebalance print cannot dominate
the decayed sum.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.factors.base import decay_linear, rank, ts_mean, ts_std

ALPHA_ID = "oic_002"

__alpha_meta__ = {
    'id': 'oic_002',
    'nickname': 'Volume-Weighted Confirmation',
    'theme': ['microstructure', 'volume'],
    'formula_latex': r'rank\left(\frac{decay\_linear(sign(gap)\sqrt{|gap \cdot day|} \cdot 1[gap \cdot day>0] \cdot relvol,\ 10)}{ts\_std(ret, 20)}\right) - 0.5',
    'columns_required': ['open', 'close', 'volume'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 10,
    'min_warmup_bars': 35,
    'notes': 'OIC core scaled by relative volume, clipped at 3x normal.',
}

_RELVOL_CAP = 3.0


def compute(panel: dict) -> pd.DataFrame:
    """Compute the alpha on the OHLCV panel and return a wide DataFrame."""
    close = panel["close"]
    open_ = panel["open"]
    volume = panel["volume"]

    prev_close = close.shift(1)
    gap = open_ / prev_close - 1.0
    day = close / open_ - 1.0

    product = gap * day
    valid = gap.notna() & day.notna()
    agree = (product > 0).astype(np.float64).where(valid)
    confirmed = np.sign(gap) * np.sqrt(product.abs()) * agree

    norm_volume = ts_mean(volume, 20)
    relvol = (volume / norm_volume.where(norm_volume > 0)).clip(upper=_RELVOL_CAP)

    returns = close.pct_change(fill_method=None)
    vol = ts_std(returns, 20)

    raw = decay_linear(confirmed * relvol, 10) / vol.where(vol > 0)
    raw = raw.replace([np.inf, -np.inf], np.nan)

    return rank(raw) - 0.5
