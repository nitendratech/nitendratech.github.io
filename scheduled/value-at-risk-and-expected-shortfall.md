---
title: "Value at Risk and Expected Shortfall"
description: "Value at Risk and Expected Shortfall: historical, parametric, and Monte Carlo methods, why VaR misleads alone, backtesting, and the engineering angle."
pubDate: 2028-05-24
author: "nitendratech"
category: "Data Engineering"
subcategory: "Risk Modeling"
draft: false
tags: ["data-engineering", "data-analytics", "distributed-systems", "apache-spark"]
image: "/images/featured/value-at-risk-and-expected-shortfall.jpg"
imageAlt: "Value at Risk and Expected Shortfall"
---

A bank's trading desk can lose money in a single day. Value at Risk, or VaR, answers a narrow question: how bad could that day plausibly be? It is the most widely used market risk measure in banking, and also one of the most misunderstood. It says nothing about how bad things get once the bad day arrives. That gap is why regulators now pair VaR with Expected Shortfall. This post explains both measures, the three standard ways to compute VaR, and the data engineering work behind them.

## What Is Value at Risk?

Value at Risk is a loss threshold for a portfolio over a given horizon at a given confidence level. A one-day 99 percent VaR of $10 million means that on 99 days out of 100, the portfolio should lose no more than $10 million. On the remaining day, losses can exceed that figure by any amount. The definition has three parameters: the horizon, the confidence level, and the portfolio. Banks commonly use a one-day horizon for internal monitoring and a ten-day horizon for regulatory capital. The confidence level is usually 99 percent. VaR is expressed in currency, which makes it easy to compare across desks and to aggregate into a single firm-wide number. That simplicity is its main strength, and the source of most of its misuse.

## Three Ways to Compute VaR

### Historical Simulation

Historical simulation replays the past. The bank takes the portfolio's current positions and applies the actual market moves from a historical window, typically the last one to two years, to produce a distribution of hypothetical profits and losses. The 99 percent VaR is the loss at the first percentile of that distribution. The method makes no assumption about the shape of returns, and it captures real market behavior, including fat tails and correlations between instruments. Its weakness is the window itself. A calm two years produces a small VaR, and a crisis that happened three years ago drops out of the calculation entirely. The data engineering requirement is a clean, versioned history of market data: prices, rates, and volatilities that can be replayed exactly.

### Parametric VaR

Parametric VaR, also called variance-covariance VaR, assumes returns follow a known distribution, usually normal. The calculation needs only the portfolio's volatility and the confidence level's multiplier. For a 99 percent one-day VaR under a normal distribution, the loss is roughly 2.33 times the daily standard deviation of the portfolio's value. The method is fast and needs little data, which is why it is still used for quick estimates. Its weakness is the normality assumption. Real market returns have fatter tails than a normal distribution, so parametric VaR systematically understates the risk of large moves. It also handles options and other nonlinear instruments poorly, because their payoffs do not scale linearly with market moves.

### Monte Carlo Simulation

Monte Carlo simulation generates thousands of possible market scenarios from a statistical model of risk factors, then reprices the portfolio under each scenario. The VaR is read from the resulting profit and loss distribution, just as in historical simulation. Monte Carlo handles nonlinear instruments well, because every scenario is fully repriced, and it can model any distribution the risk team chooses. Its cost is computation. A large portfolio with thousands of positions and tens of thousands of scenarios requires serious distributed computing, which is where data engineering becomes central. Every scenario must be reproducible, which means recording the random seeds, the model parameters, and the market data snapshot used for the run.

| Method | Strength | Weakness | Data demand |
| --- | --- | --- | --- |
| Historical simulation | No distribution assumption | Blind to events outside the window | Long, clean market history |
| Parametric | Fast and simple | Understates tail risk | Volatility estimates only |
| Monte Carlo | Handles nonlinear payoffs | Computationally expensive | Scenario sets, seeds, snapshots |

## Expected Shortfall

Expected Shortfall, also called conditional VaR, is the average loss on the days when losses exceed the VaR threshold. If the 99 percent VaR is $10 million, the Expected Shortfall is the average loss across the worst 1 percent of days. It answers the question VaR leaves open: when things go wrong, how wrong do they go? Expected Shortfall has a property VaR lacks. It is subadditive, meaning the risk of a combined portfolio never exceeds the sum of its parts, which makes it a coherent risk measure. That property is why the Basel Committee's market risk framework, known as the Fundamental Review of the Trading Book, moved from 99 percent VaR to 97.5 percent Expected Shortfall for regulatory capital. Expected Shortfall is harder to estimate than VaR, because it depends on the thin tail of the distribution, where data is scarce. That estimation error is its main limitation, and it is why backtesting focuses on VaR even when capital is set by Expected Shortfall.

