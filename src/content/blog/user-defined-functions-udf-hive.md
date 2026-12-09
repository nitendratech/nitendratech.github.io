---
title: "What are User Defined Functions(UDF) in Apache Hive?"
description: "What User Defined Functions (UDFs) are in Apache Hive, the three types — UDF, UDAF, and UDTF — how to develop and deploy a UDF as a JAR file, and the Simple and Complex APIs used to write them."
pubDate: 2022-07-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "batch-processing", "data-engineering"]
image: "/images/featured/user-defined-functions-udf-hive.jpg"
imageAlt: "What are User Defined Functions(UDF) in Apache Hive?"
---

[Apache Hive](/blog/apache-hive/) is a data warehousing system built on [Apache Hadoop](/blog/apache-hadoop/) that lets analysts and engineers query large datasets with HiveQL, a language modeled on [SQL](/blog/learn-sql/). Hive translates those queries into execution plans that run on engines such as MapReduce, Tez, or Spark, depending on the deployment. Because the language is familiar, teams can express [ETL](/blog/etl-process/) logic, aggregations, and reporting queries without writing distributed programs by hand for every task.

Hive ships with a large library of built-in functions for mathematics, string handling, date arithmetic, conditional logic, type conversion, and aggregation. In practice, most production queries should stay within that library. Built-in functions are tested, documented, understood by the optimizer, and portable across clusters. A custom function becomes necessary only when a business rule cannot be expressed cleanly with the functions Hive already provides, for example a proprietary identifier checksum, a specialized text normalization rule, or a domain calculation that would otherwise be repeated as a long and error-prone expression in dozens of queries.

## What Is a UDF in Hive?

A user-defined function, or UDF, is custom code that Hive loads and calls from within a HiveQL query. The function receives values from the current row, applies logic written by the developer, and returns a value that the query can select, filter on, group by, or pass to another expression. From the query author's perspective, a well-written UDF looks like any built-in function. From the platform team's perspective, it is deployed code that runs inside the execution engine, so it carries the same responsibilities as any other production component: versioning, testing, security review, and operational ownership.

## The Three Types of User-Defined Functions

Hive supports three families of user-defined functions, and choosing the right family is the first design decision.

| Type | Input | Output | Typical use |
| --- | --- | --- | --- |
| UDF | One row | One value | Formatting, parsing, masking, calculations |
| UDAF | Many rows in a group | One aggregated value | Custom averages, weighted scores, specialized rollups |
| UDTF | One row | Multiple rows and columns | Exploding arrays, parsing delimited text into rows |

A regular UDF operates on a single row and returns a single value. Upper-casing a code, extracting a field from a structured string, or computing a score from several columns are typical examples. Because the output is one value per input row, a UDF can appear in a select list, a filter, or a grouping expression.

A [user-defined aggregate](/blog/udaf-apache-spark/) function, or UDAF, consumes many rows and produces one result for each group, in the same way that built-in aggregates such as sum and average do. Hive must be able to combine partial results from different tasks, so an aggregate implementation needs to define how partial state is created, updated, merged, and finalized. That merge step is where many custom aggregates fail: logic that works on a small test table can return wrong answers when the engine splits a group across tasks and combines the partial states.

A user-defined table function, or UDTF, returns a table rather than a scalar value. It converts one input row into zero or more output rows. The built-in explode function is the familiar example: one row containing an array becomes one row per array element. Custom UDTFs are useful when a single record embeds repeated structures that must be flattened before analysis. They are also the easiest type to misuse, because row multiplication changes downstream counts, joins, and aggregations if the query author does not account for it.

## The Simple API and the Complex API

Hive provides two programming interfaces for scalar UDFs. The Simple API is based on extending the UDF class in the Hive execution package and implementing one or more evaluate methods. Hive inspects those methods, matches the argument types from the query, and converts values between Hive types and Java or Hadoop writable types such as text and integer wrappers. The Simple API is appropriate when the function works with primitive types and has a fixed, predictable signature. It is the fastest path to a correct implementation and the easiest interface for a new developer to test.

The Complex API is based on the GenericUDF class. Instead of relying on reflection over evaluate methods, the developer explicitly initializes the function with the argument types Hive passes in, declares the return type, and evaluates rows using object inspectors that describe Hive's type system. This extra work buys control. GenericUDF implementations can accept complex types such as arrays, maps, and structs, can vary their behavior based on argument types, can support constant folding for arguments known at planning time, and can report precise errors when a query passes the wrong type. Built-in Hive functions themselves use this style of implementation.

## Developing and Deploying a UDF

The standard development flow has four steps. First, write the Java class and unit-test the logic outside Hive with ordinary tests, including null inputs, empty strings, boundary values, and malformed data. Second, package the class and its dependencies into a JAR file with a build tool such as Maven or Gradle, keeping the dependency footprint small so the JAR does not conflict with libraries already on the cluster classpath. Third, register the JAR with the Hive session and create the function. Fourth, validate the function on representative data before any production query depends on it.

```sql
ADD JAR /path/to/custom-udf.jar;
CREATE TEMPORARY FUNCTION normalize_code
  AS 'com.example.hive.NormalizeCodeUdf';
SELECT normalize_code(status_code) FROM orders LIMIT 5;
```

One correction is worth stating plainly, because older tutorials often blur it. A regular UDF does not require the TRANSFORM clause. TRANSFORM is Hive's streaming interface: it pipes rows through an external script or program, such as a Python script, that reads from standard input and writes results to standard output. Streaming is useful for prototyping or for logic that already exists in another language, but it adds process startup cost, serialization through text, and weaker type safety. A compiled UDF registered by name is the cleaner production path for logic that runs repeatedly.

## Practical Design Guidance

Design the function signature before writing code. Decide which inputs may be null and what null means for the output. In SQL, null usually represents an unknown value, and silently converting it to zero or an empty string can corrupt aggregates and filters. A defensible default is to return null when a required input is null, unless the business rule explicitly defines another behavior. Document that decision in the function description so query authors do not have to read the source.

## Common Pitfalls

The most frequent failure is reaching for a UDF when built-in functions or a view would solve the problem, because custom code must be deployed, secured, and maintained through Hive upgrades. Type conversion is the second trap: careless handling of text encoding or numeric precision produces subtle errors that simple test data never exposes.

## Related Reading

- [What is Complex Event Processing(CEP)?](/blog/complex-event-processing/) — Complex Event Processing explained — how CEP detects patterns across real-time event streams, where it is used, and which processing tools…

## Key Takeaways

- A Hive UDF is deployed code that runs inside the execution engine, so it needs testing, versioning, and ownership like any production component.
- Choose among UDF, UDAF, and UDTF by the shape of the transformation: one row to one value, many rows to one value, or one row to many rows.
- Use the Simple API for primitive-typed rules and the Complex API when complex types, polymorphic arguments, or precise type control are required.
- TRANSFORM is the streaming interface for external scripts; a registered UDF does not need it.
- Define null behavior, keep functions deterministic, and measure row-level performance before production use.

## Resources

- Apache Hive Language Manual: UDF — https://cwiki.apache.org/confluence/display/Hive/LanguageManual+UDF
- Apache Hive Developer Guide: UDF — https://cwiki.apache.org/confluence/display/Hive/HivePlugins
- Apache Hive Documentation — https://hive.apache.org/
- Apache Hadoop Documentation — https://hadoop.apache.org/docs/stable/

---

