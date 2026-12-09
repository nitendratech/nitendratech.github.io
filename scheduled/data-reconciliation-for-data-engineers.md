---
title: "Data Reconciliation for Data Engineers"
description: "Data reconciliation proves data survived a move intact: count and sum checks, row-level matching, and handling breaks between source and reporting."
pubDate: 2027-10-20
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["data-quality", "data-pipeline", "etl", "data-engineering"]
image: "/images/featured/data-reconciliation-for-data-engineers.jpg"
imageAlt: "Data Reconciliation for Data Engineers"
---

Data reconciliation is the practice of proving that data survived a move or a transformation intact. You compare two copies of the same data — source against landing layer, bronze against silver, lakehouse against the reporting warehouse — and you show, with numbers, that nothing was lost, duplicated, or changed in a way you did not intend.

It sounds simple. It is the part of data engineering that most often separates a pipeline that works from a pipeline that can be trusted. A pipeline that loads the wrong number of rows without complaining is worse than a pipeline that fails loudly, because the wrong rows go on to feed a report, a model, or a regulator. In the regulatory reporting modernization work I led, reconciliation was not a nice-to-have. A report that could not be reconciled back to its source could not be shipped.

## Why reconciliation exists

Every pipeline moves data across a boundary, and every boundary is a place where data can go wrong. A source system exports a file and the file is truncated. A transformation drops rows that fail a filter nobody remembers writing. A join fans out and duplicates records. A late-arriving record lands after the daily snapshot was taken. None of these announce themselves. The job runs green, the tables update, and the damage only shows up when a business user notices the numbers do not add up — or worse, when an auditor does.

Reconciliation exists to catch that damage at the boundary, before the data moves further downstream. It turns "I think the load worked" into "I can show the load worked, here are the numbers."

## Count and sum checks

The simplest reconciliation is also the most useful: compare counts and sums between the two sides.

- **Row counts.** How many rows left the source? How many arrived? A difference of one row in a million-row load is worth investigating, not rounding away.
- **Key sums.** Sum a numeric column — amounts, quantities, balances — on both sides and compare. A sum catches errors that a row count misses: if one row is dropped and another is duplicated, the count looks right and the sum does not.
- **Control totals and hash totals.** A hash total is a checksum computed over the key columns of a dataset. If the hash matches on both sides, the keys match. It is a compact way to compare large datasets without moving all the data.
- **Distinct key counts.** Compare the number of distinct business keys — customers, accounts, transactions — on both sides. This catches duplication and key collisions that a plain row count can hide.

Run these checks at every boundary that matters, and store the results. A reconciliation result is itself data: a daily record of source counts, target counts, and the difference. When something goes wrong a month later, that history tells you exactly when it started.

## Row-level vs aggregate reconciliation

There are two levels of reconciliation, and they answer different questions.

**Aggregate reconciliation** compares totals: counts, sums, distinct keys. It is cheap, fast, and catches most problems — a missing file, a failed filter, a duplicated load. It is what you run on every load, every day. Its weakness is that it can miss errors that cancel out: drop one row and duplicate another, and the totals still match.

**Row-level reconciliation** compares individual records: same key, same values, on both sides. It is the only way to catch errors that totals hide — a changed value, a swapped field, a record that was updated on one side and not the other. It is more expensive, so you use it selectively: on high-risk datasets, on a sample of records, or when an aggregate check has already flagged a mismatch and you need to find the specific rows that differ.

The practical rule is to run aggregate checks everywhere and row-level checks where the cost of being wrong is highest — financial amounts, regulatory reports, and anything that feeds a decision with real money behind it.

## Where to reconcile

Reconciliation is not a single check at the end of the pipeline. It belongs at every handoff where data changes hands or changes shape.

- **Source to landing layer.** Did everything the source sent actually arrive? This catches truncated files, failed extracts, and connectivity problems.
- **Between medallion layers.** Bronze to silver, silver to gold. Each transformation is a chance to lose or duplicate rows, so each layer boundary gets its own check. When the silver-to-gold check fails, you know the problem is in that transformation, not somewhere upstream.
- **Lakehouse to reporting warehouse.** The reporting layer is what the business sees. Reconciling it against the lakehouse proves the published numbers trace back to the source.
- **After a backfill or reprocessing run.** A backfill rewrites history. Reconcile the rewritten partitions against the source before anyone uses them, because a bad backfill corrupts data that was previously correct.

Each check should record what it compared, what it found, and when it ran. That record is the audit trail.

## Handling mismatches and breaks

A reconciliation check will fail. The question is what happens next, and the answer should be decided before the failure, not during it.

