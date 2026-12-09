---
title: "What is Data Quality?"
description: "What data quality is and why it matters — common data quality issues, root causes, the advantages of maintaining quality data, the dimensions used to measure it, where checks run in pipelines, data contracts and observability, and a remediation workflow."
pubDate: 2018-11-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Quality"
tags: ["data-quality", "data-engineering", "big-data"]
image: "/images/featured/data-quality.jpg"
imageAlt: "What is Data Quality?"
---

Accurate, consistent, and timely data are essential to modern organizations. Organizations must identify the data relevant to their decision-making, develop policies and practices that ensure accuracy and completeness, and facilitate enterprise-wide data sharing on a foundation that consumers can trust.

## What Is Data Quality?

Data quality is a measure of whether [data](/blog/data-explained/) fits the purpose of its organization. It is an important aspect of data governance, ensuring that data is fit for use by all lines of business. Data quality work also includes developing and implementing activities that apply quality management techniques to data so that it serves every consuming team. Data is of high quality when it fits its intended use and accurately represents real-world scenarios consistently.

Fitness for purpose is the operative phrase. The same dataset can suit a weekly trend report and fail for billing or regulatory filing, so quality requirements belong to each use case.

## Data Quality Issues

An organization that fails to maintain data quality faces recurring issues.

- Duplicate data, where the same entity appears multiple times
- Incomplete data, where required values or records are missing
- Inconsistent data, where systems disagree about the same fact
- Incorrect data, where values do not match reality
- Poorly defined data, where fields lack agreed meaning
- Poorly organized data, where structure impedes use
- Poorly secured data, where confidential data is exposed

These issues compound downstream. A duplicate customer record inflates counts and splits purchase history, and an incomplete feed understates revenue. Each defect is inexpensive at entry and expensive after reports and models consume it.

## Root Causes of Poor Data Quality

Defects usually enter through a small number of paths. Source systems change schemas or code values without notice, and downstream pipelines keep running against assumptions that no longer hold. Manual entry introduces spelling variants, transposed digits, and free-text values in fields that should be constrained. Integrations map fields incorrectly between systems with different definitions of the same term. Late, duplicated, or partially delivered files create gaps and double counting. Finally, business rules change while validation logic stays frozen, so data that was correct under an old definition fails under the new one.

## Advantages of Data Quality

### Minimize IT Project Risk

Bad data causes delays and extra work on projects that reuse existing data. In migrations, the hardest work is usually reconciling what the data means, not moving it.

### Make Timely Business Decisions

When managers lack high-quality data, they lose confidence in it, and decisions slow down while teams verify numbers manually.

### Ensure Regulatory Compliance

Quality data supports organizational accountability, intelligence, and anti-fraud activities. Regulated reporting requires lineage and accuracy that cannot be reconstructed after the fact, so quality controls must run before submission, not during an audit.

### Expand the Customer Base

Correct customer information lets an organization reach, serve, and retain customers. Stale or duplicate records directly reduce campaign response.

The cost of bad data is qualitative but concrete: rework, delayed or reversed decisions, regulatory exposure, lost revenue, and models trained on defects. Prevention at entry is consistently cheaper than correction after consumption.

## Data Quality Dimensions

Quality data is free of defects and usable in operations, decision-making, and planning. Data is high quality when it accurately reflects the real-world construct it represents, and such data is what organizations need for data mining and machine learning projects.

Quality can be measured with the Data Quality Index (DQI), an aggregate score of selected characteristics that monitors databases and warehouses over time. Those characteristics are the data quality dimensions, each defining rules for an objective measure. Teams should track each dimension separately as well, because a healthy average can hide one failing dimension.

### Uniqueness

Uniqueness means each entity exists no more than once within the database and is identified by a unique key. Duplicate entities distort counts and fragment history.

### Accuracy

Accuracy is the degree to which a datum correctly represents the real-life object it models, precisely enough for its intended use. Data can be valid, satisfying a domain or range, without being accurate.

### Consistency

Consistency means values in one dataset agree with related values in another dataset. Inconsistency between systems forces reconciliation work on every consumer and undermines trust in both sources.

### Completeness

Completeness means data has assigned values where values are required, and all needed records are present. Completeness applies at field level and at record level; a feed missing an entire day of transactions is incomplete even when every delivered row is perfect.

### Timeliness

