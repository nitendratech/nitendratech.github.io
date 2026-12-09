---
title: "What is dbt? Models, Tests, and Materializations Explained"
description: "dbt is the transformation layer of the modern data stack: SQL models, tests, and documentation managed like software. How models, refs, materializations, and snapshots work in ELT."
pubDate: 2027-03-24
category: "Data Engineering"
subcategory: "Modern Data Stack"
author: "nitendratech"
tags: ["data-engineering", "etl", "data-warehouse", "sql", "data-quality"]
image: "/images/featured/what-is-dbt.jpg"
imageAlt: "What is dbt? Models, Tests, and Materializations Explained"
draft: false
---

Most analytical pipelines follow the same broad shape. Data is extracted from source systems, loaded into a warehouse or lakehouse, and then transformed into tables that analysts and applications can trust. dbt owns that last step, which is the transformation step in an extract, load, and transform architecture. It allows engineers and analytics engineers to write transformations in SQL and manage them with version control, code review, automated tests, and generated documentation.

Understanding dbt matters because it changed where transformation logic lives and who can safely change it. Instead of transformation code being scattered across stored procedures, scheduled scripts, and dashboard queries, dbt collects that logic into a project with explicit dependencies. This article explains what dbt does, how its main concepts fit together, and where its boundaries lie. The explanation follows the official dbt documentation and describes the tool at a conceptual level rather than as a production case study.

## What is dbt?

dbt, short for data build tool, is a transformation tool maintained by dbt Labs. A dbt project contains SQL files called models. Each model contains a select statement that describes the desired result, and dbt compiles that statement, works out the order in which models must run, and executes the generated SQL inside the connected warehouse or lakehouse. The warehouse performs the computation, and dbt manages the project structure, dependency graph, tests, and documentation around that computation.

dbt does not extract data from source systems and does not load raw data into the warehouse. Ingestion tools or custom loaders land the raw tables first, and dbt starts from those tables. This boundary is the most common source of confusion for engineers who meet dbt for the first time. dbt is not a replacement for the whole [ETL process](/blog/etl-process/); it is a disciplined way to implement the transformation layer after loading has already happened.

The idea behind dbt is that modern warehouses already provide powerful and elastic SQL compute. Transformations can therefore live close to the data, written in the language that data teams already use, while software engineering practices provide safety around changes. That combination is a defining feature of the [modern data stack](/blog/modern-data-stack/), where ingestion, transformation, orchestration, and business intelligence are separate tools with clear interfaces.

## Models, Sources, and Refs

Three concepts hold a dbt project together: models, sources, and references between models. A model is one SQL file that produces one view or table. A staging model might clean raw orders and be named `stg_orders`, while a mart model might join orders with customers and payments to produce `fct_orders`. Keeping one transformation per model makes dependencies visible and allows each result to be tested and documented separately.

A source declares raw tables that another process loaded. The declaration tells dbt where the raw data lives, who owns it, what its columns mean, and how fresh it is expected to be. dbt can check source freshness against a configured threshold, which helps teams detect a late ingestion job before they debug transformation logic that was never the problem. Sources also anchor lineage, so a reader can trace a dashboard metric back to the raw tables that fed it.

The `ref()` function is how one model references another model. Instead of hardcoding a fully qualified table name, a model writes `{{ ref('stg_orders') }}` and dbt resolves the correct relation for the current environment. More importantly, dbt reads every reference and builds a directed acyclic graph of dependencies. That graph determines build order, enables selective runs of a model and its downstream dependents, and powers the lineage documentation. Hardcoding table names bypasses the graph and quietly breaks all three capabilities.

Models are usually organized in layers. Staging models clean one source at a time by renaming columns, casting types, and applying light standardization. Intermediate models join and reshape staging models into reusable business logic. Mart models serve a business domain or a specific consumption pattern, such as finance reporting or product analytics. This layering mirrors the discipline of a layered [enterprise data warehouse](/blog/enterprise-data-warehouse-layers/), but the layers are expressed as version-controlled SQL instead of as manually maintained database objects.

## Materializations

Every model declares a materialization, which is how dbt persists the result of the select statement. The choice controls the balance between build cost, query cost, storage cost, and freshness. There is no universally correct materialization, and the right answer changes as tables grow and query patterns become clear.

A view materialization creates a database view and stores no data. The result is always current with its inputs, but every read pays the full computation cost. Views suit light staging logic and small models whose inputs change frequently. A table materialization rebuilds the physical table on each run. Tables are simple and predictable to query, but rebuild cost grows with data volume, so a full rebuild of a very large fact table on every run can become wasteful.

An incremental materialization processes only new or changed rows after the first build. The model typically filters on a watermark column such as `updated_at` and merges or appends the changed rows according to the strategy supported by the warehouse adapter. Incremental models reduce compute for large tables, but they introduce correctness obligations. Late-arriving rows, updates to old records, and deletes must all be handled by the filter and merge logic, or the table will drift silently from the source. A periodic full refresh or reconciliation check is a prudent safeguard.

An ephemeral materialization creates no warehouse object at all. dbt inlines the model as a common table expression inside every model that references it. Ephemeral models suit small pieces of shared logic, but heavy reuse can repeat the same computation in many downstream queries and can make debugging harder because there is no physical object to inspect. Some adapters also support materialized views, where the warehouse maintains the result; availability and behavior depend on the platform, so the adapter documentation is the authority.

