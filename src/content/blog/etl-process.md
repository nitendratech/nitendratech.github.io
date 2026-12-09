---
title: "What is ETL (Extract, Transform and Load) Process?"
description: "What ETL is and how it works — the extract, transform, and load steps explained, common data sources and transformations, and popular ETL tools like Informatica, Talend, AWS Glue, and Apache Spark."
pubDate: 2021-08-18
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "ETL"
tags: ["etl", "data-pipeline", "batch-processing"]
image: "/images/featured/etl-process.jpg"
imageAlt: "What is ETL (Extract, Transform and Load) Process?"
---

ETL stands for extract, transform, and load. It is the process of taking data from source systems, reshaping and cleaning it, and loading it into a target system where it can be queried, reported on, or consumed by another application. ETL is the backbone of the data warehouse, but the pattern is broader than warehousing: any time data moves between two systems with different formats, structures, or quality standards, some form of ETL is at work.

Business users rarely see this process, yet it determines whether the numbers on a dashboard can be trusted. A well-built ETL pipeline runs on a schedule, handles failures without duplicating data, records what it processed, and produces the same result when it is rerun. Those operational properties matter as much as the transformations themselves, and they separate production pipelines from one-off scripts.

## How ETL Works

The three steps usually run in sequence for a given batch of data, although modern pipelines often overlap them, streaming records through transformation as they arrive rather than waiting for a complete extract.

### Extraction

Extraction reads data from source systems and lands it, typically in a staging area, with minimal change. The guiding principle is to obtain the data efficiently while placing as little load as possible on the source, because source systems usually serve live applications whose performance must not suffer for reporting.

Common sources include the following.

- [Relational databases (SQL)](/blog/learn-sql/) such as operational transaction systems
- [NoSQL databases](/blog/nosql-databases/) and document stores
- APIs exposed by internal services and third-party providers
- Flat files in CSV and TSV formats delivered by partners or legacy systems
- Semi-structured files such as JSON and XML
- Columnar and binary formats such as Parquet, ORC, and Protocol Buffers

Extraction strategy depends on volume and change rate. A full extract copies the entire table and suits small reference data. An incremental extract copies only rows created or changed since the last run, identified by a timestamp, a sequence, or a change data capture (CDC) feed from the source database log. Incremental extraction is essential at scale, but it introduces hard questions: how are deletes captured, what happens when a source record is updated late with an old timestamp, and how does the pipeline recover if a run is missed? Answering those questions explicitly is part of designing the pipeline, not an afterthought.

### Transformation

Transformation converts extracted data into the shape and quality the target requires. Some sources need almost no transformation, while others need extensive cleansing and restructuring. Common transformations include the following.

- Cleansing and validating data, and rejecting or quarantining records that fail quality rules
- Selecting needed columns and applying business rules
- Translating coded values into descriptive values, and standardizing formats such as dates and currencies
- Deriving new columns from existing values, and splitting or concatenating columns
- Removing duplicates and resolving conflicting records from multiple sources
- Joining data from multiple sources and performing lookups against reference data
- Aggregating data through rollups and summaries
- Generating surrogate keys that remain stable even when source system keys change
- Pivoting and transposing data to improve usability for reporting

Order matters. Deduplication before a join prevents row multiplication; validation before aggregation prevents bad records from contaminating totals. A practical pattern is to transform in layers: land the raw data unchanged, build a cleansed layer with standardized types and keys, and then build modeled tables shaped for consumption. Keeping the raw layer makes reprocessing possible when a transformation bug is found, because the pipeline can replay history instead of asking the source system for data it may no longer hold.

```sql
-- Cleansed layer: standardize types, drop exact duplicates,
-- and keep only the latest version of each order.
SELECT order_id, customer_id, CAST(order_total AS DECIMAL(12,2)) AS order_total,
       CAST(updated_at AS TIMESTAMP) AS updated_at
FROM (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY order_id ORDER BY updated_at DESC) AS rn
  FROM staging.orders_raw
) latest
WHERE rn = 1 AND order_id IS NOT NULL;
```

