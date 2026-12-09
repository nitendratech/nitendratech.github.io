---
title: "Data Quality Checks in Pipelines: A Practical Guide"
description: "Quality as a gate, not a dashboard. The checks every pipeline needs — schema, freshness, volume, uniqueness, validity, reconciliation — where to run them, and what to do when they fail."
pubDate: 2027-03-29
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["data-quality", "data-pipeline", "data-engineering", "etl", "data-governance"]
image: "/images/featured/data-quality-checks-in-pipelines.jpg"
imageAlt: "Data Quality Checks in Pipelines: A Practical Guide"
---

Most [data quality](/blog/data-quality/) programs fail in the same way. Checks exist, but they produce a report nobody acts on while questionable data continues downstream. The pattern that works is simpler and stricter. Treat quality checks as gates at layer boundaries, give each gate a defined failure behavior, and run a small set of high-value checks on every pipeline execution. A dashboard can explain quality after the fact. A gate prevents a known problem from becoming a published fact.

## Start with the failure you are preventing

A useful check names the incident it prevents, the table or partition it covers, the expected result, the owner, and the action on failure. Without those details, teams accumulate hundreds of assertions that nobody trusts. The best initial suite usually comes from recent incidents and from the promises made to consumers. If a finance mart promises one row per account per day, uniqueness and completeness checks protect that promise directly. If an operational feed promises hourly freshness, the freshness threshold should reflect the service-level objective rather than an arbitrary number copied from another pipeline.

Checks also need a scope. Running an expensive full-table validation after every small load can cost more than the transformation itself. Partition-level checks, incremental checks, and sampled profiling often provide the right balance. The scope should be explicit so a passing result does not imply that the entire history was validated when only the new partition was examined.

## The six checks that cover most failures

### 1. Schema checks

Schema checks confirm that column names, data types, nullability, and required fields still match the expected contract. They catch an upstream rename or type change at the boundary instead of inside a dashboard three tables later. Table formats and warehouse constraints can enforce part of the schema, but they do not decide whether a new column is meaningful, whether a removed column breaks a consumer, or whether a type widening changes downstream logic. Contract changes should be reviewed and versioned rather than silently absorbed.

### 2. Freshness checks

Freshness checks ask whether the data is as recent as the pipeline promises. A common implementation compares the maximum event time or the latest complete partition with a threshold. The check should distinguish event time from ingestion time because a pipeline can run on schedule while the source has stopped sending current records. Freshness failures usually indicate an upstream delay, a stalled extract, or a missing partition. Route them to the team that can restore flow, and do not confuse them with correctness failures in records that did arrive.

### 3. Volume checks

Volume checks confirm that row counts fall within an expected band. They catch truncated extracts, accidental double loads, empty files, and filters that silently remove most of a source. A fixed minimum is rarely enough because legitimate volume varies by weekday, season, campaign, and business growth. Compare the current partition with a recent baseline, use separate expectations for known calendar patterns, and record the observed count with the result. A volume check should alert on both suspicious drops and suspicious spikes.

### 4. Uniqueness checks

Uniqueness checks verify that a declared key is actually unique at the promised grain. Duplicates corrupt data quietly because joins fan out, aggregates inflate, and every downstream number becomes slightly wrong. The check must use the full business key, including effective dates or tenant identifiers where they form part of the grain. When duplicates appear, quarantine the affected partition and investigate whether the source repeated records, a join multiplied rows, or a retry loaded the same batch twice.

### 5. Validity and referential checks

Validity checks confirm that values stay inside their domains. Amounts may need to be non-negative, statuses must belong to a known set, dates must fall inside a sane range, and required identifiers must not be null. Referential checks confirm that foreign keys resolve to the expected dimension or reference row. Keep this list tied to real business rules. Aspirational rules that the business does not actually enforce will fail routinely, teach teams to ignore alerts, and weaken the checks that matter.

### 6. Reconciliation checks

Reconciliation checks compare totals that must agree across systems or layers. Examples include source row count against landed row count, control totals for amounts, and record counts before and after a filter that should remove only a known category. Reconciliation gives stakeholders evidence about where numbers diverge instead of forcing a debate about whose dashboard is correct. It is especially valuable after migrations, backfills, and changes to deduplication logic.

## Where the gates belong

At ingestion, before raw data is promoted from bronze to silver, run schema, freshness, and volume checks. Non-conforming batches should be quarantined, which means the raw data lands safely but does not move downstream until someone reviews it. Quarantine preserves evidence for replay and prevents one malformed file from blocking unrelated partitions. This placement fits naturally into a disciplined [data ingestion process](/blog/data-ingestion/) where landing, validation, and promotion are separate steps.

