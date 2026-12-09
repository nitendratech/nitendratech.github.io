---
title: "User-Defined Aggregate Functions(UDAF) Using Apache Spark"
description: "How to implement a User-Defined Aggregate Function (UDAF) in Apache Spark with Scala — the methods to override, supported data types, and a food analytics example."
pubDate: 2019-05-31
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/udaf-apache-spark.jpg"
imageAlt: "User-Defined Aggregate Functions(UDAF) Using Apache Spark"
---

A User-Defined Aggregate Function, or UDAF, performs a calculation over a set of rows and returns a single value for each group. Built-in aggregate functions such as sum, count, and average cover most reporting needs. A custom aggregate becomes necessary when the calculation depends on several columns together, maintains intermediate state that built-in functions cannot express, or returns a structured result instead of one scalar value.

Writing an aggregate is harder than writing a scalar user-defined function. A scalar function sees one row at a time. An aggregate sees rows in chunks on different executors, so the implementation must combine partial results correctly regardless of the order in which partitions are processed. That requirement shapes the entire API: the function defines an input schema, a buffer schema for intermediate state, an update step for each row, a merge step for partial buffers, and an evaluate step that produces the final result.

## Deprecation Status and Current Alternatives

The untyped `UserDefinedAggregateFunction` class used in this post was deprecated in Spark 3.0. Spark documentation directs new code toward the typed `Aggregator` API for Scala and Java, and toward pandas user-defined functions for Python. The example below remains useful for maintaining existing Scala code and for understanding how distributed aggregation works, because the buffer, update, merge, and evaluate lifecycle is the same concept that typed aggregators implement with stronger type safety.

Before writing any custom aggregate, a data engineer should check three alternatives. Built-in functions combined with conditional aggregation solve many multi-column problems directly in SQL. Window functions solve problems that need a value computed over related rows while retaining row-level detail. A typed Aggregator provides compile-time checking and avoids the row-based buffer handling shown here. A custom UDAF earns its maintenance cost only when those options cannot express the logic clearly.

## The Aggregation Lifecycle

Spark executes a grouped aggregation in two phases. Executors first compute partial aggregates over the rows in their partitions. Spark then shuffles partial buffers by group key and merges them into a final buffer for each group. The merge step is therefore not an optimization detail; it is the mechanism that makes the result correct under parallel execution. A merge implementation that assumes it sees every row, or that depends on row order, produces wrong results when partitioning changes.

The methods to override are as follows.

- The input schema defines the columns and types passed to the function for each row.
- The buffer schema defines the intermediate state. Buffer fields must hold enough information to merge two partial results without revisiting the original rows.
- The data type defines the final result, which can be a structure with several fields.
- The deterministic flag states whether the same input always produces the same output.
- The initialize method sets the starting buffer values for a group.
- The update method folds one input row into the buffer.
- The merge method combines two partial buffers into one.
- The evaluate method converts the final buffer into the result value.

Buffer design deserves the most attention. An average, for example, cannot merge two partial averages correctly unless the buffer also stores counts, because groups contribute different numbers of rows. The same principle applies to ratios, weighted sums, and distinct counts. Teams should design the buffer around mergeable state first and derive the final value only in the evaluate step.

Supported buffer and result types include boolean, byte, short, integer, long, float, double, decimal, timestamp, date, string, and binary types, along with structured types built from them. Null handling requires explicit decisions. The update method receives whatever the query passes, so the calling query should replace or filter nulls, or the function should check for them before reading values.

## Food Analytics Example

