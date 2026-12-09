---
title: "What is Enterprise Data Warehouse(EDW)?"
description: "What an Enterprise Data Warehouse (EDW) is — its components, the star, snowflake, and fact constellation schemas, and data integration patterns: ETL, ELT, and CDC."
pubDate: 2018-07-07
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Warehouse"
tags: ["data-warehouse", "data-storage", "data-engineering"]
image: "/images/featured/enterprise-data-warehouse.jpg"
imageAlt: "What is Enterprise Data Warehouse(EDW)?"
---

An Enterprise Data Warehouse (EDW) is a centralized platform that collects data from an organization's operational systems, conforms it to shared definitions, and stores current and historical data for reporting and analysis. It exists to separate analytical workloads from transaction processing. Operational [databases](/blog/relational-database/) are optimized to record one transaction at a time correctly. A warehouse is optimized to scan, join, and aggregate large volumes of history so the business can answer questions such as how revenue, risk, or customer behavior changed over time.

The word enterprise carries the real weight. A departmental data mart answers one team's questions with that team's definitions. An EDW establishes conformed dimensions and agreed measures, so finance, marketing, and operations compute the same revenue number from the same customer and product definitions. That consistency, more than any single technology choice, is what makes a warehouse an enterprise asset.

## Core Components of an Enterprise Data Warehouse

A warehouse is an architecture, not only a database. Its components work together to move data from sources to decisions.

- **Source systems.** Transactional applications, CRM and ERP platforms, files, APIs, and event streams that generate the raw data.
- **Staging area.** A landing layer that stores data as extracted, before transformation. Staging isolates the warehouse from source volatility, supports restart and replay, and preserves an auditable copy of what arrived.
- **Data integration layer.** [ETL](/blog/etl-process/) or ELT processes that cleanse, conform, deduplicate, and load data into warehouse structures, applying business rules and data quality checks.
- **Warehouse storage.** The conformed historical store, modeled either as normalized subject-area tables, dimensional star schemas, or a layered combination of both.
- **Metadata and catalog.** Definitions, lineage, ownership, and quality metrics that tell consumers what each table and column means and where it came from.
- **Access layer.** SQL query engines, OLAP (Online Analytical Processing) tools, BI dashboards, data marts, and semantic layers that present governed measures to analysts and applications.

## Dimensional Modeling: Facts and Dimensions

Most warehouses present data dimensionally because business questions are dimensional. A fact table stores measurable events, such as sales, payments, or claims, with numeric measures and foreign keys. Dimension tables store the descriptive context for those events, such as customer, product, store, and date. Analysts filter and group facts by dimension attributes, which maps directly to how business users phrase questions.

Grain is the foundational design decision. The grain declares exactly what one row in the fact table represents, such as one row per order line. Every measure and dimension in the table must be true at that grain. Warehouses that skip an explicit grain declaration accumulate double counting and irreconcilable totals that no query rewrite can fix.

### Star schema

A star schema places one fact table at the center with denormalized dimension tables radiating from it, so the diagram resembles a star. Dimension attributes, including hierarchies such as city, state, and country, live in a single table per dimension. Queries join the fact table directly to each dimension, which keeps SQL simple and lets query optimizers work with few joins.

A common misconception deserves correction. Fact tables in a star schema are not in third normal form (3NF), and dimensions are deliberately denormalized. The design trades storage redundancy in dimensions for query simplicity and performance, which is the correct trade for read-heavy analytical workloads. Normalization serves transactional systems, where update anomalies matter. Dimensional modeling serves analysis, where consistent, fast aggregation matters.

![Star Schema Data Model](/images/Star_Schema_Data_Model_drawio.png)

### Snowflake schema

A snowflake schema normalizes dimension tables into sub-dimension tables, so each level of a hierarchy lives in its own table. Storage redundancy falls, but queries need more joins and become harder for analysts to write correctly. Snowflaking earns its complexity in specific cases that Ralph Kimball identified, including very large customer dimensions where most rows carry little detail, financial product dimensions whose attributes differ sharply by product type, and multi-enterprise calendar dimensions where each organization keeps its own fiscal periods and holidays. Outside such cases, the star schema's simplicity usually wins.

### Fact constellation schema

A fact constellation, also called a galaxy schema, contains multiple fact tables that share conformed dimension tables. Sales facts and inventory facts, for example, can share product, store, and date dimensions, which lets analysts compare measures across processes at a common grain. The cost is design complexity. Shared dimensions must be governed carefully, because a change to a conformed dimension affects every fact table that uses it.

![Data Warehouse](/images/data_Warehouse.png)

## Inmon vs. Kimball

Two schools shaped warehouse design, and modern platforms often blend them.

