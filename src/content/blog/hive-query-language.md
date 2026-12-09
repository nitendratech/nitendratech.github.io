---
title: "Introduction to Hive Query Language(HQL)"
description: "An introduction to Hive Query Language (HQL) with hands-on examples — changing the default metastore, creating databases and tables, loading CSV data into HDFS-backed tables, and querying, joining, and aggregating data."
pubDate: 2018-01-28
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "sql", "batch-processing"]
image: "/images/featured/hive-query-language.jpg"
imageAlt: "Introduction to Hive Query Language(HQL)"
---

[Apache Hive](/blog/apache-hive/) is a data warehouse system built for large-scale data summarization, ad hoc query, and analysis. Hive Query Language, usually called HiveQL or HQL, is the SQL-like language used to define tables over files and query those files without writing a distributed program by hand.

HiveQL matters in data engineering because it separates the logical table from the physical files underneath it. Analysts write familiar SELECT statements, while the engine plans execution over distributed storage. That separation made Hive a standard access layer for data lakes, and the same ideas still shape table formats and query engines today.

## How HiveQL Works

Hive stores table definitions, column types, partitions, and file locations in a metastore. The data itself stays in files, historically in HDFS and now commonly in object storage. When a query arrives, Hive parses HiveQL, checks it against the metastore, builds an execution plan, and runs that plan on an execution engine.

Modern Hive deployments use Apache Tez or Apache Spark as execution engines rather than the original MapReduce path. The language and metastore concepts remain recognizable across those engines. A data engineer therefore needs to understand both the SQL surface and the storage layout that determines scan cost.

## The Metastore and Changing the Default

A fresh Hive installation uses an embedded Apache Derby database as its metastore. Derby suits a single-user test setup, but it does not suit concurrent production access. Production deployments point Hive at a relational database such as MySQL or PostgreSQL and run a standalone metastore service.

Configuration lives in the hive-site.xml file in the Hive configuration directory. The following example shows the classic properties for a MySQL-backed metastore. Credentials belong in a protected configuration source in real environments, never in a shared repository.

```xml
<configuration>
  <property>
    <name>javax.jdo.option.ConnectionURL</name>
    <value>jdbc:mysql://mysql-host:3306/hive?createDatabaseIfNotExist=true</value>
  </property>
  <property>
    <name>javax.jdo.option.ConnectionDriverName</name>
    <value>com.mysql.cj.jdbc.Driver</value>
  </property>
  <property>
    <name>javax.jdo.option.ConnectionUserName</name>
    <value>hive_user</value>
  </property>
  <property>
    <name>javax.jdo.option.ConnectionPassword</name>
    <value>change-me</value>
  </property>
</configuration>
```

## Creating Databases and Tables

A Hive database is a namespace for tables, and it maps to a directory in the warehouse location. Creating one is a single statement, and selecting it sets the default namespace for later statements in the session.

```sql
CREATE DATABASE IF NOT EXISTS testdb;
USE testdb;
SHOW DATABASES;
SHOW TABLES;
```

Hive supports two table types that every engineer must distinguish. A managed table, also called an internal table, owns its data, so dropping the table deletes the underlying files. An external table points at data managed elsewhere, so dropping the table removes only the metastore definition and leaves the files in place.

External tables fit data lake practice because ingestion jobs, other engines, and retention policies often manage files independently of Hive. Managed tables fit curated warehouse datasets where Hive controls the full lifecycle. Choosing wrongly creates either accidental data deletion or orphaned files that nobody owns.

## Loading CSV Data into a Table

Consider sample driver and timesheet files in comma-separated format. The table definition declares column names and types, the row format, the field delimiter, the storage format, and a property that skips the header line.

```sql
CREATE TABLE IF NOT EXISTS drivers_int (
  driverId INT,
  name STRING,
  ssn BIGINT,
  location STRING,
  certified STRING,
  wageplan STRING
)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
STORED AS TEXTFILE
TBLPROPERTIES ('skip.header.line.count' = '1');
```

Each clause carries a consequence. The delimited row format tells Hive how to split a line into fields, but it handles quoted commas poorly, so production CSV ingestion usually needs a proper SerDe or a conversion step. The text file format stores rows as plain lines, which is simple and debuggable but slow and large compared with columnar formats.

The LOAD DATA statement moves or copies a file into the table location. With a path inside HDFS, Hive moves the file, so the source path disappears after loading. The OVERWRITE keyword replaces existing table data instead of appending another file beside it.

```sql
LOAD DATA INPATH '/user/maria_dev/drivers.csv'
OVERWRITE INTO TABLE drivers_int;

SELECT * FROM drivers_int LIMIT 10;
```

A second table holds weekly timesheet records for the same drivers. Keeping drivers and timesheets separate mirrors how source systems deliver dimension and fact data at different grains and cadences.

```sql
CREATE TABLE IF NOT EXISTS timesheet_int (
  driverId INT,
  week INT,
  hours_logged INT,
  miles_logged INT
)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
STORED AS TEXTFILE
TBLPROPERTIES ('skip.header.line.count' = '1');

LOAD DATA INPATH '/user/maria_dev/timesheet.csv'
OVERWRITE INTO TABLE timesheet_int;
```

## Inspecting Table Definitions

Two describe commands cover most inspection needs. The plain form lists columns and types. The extended form adds storage location, file format, table properties, and partition information, which helps when a query reads unexpected data.

```sql
DESCRIBE drivers_int;
DESCRIBE EXTENDED drivers_int;
SHOW CREATE TABLE drivers_int;
```

## Querying, Aggregating, and Joining

