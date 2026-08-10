"""Build wide OHLCV panels from the US daily-bar corpus.

Source corpus: 7,195 US tickers (NYSE / NASDAQ / NYSE MKT), split- and
dividend-adjusted daily bars from IPO through 2017-11-10, mirrored on GitHub
at ``peter001zhang/q_trading`` (``Stocks/<ticker>.us.txt``).

File format::

    Date,Open,High,Low,Close,Volume,OpenInt
    1984-09-07,0.42388,0.42902,0.41874,0.42388,23220030,0

``OpenInt`` is identically zero for equities and is dropped.

Output is a dict of wide ``pd.DataFrame`` (index = DatetimeIndex of trading
days, columns = ticker), matching the panel contract used by the
Vibe-Trading alpha registry: ``open / high / low / close / volume``, plus a
derived ``amount`` (dollar volume) used for liquidity screening and capacity
analysis.

Written to a single parquet-backed store so downstream steps never re-parse
7,195 text files.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd

FIELDS = ("open", "high", "low", "close", "volume")

# Bars before this are irrelevant for every window we test and parsing them
# costs minutes. Warmup for the earliest test window (2013-11) needs at most
# ~250 trading days of history, so 2011 is a comfortable floor.
DEFAULT_START = "2011-01-01"


def _read_one(path: Path, start: pd.Timestamp) -> pd.DataFrame | None:
    """Parse one ``<ticker>.us.txt`` file into a tidy frame, or None if unusable."""
    try:
        df = pd.read_csv(
            path,
            usecols=["Date", "Open", "High", "Low", "Close", "Volume"],
            parse_dates=["Date"],
            dtype={
                "Open": np.float64,
                "High": np.float64,
                "Low": np.float64,
                "Close": np.float64,
                "Volume": np.float64,
            },
        )
    except (ValueError, pd.errors.EmptyDataError, pd.errors.ParserError):
        return None

    if df.empty:
        return None

    df = df[df["Date"] >= start]
    if len(df) < 60:  # too little history to be useful in any window
        return None

    df.columns = ["date", "open", "high", "low", "close", "volume"]
    return df.set_index("date")


def build(stocks_dir: Path, start: str, out_path: Path) -> None:
    """Parse the corpus into wide panels and write them to ``out_path``."""
    start_ts = pd.Timestamp(start)
    files = sorted(stocks_dir.glob("*.us.txt"))
    if not files:
        raise SystemExit(f"no *.us.txt files under {stocks_dir}")

    print(f"parsing {len(files)} ticker files from {stocks_dir} ...", flush=True)

    frames: dict[str, pd.DataFrame] = {}
    skipped = 0
    for i, path in enumerate(files, 1):
        # "aapl.us.txt" -> "AAPL"
        ticker = path.name.split(".")[0].upper()
        parsed = _read_one(path, start_ts)
        if parsed is None:
            skipped += 1
            continue
        frames[ticker] = parsed
        if i % 1000 == 0:
            print(f"  {i}/{len(files)} files, {len(frames)} kept", flush=True)

    if not frames:
        raise SystemExit("no usable tickers parsed")

    print(f"parsed {len(frames)} tickers ({skipped} skipped)", flush=True)

    # Pivot to wide panels. Concatenating per-field is far cheaper in memory
    # than building one giant long frame and unstacking it.
    panel: dict[str, pd.DataFrame] = {}
    for field in FIELDS:
        wide = pd.concat(
            {tkr: df[field] for tkr, df in frames.items()},
            axis=1,
        )
        wide.index = pd.DatetimeIndex(wide.index)
        wide = wide.sort_index()
        wide.columns.name = "ticker"
        panel[field] = wide.astype(np.float32)
        print(f"  panel[{field}] {panel[field].shape}", flush=True)

    # Dollar volume. Not in the source file; needed for the liquidity screen
    # and the capacity study. Close * shares is the standard proxy when the
    # corpus carries no turnover field.
    panel["amount"] = (panel["close"] * panel["volume"]).astype(np.float32)

    out_path.mkdir(parents=True, exist_ok=True)
    for field, wide in panel.items():
        wide.to_parquet(out_path / f"{field}.parquet", compression="zstd")

    idx = panel["close"].index
    print(
        f"wrote {out_path} — {panel['close'].shape[1]} tickers, "
        f"{len(idx)} trading days, {idx[0].date()} .. {idx[-1].date()}",
        flush=True,
    )


def load_panel(path: Path, fields: tuple[str, ...] = FIELDS + ("amount",)) -> dict[str, pd.DataFrame]:
    """Read the panel store back into a dict of wide frames."""
    panel: dict[str, pd.DataFrame] = {}
    for field in fields:
        panel[field] = pd.read_parquet(path / f"{field}.parquet").astype(np.float64)
    return panel


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--stocks-dir", required=True, type=Path)
    ap.add_argument("--start", default=DEFAULT_START)
    ap.add_argument("--out", required=True, type=Path)
    args = ap.parse_args(argv)
    build(args.stocks_dir, args.start, args.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
