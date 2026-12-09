---
title: "SparkSession in Apache Spark"
description: "What SparkSession is in Apache Spark, how to create it in Scala and Java using the builder pattern, and its important commonly used methods."
pubDate: 2020-05-24
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/sparksession-apache-spark.jpg"
imageAlt: "SparkSession in Apache Spark"
---

SparkSession has been the main entry point to [Spark applications](/blog/apache-spark/) since Spark 2.0. Before Spark 2.0, SparkContext was the main entry point, and separate contexts handled SQL, Hive, and streaming work. SparkSession replaces that fragmented setup with one object that a data engineer creates once and then uses for the DataFrame, Dataset, SQL, and Structured Streaming APIs.

That consolidation matters in production code. A pipeline that reads Parquet, registers a temporary view, runs a SQL transformation, and writes the result should not need three different entry points with three different configuration paths. SparkSession holds the configuration, owns the underlying SparkContext, and gives every part of the job a consistent view of the catalog, the runtime settings, and the active session state.

## What SparkSession Replaced

Before Spark 2.0, a typical application created a SparkContext for the core RDD API, a SQLContext for DataFrame and SQL work, and a HiveContext when Hive tables were involved. Each context carried its own configuration, and code that mixed RDD operations with SQL had to pass contexts around and keep them consistent by hand.

SparkSession folds those responsibilities into one class. It wraps the SparkContext, exposes the SQL execution engine through the DataFrame and Dataset APIs, and provides access to the catalog of tables and views. When a job needs Hive support, the engineer enables it on the builder rather than constructing a separate HiveContext. The older context classes remain available for compatibility, but new code should start from SparkSession and reach the underlying context only when a low-level API requires it.

## Creating a SparkSession

SparkSession uses the builder pattern in Scala, Java, and Python. The engineer sets an application name, a master URL when running locally, and any configuration properties, and then calls the method that returns an existing session or creates a new one. That behavior is deliberate. Libraries, tests, and interactive shells often request a session more than once, and returning the active session prevents the errors and resource conflicts that a second SparkContext in the same process would cause.

### Using Scala

The following example creates a session in [Scala](/blog/scala-programming-language/) for a local run with two threads.

```scala
import org.apache.spark.sql.SparkSession

val spark = SparkSession.builder()
  .appName("SparkExample")
  .master("local[2]")
  .config("spark.executor.memory", "2g")
  .getOrCreate()
```

The application name appears in the Spark UI and in cluster manager logs, so it should identify the pipeline rather than carry a generic label. The master value `local[2]` runs Spark inside the driver process with two threads, which suits development and unit tests. In a cluster submission, the engineer normally omits the master from code and supplies it through the submit command or the platform configuration, because hard-coding a master makes the same artifact hard to promote between environments.

### Using Java

The [Java](/blog/java-programming-language/) API follows the same builder pattern. Note that the builder call comes first; configuration methods belong to the builder, not to the session class itself.

```java
import org.apache.spark.sql.SparkSession;

SparkSession spark = SparkSession.builder()
    .appName("SparkExample")
    .master("local[2]")
    .config("spark.executor.memory", "2g")
    .getOrCreate();
```

### Using Python

PySpark exposes the same concepts with Python naming conventions. Most production PySpark pipelines create the session in one shared module and import it wherever transformations need it, rather than building a session inside every function.

```python
from pyspark.sql import SparkSession

spark = (
    SparkSession.builder
    .appName("SparkExample")
    .config("spark.sql.shuffle.partitions", "200")
    .getOrCreate()
)
```

The shuffle partition setting in this example is shown only to illustrate where configuration belongs. Its correct value depends on data volume and cluster size, and copying a value from an example into a production job without measuring shuffle output is a common source of slow stages and excessive small files.

## Configuration Through the Builder

The builder accepts configuration as key and value pairs, and those settings join the wider Spark configuration system. A property can come from the builder, from the submit command, from a defaults file, or from the platform that launches the job. When the same property appears in more than one place, Spark applies a defined precedence, and properties set directly on the builder take priority over submit-time values for most settings. Engineers should therefore decide deliberately where each setting lives.

Some properties must be set before the SparkContext starts, because executors read them at launch. Executor memory and executor core counts fall into this group. Changing them on a running session through the runtime configuration API has no effect on already launched executors, and the job continues with the original allocation. When a value appears to be ignored, the first check is whether the property is a startup property that was set too late.

