---
title: "Metrics and Experimentation Integrity for ML"
description: "Metrics and experimentation integrity for ML: model versus business metrics, data and concept drift, offline and online evaluation, and trustworthy tests."
pubDate: 2027-11-22
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "MLOps"
draft: false
tags: ["machine-learning", "data-quality", "data-analytics", "artificial-intelligence"]
image: "/images/featured/metrics-and-experimentation-for-ml.jpg"
imageAlt: "Metrics and Experimentation Integrity for ML"
---

Deploying a model is the start of the measurement problem, not the end of the modeling problem. This post covers how to tell whether a production model is still good, how drift invalidates the metrics used to judge it, and how to run experiments whose results deserve trust.

## What Does "The Model Is Still Good" Mean?

**Definition:** A deployed model is good when it still makes decisions that help the business, on data that still resembles what it was trained on, under conditions you are actually measuring. That is three separate claims — business value, data stability, and measurement integrity — and most production ML failures are one of the three quietly breaking while the other two look fine.

A model can be accurate and useless, useless and unmeasured, or measured badly and look fine. This post is about the discipline that keeps those three claims honest: which metrics to watch, how drift invalidates them, and how to run experiments whose results you can believe.

## Model Metrics vs Business Metrics

**Definition:** A model metric judges the model. A business metric judges the outcome. Accuracy, precision, recall, and RMSE are model metrics. Revenue, conversion, cost per case, and forecast error in units are business metrics.

The two can diverge. A demand forecast with a lower RMSE can still miss the demand peaks that cause stockouts — the error is smaller on average and larger exactly where it hurts. A fraud model with higher recall can flag so many legitimate transactions that the operations team stops trusting it. A churn model can be well calibrated and still change nothing, because nobody acts on its scores.

The working rule is to define the business metric first, then choose the model metric that predicts it. If the business decision is "how many units to stock," the metric that matters is forecast error in units at the store level, not a normalized error score. If the decision is "which transactions to review," the metric that matters is precision at the review volume the team can actually handle.

Report both, side by side, and say which one is the decision metric. The model metric is for the model team. The business metric is for everyone else. When they disagree, the business metric wins — and the disagreement itself is a finding worth investigating.

**Data engineering example:** A pipeline team ships a nightly scoring job whose output table feeds a planning dashboard. The model team reports that the model's RMSE improved after retraining. The planners report that stockouts got worse. Both are right: the RMSE improved on average across all products, but the forecast degraded on the high-volume products that drive stockouts, because those products were a small share of the training rows. The fix is to report the metric at the decision level — per store, per product group, weighted by volume — not as one global number.

## Data Drift vs Concept Drift

**Definition:** Data drift is a change in the input distribution. Concept drift is a change in the relationship between inputs and outputs. They need different detection and different fixes, and confusing them leads to the wrong fix.

Data drift is what you can see directly: the incoming feature values no longer look like the training data. A sensor is recalibrated, a customer segment grows, a new product line appears. Detection is a comparison between live data and a reference — usually the training set — using distribution tests such as the population stability index (PSI) or the Kolmogorov–Smirnov test, or simply tracking summary statistics: means, missing rates, value ranges. Tools such as Evidently AI produce drift reports that make this concrete.

Concept drift is invisible to input checks. The inputs look the same, but the same inputs now mean something different. A model trained before a pricing change keeps predicting with the old price sensitivity. A churn model trained during a promotion-heavy period stops working when promotions end. Data drift checks do not catch it — only performance checks do, once ground truth arrives. The defense is periodic backtesting and a retraining trigger tied to performance, not just to drift.

**The trade-off to say out loud:** "I monitor inputs for data drift and outcomes for concept drift, and I retrain on performance degradation, not on drift alone — because some drift is harmless, and some concept change shows no drift at all."

Seasonal drift is the special case worth naming. Demand around holidays, end-of-quarter behavior, or a promotion calendar shifts the data by design. A monitoring system that alerts on every seasonal swing will be ignored by the second month. Thresholds should account for expected seasonality — compare against the same period last year, not against last week — and the alert should fire on the unexpected, not the calendar.

## Experimentation Integrity

**Definition:** An experiment is trustworthy when the two groups being compared differ only by the change being tested. Everything else in this section is a way that claim breaks.

**Sample ratio mismatch (SRM).** The experiment was designed to split users 50/50, but the observed split is 54/46. That means assignment is broken — a bug, a caching layer that serves one variant more often, or a filtering step that drops users unevenly. The result is not trustworthy, because the two groups are no longer comparable. The check is simple and should run before any result is read: compare the observed split to the designed split, and stop the experiment if they differ beyond chance. SRM is the single most useful experiment-integrity check.

**A/A tests.** Run the experiment infrastructure with both variants identical. It should measure zero difference. If it shows a "significant" difference, the measurement is broken — assignment, logging, or metric computation — and no result from the platform can be trusted. An A/A test is the control that validates the experiment system itself. Run one before trusting a surprising result, and run one whenever you change the experiment infrastructure.

**Peeking.** Checking results daily and stopping at the first significant-looking result inflates false positives. The more times you look, the more likely a random fluctuation looks like a real effect. The discipline is to fix the sample size and the duration in advance, and to decide the decision rule before the experiment starts. Sequential testing methods exist for teams that need to look early, but the default answer is: decide the stopping rule first, then run.