At publication, before silver data becomes a gold table or a consumer-facing data product, run uniqueness, validity, referential, and reconciliation checks. Gold is the trust boundary. Consumers should not need to rediscover duplicates or broken keys in every report. Layered warehouse design, such as the approach described in [enterprise data warehouse layers](/blog/enterprise-data-warehouse-layers/), works only when each layer has a clear contract and the promotion rules enforce it.

Failure behavior is a design decision. Block publication when incorrect data would drive financial, regulatory, safety, or customer-facing decisions. Quarantine and alert when raw data should be preserved but promotion is unsafe. Warn and continue only for exploratory feeds where consumers understand the risk and the warning is visible where they consume the data. Write the choice into pipeline configuration and tests rather than leaving it in a runbook that an on-call engineer must interpret during an incident.

## A minimal example

The following SQL-style checks illustrate the shape of three common gates. Production implementations should parameterize thresholds, record expected and actual values, and scope each query to the partition being promoted.

```sql
-- freshness
SELECT CASE WHEN MAX(event_time) >= CURRENT_TIMESTAMP - INTERVAL 2 HOUR
            THEN 'PASS' ELSE 'FAIL' END AS freshness
FROM silver.events;

-- uniqueness
SELECT COUNT(*) AS duplicate_keys
FROM (SELECT event_id FROM silver.events
      GROUP BY event_id HAVING COUNT(*) > 1) d;

-- volume band compared with a seven-day average
SELECT CASE WHEN COUNT(*) BETWEEN 0.7 * (SELECT AVG(cnt) FROM ops.daily_counts
                                          WHERE table_name = 'silver.events')
                              AND 1.5 * (SELECT AVG(cnt) FROM ops.daily_counts
                                          WHERE table_name = 'silver.events')
            THEN 'PASS' ELSE 'FAIL' END AS volume
FROM silver.events WHERE event_date = CURRENT_DATE;
```

Frameworks such as Great Expectations, dbt tests, Deequ, and Soda provide suites, result storage, and integrations that plain SQL lacks. The guidance in [what Great Expectations is](/blog/what-is-great-expectations/) is useful when a team wants expectations expressed as reusable, documented assertions. Even with a framework, placement and failure behavior remain architectural decisions. A well-written check that only writes a warning to a log is still not a gate.

## Operating gates without alert fatigue

Every check needs an owner and a severity. Unowned checks get muted, and muted checks are worse than none because they create false confidence. Alerts should state which check failed, the expected and actual values, the affected partitions, the downstream tables at risk, and a link to the pipeline run. A message that only says a job failed forces the responder to reconstruct context under time pressure.

Store check results as data. A history of freshness, volume, duplicate counts, and reconciliation differences reveals slow drift before it becomes an incident. It also helps teams tune thresholds with evidence. If a volume band fires every Monday because the baseline ignores weekday patterns, fix the expectation rather than training responders to ignore it. If a check has never failed and protects no meaningful promise, consider removing it during a quarterly review.

Add a check after every significant incident, but add the narrowest check that would have caught the failure. Incident-driven checks keep the suite grounded in real risk. They also give new engineers a readable history of what has broken and which promises the pipeline now protects. This operational discipline is part of improving data quality across an organization, not merely a coding task inside one pipeline.

## Testing the checks themselves

Quality gates deserve tests just like transformation logic. Feed a small fixture with a duplicate key, a missing partition, an invalid status, and a reconciliation break, then confirm that each gate fails with the intended behavior. Test the passing path as well so a threshold error does not block every legitimate load. Backfills need special attention because historical volume and freshness expectations may differ from current production patterns. A backfill mode should be explicit, audited, and time-bound rather than a permanent bypass.

## Related Reading

- [Data pipelines in data engineering](/blog/data-pipeline/) — the pipeline structure that quality gates protect.
- [ETL testing and its importance](/blog/etl-testing/) — testing practices that complement runtime quality checks.
- [Data observability in the modern data stack](/blog/data-observability-modern-data-tech-stack/) — monitoring freshness, volume, and schema change across systems.
- [Metadata governance for big data clusters](/blog/metadata-governance-bigdata/) — ownership and governance for the data behind the checks.

## Key Takeaways

- Quality works as a gate at layer boundaries, not as a report reviewed after publication.
- Schema, freshness, volume, uniqueness, validity, and reconciliation checks cover most recurring failures.
- Quarantine preserves bad input for investigation without letting it contaminate trusted tables.
- Every check needs an owner, a severity, a scoped threshold, and a defined failure action.
- Stored check history turns individual alerts into evidence about drift, reliability, and threshold quality.

## Resources

- Great Expectations documentation — https://docs.greatexpectations.io/
- dbt tests documentation — https://docs.getdbt.com/docs/build/tests
- Deequ documentation — https://github.com/awslabs/deequ
- Soda documentation — https://docs.soda.io/
