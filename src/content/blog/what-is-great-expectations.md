---
title: "What is Great Expectations?"
description: "Great Expectations is an open-source data quality framework: Expectations, Suites, Checkpoints, and Data Docs. What it is, how it validates pipelines, and where it fits next to dbt tests."
pubDate: 2026-11-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["data-quality", "data-engineering", "big-data"]
image: "/images/featured/what-is-great-expectations.jpg"
imageAlt: "What is Great Expectations?"
---

Data pipelines fail quietly. A column that was always populated starts arriving null, a categorical field gains a new value, and a join silently drops rows. The dashboard still renders, but the numbers are now wrong. Great Expectations (GX) exists to catch those failures before bad data reaches a consumer. It turns the statement "this data should look like this" into executable, versioned checks that run with the pipeline.

## What is Great Expectations?

Great Expectations is an open-source data quality framework written for Python-based data work. Instead of writing one-off validation scripts for every table, a team declares **Expectations**: precise statements about data, such as "this column must never be null" or "values in this column must be one of these five statuses." GX runs those statements against a batch of data and reports whether each one passed or failed.

GX validates data in several execution environments, including pandas DataFrames, Spark, and SQL databases. That portability lets the same quality contract follow data across system boundaries. A team can validate a file when it lands in object storage, validate the transformed table in the warehouse, and validate an extract before it leaves for a downstream consumer, without rewriting the checks in three different styles.

## Expectations, Suites, and Checkpoints

Three concepts hold a GX project together, and each one answers a different question.

- **Expectation** — a single assertion about data. Built-in expectations cover null checks, value ranges, uniqueness, allowed value sets, row counts, column sets, and statistical properties such as means and quantiles. When a business rule has no built-in equivalent, a team can define a custom expectation in Python.
- **Expectation Suite** — a named collection of expectations for one dataset. A suite is the contract for that dataset. It documents what "good" means in executable form, and it belongs in version control beside the pipeline code that produces the data.
- **Checkpoint** — the component that runs validation in production. A checkpoint pairs a suite with a defined batch of data, executes the expectations, and triggers follow-up actions based on the result, such as sending an alert or failing the pipeline step.

```python
import great_expectations as gx

context = gx.get_context()

suite = context.suites.add(gx.ExpectationSuite(name="orders_quality"))
suite.add_expectation(
    gx.expectations.ExpectColumnValuesToNotBeNull(column="order_id")
)
suite.add_expectation(
    gx.expectations.ExpectColumnValuesToBeUnique(column="order_id")
)
suite.add_expectation(
    gx.expectations.ExpectColumnValuesToBeBetween(
        column="total_amount", min_value=0
    )
)
```

The example declares three rules for an orders dataset. Note what the code does not contain: no row-by-row loops, no manual counting, and no print statements. The engineer states the contract, and the framework handles execution against whichever engine holds the data. The same suite can then run inside a checkpoint on a schedule, inside a test during development, or inside an orchestration task that gates a publish step.

**Validation results** record every expectation's outcome, including how many values failed and, where configured, examples of the offending values. **Data Docs** renders suites and results as a browsable HTML site. A reviewer, an auditor, or a downstream team can open that site and see exactly which checks exist, which ones passed, and when a failure occurred. That shared visibility ends the argument about whether a table was ever checked at all.

## How validation fits in a pipeline

The reliable pattern is to validate at the gates, not everywhere. Four gate positions cover most production needs.

| Gate | What to check | Typical response to failure |
| --- | --- | --- |
| Landing | File arrived, schema matches, row count is plausible | Reject or quarantine the batch |
| Staging | Keys are unique, required fields are populated, codes are valid | Stop the load and alert the owner |
| Transformation | Joins did not drop or duplicate rows, totals reconcile | Fail the run before publishing |
| Publish | Freshness, completeness, and distribution look normal | Hold the release, serve prior data |

Each gate checks a different failure class. Landing checks catch broken producers and truncated files. Staging checks catch contract violations inside the data itself. Transformation checks catch logic errors that only appear after joins and aggregations. Publish checks protect consumers from stale or partial results. Placing one strong checkpoint at each gate produces better coverage than scattering dozens of checks through transformation code, where they are hard to find and harder to maintain.

