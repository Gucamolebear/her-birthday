
# ============================================================
# CONTROL #2 — Short-term reversal
# Pre-registered benchmark. Not a candidate strategy.
# ============================================================
"""Classic 5-day cross-sectional reversal.

The single most documented short-horizon equity effect. Included as a control
because a confirmation-filtered signal could easily end up loading on reversal
by accident — OIC scores agreement, and disagreement days are exactly where
reversal lives. If OIC's information is really just reversal wearing a costume,
its correlation with this control will show it.
"""

from __future__ import annotations

import pandas as pd

from src.factors.base import rank

ALPHA_ID = "ctl_002"

__alpha_meta__ = {
    'id': 'ctl_002',
    'nickname': 'Control: 5-day reversal',
    'theme': ['reversal'],
    'formula_latex': r'-rank\left(\frac{close_t}{close_{t-5}} - 1\right) + 0.5',
    'columns_required': ['close'],
    'extras_required': [],
    'requires_sector': False,
    'universe': ['equity_us'],
    'frequency': ['1D'],
    'decay_horizon': 5,
    'min_warmup_bars': 10,
    'notes': 'Pre-registered control for the OIC family. Not a candidate.',
}


def compute(panel: dict) -> pd.DataFrame:
    """Compute the alpha on the OHLCV panel and return a wide DataFrame."""
    close = panel["close"]
    ret5 = close / close.shift(5) - 1.0
    return -(rank(ret5) - 0.5)