- **Inmon approach.** Bill Inmon defined the warehouse as subject-oriented, integrated, nonvolatile, and time-variant. Data lands first in a normalized enterprise model, often in 3NF, and dimensional data marts are derived from it. This favors enterprise consistency and auditability, at the cost of longer time to first business value.
- **Kimball approach.** Ralph Kimball builds the warehouse bottom-up from dimensional data marts joined by conformed dimensions, organized around business processes. This delivers usable analytics faster, provided dimension conformance is enforced across marts.

## Data Integration Patterns

### Extract, Transform, Load (ETL)

In ETL, data is extracted from sources, transformed in a separate processing engine or staging area, and then loaded into the warehouse in its final modeled form. ETL suits cases where transformations are complex, where sensitive data must be masked before it lands, or where the warehouse platform should not carry transformation compute.

### Extract, Load, Transform (ELT)

In ELT, data is extracted and loaded into the warehouse or lakehouse in raw form first, then transformed in place using the platform's own compute. Cloud warehouses with elastic, separated storage and compute made ELT the common default, because raw data remains available for reprocessing and transformations run where the data already sits. The risk is governance: raw layers without access controls and retention rules become ungoverned copies of sensitive source data.

### Change Data Capture (CDC)

CDC captures row-level inserts, updates, and deletes from source database transaction logs and applies them to the warehouse continuously or in frequent micro-batches. Log-based CDC avoids heavy polling queries against operational systems and supports near-real-time reporting. It also demands careful handling of deletes, schema changes, late-arriving updates, and exactly-once or idempotent application, because replaying a change stream must not corrupt warehouse history.

## Cloud Enterprise Data Warehouses

Cloud platforms changed warehouse economics by separating storage from compute. Storage scales cheaply for history, while compute scales up for peak query load and down or off when idle. Managed services also absorb patching, backup, and much of performance tuning. The architectural obligations do not disappear. Cost governance becomes a first-class concern, because an unoptimized query now spends money directly. Workload management, result caching, clustering or partitioning design, and query monitoring replace the old fixed-capacity planning.

## Governance, Quality, and Security

An EDW concentrates an organization's most sensitive historical data, so governance is structural, not decorative.

- **Access control.** Role-based permissions, row-level and column-level security, and masking for sensitive attributes such as personal or financial data.
- **Data quality.** Reconciliation totals against sources, freshness checks, uniqueness and referential checks, and quarantine paths for records that fail validation.
- **Lineage and metadata.** End-to-end tracing from report back to source, so an auditor or analyst can explain any number.
- **Slowly changing dimensions.** Explicit policies for how dimension attribute changes are historized, commonly Type 1 overwrite or Type 2 versioned rows with effective dates, chosen per attribute with the business.
- **Retention and compliance.** Legal hold, privacy deletion, and archival rules applied consistently across raw, conformed, and mart layers.

## Related Reading

- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — The layers of an Enterprise Data Warehouse (EDW) explained — the Integration Layer in near 3NF, the Semantic Layer of views for BI access, and the…
- [Important Data Warehouse Interview Questions](/blog/data-warehouse-interview/) — Important data warehouse interview questions and answers covering what a data warehouse is, its three-tier architecture, metadata, schemas, tables…
- [Data Profiling: Foundation for Reliable Data Engineering and Analytics](/blog/learn-data-profiling/) — What data profiling is, why it matters for data engineering, its three types — structure, content, and relationship discovery — the tools and…
- [What is Enterprise Software?](/blog/enterprise-software/) — What enterprise software is, what counts as an enterprise, and the common types organizations use — HR management, payroll, email systems,…

## Key Takeaways

- An EDW centralizes current and historical data under conformed definitions, separating analytical workloads from transaction processing.
- Its components span sources, staging, integration, storage, metadata, and the access layer, including OLAP and BI tools.
- Star schemas pair a central fact table with denormalized dimensions; fact tables are not 3NF, and declared grain prevents double counting.
- Snowflake and fact constellation schemas solve specific problems at the cost of additional joins and design complexity.
- Inmon builds a normalized enterprise model first, while Kimball builds dimensional marts on conformed dimensions; layered platforms often combine both.
- ETL, ELT, and CDC each fit different latency, governance, and platform conditions, and cloud warehouses shift the focus to cost and workload governance.

## Resources

- Kimball Group, Dimensional Modeling Techniques — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/
- Oracle, Data Warehousing Concepts — https://docs.oracle.com/en/database/oracle/oracle-database/19/dwhsg/introduction-data-warehouse-concepts.html
- Microsoft, Data Warehouse Architecture — https://learn.microsoft.com/en-us/azure/architecture/data-guide/relational-data/data-warehouse
- Amazon Web Services, What Is a Data Warehouse? — https://aws.amazon.com/data-warehouse/

---

*Originally published on nitendratech.com on 2018-07-07, updated 2024-02-18.*
