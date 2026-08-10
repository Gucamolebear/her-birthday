# Overnight/Intraday Conflict: a US equity factor that does not work

**A negative result, documented.** Built on [HKUDS/Vibe-Trading](https://github.com/HKUDS/Vibe-Trading), tested on 6,781 US stocks.

---

## Summary

I built a new US equity factor, tested it properly, and it failed. This report
says so with the numbers, because a strategy that gets published only when the
backtest looks good is how people lose money.

The more interesting finding is the control condition: **all 438 alphas from
Vibe-Trading's zoo that ran on this data failed too**, by the repo's own
scoring criteria. Not "underperformed" — failed to show statistically
distinguishable predictive power on a 1,500-name liquid US universe.

| Question | Answer |
|---|---|
| Does OIC predict returns? | No. 120 tests, 4 nominally significant, ~6 expected by chance. |
| Does it survive multiple-testing correction? | No. Deflated Sharpe P = 0.507 — a coin flip. |
| Does it beat buy-and-hold? | No. +14.1% vs +15.2%, Sharpe 1.58 vs 1.88, drawdown −5.0% vs −3.5%. |
| Is it novel? | Partly — 0.75 correlated with plain momentum. |
| Do the famous 461 alphas work here? | No. 0 of 438 reach \|t\| > 3. |
| How much capital could it hold? | ~$10M — capacity was never the binding constraint. |

---

## 1. Where this came from

An Instagram reel by `@zachdoesai_` demoing an AI trading agent. The repo in
the screen recording is **HKUDS/Vibe-Trading** (MIT, 30k stars, PyPI
`vibe-trading-ai`), identified from the README frames visible in the video: the
`pip install vibe-trading-ai` quick-start, the four-panel feature grid, and the
"461 alphas — Kakushadze 101 + GTJA 191 + academic + PIT-safe fundamental"
alpha zoo.

The reel's own best advice is the caption at 0:44 — *"Check the math so you do
NOT fool yourself."* This report is an attempt to take that seriously.

## 2. Data, and a constraint worth stating

Every live market-data provider is blocked by this environment's egress policy.
Yahoo, Nasdaq, SEC, FRED, Polygon, Alpaca, Tiingo, IEX, Binance, OKX — 40+
hosts probed, all refused at the gateway. Only GitHub and PyPI are reachable.

So the corpus is a GitHub-hosted mirror of US daily bars: **7,195 tickers**
(NYSE / NASDAQ / NYSE MKT), split- and dividend-adjusted OHLCV, from each
listing's IPO through **10 November 2017**.

| | |
|---|---|
| Tickers parsed into the panel | **6,781** (414 dropped for insufficient history) |
| Trading days | **1,747** (2011-01-03 → 2017-11-10) |
| Universe per window (IC bench) | **1,500** by median dollar volume |
| Universe per window (backtest) | **1,000** |
| Screen | close ≥ $5, median dollar volume ≥ $1M over prior 60 days, ≥ 250 bars of history |

The screen is point-in-time: it reads bars strictly *before* the date it applies
to. Four non-overlapping 12-month windows were tested — 2013-14, 2014-15,
2015-16, and **2016-11-11 → 2017-11-10 as the primary out-of-sample window**.

**This corpus ends in 2017.** It cannot speak to 2025-2026.

## 3. The idea

A daily bar is two different regimes glued together:

- `gap = open_t / close_{t-1} − 1` — the move made while the market was **shut**. News, earnings, overseas flow. Nobody can trade against it.
- `day = close_t / open_t − 1` — the move made while it was **open**. Reaction, liquidity provision, two-sided argument.

Close-to-close factors add these and throw the distinction away. The hypothesis
was that the distinction *is* the signal:

> **Agreement** (gap up, then climbs all session) → a full day of two-sided
> trading ratified the overnight information → the move persists.
>
> **Conflict** (gap up, then bleeds all session) → the gap was an overreaction
> that liquidity providers spent the day fading → it gives itself back.

So score only the confirmed portion of recent movement, signed by the gap that
started it:

```
S_t   = sign(gap_t) · √|gap_t · day_t|   when gap_t · day_t > 0, else 0
raw   = decay_linear(S, 10) / ts_std(returns, 20)
OIC   = rank(raw) − 0.5
```

Four variants were written (core, volume-weighted, material-gap-only, and an
undirected fade-rate quality score) plus **two pre-registered controls** —
vol-normalised 10-day momentum and 5-day reversal — declared before results
were seen, so the "is this just momentum?" question could not be answered
after the fact.

## 4. Novelty: real, but not where it mattered

Average daily cross-sectional correlation, stable across all four windows:

| Pair | Correlation |
|---|---|
| OIC #1 ~ **momentum control** | **0.73 – 0.76** |
| OIC #1 ~ reversal control | −0.25 – −0.28 |
| OIC #1 ~ OIC #2 (volume-weighted) | 0.93 – 0.95 |
| OIC #1 ~ OIC #3 (material-gap) | 0.73 – 0.76 |
| OIC #1 ~ OIC #4 (fade rate) | ≈ 0.00 |

OIC is about three-quarters plain momentum. The confirmation filter genuinely
adds a quarter of independent variation — the construction does something new.
It just does not add anything *useful*: the filtered version does not
out-predict the unfiltered control.

The fade-rate variant is close to orthogonal to everything, which makes it the
most genuinely novel object here. It also has no predictive power.

## 5. Results

### 5.1 Information coefficient

Mean IC against next-day returns, by window (1,500 names):

| Factor | 2013-14 | 2014-15 | 2015-16 | **2016-17 (OOS)** |
|---|---|---|---|---|
| **oic_001** | +0.0043 | +0.0096 | +0.0031 | **−0.0068** |
| oic_002 | +0.0037 | +0.0089 | +0.0022 | −0.0065 |
| oic_003 | +0.0049 | +0.0062 | −0.0047 | −0.0049 |
| oic_004 | −0.0027 | −0.0012 | +0.0049 | −0.0010 |
| *ctl_001 (momentum)* | +0.0032 | +0.0063 | +0.0012 | −0.0080 |
| *ctl_002 (reversal)* | +0.0123 | +0.0034 | −0.0009 | +0.0011 |

The sign flips. In the one window that was never used for any design decision,
every OIC variant is negative. Vibe-Trading's own threshold for a live factor
is `IC > 0.02, positive ratio ≥ 0.55, |t| > 2` — **nothing here is close**.

### 5.2 Horizon check

OIC #1 declares `decay_horizon: 10`, so judging it on 1-day IC understates it
mechanically. All five horizons (1, 3, 5, 10, 21) were fixed by that declared
horizon before results were seen, and all are reported. t-statistics are
Newey-West corrected, because overlapping forward windows inflate the naive
version by roughly √h.

Longer horizons do not rescue it. In the out-of-sample window OIC #1 is
negative at every horizon: −0.0068, −0.0143, −0.0148, −0.0027, −0.0167.

![IC by horizon](figures/horizon_ic.svg)

### 5.3 The zoo, on the same data

The decisive context. Every alpha in Vibe-Trading's zoo, run on the identical
1,500-name panel and identical window:

| | |
|---|---|
| Alphas scored | **438** (24 skipped for missing sector/fundamental inputs) |
| Categorised **alive** by upstream's own rule | **0** |
| \|t\| > 2 | 25 of 438 — chance alone predicts ~22 |
| \|t\| > 3 | **0** |
| OIC #1's rank by \|t\| | **#99 of 439** |

![Zoo t-statistics](figures/zoo_tstats.svg)

This is what makes the null credible rather than a sign of a broken pipeline.
The t-statistic distribution is almost exactly what pure noise produces, and
the machinery that generated it is upstream's own IC code. My factor is dead;
so is Kakushadze's, so is GTJA's, on this universe and window.

### 5.4 Portfolio backtest

Top decile, equal weight, weekly rebalance, 95% gross exposure, executed
through Vibe-Trading's `GlobalEquityEngine` (US: zero commission, 5 bp
slippage). The benchmark is an equal-weight buy-and-hold of the same universe
carrying the same gross exposure, run through the same engine — so the
comparison is not quietly a leverage comparison.

