---
title: "Introduction to Apache Spark SQL"
description: "An introduction to Apache Spark SQL — what it is, how to interact with it using SQL and the Dataset API, creating DataFrames with SparkSession, extracting data, and saving DataFrames to persistent tables using the different SaveModes."
pubDate: 2017-10-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark SQL"
draft: false
tags: ["apache-spark", "sql", "distributed-systems", "batch-processing"]
image: "/images/featured/apache-spark-sql.jpg"
imageAlt: "Introduction to Apache Spark SQL"
---

Spark SQL is the [Apache Spark](/blog/apache-spark/) module for structured data processing. It provides a higher-level abstraction than the Spark core API: data organized into named columns with a schema, similar to a table in a relational database. Structured data in this context includes data stored in databases, Parquet, ORC, Avro, JSON, and CSV files, and other formats with a defined schema.

Spark SQL grew out of earlier work on Shark, a SQL layer built on Spark. Shark itself is long retired, and modern Spark SQL is a native part of Spark with its own optimizer and execution engine. Older material also references SchemaRDD, an early abstraction that combined row objects with a schema. SchemaRDD was replaced by DataFrames and Datasets many releases ago, so current code should not use it.

Internally, Spark SQL uses schema information to perform optimizations that the RDD API cannot. Several interfaces exist, including SQL text and the Dataset and DataFrame APIs. When Spark computes a result, the same execution engine runs regardless of which API or language expressed the computation. Developers can therefore switch between SQL and programmatic APIs within one pipeline and use whichever form expresses a transformation most clearly.

## How Spark SQL Executes a Query

The Catalyst optimizer converts a SQL statement or DataFrame plan into an executable plan. It parses the query, resolves table and column references against the catalog, applies optimizations such as predicate pushdown and column pruning, and selects physical operators such as join strategies. Adaptive query execution can further adjust the plan at runtime using actual partition sizes, which helps when statistics are missing or data is skewed.

The Tungsten execution engine then runs the physical plan with a compact binary row format and whole-stage code generation. A filter applied before a join reduces shuffle volume, while the same filter after the join forces Spark to shuffle rows that will be discarded, so SQL should expose filters and projections early.

## Interacting with Spark SQL

Spark SQL can be used as a library in Scala, Java, Python, and R applications. It can also serve interactive analytics through the Spark SQL command line or through JDBC and ODBC connections, typically through the Spark Thrift server. Business intelligence tools connect over JDBC or ODBC and issue SQL, while Spark executes the queries on the cluster. In both cases, results return as a Dataset or DataFrame when SQL runs inside another programming language.

Spark can read data from an existing [Hive](/blog/hive-hdp3-apache-spark/) installation when Hive support is enabled and the metastore is configured. The metastore stores table definitions and locations, while the data itself remains in files. Modern deployments increasingly use a lakehouse table format and catalog instead of a Hive metastore, but the separation between catalog metadata and data files remains the same.

The entry point for Spark SQL functionality is the SparkSession class. SparkSession unified the older SparkContext, SQLContext, and HiveContext entry points. New code creates one SparkSession per application and uses it to read data, run SQL, and access catalog functions.

## Creating a DataFrame with SparkSession

Consider a JSON file named file.json with one record per line.

```json
{"name":"Nitendra"}
{"name":"nitendratech", "age":3}
{"name":"Justin", "age":23}
```

The following Scala code creates a SparkSession, reads the file into a DataFrame, displays the content, and registers a temporary view for SQL queries.

```scala
import org.apache.spark.sql.SparkSession

val spark = SparkSession
  .builder()
  .appName("Spark SQL Session")
  .config("spark.config.option", "config-value")
  .getOrCreate()

import spark.implicits._

val df = spark.read.json("file.json")
df.show()
df.createOrReplaceTempView("PEOPLE")
```

Reading JSON or CSV without an explicit schema forces Spark to infer one. Schema inference scans the data to determine column types, which adds a full pass over the input and can produce inconsistent types when files disagree. Production pipelines should define the schema explicitly and treat inference as a convenience for exploration. Explicit schemas also fail fast when upstream data changes shape, which is preferable to silently producing null columns.

### Extracting Data with SQL

Once the temporary view exists, SQL queries run against it through the SparkSession.

```scala
val peopleDataFrame = spark.sql("SELECT * FROM PEOPLE")
peopleDataFrame.show()
```

The result is a DataFrame, so programmatic transformations can continue from the SQL result, with SQL expressing joins and aggregations and code handling conditional logic.

## Views and Persistent Tables

