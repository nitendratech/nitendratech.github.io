---
title: "Types of Table in Apache Hive"
description: "The two types of tables in Apache Hive — managed (internal) tables and external tables — how each one treats the data and schema when the table is dropped, and when to use each type."
pubDate: 2021-06-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "batch-processing", "data-engineering"]
image: "/images/featured/apache-hive-tables.jpg"
imageAlt: "Types of Table in Apache Hive"
---

[Apache Hive](/blog/apache-hive/) has two table types: managed tables, also called internal tables, and external tables. The distinction sounds minor, but it controls one of the most consequential questions in a data platform: who owns the data, and what happens to it when somebody runs a DROP TABLE statement. Getting this choice wrong has deleted production datasets in real organizations, and getting it right is a basic mark of operational maturity in a Hive environment.

Both table types store their schema in the Hive metastore, and both follow the schema-on-read principle. Hive does not parse and rewrite your files when you register them. It records where the data lives and how to interpret it, then applies that interpretation when a query runs. The difference between the two types is not how data is read. The difference is lifecycle ownership: whether Hive manages the underlying files as its own, or merely points at files that belong to some other system.

## Managed Tables

A managed table is the default in Hive. When you create one without specifying a location, Hive creates a directory for it inside the warehouse directory, typically under a path derived from the database and table name. From that moment, Hive treats the files in that directory as its own property. Loading data into a managed table moves or copies files into that warehouse location, depending on whether the source is local or already in HDFS.

The defining behavior appears when the table is dropped. Dropping a managed table deletes both the schema from the metastore and the data files from storage. There is no separation between the table definition and the data. If HDFS trash is enabled, the files may sit in trash for a retention period, and the PURGE option on DROP TABLE skips the trash entirely, but the intent is clear: the table and its data share one lifecycle.

```sql
CREATE TABLE employee (
  first_name STRING,
  last_name  STRING,
  salary     DOUBLE
)
STORED AS ORC;
```

Managed tables are the right choice when Hive is the system of record for the data. Intermediate tables in a transformation pipeline, curated tables that only Hive and engines reading the metastore consume, and temporary working tables all fit this model. Because Hive owns the lifecycle, cleanup is automatic and there are no orphaned directories left behind when a table is retired.

Managed tables are also a prerequisite for Hive ACID transactions. Full ACID tables, which support row-level INSERT, UPDATE, and DELETE with transactional guarantees, must be managed tables stored in ORC format. External tables cannot participate in Hive's transactional machinery, because Hive cannot guarantee the integrity of files that another process might modify behind its back.

## External Tables

An external table registers a schema in the metastore and points it at a location that Hive does not own. You normally specify that location explicitly, although Hive will create a directory in the warehouse if you omit it. The files can be produced by an ingestion tool, another processing engine, or a completely separate team. Hive reads them in place and never assumes exclusive control.

Dropping an external table removes only the schema from the metastore. The data files remain exactly where they were, untouched. This is the behavior you want when the same dataset is shared: multiple schemas or views over one set of files, data that other programs read directly, or raw landing-zone data that must survive any amount of schema experimentation on top of it.

```sql
CREATE EXTERNAL TABLE employee_ext (
  first_name STRING,
  last_name  STRING,
  salary     DOUBLE
)
STORED AS PARQUET
LOCATION 's3://data-lake/raw/employee/';
```

External tables dominate in cloud data lakes for a practical reason. Data lands in object storage such as S3, ADLS, or GCS, written by ingestion frameworks and read by several engines: Hive, [Spark](/blog/hive-hdp3-apache-spark/), Trino, and others. No single engine owns those files, so registering them as external tables keeps the metastore as a catalog rather than a landlord. Dropping and recreating the table definition becomes a safe, routine operation, which matters when schemas evolve or a table definition needs to be rebuilt.

One caution deserves emphasis. Because Hive does not own external data, it also does not protect it. Retention, access control, and cleanup of the underlying files are your responsibility.

## Managed vs External at a Glance

| Aspect | Managed Table | External Table |
| --- | --- | --- |
| Data location | Warehouse directory managed by Hive | Any location, specified by LOCATION |
| DROP TABLE effect | Schema and data both deleted | Schema deleted, data retained |
| Data ownership | Hive owns the lifecycle | External system owns the files |
| ACID transactions | Supported (ORC format) | Not supported |
| Typical use | Curated tables, intermediates, system of record | Shared datasets, raw landing zones, multi-engine access |

