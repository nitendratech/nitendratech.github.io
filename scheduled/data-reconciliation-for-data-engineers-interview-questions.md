---
title: "Data Reconciliation Interview Questions and Answers"
description: "Data reconciliation interview questions on count and sum checks, aggregate versus row-level matching, streaming reconciliation, and handling mismatches."
pubDate: 2028-07-26
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["interview-questions", "data-quality", "data-engineering", "etl"]
image: "/images/featured/data-reconciliation-for-data-engineers-interview-questions.jpg"
imageAlt: "Data Reconciliation Interview Questions and Answers"
---

Reconciliation questions test whether you can prove data survived a move or transformation intact. These answers cover where to check, how deeply to check, and what to do when numbers disagree.

### 1. What is data reconciliation, and why do pipelines need it?

**Prove copies agree.** Reconciliation compares counts, sums, and keys between source and target to prove data arrived complete and uncorrupted. Pipelines fail silently through truncated files, dropped rows, and duplicate loads. The trap is trusting green job status as evidence that data is correct.

### 2. When do you use aggregate reconciliation, and when row-level?

**Aggregates screen, rows diagnose.** Aggregate checks on counts and sums are cheap and catch most breaks. Row-level matching on keys and hashes pinpoints which records differ, at higher cost. Use aggregates continuously and row-level for investigation or high-value data. The failure mode is aggregates that match while offsetting errors hide inside.

### 3. How do you reconcile a source system with a lakehouse?

**Reconcile at defined boundaries.** Compare source extracts with landed raw data, then curated tables, using business keys, record counts, and control totals per batch or partition. Record results with timestamps and batch identifiers. The trap is reconciling after transformations that legitimately filter records, without accounting for the filters.

### 4. The counts do not match. What do you do?

**Isolate before you fix.** Determine whether the gap is missing, duplicated, or transformed records by comparing keys and partitions, check timing and late arrivals, and inspect the specific batch. Quarantine downstream publication if consumers would act on wrong data. The failure mode is rerunning blindly and duplicating the records that did arrive.

### 5. How do you reconcile streaming data, where records arrive late?

**Reconcile over settling windows.** Compare source and target over windows that allow for late arrival, track event-time completeness, and re-reconcile after the lateness horizon passes. Watermarks define when a window is final. The trap is declaring a mismatch during the normal late-arrival period and chasing false alarms.

### 6. How do you decide tolerance thresholds for a reconciliation check?

**Tolerances follow business impact.** Financial control totals may require exact agreement, while clickstream counts may tolerate small loss. Set thresholds with data owners, alert on trend as well as breach, and document the rationale. The failure mode is tolerances widened quietly until the check can never fail.

### 7. What control totals and checksums are useful?

**Counts, sums, and hashes together.** Record counts catch loss, sums of amounts catch value corruption, and hash totals over key fields catch substitution. Each catches failures the others miss. The trap is reconciling only counts while amounts or statuses are silently wrong.

### 8. Where in a pipeline should reconciliation run?

**At every trust boundary.** Check ingestion against source, transformation output against input with filter accounting, and serving tables against curated data. Earlier checks localise failures faster. The failure mode is one end-to-end check that says something broke but not where.

### 9. How do you reconcile slowly changing or updated records?

**Compare current state and history.** Reconcile current-state tables on keys and attributes, and history tables on effective-date ranges and record counts per key. Updates and deletes must be represented consistently. The trap is matching row counts while historical versions have been overwritten.

### 10. How do you handle duplicates found by reconciliation?

**Deduplicate by business key rules.** Identify whether duplicates share a business key, determine the surviving record by source precedence and timestamp rules, and fix the ingestion path that allowed them. The failure mode is deleting duplicates in the target while the source process keeps producing them.

### 11. How do you automate reconciliation at scale?

**Metadata-driven checks with history.** Define checks declaratively per dataset, run them on schedule, store results as time series, and alert owners with drill-down keys. Trend breaks matter as much as single failures. The trap is checks that exist but whose alerts nobody owns.

### 12. How does reconciliation differ from data quality testing?

**Reconciliation compares copies.** Quality tests validate data against rules such as null rates and value ranges. Reconciliation validates one copy against another authoritative copy. Both are needed because data can pass rules and still be incomplete. The failure mode is treating schema tests as proof of completeness.

### 13. How do you reconcile data after a backfill or migration?

**Prove equivalence before cutover.** Compare old and new systems over the same period with counts, sums, key overlap, and sampled row-level hashes, accounting for known definition changes. Keep the old system readable until sign-off. The trap is cutting over on spot checks and discovering gaps after decommissioning.

### 14. What evidence should reconciliation produce for auditors?

**Retained, timestamped control results.** Auditors need check definitions, run history, thresholds, exceptions, and evidence that exceptions were investigated and resolved. Results must be reproducible from retained inputs. The failure mode is reconciliation performed in ad hoc queries with no retained record.

## How to Use These Questions

Read each answer, then restate it without looking, using a system or sample scenario you know well. Strong interview answers name the trade-off, the measurement you would check, and the failure mode you would guard against, in that order. If an answer cannot be explained with a concrete example and a measurable check, it is not yet ready for a senior interview loop, however correct the definition sounds.

## Related Reading

- [Data Quality](/blog/data-quality/) — Reconciliation as a quality control.
- [Improving Data Quality](/blog/improving-data-quality/) — Fixing mismatches at the source.
- [ETL Testing](/blog/etl-testing/) — Testing loads against source truth.
- [Data Pipeline](/blog/data-pipeline/) — Boundaries where reconciliation belongs.
- [What Is Great Expectations?](/blog/what-is-great-expectations/) — Automated validation frameworks.
- [Data Observability in the Modern Stack](/blog/data-observability-modern-data-tech-stack/) — Detecting silent data failures.

## Key Takeaways

- Aggregate checks run everywhere, every day; row-level checks run where being wrong is expensive.
- A mismatch is investigated from the numbers — which check, by how much, which partitions, since when.
- Tolerance is decided in advance and documented, never widened to hide a failure.
- Reconciliation as a gate stops bad data from reaching reports; reconciliation as a report only finds out afterward.

## Resources

- Great Expectations Documentation — https://docs.greatexpectations.io/docs/oss/overview/
- dbt Data Tests — https://docs.getdbt.com/docs/build/data-tests
- AWS Glue Data Quality — https://docs.aws.amazon.com/glue/latest/dg/data-quality.html