## Why VaR Alone Misleads

VaR has four well-known failure modes. First, it ignores the shape of the tail. Two portfolios can have the same VaR while one loses twice as much on its worst day. Second, it is not subadditive. Merging two desks can produce a combined VaR larger than the sum of the parts, which discourages diversification. Third, it is procyclical. VaR falls during calm markets, which encourages larger positions, and spikes during stress, which forces selling at the worst moment. Fourth, it creates gaming incentives. A desk can construct positions that stay inside the VaR limit while carrying large tail risk, for example by selling deep out-of-the-money options. None of this makes VaR useless. It makes VaR incomplete. A risk report that shows VaR without Expected Shortfall, stress results, and position limits is an incomplete picture.

## The Data Engineering Angle

Market risk is a data engineering problem as much as a modeling problem. A Monte Carlo run for a large trading book can involve millions of scenarios, each repricing thousands of positions. The standard pattern is to distribute the work across a Spark cluster: scenarios are partitioned across executors, each executor prices its share of the portfolio, and the results are aggregated into a profit and loss distribution. A sketch of the pattern looks like this:

```python
scenarios = spark.sparkContext.parallelize(range(100000), 1000)
pnl = scenarios.map(lambda seed: price_portfolio(seed, positions, market_data))
losses = pnl.collect()
var_99 = np.percentile(losses, 1)
expected_shortfall = losses[losses <= var_99].mean()
```

Beyond raw compute, three engineering practices matter. The first is intraday aggregation. Positions change through the day, and risk must be recomputed on fresh snapshots, not on yesterday's close. The second is market data integrity. Missing or stale prices corrupt every downstream number, so feeds need validation, gap detection, and fallback sources. The third is determinism. The same inputs must produce the same risk numbers, which means versioning the positions, the market data snapshot, the pricing functions, and the random seeds. A risk number that cannot be reproduced cannot be defended to a validator or an examiner.

## Backtesting VaR

A VaR model must be tested against reality. Backtesting counts how often actual losses exceeded the VaR forecast over a window, typically 250 trading days. For a 99 percent VaR, two or three exceptions are expected. The Basel traffic-light framework turns the count into a capital multiplier: up to four exceptions is green, five to nine is yellow with a rising multiplier, and ten or more is red, which can force the bank back to a simpler standardized approach. Backtesting catches models that understate risk, but it has limits. It tests VaR, not Expected Shortfall, because tail averages are hard to verify with a single observation per day. It also tests the model on the recent past, which may not resemble the next crisis. Backtesting is a necessary check, not a guarantee.

## Best Practices

- Report VaR and Expected Shortfall together, never VaR alone.
- Version every input to a risk run: positions, market data, pricing code, and random seeds.
- Validate market data feeds before they reach the risk engine, with gap detection and stale-price checks.
- Backtest continuously, and investigate exception clusters rather than single breaches.
- Stress test beyond the VaR horizon, because the worst losses arrive in scenarios the distribution never contained.

## Related Reading

- [Apache Spark](/blog/apache-spark/) — the engine behind large scenario runs.
- [data analysis](/blog/data-analysis/) — the statistical work risk measures rest on.
- [big data](/blog/big-data/) — scenario data at portfolio scale.
- [data quality](/blog/data-quality/) — inputs that make risk numbers credible.
- [machine learning](/blog/machine-learning/) — adjacent modeling discipline.
- [data pipelines](/blog/data-pipeline/) — reproducible runs on a schedule.

## Key Takeaways

- VaR is the maximum expected loss over a horizon at a confidence level, and it says nothing about losses beyond that threshold.
- Historical simulation, parametric VaR, and Monte Carlo simulation trade accuracy, speed, and compute cost against each other.
- Expected Shortfall averages the losses beyond VaR, is subadditive, and is the basis for regulatory capital under the Fundamental Review of the Trading Book.
- VaR alone misleads through tail blindness, non-subadditivity, procyclicality, and gaming incentives.
- Market risk runs are distributed computing problems: scenario partitioning, intraday aggregation, and full reproducibility are the engineering requirements.
- Backtesting with the Basel traffic-light framework is the standard check, but it validates VaR, not Expected Shortfall.

## Resources

- Basel Committee, Minimum Capital Requirements for Market Risk — https://www.bis.org/bcbs/publ/d457.pdf
- Basel Committee on Banking Supervision — https://www.bis.org/bcbs/
- Basel III — https://www.bis.org/bcbs/basel3.htm
- Apache Spark Documentation — https://spark.apache.org/docs/latest/
