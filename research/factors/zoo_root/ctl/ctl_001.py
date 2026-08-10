
# ============================================================
# CONTROL #1 — Vol-normalised 10-day momentum
# Pre-registered benchmark. Not a candidate strategy.
# ============================================================
"""Plain volatility-normalised short-horizon momentum.

This exists so the OIC family has to earn its keep. OIC #1 is momentum passed
through a confirmation filter; if the filter adds nothing, OIC's information
coefficient will not beat this control and the whole idea is dead. Stating that
comparison up front, before seeing results, is what stops it from becoming a
post-hoc rationalisation.

Identical construction to OIC #1 with the confirmation gate removed.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.factors.base import decay_linear, rank, ts_std

ALPHA_ID = "ctl_001"

__alpha_meta__ = {
    'id': 'ctl_001',
    'nickname': 'Control: vol-normalised momentum',
    'theme': ['momentum'],
    'formula_latex': r'rank\left(\frac{decay\_linear(ret, 10)}{ts\_std(ret, 20)}\right) - 0.5',
    'columns_required': ['close'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 10,
    'min_warmup_bars': 35,
    'notes': 'Pre-registered control for the OIC family. Not a candidate.',
}


def compute(panel: dict) -> pd.DataFrame:
    """Compute the alpha on the OHLCV panel and return a wide DataFrame."""
    close = panel["close"]
    returns = close.pct_change(fill_method=None)
    vol = ts_std(returns, 20)

    raw = decay_linear(returns, 10) / vol.where(vol > 0)
    raw = raw.replace([np.inf, -np.inf], np.nan)

    return rank(raw) - 0.5