**Telemetry dropout and leakage between variants.** Missing data concentrated in one variant biases the result — for example, if the treatment variant's logging fails for a subset of users. Users leaking between variants is the same class of problem: a shared account, a device seen in both groups, or a user who clears cookies and is re-randomized. Both break the "groups differ only by the treatment" claim. The checks are assignment balance, data completeness per variant, and a rule for how shared identities are handled.

**Guardrail metrics.** In any experiment, watch metrics that should not move. If a pricing experiment improves revenue but destroys customer satisfaction, it is not a win. Define guardrails before the experiment starts, agree in advance what would stop it, and report them alongside the headline metric.

## Offline vs Online Evaluation

**Definition:** Offline evaluation scores a model on held-out data. Online evaluation scores it on live traffic. Offline is necessary but not sufficient; online is the final judge.

A model that wins offline can lose online: the offline data does not match the live distribution, the model creates a feedback loop that changes the data it sees next, or the offline metric does not match the business goal.

The sound sequence is: offline for selection, online for confirmation, and never ship on offline metrics alone. Online evaluation takes several forms: an A/B test against the incumbent, interleaving (mixing results from two models in the same response), and a shadow run (the new model scores live traffic in parallel and its predictions are logged but not used). Shadow runs are the cheapest way to compare a model on real data before any user is affected.

## Model Health Measures

**Definition:** Model health measures are the operational metrics for a deployed model — the ones that fire first, before anyone notices the business metric moved.

Watch these: prediction volume and latency, error rates, the share of requests falling back to a default, feature-missing rates, and the distribution of predictions over time. A sudden shift in the prediction distribution — the model suddenly predicts one class far more often — is often the first visible sign of a data problem upstream.

Where ground truth arrives late or never, health measures are the answer, and you should say so explicitly rather than pretending you can measure accuracy in real time. The honest statement is: "I cannot measure accuracy yet, so I monitor proxies — drift, prediction distribution, and business indicators the model influences — and I backtest once ground truth arrives to check whether the proxies were telling the truth."

## The Metric Definition Problem

**Definition:** A metric is a definition, not a number. "Monthly active users" needs a qualifying action, a timezone, and rules for bots, shared accounts, and month boundaries. For models, the same applies: "model accuracy" needs a definition of the evaluation set, the time window, and the population.

The failure mode is familiar: two dashboards disagree because two analysts wrote their own SQL with slightly different definitions. The fix is a governed definition, stored in code, with the qualifying action, the time window, the timezone, the population, and the edge cases written down. A semantic or metrics layer enforces it — every report reads the same definition, changes go through review, and old versions are kept so historical reports remain reproducible.

When a key metric suddenly shifts, check the pipeline first (recent deploys, late files, schema changes, upstream incidents), then the data (one segment or everywhere, level shift or spike, one region or all?), then the definition (did anyone change the metric or the model?). Only after ruling those out is it a real business change. Announcing a business insight before checking the data is exactly the mistake to avoid.

## Common Mistakes

- **Reporting only the model metric.** A model can improve on accuracy and still fail the business. Report the business metric alongside it, and say which one is the decision metric.
- **Treating drift as one thing.** Data drift and concept drift need different detection and different fixes. Monitoring only inputs misses concept drift entirely.
- **Reading experiment results before checking assignment.** Sample ratio mismatch should be checked before any result is read. A result computed on broken assignment is not a result.
- **Peeking and stopping early.** Checking daily and stopping at the first significant-looking result inflates false positives. Fix the sample size and duration in advance.
- **Alerting on expected seasonality.** A monitoring system that fires on every holiday swing will be ignored. Compare against the same period last year and alert on the unexpected.
- **Claiming to measure accuracy when ground truth has not arrived.** If labels come weeks late, say so, and name the proxies you monitor instead.

## Related Reading

- [machine learning fundamentals](/blog/machine-learning/) — the concepts that model metrics are meant to judge.
- [data observability in the modern stack](/blog/data-observability-modern-data-tech-stack/) — monitoring the data a model depends on.
- [data quality](/blog/data-quality/) — the input discipline behind trustworthy metrics.
- [improving data quality](/blog/improving-data-quality/) — practical ways to raise trust in production data.
- [data analysis](/blog/data-analysis/) — turning measurements into decisions.
- [artificial intelligence fundamentals](/blog/artificial-intelligence/) — where ML measurement sits in the wider field.

## Key Takeaways

- A model metric judges the model; a business metric judges the outcome. Define the business metric first, report both, and let the business metric win when they disagree.
- Data drift is a change in inputs and is detected by comparing distributions. Concept drift is a change in the input-output relationship and is only caught by performance checks once ground truth arrives.
- Sample ratio mismatch is the first check in any experiment: if the observed split does not match the designed split, assignment is broken and the result is untrustworthy.
- An A/A test validates the experiment system itself — both variants identical should measure zero difference.
- Fix sample size and duration before the experiment starts; peeking and stopping early inflates false positives.
- A metric is a definition, not a number. One governed definition, stored in code, is what keeps two teams from disagreeing.
- When a metric suddenly shifts, check the pipeline, then the data, then the definition — before announcing a business insight.

## Resources

- Google Rules of Machine Learning — https://developers.google.com/machine-learning/guides/rules-of-ml
- Experimentation Platform, Ron Kohavi — https://exp-platform.com/
- Great Expectations documentation — https://docs.greatexpectations.io/
- scikit-learn model evaluation — https://scikit-learn.org/stable/modules/model_evaluation.html
- Evidently AI documentation — https://docs.evidentlyai.com/
