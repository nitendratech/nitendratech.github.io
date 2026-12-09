---
title: "Apache Sqoop Tutorial"
description: "A hands-on Apache Sqoop tutorial: connect to MySQL, list databases and tables, import to HDFS, control parallelism, and handle tables with no primary key."
pubDate: 2019-11-04
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Apache Sqoop"
tags: ["etl", "batch-processing", "data-engineering"]
image: "/images/featured/apache-sqoop-tutorial.jpg"
imageAlt: "Apache Sqoop Tutorial"
---

Apache Sqoop is a bulk data transfer tool that moves data between relational databases and the Hadoop ecosystem. It imports tables from systems such as MySQL, PostgreSQL, Oracle, and SQL Server into [HDFS](/blog/hadoop-hdfs/), [Hive](/blog/apache-hive/), or [HBase](/blog/apache-hbase/), and it exports data in the other direction. Sqoop generates a MapReduce job for each transfer, so the work runs in parallel across the cluster instead of through a single client process.

One fact must frame any current use of this tutorial. The Apache Software Foundation retired Sqoop to the Apache Attic in 2021, which means the project receives no new releases, no security fixes, and no active maintenance. The commands below remain useful for understanding legacy [Hadoop](/blog/apache-hadoop-hdfs-commands/) pipelines and for operating clusters that still run Sqoop, but new ingestion work should start with a maintained alternative. The final section covers those options.

## How Sqoop Works

Sqoop connects through JDBC, inspects the table metadata, and generates Java code that reads rows and writes them to the target. For an import, it splits the table into ranges, and each mapper runs a query for its range and writes one output file. The result is a directory of part files plus a `_SUCCESS` marker. DistCp copies data between Hadoop clusters, while Sqoop transfers data between Hadoop and a relational database.

Output formats include delimited text, Avro, Parquet, and Hadoop SequenceFiles. Delimited text is the default and the easiest to inspect, but it carries no schema and breaks when text columns contain the delimiter. Avro and Parquet preserve types and suit downstream processing far better. Choosing a binary format at import time avoids a fragile parsing step later in the pipeline.

## Checking the Version and Adding a JDBC Driver

The first step on any cluster is confirming what is installed.

```bash
sqoop version
```

Sqoop ships without database drivers, so the JDBC driver for the source database must be placed on its classpath. For MySQL, that means copying the MySQL Connector/J jar into the Sqoop library directory.

```bash
cp mysql-connector-j.jar "$SQOOP_HOME/lib/"
```

Driver versions matter. A driver too new for the cluster's Sqoop and Java versions can fail with class-loading errors that look like connection problems, so legacy clusters often pin specific driver versions.

## Listing Databases and Tables

Before importing anything, Sqoop can enumerate what the source database contains. The `list-databases` tool shows the databases on a server, and `list-tables` shows the tables in one database.

```bash
sqoop list-databases \
  --connect jdbc:mysql://localhost:3306/ \
  --username sqoop_user --password-file /path/to/password.txt

sqoop list-tables \
  --connect jdbc:mysql://localhost:3306/employees \
  --username sqoop_user --password-file /path/to/password.txt
```

The examples in this tutorial use the MySQL employees sample database, which contains tables such as `employees`, `departments`, `salaries`, and `titles`. The `--password-file` option reads the password from a file instead of the command line. Passwords typed directly into commands appear in shell history and process listings, so production jobs should use a password file with restricted permissions, or the `-P` option that prompts for the password interactively.

## Importing a Table into HDFS

The `import` tool copies one table into an HDFS directory.

```bash
sqoop import \
  --connect jdbc:mysql://localhost:3306/employees \
  --username sqoop_user --password-file /path/to/password.txt \
  --table employees \
  --target-dir /database/employees/employees
```

Sqoop reads the table definition, chooses a split column, and launches mapper tasks that each import a range of rows. By default, four mappers run, so the target directory holds four part files. The import fails if the target directory already exists, which protects against accidental overwrites but forces pipelines to manage directory naming or delete prior output deliberately.

Listing the directory confirms the part files and the `_SUCCESS` marker, and reading the first lines of one file confirms the record layout.

```bash
hadoop fs -ls /database/employees/employees/
hadoop fs -cat /database/employees/employees/part-m-00000 | head -n 10
```

Each line is one row with comma-separated fields in column order. A text column containing a comma shifts every later field, and the corruption surfaces far downstream. A rare `--fields-terminated-by` character reduces the risk, and Avro or Parquet output removes it.

## Controlling Parallelism

The `-m` option, also written `--num-mappers`, sets how many mapper tasks share the import.

```bash
sqoop import \
  --connect jdbc:mysql://localhost:3306/employees \
  --username sqoop_user --password-file /path/to/password.txt \
  --table salaries \
  --target-dir /database/employees/salaries \
  -m 2
```

