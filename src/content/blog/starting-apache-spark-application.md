---
title: "Starting Apache Spark Application"
description: "How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data."
pubDate: 2023-11-26
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/starting-apache-spark-application.jpg"
imageAlt: "Starting Apache Spark Application"
---

To start an Apache Spark application, we need to create an entry point, configure Spark application properties, and then define the data processing logic. The entry point is the object your program uses to communicate with Spark: it sets up the connection to the cluster, reads configuration, and gives you the APIs to load and transform data.

Since Spark 2.0, the modern entry point is SparkSession. Before Spark 2.0, the entry point was SparkContext. You will still see SparkContext in older code and documentation, and some low-level APIs still need it, so this post covers both — SparkSession first, then SparkContext, with the corrected code.

## SparkSession: The Modern Entry Point

SparkSession is the unified entry point introduced in Spark 2.0. It wraps a SparkContext and also provides the DataFrame, Dataset, and SQL APIs, so one object covers everything your application needs. For any new application, start with SparkSession.

```scala
import org.apache.spark.sql.SparkSession

val spark = SparkSession.builder()
  .appName("Spark Notes")
  .master("local[*]")
  .getOrCreate()
```

The builder pattern lets you set the application name, the master URL, and any configuration properties before the session is created. The `master("local[*]")` setting runs Spark locally using all available CPU cores, which is what you want for development and testing on your own machine. On a real cluster you would not set the master in code at all — you would pass it with `spark-submit` instead, which we cover below.

Once you have a SparkSession, you can reach the underlying SparkContext if you need it:

```scala
val sc = spark.sparkContext
```

You can also read data, run SQL, and create DataFrames directly from the session:

```scala
val df = spark.read.option("header", "true").csv("data/cars.csv")
df.show()
```

When the application is finished, stop the session to release its resources:

```scala
spark.stop()
```

Stopping the session matters. A SparkSession holds threads, memory, and possibly a cluster allocation. If you run applications repeatedly in the same JVM — for example in a notebook or a test suite — failing to stop the session can leave the old one running, and creating a second one will fail or behave unexpectedly.

## Spark Context

SparkContext is the main entry point for [Apache Spark](/blog/apache-spark/) before Spark 2.0, which represents the connection to a Spark cluster. It can be used to create RDDs, accumulators, and broadcast variables on that cluster.

We can only have one SparkContext active per JVM (Java Virtual Machine). We need to stop the active SparkContext before creating a new one.

**Spark Context Creation Example**

```scala
import org.apache.spark.{SparkConf, SparkContext}

// Create Spark Configuration
val conf = new SparkConf()
  .setAppName("Spark Notes")
  .setMaster("local[*]") // Local Mode execution

// Create Spark Context
val sparkContext = new SparkContext(conf)
```

Note that the configuration object, `conf`, is what gets passed to the `SparkContext` constructor — not a context object. Passing anything else is a compile error, and it is one of the most common mistakes in Spark starter code.

SparkConf holds the settings for the application: the application name, the master URL, executor memory, and any other properties. You can also set these properties in a `spark-defaults.conf` file or pass them on the command line with `spark-submit`, which is the better approach for anything that runs on a real cluster, because it keeps environment-specific settings out of your code.

To stop a SparkContext, call `stop()` on it:

```scala
sparkContext.stop()
```

## Parallelized Collections

Parallelized collections are created by calling SparkContext's `parallelize` method on an existing collection in your driver program (a Scala Seq). The elements of the collection are copied to form a distributed dataset that can be operated on in parallel.

**Example:**

```scala
val arrayData = Array(4, 6, 9, 11)
val parallelizedData = sparkContext.parallelize(arrayData) // sparkContext is the SparkContext object
```

Parallelized collections are useful for testing and for small datasets that already live in the driver program, but they are not how you normally load production data. In real applications you load data from files, databases, or streaming sources, because copying a large collection from the driver is slow and memory-hungry. A good rule of thumb is: if the data fits comfortably in driver memory, parallelize is fine; if it does not, read it from storage instead.

## A Complete Example: Word Count

Here is a small but complete Spark application that counts words. It uses SparkSession, reads a text file, splits each line into words, and counts how many times each word appears.