Timeliness means data arrives within the expectation for the time between when it is expected and when it is available for use. Some data must be time-stamped to indicate when it applies, and missing effective dates indicate a quality issue.

### Currency

Currency is the degree to which data is recent enough to be useful. A customer phone number must be current in the database so the organization can reach the customer when needed. Currency differs from timeliness: timeliness measures delivery speed, while currency measures how old the value itself is.

### Conformance

Conformance means data is stored, exchanged, or presented in the format specified by its metadata. Metadata includes domain integrity rules, such as attribute values drawn from a valid set or range, and actual format rules, such as the position of special characters or the mixture of text, numbers, and symbols.

### Integrity

Integrity means data that refers to other data satisfies the required relationships, including mandatory and optional cardinalities. Unlinkable records cause duplication and impede relationship-based analysis.

## Where Quality Checks Run in Pipelines

Effective programs check data at several points rather than only at the end. Ingestion checks validate schema, file completeness, record counts, and freshness before data enters the platform, so malformed deliveries fail fast and visibly. Transformation checks validate business rules, referential integrity, and dimension thresholds as data moves between layers, quarantining failing records instead of silently dropping or passing them. Consumption checks reconcile published tables against source totals and monitor the metrics that reports and models depend on.

Each check needs an owner, a threshold, and a defined response. Failing records should land in a quarantine area with the reason recorded, so remediation starts from evidence.

## Data Contracts and Observability

Data contracts formalize the agreement between a data producer and its consumers. A contract states the schema, semantics, freshness expectations, and quality thresholds a dataset guarantees, and changes to the contract follow a versioned process instead of surprising downstream teams. Contracts move quality responsibility to the producer, who is closest to the source and best placed to prevent defects.

[Data observability](/blog/data-observability-modern-data-tech-stack/) complements contracts by monitoring freshness, volume, schema, and distribution in production. Contracts prevent known failure modes, while observability detects unknown ones, such as gradual distribution drift.

## Remediation Workflow

When a defect is found, a disciplined workflow prevents both overreaction and neglect. First, contain the impact by identifying which reports, models, and decisions consumed the defective data. Second, diagnose the root cause at the source rather than patching the symptom downstream. Third, correct the data through a controlled backfill or restatement, with the change recorded for audit. Fourth, add or tighten the check that would have caught the defect, so the same failure cannot recur silently. Finally, communicate the correction to consumers, including which published numbers changed and why.

## Related Reading

- [How to Improve Data Quality in an Organization?](/blog/improving-data-quality/) — Why data quality deteriorates in an organization — external data sources, redundant storage, data entry problems, and lack of commitment — and the…
- [What is Great Expectations?](/blog/what-is-great-expectations/) — Great Expectations is an open-source data quality framework: Expectations, Suites, Checkpoints, and Data Docs.
- [Data Engineering User Guide](/blog/data-engineering-user-guide/) — A step-by-step guide to learning data engineering in order: data concepts, programming, pipelines, big data tools, databases, cloud, and interview…
- [What do you understand by Data Pipeline in Data Engineering?](/blog/data-pipeline/) — What a data pipeline is in data engineering, the factors to consider when designing one — data quality, error handling, performance, and…

## Key Takeaways

- Data quality means fitness for purpose, judged against the requirements of each use case.
- Common issues include duplicate, incomplete, inconsistent, incorrect, poorly defined, poorly organized, and poorly secured data.
- Root causes include unannounced source changes, manual entry, incorrect mappings, delivery failures, and definition drift.
- The eight dimensions are uniqueness, accuracy, consistency, completeness, timeliness, currency, conformance, and integrity, summarized through the Data Quality Index.
- Checks belong at ingestion, transformation, and consumption, each with an owner, a threshold, and a quarantine path.
- Data contracts assign quality responsibility to producers, and observability detects failures that rules did not anticipate.
- Remediation contains impact, fixes the root cause, backfills under control, adds a regression check, and communicates the correction.

## Resources

- DAMA International — https://dama.org/
- Great Expectations Documentation — https://docs.greatexpectations.io/
- dbt Data Tests — https://docs.getdbt.com/docs/build/data-tests
- Hoffer, Venkataraman, and Topi, Modern Database Management, Prentice Hall, 2010 — https://www.pearson.com/

---

*Originally published on nitendratech.com on 2018-11-22, updated 2024-08-03.*