The response to a failure deserves as much design as the check itself. Failing the pipeline is correct when publishing bad data is worse than publishing late data, which is true for financial reporting and most regulated feeds. Quarantine is correct when one bad partition should not block the rest. Alerting without blocking suits exploratory data where consumers prefer fresh data with a known caveat. GX reports the result; the pipeline owner decides the consequence, and that decision should be explicit rather than accidental.

## Choosing expectations that earn their keep

More checks do not automatically mean better quality. Every expectation that fires creates work, and a suite full of noisy alerts trains a team to ignore all of them. Start with the checks that protect decisions: primary keys that must be unique and non-null, foreign keys that must resolve, status fields restricted to known values, amounts inside plausible ranges, and row counts inside an expected band for the batch. Statistical expectations, such as a column mean or null fraction drifting outside its historical range, come next, with thresholds learned from observed data rather than guessed.

## How GX compares with dbt tests

GX and dbt tests solve overlapping problems from different positions in the stack. dbt tests run as SQL inside the warehouse, after transformation, and they attach naturally to dbt models. GX runs in Python, validates data before it lands, between systems, or inside a Spark job, and it offers a richer library of statistical expectations. A team that lives entirely in dbt and a warehouse may need only dbt tests. A team that ingests files, calls APIs, and runs Spark jobs usually needs validation outside the warehouse as well, and that is where GX earns its place. Using both is common and reasonable, provided each check lives in exactly one place so failures have one owner and one explanation.

## Where it fits — and its limits

- **Common uses** — validating ingested files and API payloads, gating pipeline stages on data quality, documenting data contracts in executable form, and producing an auditable validation history for regulated data.
- **What it is not** — not an orchestrator, not a data catalog, and not a tool that repairs data. It detects and reports problems; the pipeline decides what to do about them.
- **Honest caveat** — GX has a learning curve. Data sources, batch definitions, suites, and checkpoints are a fair amount of configuration for a small pipeline. Teams succeed by starting with a handful of critical expectations on their most important tables and expanding only after the first checkpoints prove their value.

For a data engineer, Great Expectations matters because the hard question in modern pipelines is no longer only "how do you move data" but also "how do you prove it is correct." GX gives that proof a concrete, reviewable form: a contract in code, a checkpoint at each gate, and a result anyone can inspect.

## Related Reading

- [What is ETL Testing and its Importance?](/blog/etl-testing/) — An introduction to ETL testing and its importance — what ETL is, why ETL testing is needed, the documents and inputs required, and the main types…
- [What do you understand by Data Pipeline in Data Engineering?](/blog/data-pipeline/) — What a data pipeline is in data engineering, the factors to consider when designing one — data quality, error handling, performance, and…
- [What Is System Design Interview Questions and Answers](/blog/what-is-system-design-interview-questions/) — Interview questions and answers on system design — what the interview tests, how to start an answer, what a good answer sounds like, how to…
- [What is Electronic Data Interchange (EDI)?](/blog/electronic-data-interchange-edi/) — What Electronic Data Interchange is, how EDI documents flow between trading partners, where EDI is used, and the major standards such as X12 and…
- [What is Data Migration?](/blog/data-migration/) — What data migration is, its main types, why organizations migrate, common failure causes, and the planning, validation, and cutover practices that…
- [Partitions in Apache Hive](/blog/partitions-apache-hive/) — What Hive partitions are and how they segment table data into directories, how to create a partitioned table, set the maximum number of…

## Key Takeaways

- Great Expectations turns data quality rules into executable, versioned Expectations grouped into Suites and run by Checkpoints.
- Validate at the gates — landing, staging, transformation, and publish — and decide in advance whether failure blocks, quarantines, or alerts.
- Start with structural checks on keys, required fields, and value sets; add statistical drift checks with thresholds learned from history.
- GX complements dbt tests: dbt validates inside the warehouse, while GX validates data as it moves between systems.
- Every suite needs a named owner, or failures become notifications that nobody acts on.

## Resources

- Great Expectations — https://greatexpectations.io/
- Great Expectations documentation — https://docs.greatexpectations.io/
- dbt data tests documentation — https://docs.getdbt.com/docs/build/data-tests