```scala
import org.apache.spark.sql.SparkSession

object WordCount {
  def main(args: Array[String]): Unit = {
    val spark = SparkSession.builder()
      .appName("Word Count")
      .master("local[*]")
      .getOrCreate()

    import spark.implicits._

    val lines = spark.read.textFile("data/input.txt")
    val words = lines.flatMap(line => line.split("\\s+"))
    val counts = words.groupBy("value").count().orderBy($"count".desc)

    counts.show()
    spark.stop()
  }
}
```

The flow is typical of a Spark application: create the session, read the input, transform it with a chain of operations, trigger an action (here `show()`), and stop the session. Note that transformations like `flatMap` and `groupBy` are lazy — nothing is computed until an action such as `show()` or `count()` runs.

## Running with spark-submit

To run an application on a cluster, package it into a jar with sbt or Maven and submit it with `spark-submit`:

```bash
spark-submit \
  --class WordCount \
  --master yarn \
  --deploy-mode cluster \
  --num-executors 4 \
  --executor-memory 4g \
  target/scala-2.12/word-count_2.12-1.0.jar
```

The `--class` flag names the object containing the `main` method, `--master` picks the cluster manager (here YARN), and the executor flags control how many workers and how much memory the job gets. The application jar is the last argument. When you submit this way, the master URL and resource settings come from the command line, so do not hard-code them in your program — keep the builder minimal and let the submission environment decide.

## Common Mistakes to Avoid

The most common mistakes when starting a Spark application are easy to avoid once you know them. Passing the wrong object to the `SparkContext` constructor is one — it takes a `SparkConf`, not a context. Creating a second SparkContext while one is still active is another: only one can exist per JVM, so stop the first one before creating another. Hard-coding `local[*]` in production code is a third: it works on your laptop and silently ignores the real cluster. Forgetting to stop the session is a fourth, and it shows up as jobs that hang or as ports that stay bound after the program ends. Finally, do not use `parallelize` for large datasets — load the data from its source instead.

## Related Reading

- [SparkSession in Apache Spark](/blog/sparksession-apache-spark/) — What SparkSession is in Apache Spark, how to create it in Scala and Java using the builder pattern, and its important commonly used methods.
- [Introduction to Apache Spark SQL](/blog/apache-spark-sql/) — An introduction to Apache Spark SQL — what it is, how to interact with it using SQL and the Dataset API, creating DataFrames with SparkSession,…
- [Submit Apache Spark Job with REST API](/blog/apache-spark-job-rest-api/) — How to submit an Apache Spark job from outside the cluster using the Spark REST API — a curl-based shell script, the submission response, and…
- [User-Defined Aggregate Functions(UDAF) Using Apache Spark](/blog/udaf-apache-spark/) — How to implement a User-Defined Aggregate Function (UDAF) in Apache Spark with Scala — the methods to override, supported data types, and a food…
- [Top and Essential Apache Spark Interview Questions](/blog/apache-spark-interview-questions/) — Essential Apache Spark interview questions and answers — what Spark is, RDDs, transformations and actions, Spark Core and Spark SQL, cluster…

## Key Takeaways

- SparkSession is the modern entry point for Spark 2.0 and later; SparkContext is the pre-2.0 entry point and is still available for low-level RDD work.
- Build a SparkSession with `SparkSession.builder()`, set the app name and master, and call `getOrCreate()`.
- `SparkContext` takes a `SparkConf` in its constructor, and only one SparkContext can be active per JVM.
- Use `parallelize` for small in-memory collections and testing; load real data from files or other sources.
- Package the application as a jar and run it with `spark-submit`, passing cluster settings on the command line.
- Always stop the session with `spark.stop()` when the application finishes.

## Resources

- [Apache Spark Documentation — Getting Started](https://spark.apache.org/docs/latest/) — Official quick start and programming guides.
- [Spark SQL, DataFrames and Datasets Guide](https://spark.apache.org/docs/latest/sql-programming-guide.html) — The SparkSession API and DataFrame operations.
- [Spark RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html) — SparkContext, RDDs, and parallelized collections.
- [Submitting Applications (spark-submit)](https://spark.apache.org/docs/latest/submitting-applications.html) — Official guide to launching Spark applications.
- [Spark Configuration](https://spark.apache.org/docs/latest/configuration.html) — Every configuration property, including SparkConf options.

---

*Originally published on nitendratech.com on 2023-11-26, updated 2024-02-19.*