### Load

The load step writes transformed data into the target platform, which may be a [data warehouse](/blog/enterprise-data-warehouse/), a data lake on object storage such as Amazon S3, or another operational system. Loading patterns mirror extraction patterns: a full load replaces the target table, an incremental load appends new records, and an upsert merges changes into existing rows by key. For dimension tables, slowly changing dimension handling decides whether an updated attribute overwrites history or creates a new versioned row.

Idempotency is the property to design for. If a load fails halfway and the job reruns, the target must end in the same state as a single successful run, with no duplicated or half-written partitions. Writing to a staging table and swapping it in atomically, or overwriting a single date partition rather than appending blindly, are standard ways to achieve this.

## ETL Versus ELT

Cloud data warehouses changed the economics of where transformation happens. In the ELT pattern, data is extracted and loaded into the warehouse in raw form first, and transformation runs afterward using the warehouse's own compute, often with SQL-based tools such as dbt. ELT simplifies the pipeline and preserves raw data for reprocessing, but it moves unvalidated data into the warehouse and can shift cost onto warehouse compute. ETL remains preferable when data must be cleansed or masked before it lands, when transformation needs a processing engine such as Spark for very large or unstructured data, or when the target is not a warehouse at all. Many production platforms use both patterns in different parts of the same architecture.

## ETL Tools

Tool choice depends on data volume, latency requirements, cloud or on-premises constraints, regulatory limits, and the skills available on the team. Representative options by category include the following.

- **Traditional ETL platforms:** Informatica PowerCenter, Talend, Pentaho Data Integration, and Oracle Data Integrator
- **Cloud-native services:** [AWS Glue](/blog/aws-glue-interview/), Google Cloud Dataflow, and Azure Data Factory
- **Code-first processing:** Apache Spark, commonly paired with object storage and table formats for lakehouse pipelines
- **ELT transformation:** dbt, which runs SQL transformations inside the warehouse after loading

Note that warehouse platforms such as Snowflake, Teradata, and Vertica are targets and compute engines rather than ETL tools in themselves, although each offers loading and transformation features that pipelines use.

## Operational Practices That Matter

Orchestration, monitoring, and data quality checks decide whether a pipeline survives contact with production. Schedule jobs with an orchestrator that manages dependencies and retries, alert on failure and on abnormal row counts, and record lineage so an analyst can trace a reported number back to its sources. Validate at each layer boundary: row counts and key uniqueness after extraction, business rules after transformation, and reconciliation totals after load. Finally, plan for schema change, because source systems will add columns and change types without asking. Pipelines that fail loudly on unexpected schema, rather than silently dropping data, protect every downstream consumer.

## Related Reading

- [What is ETL Testing and its Importance?](/blog/etl-testing/) — An introduction to ETL testing and its importance — what ETL is, why ETL testing is needed, the documents and inputs required, and the main types…
- [Data Profiling: Foundation for Reliable Data Engineering and Analytics](/blog/learn-data-profiling/) — What data profiling is, why it matters for data engineering, its three types — structure, content, and relationship discovery — the tools and…

## Key Takeaways

- ETL extracts data from source systems, transforms it to a clean and consistent shape, and loads it into a target platform.
- Incremental extraction and CDC reduce source load, but deletes, late updates, and missed runs must be handled by design.
- Layered transformation — raw, cleansed, then modeled — preserves the ability to reprocess history when logic changes.
- Idempotent loads make reruns safe, so a failed job can be retried without duplicating data.
- ELT moves transformation into the warehouse; ETL remains the right choice when data must be cleaned before it lands or processed outside the warehouse.

## Resources

- AWS Documentation: What Is ETL? — https://aws.amazon.com/what-is/etl/
- Google Cloud: What Is ETL? — https://cloud.google.com/learn/what-is-etl
- Apache Spark Documentation — https://spark.apache.org/docs/latest/
- dbt Documentation — https://docs.getdbt.com/