More mappers mean more parallel queries against the source database. That parallelism shortens the import, but it also multiplies load on a system that usually serves production traffic. A large import with dozens of mappers can saturate the source database or its network link and degrade the application the data came from. Sensible practice starts with a small mapper count, measures source impact, and increases only with the database owner's agreement. Running imports against a read replica, where one exists, protects the primary system further.

Parallelism also depends on data distribution. Sqoop divides the split column range into equal intervals, not equal row counts. If identifiers cluster in one part of the range, one mapper imports most rows and the job runs as long as its slowest task. The `--boundary-query` option supplies explicit minimum and maximum values when automatic boundary calculation is slow or misleading.

## Importing Tables With No Primary Key

Sqoop needs a column to split the table for parallel import, and it prefers the primary key. A table without one produces a clear error.

```text
ERROR tool.ImportTool: Error during import: No primary key could be found
for table. Please specify one with --split-by or perform a sequential
import with '-m 1'
```

Two remedies exist. The `--split-by` option names a column with a reasonably even distribution, which restores parallel import. The `-m 1` option forces a single mapper and a sequential import, which is correct but slow for a large table. Selecting a subset of columns with `--columns` works with either approach.

```bash
sqoop import \
  --connect jdbc:mysql://localhost:3306/employees \
  --username sqoop_user --password-file /path/to/password.txt \
  --table dept_emp \
  --columns "emp_no, dept_no, from_date, to_date" \
  --split-by emp_no \
  --target-dir /database/employees/dept_emp
```

A split column with heavy duplication produces skewed mapper loads, so check its distribution before the import runs.

## Incremental Imports and Exports

Full imports suit small dimension tables. Large fact tables need incremental imports, which copy only new or changed rows. Sqoop supports two modes. The `append` mode imports rows whose check column exceeds the last imported value, which fits tables with a monotonically increasing key. The `lastmodified` mode imports rows changed since a timestamp and can merge updates into the existing dataset. Both modes require the operator or the scheduler to track the `--last-value` between runs, and a missed or repeated value silently duplicates or drops data. Modern ingestion tools manage that state internally, which is a meaningful operational advantage.

The `export` tool reverses the direction, writing HDFS files into a relational table as inserts, or as updates when `--update-key` is set. Export write load on the target database needs the same care as import parallelism.

## Modern Alternatives

Because Sqoop is retired, new pipelines should use maintained tools. [Apache Spark](/blog/parallelism-apache-spark/) reads relational tables through JDBC with partitioned reads that serve the same parallel import pattern on modern clusters and lakehouse platforms. Apache NiFi provides flow-based ingestion with processors for database queries and change capture. Change data capture tools such as Debezium stream row-level changes from database logs into Kafka, which replaces repeated batch imports for tables that change continuously. Managed services, including cloud data migration and ingestion offerings from the major cloud providers and commercial ELT platforms, remove the operational burden entirely for teams that accept the cost and the data movement model.

Batch JDBC extraction remains appropriate for nightly warehouse loads. Log-based change capture fits reporting that cannot wait for a batch window. Building new work on a retired tool no longer fits either case.

## Common Pitfalls

- Running high mapper counts against a production database without measuring the impact on application traffic.
- Importing delimited text from tables whose text columns contain the delimiter, which corrupts field alignment silently.
- Placing passwords on the command line, where shell history and process listings expose them.
- Choosing a skewed split column, which leaves one mapper running long after the others finish.
- Tracking incremental import state by hand, so a failed run duplicates or skips rows without any error.
- Starting new ingestion work on Sqoop, despite its retirement to the Apache Attic in 2021.

## Related Reading

- [What are Database Keys?](/blog/database-table-keys/) — What database keys are and the main types — primary key, foreign key, natural/business key, and surrogate key — with SQL examples for defining…

## Key Takeaways

- Sqoop transfers bulk data between relational databases and Hadoop by generating parallel MapReduce jobs over JDBC.
- Apache retired Sqoop to the Apache Attic in 2021, so it receives no releases or security fixes and suits only legacy operation.
- Imports split a table by a key column across mapper tasks, and the `-m` option controls that parallelism and the resulting source load.
- Tables without a primary key need an explicit `--split-by` column or a sequential import with `-m 1`.
- Avro or Parquet output avoids the delimiter corruption risks of the default text format.
- New ingestion work belongs on maintained options such as Spark JDBC, NiFi, change data capture, or a managed ELT service.

## Resources

- Apache Sqoop, Attic Project Page — https://attic.apache.org/projects/sqoop.html
- Apache Sqoop User Guide — https://sqoop.apache.org/docs/1.4.7/SqoopUserGuide.html
- MySQL Employees Sample Database — https://dev.mysql.com/doc/employee/en/
- Apache Spark SQL, JDBC to Other Databases — https://spark.apache.org/docs/latest/sql-data-sources-jdbc.html
- Debezium Documentation — https://debezium.io/documentation/