- **Tolerance thresholds.** Some differences are expected — late-arriving records, rounding in currency conversion, a source system that restates yesterday's numbers. Set a tolerance for each check: zero for counts on a full load, a small percentage for sums where rounding is involved. A tolerance is a decision, documented in advance, not an excuse invented after the fact.
- **Quarantine vs fail.** When a check fails beyond tolerance, you have two choices. Fail the pipeline and stop the data from moving downstream, or quarantine the affected records and let the rest through. Fail when the data feeds something that cannot tolerate error — a regulatory report, a payment. Quarantine when the business can use partial data and fix the rest later. Either way, the failure must be visible: an alert, a ticket, a dashboard, not a silent log line.
- **Investigating a break.** Start from the numbers, not from a guess. Which check failed, and by how much? Is the difference a count, a sum, or both? Does it affect one partition or all of them? Did it start today or has it been growing? The answers narrow the cause fast: a single partition points to a bad file or a failed task; all partitions point to a changed source schema or a broken transformation.
- **Fixing the cause, not the check.** A reconciliation failure is a symptom. If the fix is to widen the tolerance or skip the check, the check is not the problem — the pipeline is. Fix the transformation, re-extract the source, or correct the data, then re-run the check and confirm it passes.

## Reconciliation as a data quality gate

The strongest place for reconciliation is as a gate in the pipeline itself: the data does not move to the next layer until the reconciliation check passes. This is the same idea as a test in a CI pipeline — the build does not ship if the tests fail.

A gate changes the conversation about quality. Without it, reconciliation is a report someone reads after the fact. With it, reconciliation is a control: bad data cannot reach the gold layer, the reporting warehouse, or the regulator. In regulatory reporting, that is the difference between a pipeline and a defensible one. You can show, for every published number, the checks it passed and the source it reconciles to.

Building the gate costs effort — the checks, the thresholds, the quarantine path, the alerts. It pays for itself the first time it catches a bad load before it reaches a report.

## Reconciliation in streaming

Streaming pipelines need reconciliation too, and the timing makes it harder. Data arrives continuously, records arrive late, and there is no single moment when a day's data is "complete."

The practical approach is to reconcile on windows, not on the whole stream. Compare the counts and sums for a completed window — say, the previous hour, after the watermark has passed — against the source's records for the same window. Late data gets reconciled in the window it arrives in, and the totals for a window are allowed to change until the watermark closes it. The checks are the same as in batch; the difference is that you reconcile a moving target, so the check has to know which window is final and which is still open.

## Common Mistakes

- **Reconciling only at the end.** If you only check the final table, a failure tells you something is wrong but not where. Check at every layer boundary so a failure points at the transformation that caused it.
- **Treating a tolerance as a rounding error.** A tolerance is a documented decision about what differences are expected. If you keep widening it to make checks pass, you are hiding the problem.
- **Skipping reconciliation on "trusted" sources.** The source you trust most is the one that will eventually change its schema or restate its numbers without telling you. Reconcile it anyway.
- **Storing checks but never looking at them.** A reconciliation result that nobody monitors is a decoration. Alert on failures, trend the differences over time, and review the trend — a slowly growing difference is a problem that has not failed loudly yet.
- **Reconciling totals but never keys.** Counts and sums can match while the wrong records are present. Distinct key counts, and row-level checks on high-risk data, are what catch that.

## Related Reading

- [What is Data Quality?](/blog/data-quality/) — Quality controls reconciliation belongs to.
- [How to Improve Data Quality in an Organization?](/blog/improving-data-quality/) — Practical steps to raise data quality.
- [What is ETL Testing and its Importance?](/blog/etl-testing/) — Testing ETL loads and transformations.
- [Data Observability and Its Importance in Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/) — Observability for pipeline correctness.
- [What is Great Expectations?](/blog/what-is-great-expectations/) — Validation frameworks for data checks.
- [What do you understand by Data Pipeline in Data Engineering?](/blog/data-pipeline/) — Pipeline stages where reconciliation gates belong.

## Key Takeaways

- Reconciliation proves data survived a move or transformation intact, with numbers, not assumptions.
- Count and sum checks catch most problems cheaply; row-level checks catch the errors totals hide.
- Reconcile at every layer boundary, not just at the end, so a failure points at the cause.
- Decide tolerances, quarantine rules, and alerting before the first failure, not during it.
- Used as a quality gate, reconciliation stops bad data from reaching reports, models, and regulators.

## Resources

- Databricks — Data quality with Delta Live Tables expectations — https://docs.databricks.com/en/delta-live-tables/expectations.html
- Great Expectations — Getting started — https://docs.greatexpectations.io/docs/oss/overview/
- dbt — Data tests — https://docs.getdbt.com/docs/build/data-tests
- AWS Glue — Data Quality — https://docs.aws.amazon.com/glue/latest/dg/data-quality.html
- Databricks — What is data quality? — https://www.databricks.com/glossary/data-quality