Primary out-of-sample window (Nov 2016 – Nov 2017), 500-name universe:

| Strategy | Return | Sharpe | Max drawdown |
|---|---|---|---|
| OIC #1, top decile | +14.1% | 1.58 | −5.0% |
| *Control: momentum, top decile* | *+13.7%* | *1.68* | *−5.4%* |
| **Buy & hold, equal weight** | **+15.2%** | **1.88** | **−3.5%** |

It loses to doing nothing on every axis, while trading ~75% of the book every
week. That is the IC result showing up in dollars. OIC edges the momentum
control on raw return and loses to it on Sharpe — the confirmation filter
buys nothing.

Two independent cross-checks give the same ordering, so the result is not an
artefact of universe size:

| Cross-check | OIC #1 | Control | Benchmark |
|---|---|---|---|
| Primary window, 300 names | +11.6% (Sh 1.31) | — | **+16.8% (Sh 2.20)** |
| 2013-14 window, 1,000 names | +4.3% (Sh 0.43) | +5.0% (Sh 0.50) | — |
| 2013-14 window, 500 names | +5.4% (Sh 0.51) | +4.9% (Sh 0.50) | — |

![Equity curves](figures/equity.svg)

## 6. Checking the math

Three upstream diagnostics from `src.quantlib.multipletesting`:

**Search size.** 6 factors × 4 windows × 5 horizons = **120 tests**.

**False discovery rate.** 4 tests were nominally significant at p < 0.05.
Chance alone predicts ~6. **Zero survive Benjamini-Hochberg.** We found fewer
"significant" results than random noise would have produced.

