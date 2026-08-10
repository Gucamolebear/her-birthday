"""Does the result survive the fact that we went looking for it?

Every number in the bench is the outcome of a search. We wrote four OIC
variants, two controls, and scored them at five forward horizons across four
windows. That is a lot of looks at one dataset, and the best of many draws is
positive even when nothing works — which is exactly the failure mode this
module is here to price.

Three upstream diagnostics from ``src.quantlib.multipletesting``:

``expected_maximum_sharpe``
    what the best of N trials scores when every trial is worthless. Any
    observed best below this line is indistinguishable from noise.

``deflated_sharpe_ratio``
    the probability the observed best is genuinely above that bar, given the
    sample length and the dispersion across trials.

``probability_of_backtest_overfitting`` (CSCV)
    splits the sample every way possible, picks the in-sample winner, and asks
    where it lands out-of-sample. Near 0.5 means selection carried no
    information at all.

``benjamini_hochberg``
    false-discovery control across the full grid of factor x horizon x window
    t-statistics, so "one of them hit t=2" gets the scepticism it deserves.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats as sps

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import vt_bootstrap  # noqa: E402

vt_bootstrap.install()

from src.quantlib.multipletesting import (  # noqa: E402
    benjamini_hochberg,
    deflated_sharpe_ratio,
    expected_maximum_sharpe,
    probability_of_backtest_overfitting,
)

OIC_FAMILY = ("oic_001", "oic_002", "oic_003", "oic_004")


def collect_trials(horizon_path: Path) -> pd.DataFrame:
    """Flatten the horizon grid into one row per (factor, window, horizon)."""
    data = json.loads(horizon_path.read_text(encoding="utf-8"))
    records = []
    for window in data["windows"]:
        label = f"{window['window']['start']}..{window['window']['end']}"
        for row in window["rows"]:
            for horizon, stats in row["horizons"].items():
                records.append(
                    {
                        "factor": row["id"],
                        "window": label,
                        "horizon": int(horizon),
                        "ic_mean": stats["ic_mean"],
                        "ir": stats["ir"],
                        "naive_t": stats["naive_t"],
                        "newey_west_t": stats["newey_west_t"],
                        "n_obs": stats["n_obs"],
                    }
                )
    return pd.DataFrame.from_records(records)


def fdr_over_grid(trials: pd.DataFrame) -> dict:
    """Benjamini-Hochberg across every t-statistic in the search grid."""
    usable = trials.dropna(subset=["newey_west_t"]).copy()
    # Two-sided p-value from the overlap-corrected t.
    usable["p_value"] = 2.0 * sps.norm.sf(usable["newey_west_t"].abs())

    result = benjamini_hochberg(usable["p_value"].to_numpy(), fdr=0.05)
    rejected = np.asarray(result.rejected, dtype=bool)

    hits = usable.loc[rejected, ["factor", "window", "horizon", "ic_mean", "newey_west_t", "p_value"]]
    return {
        "n_tests": int(len(usable)),
        "alpha": 0.05,
        "n_rejected": int(rejected.sum()),
        "n_nominally_significant": int((usable["p_value"] < 0.05).sum()),
        "expected_false_positives_at_5pct": round(0.05 * len(usable), 1),
        "min_p_value": round(float(usable["p_value"].min()), 6),
        "survivors": hits.to_dict("records"),
    }


def deflation(trials: pd.DataFrame) -> dict:
    """Price the best OIC information ratio against the search that found it."""
    family = trials[trials["factor"].isin(OIC_FAMILY)]
    if family.empty:
        return {"applicable": False}

    irs = family["ir"].to_numpy(dtype=float)
    best_idx = int(np.argmax(irs))
    best = family.iloc[best_idx]
    dispersion = float(np.std(irs, ddof=1))
    n_trials = int(len(irs))
    n_obs = int(best["n_obs"])

    bar = expected_maximum_sharpe(n_trials, dispersion)
    result = deflated_sharpe_ratio(
        observed_sharpe=float(best["ir"]),
        n_trials=n_trials,
        n_observations=n_obs,
        trial_sharpe_std=dispersion,
    )
    return {
        "applicable": True,
        "statistic": "ic_information_ratio",
        "n_trials": n_trials,
        "best": {
            "factor": best["factor"],
            "window": best["window"],
            "horizon": int(best["horizon"]),
            "ir": round(float(best["ir"]), 6),
        },
        "trial_ir_dispersion": round(dispersion, 6),
        "expected_max_ir_under_null": round(float(bar), 6),
        "ir_haircut": round(float(best["ir"]) - float(bar), 6),
        "deflated_probability": round(float(result.deflated_sharpe_ratio), 6),
        "survives": bool(result.survives),
    }


def cscv(equity_paths: dict[str, Path], n_splits: int = 8) -> dict:
    """CSCV overfitting probability across the backtested variants."""
    series: dict[str, pd.Series] = {}
    for label, path in equity_paths.items():
        if not path.is_file():
            continue
        frame = pd.read_csv(path)
        col = next((c for c in ("equity", "total_equity", "value") if c in frame.columns), None)
        if col is None:
            continue
        returns = pd.Series(frame[col].to_numpy(dtype=float)).pct_change().dropna()
        if returns.std() > 0:
            series[label] = returns.reset_index(drop=True)

    if len(series) < 2:
        return {"applicable": False, "reason": f"need >=2 variants with variance, got {len(series)}"}

    performance = pd.DataFrame(series).dropna()
    if len(performance) < n_splits * 2:
        return {"applicable": False, "reason": "sample too short for the split count"}

    result = probability_of_backtest_overfitting(performance, n_splits=n_splits)
    return {
        "applicable": True,
        "n_strategies": int(performance.shape[1]),
        "n_observations": int(performance.shape[0]),
        "n_splits": n_splits,
        "probability_of_backtest_overfitting": round(float(result.pbo), 6),
        "strategies": list(performance.columns),
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--horizon-json", required=True, type=Path)
    ap.add_argument("--run-root", type=Path, default=None)
    ap.add_argument("--out", required=True, type=Path)
    args = ap.parse_args(argv)

    trials = collect_trials(args.horizon_json)
    print(f"search grid: {len(trials)} (factor x window x horizon) tests")

    report: dict = {
        "search_grid_size": int(len(trials)),
        "false_discovery_rate": fdr_over_grid(trials),
        "deflated_sharpe": deflation(trials),
    }

    fdr = report["false_discovery_rate"]
    print(
        f"FDR: {fdr['n_nominally_significant']} nominally significant of {fdr['n_tests']} "
        f"(chance alone predicts ~{fdr['expected_false_positives_at_5pct']}); "
        f"{fdr['n_rejected']} survive Benjamini-Hochberg"
    )
    ds = report["deflated_sharpe"]
    if ds.get("applicable"):
        print(
            f"deflated Sharpe: best IR {ds['best']['ir']:+.4f} vs null bar "
            f"{ds['expected_max_ir_under_null']:+.4f} -> P={ds['deflated_probability']:.4f}, "
            f"survives={ds['survives']}"
        )

    if args.run_root is not None:
        equity_paths = {
            d.name: d / "artifacts" / "equity.csv"
            for d in sorted(args.run_root.iterdir())
            if d.is_dir()
        }
        report["cscv"] = cscv(equity_paths)
        if report["cscv"].get("applicable"):
            print(
                f"CSCV probability of backtest overfitting: "
                f"{report['cscv']['probability_of_backtest_overfitting']:.3f}"
            )

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