A temporary view exists only within the SparkSession that created it. It stores no data; it is a named query plan that Spark executes each time the view is referenced. A global temporary view is shared across sessions within the same application. Neither form survives application restart.

A persistent table is registered in the catalog or metastore and materializes data at a storage location. Saving a DataFrame with the saveAsTable method writes the data and creates the catalog entry. The table remains available after the Spark program restarts, as long as later programs connect to the same catalog. A DataFrame for a persistent table is created by calling the table method on the SparkSession with the table name.

For file-based sources, a custom table path can be specified through the path option, as in writing with a path option and then calling saveAsTable. When such a table is dropped, the custom path and its data remain in place, because Spark does not own that location. When no custom path is specified, Spark writes data under the warehouse directory, and dropping the table removes that default location as well. Teams should understand this distinction before dropping tables during cleanup, because one form deletes data and the other leaves it behind.

## File Formats

Format choice affects query performance more than most tuning parameters. Parquet and ORC are columnar formats that store column statistics and support predicate pushdown, so queries read only the columns and row groups they need. JSON and CSV are row-oriented text formats that require parsing every field and carry weak type information. They suit data exchange and landing zones, while curated tables should use a columnar format, usually with a lakehouse table format managing updates, deletes, and schema evolution.

Partitioning files by a low-cardinality column such as date allows Spark to skip directories that cannot match a filter. Partitioning by a high-cardinality column creates many small files, which slows listing and scheduling, so periodic compaction remains a standard maintenance task.

## Save Modes

Save operations tell Spark how to handle existing data at the target location. Plain file-based save modes do not use locking and are not atomic, so concurrent writers to the same location can corrupt each other's output. Table formats with transaction support address that limitation, and they should be preferred when several jobs write to one table.

| Scala/Java | Any Language | Description |
| --- | --- | --- |
| `SaveMode.ErrorIfExists` (default) | "error" or "errorifexists" (default) | If data already exists, an exception is expected to be thrown. |
| `SaveMode.Append` | "append" | If data/table already exists, the contents of the DataFrame are expected to be appended to existing data. |
| `SaveMode.Overwrite` | "overwrite" | If data/table already exists, existing data is expected to be overwritten by the contents of the DataFrame. |
| `SaveMode.Ignore` | "ignore" | If data already exists, the save operation is expected to not save the contents of the DataFrame and not change the existing data. This is similar to a `CREATE TABLE IF NOT EXISTS in SQL`. |

Overwrite deserves particular care with partitioned data. A full overwrite replaces the entire dataset, while dynamic partition overwrite replaces only the partitions present in the new data. Choosing the wrong behavior in a daily pipeline either deletes historical partitions or leaves stale partitions that should have been replaced. Pipeline code should state the intended behavior explicitly rather than relying on defaults that differ across formats.

## Common Pitfalls

Schema inference on large datasets wastes a full scan. Implicit type conversion in filters can prevent predicate pushdown. Collecting results to the driver loads them into one process memory. Caching a DataFrame without reusing it wastes executor memory. Each pitfall is logically correct but moves or stores far more data than necessary.

## Related Reading

- [SparkSession in Apache Spark](/blog/sparksession-apache-spark/) — What SparkSession is in Apache Spark, how to create it in Scala and Java using the builder pattern, and its important commonly used methods.
- [Starting Apache Spark Application](/blog/starting-apache-spark-application/) — How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data.
- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…
- [Spark Resilient Distributed Dataset(RDD)](/blog/spark-rdd/) — What a Spark Resilient Distributed Dataset (RDD) is — its resilient, distributed, and immutable features, the three ways to create RDDs, and the…

## Key Takeaways

- Spark SQL processes structured data through the Catalyst optimizer and Tungsten execution engine.
- SQL, DataFrame, and Dataset APIs share one execution engine and can be mixed in one pipeline.
- SparkSession is the unified entry point, and temporary views differ from persistent catalog tables.
- Explicit schemas and columnar formats prevent inference cost and unnecessary scans.
- Save modes control existing-data behavior, and plain file writes are neither locked nor atomic.

## Resources

- Apache Spark SQL Guide — https://spark.apache.org/docs/latest/sql-programming-guide.html
- Spark SQL Data Sources — https://spark.apache.org/docs/latest/sql-data-sources.html
- Spark SQL Performance Tuning — https://spark.apache.org/docs/latest/sql-performance-tuning.html
- Apache Spark Documentation — https://spark.apache.org/docs/latest/

---

*Originally published on nitendratech.com on 2017-10-10, updated 2024-01-17.*