## Partitioning and Bucketing

Table type is only one of two structural decisions. The other is how the data is physically organized, and Hive offers partitioning and bucketing for that purpose.

Partitioning splits a table into directories based on the values of one or more columns, most commonly a date. A query that filters on the partition column reads only the matching directories, a behavior called partition pruning. Partitioning is the single most effective performance lever in Hive, but it has a failure mode: partitioning on a high-cardinality column such as a user ID creates millions of tiny directories and files, which overwhelms the metastore and the NameNode. Partition on low-cardinality columns, usually dates, and keep the partition count in the thousands rather than the millions.

Bucketing takes the opposite approach. It hashes rows on a column into a fixed number of files, so rows with the same key land in the same bucket. Bucketing helps when queries repeatedly join or sample on that key, because the engine can match buckets instead of shuffling all the data. It is also the traditional layout for ACID tables. In practice, partitioning is used almost everywhere, while bucketing is applied selectively where join performance justifies the extra design constraint.

## How This Maps to Lakehouse Table Formats

Modern lakehouse formats such as Apache Iceberg, Delta Lake, and Apache Hudi have largely absorbed the problem that managed and external tables were solving. In a lakehouse, data files live in object storage and a catalog, the successor to the Hive metastore, tracks table metadata, snapshots, and schema versions. The table format itself provides ACID transactions, schema evolution, and time travel on top of files that no single engine owns.

In that world, the managed-versus-external question fades. Tables are effectively external, since the files sit in shared object storage, but the format layer restores the guarantees that external tables lacked: transactional writes, safe deletes, and controlled lifecycle through snapshot expiration and file cleanup jobs. If you are designing a new platform today, a lakehouse format on object storage with a proper catalog is the default answer. If you are operating an existing Hive warehouse, the managed and external distinction still governs what a DROP TABLE will do, and every engineer on the team should know which tables are which before running one.

## Choosing the Right Type

Use a managed table when Hive is the system of record, when the data is temporary or intermediate, when you need ACID transactions, or when you want lifecycle cleanup handled for you. Use an external table when the data is shared across engines or teams, when it must survive the table definition, when another system produces and owns the files, or when you are iterating on schemas over a fixed dataset.

The safest operational habit is simple. Default to external tables for anything that arrives from outside Hive, reserve managed tables for data Hive itself creates and owns, and check the table type before dropping anything.

## Related Reading

- [Top 60 + Apache Hive Interview Questions](/blog/apache-hive-interview-questions/) — Answers to 60+ Apache Hive interview questions covering the Hive data model, metastore, managed and external tables, partitions and buckets,…
- [Running Hive Queries using Shell scripts](/blog/hive-queries-shell-scripts/) — How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and…
- [Partitions in Apache Hive](/blog/partitions-apache-hive/) — What Hive partitions are and how they segment table data into directories, how to create a partitioned table, set the maximum number of…
- [Introduction to Hive Query Language(HQL)](/blog/hive-query-language/) — An introduction to Hive Query Language (HQL) with hands-on examples — changing the default metastore, creating databases and tables, loading CSV…

## Key Takeaways

- Managed and external tables differ in data ownership and DROP behavior, not in how data is read; both are schema-on-read with metadata in the metastore.
- Dropping a managed table deletes schema and data together, while dropping an external table removes only the schema and leaves the files in place.
- Hive ACID transactions require managed ORC tables, so transactional workloads dictate the managed type.
- External tables are the standard for shared cloud data lakes where several engines read the same files in object storage.
- Partition on low-cardinality columns such as dates for pruning, and reserve bucketing for repeated join or sampling keys.
- Lakehouse formats such as Iceberg, Delta Lake, and Hudi combine external-style storage with transactional guarantees, superseding much of this distinction on new platforms.

## Resources

- Apache Hive Wiki: LanguageManual DDL — https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL
- Apache Hive Wiki: Hive Transactions — https://cwiki.apache.org/confluence/display/Hive/Hive+Transactions
- Apache Iceberg Documentation — https://iceberg.apache.org/docs/latest/
- Delta Lake Documentation — https://docs.delta.io/latest/index.html

---

*Originally published on nitendratech.com on 2021-06-15, updated 2024-08-03.*