**Deflated Sharpe.** The best information ratio in the whole OIC family is
**+0.2816**. The expected maximum under a null where nothing works is
**+0.2804**. The best result of the entire search beat pure noise by 0.0012.

> **Deflated probability = 0.5074. Survives = False.**

A coin flip. This is the single number that settles it.

**CSCV.** Combinatorially-symmetric cross-validation splits the sample every
way possible, picks the in-sample winner, and checks where it lands
out-of-sample. Probability of backtest overfitting: **0.971**. Read this one
with a caveat — it ran over only three equity curves (OIC, control, benchmark),
and CSCV is a weak test at that width. It is corroborating evidence, not the
load-bearing statistic. The deflated Sharpe is.

## 7. Capacity — the $10k/month question

Capacity asks whether your own orders move the price against you, modelled with
the square-root law `impact = σ_daily · √participation`:

| Account | 95th pct ADV participation | Trades over 1% ADV | Modelled impact / yr |
|---|---|---|---|
| $10,000 | 0.000% | 0.0% | 13 bp |
| $100,000 | 0.003% | 0.0% | 42 bp |
| $1,000,000 | 0.035% | 0.0% | 131 bp |
| **$10,000,000** | **0.35%** | **0.1%** | **415 bp** |
| $100,000,000 | 3.5% | 52.9% | 1,313 bp |
| $1,000,000,000 | 34.8% | 97.2% | 4,152 bp |

![Capacity](figures/capacity.svg)

**Largest comfortable account: ~$10 million.** Contributing $10k/month, you
would need roughly 40 years of contributions before capacity became your
problem — and that is before any growth. On a 1,000-name liquid US universe,
capacity was never the binding constraint. **The missing edge is.**

One number does deserve attention independently: **annual turnover is 75×**.
The strategy replaces about three-quarters of its holdings every week. Even
with a real edge, that churn rate demands enormous gross alpha just to break
even on costs.

## 8. What I take from this

1. **The idea was reasonable and it still failed.** The economic story is
   sound, the construction does capture something distinct from momentum, and
   none of that produced predictive power. Plausible mechanism is not evidence.

2. **The 461-alpha zoo did not work here either.** Published formulaic alphas
   are largely fitted to their original market and era — Kakushadze's to US
   equities circa 2015, GTJA's to China A-shares. Downloading a factor library
   is not downloading an edge.

3. **Multiple-testing correction is the whole game.** The best of 120 tests
   looked mildly encouraging in isolation. Priced against the search that found
   it, it was exactly noise. Without that correction I would have had a
   plausible-looking story and a chart pointing up and to the right.

4. **For the original question about deploying capital:** this strategy should
   not receive any. It underperforms buy-and-hold in the one window that was
   never touched by a design decision, and the statistics say the apparent
   signal in the other windows is indistinguishable from chance.

## 9. Limitations

- **Survivorship bias.** The corpus contains companies still listed in November
  2017. Firms that delisted earlier are absent, which biases returns *upward* —
  and the strategy still lost. It makes the negative result stronger, not weaker.
- **The window ends in 2017.** Nothing here speaks to 2025-2026. A different
  market regime could produce a different answer, and this study cannot say.
- **The impact model is a model.** The square-root law is standard and the
  *scaling* with account size is robust; the absolute basis points are an
  order-of-magnitude estimate, not a measurement.
- **Daily bars only.** An overnight/intraday hypothesis would be far better
  tested with intraday data. The gap and session legs here are reconstructed
  from four prices a day.
- **One decile scheme, one rebalance frequency.** Deliberately not swept —
  sweeping them is how 120 tests becomes 12,000 and the deflation bar rises out
  of reach.

## 10. Reproducing this

```bash
git clone --depth 1 https://github.com/HKUDS/Vibe-Trading.git
export VIBE_TRADING_HOME=$PWD/Vibe-Trading
git clone --depth 1 https://github.com/peter001zhang/q_trading.git   # the corpus

python research/pipeline/build_panel.py --stocks-dir q_trading/Stocks --out /tmp/panel
python research/factors/run_bench.py    --panel /tmp/panel --out research/results/bench_full.json --zoo-on last
python research/factors/horizon_ic.py   --panel /tmp/panel --out research/results/horizon_ic.json
python research/portfolio/run_backtest.py --panel /tmp/panel --run-root /tmp/runs --out research/results/backtest.json
python research/validation/stats.py     --horizon-json research/results/horizon_ic.json --run-root /tmp/runs --out research/results/stats.json
python research/validation/capacity.py  --panel /tmp/panel --out research/results/capacity.json
python research/report/make_charts.py   --bench-json research/results/bench_full.json \
    --horizon-json research/results/horizon_ic.json --capacity-json research/results/capacity.json \
    --run-root /tmp/runs --out-dir research/report/figures
```

Raw outputs are in [`research/results/`](../results/).

---

*This is a research study, not investment advice. It reports a strategy that
failed; do not trade it.*
