"""Put the Vibe-Trading source tree on ``sys.path``.

This project deliberately does not vendor HKUDS/Vibe-Trading. It *uses* it: the
alpha operators, the registry, the IC machinery and the multiple-testing
statistics all come from the upstream repo, so results stay comparable with
the 461 alphas shipped in its zoo.

Clone it next to this repo (or anywhere, and point ``VIBE_TRADING_HOME`` at it)::

    git clone --depth 1 https://github.com/HKUDS/Vibe-Trading.git

The importable package root is ``<repo>/agent``.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

_CANDIDATE_SUBDIR = "agent"
_MARKER = Path("src") / "factors" / "base.py"


def _candidates() -> list[Path]:
    env = os.environ.get("VIBE_TRADING_HOME")
    here = Path(__file__).resolve().parent
    roots: list[Path] = []
    if env:
        roots.append(Path(env).expanduser())
    roots += [
        here.parent / "Vibe-Trading",
        here.parent.parent / "Vibe-Trading",
        Path.home() / "Vibe-Trading",
    ]
    return roots


def vibe_trading_root() -> Path:
    """Return the importable ``agent`` directory of a Vibe-Trading checkout."""
    tried: list[str] = []
    for root in _candidates():
        for base in (root / _CANDIDATE_SUBDIR, root):
            tried.append(str(base))
            if (base / _MARKER).is_file():
                return base
    raise RuntimeError(
        "Could not locate a Vibe-Trading checkout. Clone it with\n"
        "    git clone --depth 1 https://github.com/HKUDS/Vibe-Trading.git\n"
        "or set VIBE_TRADING_HOME. Looked in:\n  " + "\n  ".join(tried)
    )


def install() -> Path:
    """Idempotently prepend the Vibe-Trading agent root to ``sys.path``."""
    base = vibe_trading_root()
    entry = str(base)
    if entry not in sys.path:
        sys.path.insert(0, entry)
    return base
