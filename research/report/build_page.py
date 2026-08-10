"""Assemble the standalone report page.

Reads ``page.template.html`` and substitutes two kinds of placeholder:

* ``<!--FIG:name-->``   inlines ``figures/name.svg``
* ``<!--VAL:key-->``    inlines a number pulled from ``results/*.json``

Everything ends up in one self-contained file, because the published page runs
under a CSP that blocks every external request.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIG_RE = re.compile(r"<!--FIG:([a-z0-9_]+)-->")
VAL_RE = re.compile(r"<!--VAL:([a-z0-9_.]+)-->")


def inline_figures(html: str, figures_dir: Path) -> str:
    def repl(match: re.Match[str]) -> str:
        path = figures_dir / f"{match.group(1)}.svg"
        if not path.is_file():
            return (
                '<p class="fig-missing">Figure not available: '
                f"{match.group(1)}</p>"
            )
        svg = path.read_text(encoding="utf-8")
        # Strip the XML prolog and DOCTYPE; they are invalid inside HTML body.
        svg = re.sub(r"<\?xml[^>]*\?>", "", svg)
        svg = re.sub(r"<!DOCTYPE[^>]*>", "", svg, flags=re.IGNORECASE)
        return svg.strip()

    return FIG_RE.sub(repl, html)


def load_values(results_dir: Path) -> dict[str, str]:
    """Pull the handful of numbers the prose quotes, so they cannot drift."""
    values: dict[str, str] = {}

    stats_path = results_dir / "stats.json"
    if stats_path.is_file():
        stats = json.loads(stats_path.read_text(encoding="utf-8"))
        fdr = stats.get("false_discovery_rate", {})
        ds = stats.get("deflated_sharpe", {})
        values.update(
            {
                "grid": str(stats.get("search_grid_size", "—")),
                "fdr.significant": str(fdr.get("n_nominally_significant", "—")),
                "fdr.expected": str(fdr.get("expected_false_positives_at_5pct", "—")),
                "fdr.rejected": str(fdr.get("n_rejected", "—")),
                "ds.best": f"{ds.get('best', {}).get('ir', 0):+.4f}",
                "ds.bar": f"{ds.get('expected_max_ir_under_null', 0):+.4f}",
                "ds.p": f"{ds.get('deflated_probability', 0):.4f}",
            }
        )

    cap_path = results_dir / "capacity.json"
    if cap_path.is_file():
        cap = json.loads(cap_path.read_text(encoding="utf-8"))
        comfortable = cap.get("largest_comfortable_account_usd")
        values["cap.comfortable"] = f"${comfortable:,}" if comfortable else "—"
        values["cap.turnover"] = f"{cap.get('annual_turnover_x', 0):.0f}"

    bench_path = results_dir / "bench_full.json"
    if bench_path.is_file():
        bench = json.loads(bench_path.read_text(encoding="utf-8"))
        window = bench["windows"][-1]
        rows = window.get("zoo", {}).get("rows", [])
        t_values = [abs(r["t_stat"]) for r in rows]
        values["zoo.n"] = str(len(rows))
        values["zoo.t2"] = str(sum(1 for t in t_values if t > 2))
        values["zoo.t3"] = str(sum(1 for t in t_values if t > 3))

    return values


def substitute_values(html: str, values: dict[str, str]) -> str:
    def repl(match: re.Match[str]) -> str:
        return values.get(match.group(1), "—")

    return VAL_RE.sub(repl, html)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--template", type=Path, default=HERE / "page.template.html")
    ap.add_argument("--figures", type=Path, default=HERE / "figures")
    ap.add_argument("--results", type=Path, default=HERE.parent / "results")
    ap.add_argument("--out", type=Path, default=HERE / "page.html")
    args = ap.parse_args(argv)

    html = args.template.read_text(encoding="utf-8")
    html = substitute_values(html, load_values(args.results))
    html = inline_figures(html, args.figures)
    args.out.write_text(html, encoding="utf-8")
    size_kb = args.out.stat().st_size / 1024
    print(f"wrote {args.out} ({size_kb:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
