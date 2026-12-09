---
title: "dbt Interview Questions and Answers"
description: "dbt interview questions and answers on models, refs, materializations, incremental strategies, snapshots, tests, slim CI, macros, and data contracts."
pubDate: 2027-06-28
author: "nitendratech"
category: "Data Engineering"
subcategory: "dbt"
draft: false
tags: ["data-engineering", "etl", "data-quality", "interview-questions", "data-warehouse"]
image: "/images/featured/dbt-interview-questions.jpg"
imageAlt: "dbt Interview Questions and Answers"
---

dbt owns the transformation layer of the modern data stack, and interviews test whether a candidate can make its cost, quality, and collaboration trade-offs explicit. The answers below follow the questions interviewers use to separate definition recall from production judgment. This is an explainer based on public dbt documentation and standard practice, not a claim of shipped dbt platform ownership.

**1. What is dbt, and what does it not do?**

**Transformation only, inside warehouse.** dbt compiles SQL models with templating, resolves their dependency order, and materializes each model in the warehouse or lakehouse. Ingestion tools land raw data first, and orchestrators schedule the surrounding workflow. The boundary matters because dbt assumes data is already queryable. The interview trap is calling dbt an ETL tool; it performs the T in ELT and leaves extraction and loading to other systems.

**2. What are models, sources, and refs?**

**Refs build the graph.** A model is one SQL file that produces one view or table, while a source declares raw tables that another system loaded. The `ref()` function links models so dbt can derive build order, lineage, and selective execution. Hardcoding table names breaks that graph and hides dependencies from tests and documentation. Interviewers probe this first because every later dbt practice depends on the graph.

**3. How do you choose between view, table, incremental, and ephemeral materializations?**

**Match materialization to cost.** Views store nothing and pay compute on every read, tables rebuild fully for predictable reads, incremental models process only changed rows, and ephemeral models inline as common table expressions. The decision balances rebuild cost, read frequency, freshness, and model size. The failure mode is materializing everything as tables, which turns a small change into a full warehouse rebuild.

**4. How does an incremental model decide which rows are new?**

**Watermark plus merge key.** The model filters source rows beyond a stored watermark, usually an updated timestamp, and merges them into the target by unique key. Append suits immutable events, while delete-and-insert or insert-overwrite suits partition-based engines. A strict greater-than filter misses late corrections to older rows. Production designs add a lookback window and merge, accepting extra compute to protect correctness.

**5. What are snapshots, and when do you use them?**

**History from overwriting sources.** Snapshots compare a source table with its previous state and maintain slowly changing dimension history with validity timestamps. They fit sources that overwrite records in place while analysis needs point-in-time values, such as customer status last quarter. The trap is snapshotting high-volume event data that already carries history. Snapshots add storage and comparison cost, so reserve them for mutable reference data.

**6. What tests does dbt provide?**

**Tests gate the build.** Generic tests declared in YAML check uniqueness, non-null values, accepted values, and relationships between models. Singular tests are custom SQL queries that must return zero rows, and unit tests validate model logic against fixed fixtures. Running tests inside `dbt build` stops downstream models from consuming bad data. The failure mode is testing after publication, when dashboards have already absorbed the error.

**7. How do environments and continuous integration work in dbt?**

**Isolate targets, select changes.** Development targets build into personal schemas, continuous integration builds pull-request changes in an isolated schema, and production runs on schedule. Slim CI uses state selection to build only modified models and their descendants against deferred production references. This keeps review fast and warehouse cost bounded. The trap is running a full production build for every pull request and training engineers to avoid the pipeline.

**8. Why do teams need both dbt and an orchestrator?**

**Different control planes.** dbt decides how transformations depend on each other inside the warehouse, while an orchestrator decides when ingestion, transformation, notifications, and downstream jobs run. Airflow or Dagster coordinates systems that dbt does not own. Treating dbt schedules as full orchestration leaves ingestion failures invisible. Conversely, hand-writing transformation dependencies in an orchestrator duplicates the graph dbt already maintains.

