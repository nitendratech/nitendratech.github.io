---
title: "Data SLAs and SLOs Interview Questions and Answers"
description: "Data SLA and SLO interview questions on SLIs, freshness and completeness targets, error budgets, correctness measurement, and responding to missed targets."
pubDate: 2028-08-02
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["interview-questions", "data-quality", "data-pipeline", "data-engineering"]
image: "/images/featured/data-slas-and-slos-interview-questions.jpg"
imageAlt: "Data SLAs and SLOs Interview Questions and Answers"
---

Data SLA questions test reliability thinking applied to datasets: what you promise consumers, what you measure, and what happens when targets are missed.

### 1. What is the difference between an SLA, an SLO, and an SLI for a data pipeline?

**Agreement, target, measurement.** An SLA is the commitment to consumers, such as data fresh by a stated time. An SLO is the internal target, usually stricter. An SLI is the measured indicator, such as percentage of days fresh on time. The trap is quoting targets with no measurement behind them.

### 2. What dimensions should a data SLA cover, and why is uptime not enough?

**Freshness, completeness, correctness.** A pipeline can be available and punctual while delivering incomplete or wrong data. Cover freshness, completeness, correctness, and schema stability. The failure mode is a green availability dashboard beside consumers who no longer trust the numbers.

### 3. How would you set SLA targets with stakeholders?

**Start from consumer decisions.** Ask what decision the data drives, when it is needed, and what error costs, then set targets the platform can measurably meet. Document owners and escalation paths. The trap is accepting aspirational targets with no staffing or architecture to support them.

### 4. What is an error budget, and how does it work for data pipelines?

**Budgets balance speed and reliability.** An error budget is the allowed amount of missed target over a period. While budget remains, teams ship changes; when it is exhausted, reliability work takes priority. The failure mode is budgets that are tracked but never change any decision.

### 5. What do you do when a data SLA is missed?

**Communicate, contain, then fix.** Notify consumers with impact and expected recovery, prevent wrong data from driving decisions, restore service, and record root cause with preventive actions. Silence destroys more trust than the miss. The trap is fixing quietly while consumers act on stale or wrong data.

### 6. How do you measure correctness in a data SLA?

**Reconciliation and quality indicators.** Measure reconciliation pass rates against sources, quality rule failures, and definition-change incidents as correctness SLIs. Sample-based audits validate the indicators themselves. The failure mode is measuring only pipeline success and calling it correctness.

### 7. How do you measure freshness meaningfully?

**Measure data age at consumption.** Freshness is the age of the newest data available to consumers, measured from event or source time, not job completion time. Report percentiles and worst case. The trap is a job finishing on schedule while processing yesterday's extract.

### 8. How do completeness SLIs work?

**Compare received against expected.** Completeness compares records received with source counts, expected partitions, or historical patterns, per source and period. Missing partitions should alert before consumers notice. The failure mode is completeness measured only in aggregate while one critical source is absent.

### 9. How do you prioritise when several SLAs compete for capacity?

**Tier by business criticality.** Classify datasets by decision impact, protect critical tiers with reserved capacity and stricter targets, and let lower tiers absorb delay. Publish the tiers so trade-offs are explicit. The trap is first-come-first-served scheduling where a minor report delays regulatory data.

### 10. How do schema changes interact with data SLAs?

**Breaking changes breach trust.** Schema stability belongs in the SLA: additive changes with notice, breaking changes versioned with migration windows. Contract tests enforce this in delivery pipelines. The failure mode is a renamed column breaking every consumer while freshness targets stay green.

### 11. How do you report SLA performance to leadership?

**Report outcomes and budget consumption.** Show target attainment by critical dataset, error budget remaining, major incidents, and corrective actions. Avoid vanity metrics such as jobs run. The trap is reporting averages that hide repeated misses on the one dataset leadership cares about.

### 12. What is the difference between pipeline reliability and data reliability?

**Jobs succeed, data can fail.** Pipeline reliability measures execution success and duration. Data reliability measures whether output is fresh, complete, and correct. Consumers experience the second. The failure mode is optimising job success rates while silent data defects accumulate downstream.

### 13. How do you set SLOs for a new dataset with no history?

**Baseline first, then commit.** Measure current freshness, completeness, and correctness for several cycles, set provisional targets with consumers, and tighten as the platform improves. Review after major changes. The trap is copying another dataset's targets without its source behaviour or criticality.

### 14. How do SLAs differ for batch and streaming data?

**Batch time, streaming lag.** Batch SLAs commit to delivery by a time with completeness. Streaming SLAs commit to end-to-end lag percentiles and late-data handling. Both need correctness measures. The failure mode is streaming lag measured at ingestion while consumers see much older data.

## How to Use These Questions

Read each answer, then restate it without looking, using a system or sample scenario you know well. Strong interview answers name the trade-off, the measurement you would check, and the failure mode you would guard against, in that order. If an answer cannot be explained with a concrete example and a measurable check, it is not yet ready for a senior interview loop, however correct the definition sounds.

## Related Reading

- [Data Quality](/blog/data-quality/) — Dimensions an SLA must cover.
- [Data Observability in the Modern Stack](/blog/data-observability-modern-data-tech-stack/) — Measuring SLIs continuously.
- [Data Pipeline](/blog/data-pipeline/) — Pipelines held to reliability targets.
- [Production Support Models](/blog/production-support-models/) — Responding when targets are missed.
- [Improving Data Quality](/blog/improving-data-quality/) — Raising correctness over time.
- [Data Platform](/blog/data-platform/) — Platform-level reliability commitments.

## Key Takeaways

- SLA is the promise, SLO is the internal target, SLI is the measurement.
- A data SLA covers freshness, completeness, and correctness — uptime alone is not enough.
- Targets are set from the consumer's deadline backwards, and must be honest about actual reliability.
- Error budgets are tracked per dimension and decide when reliability work takes priority over features.
- A missed SLA gets a fast notification first and a systemic fix second.

## Resources

- Google Site Reliability Engineering — https://sre.google/sre-book/table-of-contents/
- Google SRE Workbook — https://sre.google/workbook/table-of-contents/
- dbt Data Tests — https://docs.getdbt.com/docs/build/data-tests