HiveQL supports the core of analytical SQL, including filtering, grouping, aggregation, joins, subqueries, and window functions. The following query totals hours and miles per driver across all recorded weeks.

```sql
SELECT driverId,
       SUM(hours_logged) AS total_hours,
       SUM(miles_logged) AS total_miles
FROM timesheet_int
GROUP BY driverId
LIMIT 10;
```

Aggregation reduces the timesheet grain from one row per driver per week to one row per driver. Joining that result back to the driver table attaches the driver name for reporting. Aggregating before the join keeps the join input small, which is a standard optimization pattern in distributed SQL.

```sql
SELECT d.driverId, d.name, t.total_hours, t.total_miles
FROM drivers_int d
JOIN (
  SELECT driverId,
         SUM(hours_logged) AS total_hours,
         SUM(miles_logged) AS total_miles
  FROM timesheet_int
  GROUP BY driverId
) t ON d.driverId = t.driverId
LIMIT 10;
```

Selecting distinct values follows the same pattern as standard SQL. A DISTINCT clause removes duplicate combinations of the selected columns, and it triggers a shuffle, so engineers apply it deliberately rather than as a habit. Grouping by a key and aggregating is usually clearer when the goal is one row per entity.

Window functions answer ranking questions without self-joins. The query below finds the second-highest distinct salary by ranking grouped salaries in descending order and filtering on the rank.

```sql
SELECT salary
FROM (
  SELECT salary,
         ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num
  FROM employee
  GROUP BY salary
) ranked
WHERE row_num = 2;
```

Ordering direction matters here. Ranking in ascending order and picking the second row returns the second-lowest salary, which is a common error in copied examples. Engineers should test ranking queries against a small dataset with known answers before trusting them in a report.

## Changing Tables with ALTER

HiveQL alters table structure through ALTER TABLE statements. Renaming a table updates the metastore entry and, for managed tables, the warehouse directory. Changing a column type updates the definition, but existing files keep their original bytes, so an incompatible change produces nulls or read errors rather than converted values.

```sql
ALTER TABLE hive_table_name RENAME TO new_table_name;
ALTER TABLE employee CHANGE salary salary BIGINT;
```

## File Formats, Partitioning, and Performance

Text files suit examples, but production [Hive tables](/blog/apache-hive-tables/) use columnar formats. Apache ORC is Hive's native columnar format and supports compression, predicate pushdown, and column projection. Apache Parquet is the other common choice, especially where Spark and other engines share the same tables.

| Choice | Strength | Trade-off |
| --- | --- | --- |
| TextFile | Simple, human-readable | Large scans, no column pruning |
| ORC | Strong Hive integration | Less universal outside Hive |
| Parquet | Broad engine support | Tuning differs by engine |
| Partitioning | Skips whole directories | Too many partitions hurt planning |
| Bucketing | Faster joins on the bucket key | Requires a fixed bucket count |

Partitioning splits a table into directories by column values, most often by date. A query filtering on the partition column reads only matching directories, which cuts scan volume sharply on large tables. Partitioning by a high-cardinality column such as a user identifier creates excessive small directories and slows the metastore, so partition keys should stay low-cardinality and align with common filters.

Small files are the other classic Hive problem. Thousands of tiny files force the engine to schedule excessive tasks and pressure the NameNode or object store listing. Compaction jobs, sensible write parallelism, and periodic rewrites keep file sizes in an efficient range.

## Common Pitfalls

Several mistakes recur in Hive work. Loading data into a managed table and later dropping the table deletes files that another team expected to keep. Filtering on a function of a partition column defeats partition pruning because the engine cannot map the expression to directories. Comparing strings to numbers without an explicit cast produces surprising results because Hive applies implicit conversion rules.

## Where HiveQL Fits Today

Hive's role has shifted as lakehouse table formats and newer engines matured, but HiveQL skills transfer directly. The metastore model underlies how many engines discover tables. Partition pruning, columnar storage, aggregate-before-join, and schema discipline remain core data engineering judgment regardless of engine.

## Related Reading

- [Essential Hive Query Language (HQL) Interview Questions](/blog/hql-interview-questions/) — Interview questions focused on Hive Query Language (HQL) — running scripts, managing tables and partitions, strict mode, CAST, GROUP BY, and more.
- [Top 60 + Apache Hive Interview Questions](/blog/apache-hive-interview-questions/) — Answers to 60+ Apache Hive interview questions covering the Hive data model, metastore, managed and external tables, partitions and buckets,…
- [Hive Tutorials](/blog/hive-tutorials/) — An index of Apache Hive tutorials — basic concepts like Hive Query Language, tables, and partitions, plus advanced topics like vectorization, Hive…
- [Running Hive Queries using Shell scripts](/blog/hive-queries-shell-scripts/) — How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and…

## Key Takeaways

- HiveQL queries files through table definitions stored in a metastore, separating logical tables from physical storage.
- Managed tables own their data and delete files on drop, while external tables leave files in place.
- LOAD DATA moves HDFS files into a table, and OVERWRITE replaces existing data.
- Aggregating before joining keeps join inputs small and queries efficient.
- Columnar formats, date partitioning, and controlled file sizes determine most Hive performance outcomes.
- Schema changes, null handling, and partition filter expressions need deliberate testing.

## Resources

- Apache Hive Language Manual — https://cwiki.apache.org/confluence/display/Hive/LanguageManual
- Apache Hive DDL Documentation — https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL
- Apache Hive Metastore Administration — https://cwiki.apache.org/confluence/display/Hive/AdminManual+MetastoreAdmin
- Apache ORC Documentation — https://orc.apache.org/docs/