```sql
-- models/marts/fct_orders.sql
{{ config(materialized='incremental', unique_key='order_id') }}

select
    order_id,
    customer_id,
    order_date,
    total_amount,
    updated_at
from {{ ref('stg_orders') }}

{% if is_incremental() %}
where updated_at > (select max(updated_at) from {{ this }})
{% endif %}
```

The example shows the standard incremental shape. On the first run, or during a full refresh, dbt builds the complete table. On later runs, the `is_incremental()` check adds a filter so that only newer rows are processed, and the unique key allows the merge to update existing orders instead of duplicating them. The filter is also the risk: if the source updates a row without advancing `updated_at`, the incremental model will never see the change.

## Tests, Documentation, and Snapshots

The second half of dbt is trust. Data tests assert expectations about built data, such as uniqueness and non-null values on key columns, accepted values on a status column, and relationships between a fact table and its dimension table. Teams can also write custom SQL tests that return failing rows for business rules that the built-in tests cannot express. When tests run as part of a build, a failure can stop downstream models from being built on bad data. That behavior turns tests into a gate rather than a report, which is the same principle that governs [data quality](/blog/data-quality/) checks in any pipeline.

dbt also supports unit tests for model logic, where mocked input rows and expected output rows verify transformation behavior before the model runs against real data. Data tests and unit tests answer different questions. A data test asks whether the data that arrived satisfies an expectation, while a unit test asks whether the SQL logic transforms given inputs into the intended outputs. Mature projects use both, because correct logic can still receive bad data and good data can still be transformed incorrectly.

Documentation is generated from the project itself. Descriptions written in YAML files explain models and columns, and the dependency graph renders as a lineage view that shows how data flows from sources to marts. Documentation that is generated from the same project that executes the transformations is far more likely to stay current than a separate wiki page. It also gives new team members a map of the project before they change anything.

Snapshots capture history for records that change over time. A snapshot records each version of a row with validity timestamps, which implements the slowly changing dimension pattern described in [slowly changing dimensions](/blog/slowly-changing-dimensions/). Snapshots matter when the source system overwrites current state and the business still needs to answer historical questions, such as which plan a customer held last quarter. Seeds load small reference datasets from comma-separated files, and macros share repeated SQL logic through templating, although macros should be used sparingly because heavily templated SQL becomes difficult to read and debug.

## Environments, Scheduling, and Where dbt Fits

A dbt project runs against different environments, typically development, continuous integration, and production. Each environment can target a separate schema or database, so a developer can build and test changes without touching production tables. Continuous integration checks on a pull request can build only the models affected by a change and their downstream dependents, which keeps review fast while still catching breakage. This workflow is a large part of dbt's value: transformation changes receive the same review discipline as application code.

dbt Core is the open-source command-line tool that a team runs itself, and dbt Cloud is the managed service from dbt Labs that adds a hosted development environment, scheduling, and continuous integration features. Neither form is a general-purpose orchestrator for an entire data platform. A scheduler still decides when ingestion, transformation, and downstream publication happen, even when that scheduler is the one provided by dbt Cloud. dbt is also not a streaming engine, and it does not replace a distributed processing engine when a transformation needs heavy computation outside the warehouse.

The practical fit is therefore specific and valuable. Ingestion lands raw data, dbt transforms it inside the warehouse or lakehouse with tested and documented SQL, and business intelligence tools or downstream applications read the resulting marts. Teams that adopt dbt successfully treat model naming, layering, tests, and documentation as project standards rather than personal preferences. Teams that skip those standards usually recreate the same tangled transformation layer they had before, only with a new tool around it.

For a data engineer, dbt is worth understanding even when it is not the primary tool in a current role. It represents a clear architectural position: transformations belong in the warehouse, expressed in SQL, and governed by software engineering practice. Knowing where that position works well, and where ingestion, orchestration, streaming, or distributed compute must take over, is the durable skill. The tool itself can be learned from its documentation; the judgment about boundaries is what transfers between platforms.

## Related Reading

- [What is Data Modelling?](/blog/data-modelling/) — the modeling concepts that dbt marts implement in SQL.
- [What is Great Expectations?](/blog/what-is-great-expectations/) — a complementary approach to data validation and testing.
- [How to Improve Data Quality in an Organization](/blog/improving-data-quality/) — the organizational practices behind trustworthy datasets.

## Key Takeaways

- dbt is the transformation layer of an extract, load, and transform architecture, not an ingestion or orchestration tool.
- Models, sources, and `ref()` references build a dependency graph that drives build order, lineage, and selective runs.
- Materializations trade build cost against query cost and freshness, and incremental models demand careful handling of late and updated rows.
- Data tests, unit tests, documentation, and snapshots turn SQL transformations into governed and reviewable software.
- dbt works best with explicit project standards for layering, naming, testing, and documentation.

## Resources

- dbt documentation — https://docs.getdbt.com/
- dbt models documentation — https://docs.getdbt.com/docs/build/models
- dbt materializations documentation — https://docs.getdbt.com/docs/build/materializations
- dbt data tests documentation — https://docs.getdbt.com/docs/build/data-tests