## Reading Data and Running SQL

Once the session exists, it becomes the factory for most of the work a pipeline performs. The read API returns a DataFrame reader for batch sources such as Parquet, CSV, JSON, and JDBC. The streaming reader returns the equivalent reader for Structured Streaming sources. The SQL method executes a query string against registered views and catalog tables and returns the result as a DataFrame, so SQL and DataFrame code compose in both directions.

```python
orders = spark.read.parquet("s3://example-bucket/orders/")
orders.createOrReplaceTempView("orders")

daily = spark.sql("""
    SELECT order_date, COUNT(*) AS order_count
    FROM orders
    GROUP BY order_date
""")
```

## Important SparkSession Methods

The table below summarizes the methods engineers use most often. It is not exhaustive, and the official API documentation remains the authority for exact signatures in each language.

| Method | Purpose |
| --- | --- |
| `builder` | Starts the builder used to configure and create a session |
| `getOrCreate` | Returns the active session or creates a new one |
| `read` | Returns a reader for batch data sources |
| `readStream` | Returns a reader for streaming data sources |
| `sql` | Executes a SQL query and returns a DataFrame |
| `createDataFrame` | Builds a DataFrame from a local collection or an RDD |
| `emptyDataFrame` | Creates an empty DataFrame with no columns |
| `createDataset` | Builds a typed Dataset in Scala and Java |
| `catalog` | Accesses tables, views, and databases in the catalog |
| `udf` | Registers user-defined functions for SQL and DataFrame use |
| `sparkContext` | Returns the underlying SparkContext for low-level APIs |
| `stop` | Stops the session and the underlying SparkContext |
| `version` | Returns the Spark version the application runs |

## SparkSession and SparkContext Together

SparkSession does not remove SparkContext; it contains one. The RDD API, accumulators, broadcast variables, and low-level scheduling controls still live on the context, and the session exposes it directly. A pipeline that mixes DataFrame transformations with an RDD operation should obtain the context from the session rather than constructing a second context, because Spark allows only one active SparkContext per process in normal operation.


## Common Pitfalls

Several recurring mistakes account for most SparkSession problems in production pipelines.

- **Hard-coding the master URL.** A local master left in code forces the job to run on the driver instead of the cluster, which produces mysteriously slow runs and out-of-memory failures on data that the cluster would handle easily.
- **Setting startup properties too late.** Executor sizing changed after the context starts has no effect, so the job runs with default resources while the code appears to request more.
- **Creating a session per function.** Repeated builder calls return the same session, but they hide ownership, complicate shutdown, and make tests order-dependent.
- **Mutating shared session configuration.** A SQL setting changed inside a helper function silently alters every later query in the pipeline.
- **Forgetting to stop the session in tests.** Leaked sessions hold ports and memory, and later tests inherit configuration they did not set.
- **Collecting large data to the driver.** Creating DataFrames from local collections is a testing convenience, not a data ingestion strategy.

Each pitfall shares a root cause: treating the session as a lightweight utility instead of the object that owns the application's connection to the cluster. Pipelines that create it once, configure it deliberately, and pass it explicitly avoid nearly all of them.

## Related Reading

- [Introduction to Apache Spark SQL](/blog/apache-spark-sql/) — An introduction to Apache Spark SQL — what it is, how to interact with it using SQL and the Dataset API, creating DataFrames with SparkSession,…
- [Starting Apache Spark Application](/blog/starting-apache-spark-application/) — How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data.
- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…

## Key Takeaways

- SparkSession is the single entry point for DataFrame, Dataset, SQL, Hive, and Structured Streaming APIs since Spark 2.0.
- The builder pattern creates the session, and the get-or-create call returns the active session when one already exists.
- Startup properties such as executor sizing must be set before the context starts, while many SQL settings can change at runtime.
- The session wraps the SparkContext, so low-level RDD work should reuse that context rather than create a second one.
- Production code should create the session once, keep environment settings outside transformation logic, and stop the session when the process finishes.

## Resources

- Apache Spark SQL, DataFrames and Datasets Guide — https://spark.apache.org/docs/latest/sql-programming-guide.html
- Apache Spark Configuration — https://spark.apache.org/docs/latest/configuration.html
- PySpark SparkSession API — https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.SparkSession.html
- Apache Spark Scala API: SparkSession — https://spark.apache.org/docs/latest/api/scala/org/apache/spark/sql/SparkSession.html