The example uses online food item data with product, food type, food code, order date, seller code, and paid and unpaid item counts. The goal is to total paid and unpaid items separately for GMO and non-GMO products for each combination of product, food code, and order date, and to report indicators showing whether each category appeared. Conditional aggregation in SQL could compute the four totals, but the structured result and indicator logic illustrate the UDAF lifecycle clearly. The sample data is available as [online food items](https://raw.githubusercontent.com/nitendragautam/samp_data_sets/master/food_data/online_food_items.csv), and the full project is available [here](https://github.com/nitendragautam/blog_tutorials/tree/master/applications/spark_applications).

The application reads the file, casts the count columns to integers, and registers a temporary view.

```scala
val hdfsFilePath = args(0)

val sparkSession = SparkSession.builder()
  .appName("Food Analytics")
  .getOrCreate()

val foodItemsLoad = sparkSession.read
  .option("header", "true")
  .csv(hdfsFilePath)
foodItemsLoad.createOrReplaceTempView("foodItemsData")

val foodQuery =
  """
    |SELECT
    |productId,
    |foodType,
    |foodCode,
    |orderDate,
    |sellerCode,
    |cast(paidItem as int),
    |cast(unpaidItem as int)
    |from foodItemsData
    |ORDER BY productId,foodCode,orderDate
  """.stripMargin

val foodFileDF = sparkSession.sql(foodQuery)
```

The aggregation groups by product, food code, and order date. Null counts are replaced with zero before grouping so that the update method can read integer values safely. The structured result is then flattened into individual columns for display or for writing to a table.

```scala
val aggDF =
  foodFileDF
    .repartition(3)
    .na.fill(0, Seq("paidItem", "unPaidItem"))
    .groupBy("productId", "foodCode", "orderDate")
    .agg(FoodAnalyticsUDAF(col("foodType"),
      col("sellerCode"), col("paidItem"),
      col("unpaidItem"))
      .as("food_agg_result"))
    .select(
      col("productId"),
      col("foodCode"),
      col("orderDate"),
      col("food_agg_result.sellerCode").as("sellerCode"),
      col("food_agg_result.gmoIndicator").as("gmoIndicator"),
      col("food_agg_result.ngmoIndicator").as("ngmoIndicator"),
      col("food_agg_result.gmoPaidItem").as("gmoPaidItem"),
      col("food_agg_result.gmoUnpaidItem").as("gmoUnpaidItem"),
      col("food_agg_result.ngmoPaidItem").as("ngmoPaidItem"),
      col("food_agg_result.ngmoUnpaidItem").as("ngmoUnpaidItem")
    )
println("Printing Aggregated Food Data ")
print(aggDF.show())
```

The buffer holds the seller code and four counters. The update method adds each row to the GMO counters or the non-GMO counters according to the food type. The merge method adds corresponding counters from two partial buffers. The evaluate method derives the indicators from the final counters and returns the structured result.

```scala
import org.apache.spark.sql.Row
import org.apache.spark.sql.expressions.{MutableAggregationBuffer,
                                        UserDefinedAggregateFunction}
import org.apache.spark.sql.types._

object FoodAnalyticsUDAF extends UserDefinedAggregateFunction with Serializable {

 def inputSchema = new StructType()
                   .add("foodType", StringType)
                   .add("sellerCode", StringType)
                   .add("paidItem", IntegerType)
                   .add("unpaidItem", IntegerType)

 def bufferSchema = new StructType()
              .add("seller_code", StringType)
             .add("gmo_paid_item", IntegerType)
             .add("gmo_unpaid_item", IntegerType)
             .add("ngmo_paid_item", IntegerType)
            .add("ngmo_unpaid_item", IntegerType)

 def dataType: DataType = new StructType()
  .add("sellerCode", StringType)
  .add("gmoIndicator", StringType)
  .add("ngmoIndicator", StringType)
  .add("gmoPaidItem", IntegerType)
  .add("gmoUnpaidItem", IntegerType)
  .add("ngmoPaidItem", IntegerType)
  .add("ngmoUnpaidItem", IntegerType)

 def deterministic: Boolean = true

 def initialize(buffer: MutableAggregationBuffer): Unit = {
  buffer(0) = ""
  buffer(1) = 0
  buffer(2) = 0
  buffer(3) = 0
  buffer(4) = 0
 }

 def update(buffer: MutableAggregationBuffer, inputRow: Row): Unit = {
  if (buffer != null) {
   val foodType = inputRow.getString(0)

   buffer(0) = inputRow(1)
   foodType match {

    case "GMO" => {
     buffer(1) = buffer.getAs[Int](1) + inputRow.getInt(2)
     buffer(2) = buffer.getAs[Int](2) + inputRow.getInt(3)
    }
    case "NGMO" => {
     buffer(3) = buffer.getAs[Int](3) + inputRow.getInt(2)
     buffer(4) = buffer.getAs[Int](4) + inputRow.getInt(3)
    }
   }
  }
 }

 def merge(buffer1: MutableAggregationBuffer, buffer2: Row): Unit = {

  if (buffer1 != null && buffer2 != null) {
   buffer1(0) = buffer2.getString(0)
   buffer1(1) = buffer1.getAs[Int](1) + buffer2.getInt(1)
   buffer1(2) = buffer1.getAs[Int](2) + buffer2.getInt(2)
   buffer1(3) = buffer1.getAs[Int](3) + buffer2.getInt(3)
   buffer1(4) = buffer1.getAs[Int](4) + buffer2.getInt(4)
  }
 }

 def evaluate(buffer: Row): Any = {
  var gmoIndicator: String = ""
  var nonGmoIndicator: String = ""
  if (buffer.getAs[Int](1) > 0 || buffer.getAs[Int](2) > 0) gmoIndicator = "Y" else gmoIndicator = "N"
  if (buffer.getAs[Int](3) > 0 || buffer.getAs[Int](4) > 0) nonGmoIndicator = "Y" else nonGmoIndicator = "N"

  Row(buffer.getString(0),
    gmoIndicator,
    nonGmoIndicator,
    buffer.getAs[Int](1),
    buffer.getAs[Int](2),
    buffer.getAs[Int](3),
    buffer.getAs[Int](4))

 }
}
```

One detail in the update method deserves care. The non-GMO branch must add to the non-GMO buffer fields at indexes 3 and 4, reading those same fields as the starting values. Reading the GMO fields at indexes 1 and 2 in that branch would corrupt both totals whenever a group contains both food types. Buffer index errors of this kind compile cleanly and produce plausible-looking numbers, so unit tests should include a group with both categories split across partitions to force the merge path.

The seller code in the buffer also carries an assumption: each group is expected to belong to one seller. If a product, food code, and date combination can span several sellers, the seller belongs in the group-by keys rather than in the buffer, because the merge step would otherwise keep whichever seller value arrived last. Reviewing assumptions of this kind is part of reviewing any custom aggregate.

## Running the Application

Build the project with sbt, copy the resulting jar and the sample data file to the Spark environment, and submit the job with the input path as an argument. The original environment used HDFS for input; any path Spark can read works for the same code.

```bash
#!/bin/bash

spark-submit \
--class com.nitendratech.sparkudaf.FoodAnalytics \
--master local[4] \
--executor-memory 4G \
sparkprojects_2.11-1.0.jar \
/user/maria_dev/fooditems/online_food_items.csv
```

The output contains one aggregated row for each combination of product, food code, and order date, with separate GMO and non-GMO totals and indicators. The same pattern extends to any grouping combination, and the result can be written to a [Hive](/blog/user-defined-functions-udf-hive/) table or to files in HDFS or object storage instead of printed to the console.

## When to Use a Custom Aggregate

A custom aggregate fits when the state is mergeable, the logic is reused across queries, and built-in functions would require repeated complex expressions. It fits poorly when the logic needs row order, because grouped aggregation does not guarantee the order in which rows reach the update method. It also fits poorly when the buffer must hold unbounded state, such as every distinct value in a large group, because that state concentrates on one executor during the final merge.

Performance follows the same logic. Custom aggregates run as user code outside the Catalyst optimizer, so Spark cannot push predicates into them or generate fused code for them. Keeping the buffer small, avoiding object allocation in the update method, and filtering rows before aggregation all reduce cost. For new Scala code, the typed Aggregator API provides the same lifecycle with compile-time type checking and should be the default choice.

## Related Reading

- [Aggregate and Scalar Functions in Database](/blog/aggregate-scalar-functions-database/) — Aggregate functions operate on a set of values and return a single aggregated value, while scalar functions return a single value based on the…
- [Scala Functions and Methods](/blog/scala-functions/) — What Scala functions and methods are — defining a function, methods as members of an object, local functions, higher-order functions, and function…
- [SparkSession in Apache Spark](/blog/sparksession-apache-spark/) — What SparkSession is in Apache Spark, how to create it in Scala and Java using the builder pattern, and its important commonly used methods.
- [Starting Apache Spark Application](/blog/starting-apache-spark-application/) — How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data.
- [Accessing Hive in HDP3 using Apache Spark](/blog/hive-hdp3-apache-spark/) — How to access Hive tables in HDP 3 from Apache Spark using the Hive Warehouse Connector (HWC), with Scala and PySpark shell launch examples.

## Key Takeaways

- A UDAF maintains mergeable buffer state across partitions and returns one result per group.
- The merge method determines correctness under parallel execution and must not depend on row order.
- The untyped UserDefinedAggregateFunction class is deprecated since Spark 3.0 in favor of typed Aggregators and pandas user-defined functions.
- Buffer index errors compile cleanly, so tests must cover mixed categories and the merge path.
- Built-in functions, conditional aggregation, and window functions should be checked before writing custom code.

## Resources

- Apache Spark SQL Guide: User-Defined Aggregate Functions — https://spark.apache.org/docs/latest/sql-ref-functions-udf-aggregate.html
- Apache Spark Dataset Aggregator API — https://spark.apache.org/docs/latest/api/scala/org/apache/spark/sql/expressions/Aggregator.html
- PySpark Pandas User-Defined Functions — https://spark.apache.org/docs/latest/api/python/tutorial/sql/python_udf.html

---

*Originally published on nitendratech.com on 2019-05-31, updated 2024-02-19.*