**9. What are macros and Jinja doing in a SQL tool?**

**Generate SQL, never execute.** Jinja templating and macros generate SQL at compile time for repeated logic, column loops, and environment-specific values. The warehouse still executes plain SQL, and compiled output remains inspectable. Heavy macros that hide the final query create debugging debt for every reviewer. The interview signal is restraint: use macros for repetition, not as a general programming layer over SQL.

**10. What are seeds, and how do they differ from sources?**

**Small reference data only.** Seeds are CSV files versioned with the project and loaded by dbt as tables, suited to country codes, mappings, and other small stable reference data. Sources declare external raw tables that dbt reads but never builds. Loading large or frequently changing data through seeds bloats the repository and bypasses ingestion controls. The trap is treating seeds as a data loading strategy.

**11. How do exposures and documentation support consumers?**

**Declare downstream dependence.** Exposures record dashboards, applications, and other consumers that depend on dbt models, so impact analysis includes systems outside the project. Model and column descriptions, generated documentation, and lineage make ownership and meaning discoverable. Without exposures, a model rename looks safe inside dbt while breaking a board-level dashboard. Documentation is therefore an operational control, not project decoration.

**12. How does selection syntax control what runs?**

**Select graph neighborhoods.** Selection syntax chooses models by name, tag, path, or graph position, with operators for parents, children, and intersections. State selection compares against a previous manifest to run only changed models and their descendants. Precise selection keeps backfills and incident reruns bounded. The failure mode is rerunning the full project during an incident, delaying the one model consumers actually need.

**13. What do model contracts enforce?**

**Schema as an interface.** A model contract declares expected column names and data types, and dbt validates the model output against that declaration during the build. Contracts protect downstream consumers from silent renames, type changes, and dropped columns. They work best on published mart models with external consumers, not every staging model. The trap is enforcing contracts without a versioning process for legitimate breaking changes.

**14. Where does the semantic layer fit?**

**Metrics defined once.** The semantic layer defines metrics, dimensions, and entities centrally so business intelligence tools query consistent definitions instead of reimplementing revenue or churn logic. dbt models prepare governed tables, and metric definitions sit above them. This reduces metric drift across dashboards. The failure mode is defining the same metric in dbt, a dashboard tool, and a spreadsheet, then debating which number is correct.

**15. How does dbt fit the modern data stack overall?**

**Transform between load and use.** Ingestion lands raw data in a warehouse or lakehouse, dbt builds staging, intermediate, and mart models with tests and documentation, and business intelligence or machine learning consumers read the result. Orchestration schedules the whole flow and alerts on failure. The stack fails when ownership boundaries blur. Each layer needs one accountable system, and dbt owns transformation quality inside the warehouse.

## Related Reading

- [ETL Process](/blog/etl-process/) — where transformation sits in the pipeline.
- [Data Quality](/blog/data-quality/) — quality checks that dbt tests enforce.
- [Modern Data Stack](/blog/modern-data-stack/) — the stack dbt belongs to.
- [Data Warehouse Interview Questions](/blog/data-warehouse-interview/) — warehouse concepts behind dbt models.
- [Slowly Changing Dimensions](/blog/slowly-changing-dimensions/) — the history pattern snapshots implement.
- [Data Engineering Interview Questions](/blog/data-engineering-interview-questions/) — the wider interview syllabus.

## Key Takeaways

- dbt = transformation + engineering discipline in the warehouse; it never extracts or loads.
- Materialization and incremental strategy choices are cost decisions — interviewers want the trade-offs, not definitions.
- Tests in `dbt build`, refs for lineage, and slim CI are the three practices that signal production experience.

## Resources

- dbt documentation — https://docs.getdbt.com/
- dbt models documentation — https://docs.getdbt.com/docs/build/models
- dbt tests documentation — https://docs.getdbt.com/docs/build/tests
- dbt Incremental Models Documentation — https://docs.getdbt.com/docs/build/incremental-models
- dbt Snapshots Documentation — https://docs.getdbt.com/docs/build/snapshots
