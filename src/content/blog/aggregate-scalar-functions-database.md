---
title: "Aggregate and Scalar Functions in Database"
description: "Aggregate functions operate on a set of values and return a single aggregated value, while scalar functions return a single value based on the input — here are the commonly used SQL aggregate and scalar functions."
pubDate: 2024-04-06
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "databases", "scala", "data-storage"]
image: "/images/featured/aggregate-scalar-functions-database.jpg"
imageAlt: "Aggregate and Scalar Functions in Database"
---

## What is Aggregate Function?

An aggregate function in a database is a function that operates on a set of values and returns a single aggregated value as a result. These functions are commonly used in SQL queries to perform calculations and operations across multiple or group rows. They are often used with the GROUP BY and HAVING clause of the SELECT statement. The key idea is the reduction: many rows go in, one value comes out. An aggregate without a GROUP BY collapses the whole result set into a single row, while an aggregate with a GROUP BY produces one row per group.

## Commonly Used SQL Aggregate Functions

The following are the widely used SQL aggregate functions:

| Function | Description |
| --- | --- |
| `AVG()` | Calculates the mean or average of a collection of values. |
| `COUNT()` | Counts the total number of records or rows in a specific table or view. |
| `MIN()` | Calculates the minimum of a collection of values. |
| `MAX()` | Calculates the maximum of a collection of values. |
| `SUM()` | Calculates the sum of a given column values |
| `FIRST()` | Returns the first element in a collection of values. |
| `LAST()` | Returns the last element in a collection of values |

Note that `FIRST()` and `LAST()` are dialect-specific, not standard SQL. They exist in MS Access, where the "first" row depends on the physical order the engine reads, which is not guaranteed. Standard SQL has no first-row aggregate, because rows in a table have no inherent order. Other engines use window functions with row numbering instead.

## GROUP BY and HAVING: A Worked Example

Aggregates become useful when combined with `GROUP BY`, which splits rows into groups before aggregating, and `HAVING`, which filters groups after aggregating. Suppose an orders table holds one row per order, with a region and an amount. Total revenue by region, keeping only regions above a threshold, looks like this:

```sql
SELECT region, SUM(amount) AS total_revenue, COUNT(*) AS order_count
FROM orders
WHERE order_date >= '2024-01-01'
GROUP BY region
HAVING SUM(amount) > 10000
ORDER BY total_revenue DESC;
```

The execution order matters. `WHERE` filters individual rows before grouping, so it cannot reference an aggregate. `GROUP BY` forms the groups. `HAVING` filters the groups, so it can reference aggregates. `ORDER BY` sorts the final result. The classic mistake is putting an aggregate condition in `WHERE`, which every engine rejects. Filter rows early with `WHERE`, filter groups late with `HAVING`.

## COUNT(*) vs COUNT(Column)

`COUNT(*)` counts every row in the group, including rows where every column is null. `COUNT(column)` counts only rows where that column is not null. The difference is the whole point: `COUNT(*)` answers "how many orders exist", while `COUNT(email)` answers "how many orders have an email address". Using `COUNT(*)` when the question is about populated values overstates the answer, and using `COUNT(column)` when the question is about row volume understates it. `COUNT(DISTINCT column)` goes further and counts unique non-null values, which is the right tool for "how many distinct customers ordered".

## NULL Handling in Aggregates

Aggregates ignore nulls, with one exception: `COUNT(*)` counts rows regardless. `SUM()`, `AVG()`, `MIN()`, and `MAX()` skip null values entirely, so an average over three values and two nulls divides by three, not five. If every value in a group is null, `SUM()` and `AVG()` return null, not zero, which surprises analysts who expect a number. The safe pattern is to wrap the aggregate in `COALESCE`, such as `COALESCE(SUM(amount), 0)`, when downstream code needs a number. A `HAVING` clause comparing an aggregate to a threshold silently drops groups whose aggregate is null.

## How Aggregates Execute at Scale

An engine computes a grouped aggregate by sorting or hashing rows into groups, then reducing each group. Hash aggregation is fast when the group count fits in memory, and spills to disk when it does not. High-cardinality grouping, such as grouping by a user identifier across billions of rows, is one of the most expensive operations in a warehouse, because every group must be held or spilled. Filtering with `WHERE` before grouping and aggregating on pre-aggregated tables are the two reliable ways to keep grouped queries fast.

## What is the Scalar Function?

A scalar function in a Table returns a single value based on the input value. Where an aggregate collapses many rows into one value, a scalar function transforms one value into another, row by row. Applying a scalar function to a column in a `WHERE` clause usually prevents the engine from using an index on that column, because the index stores the raw value, not the transformed one. That is a common cause of a query that suddenly scans the whole table.

## Commonly Used SQL Scalar Functions

The following are the widely used SQL scalar functions:

| Function | Description |
| --- | --- |
| `LEN()` | Calculates the total Length of a given field or column. |
| `UCASE()` | Converts a given column value to uppercase character |
| `LCASE()` | Converts a given column value to a lowercase character |
| `MID()` | Extracts a substring from a given column value, starting at a specified position. |
| `CONCAT()` | Concatenates two or more column values |
| `RAND()` | Returns a random float between 0 and 1. |
| `ROUND()` | Rounds a numeric value to a specified number of decimals. |
| `NOW()` | Returns current Date and Time |
| `FORMAT()` | Sets the format value with the specified rules |

Three descriptions in older references of this table were wrong, and they are corrected here. `MID()` extracts a substring, such as the first three characters of a code; it does not change case. `RAND()` returns a random float between 0 and 1, which is useful for sampling rows; it does not round anything. `ROUND()` rounds a numeric value to a specified number of decimals, such as two places for currency.

## Dialect Differences

SQL function names vary by engine, and portable queries must account for that. `LEN()` is the SQL Server and Access name for string length, while most other engines, including PostgreSQL, MySQL, and Oracle, use `LENGTH()`. `UCASE()` and `LCASE()` are the Access and MySQL spellings; the standard names are `UPPER()` and `LOWER()`. `MID()` is an Access and MySQL name; SQL Server calls it `SUBSTRING()`. `NOW()` is MySQL and PostgreSQL; SQL Server uses `GETDATE()`, and Oracle uses `SYSDATE`.

## Related Reading

- [SQL DISTINCT Statement](/blog/sql-distinct/) — How to use the SQL DISTINCT statement to return unique values from a table — syntax, single and multiple column examples, and DISTINCT with…
- [User-Defined Aggregate Functions(UDAF) Using Apache Spark](/blog/udaf-apache-spark/) — How to implement a User-Defined Aggregate Function (UDAF) in Apache Spark with Scala — the methods to override, supported data types, and a food…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [Difference between SQL GROUP By and HAVING Clause](/blog/sql-group-by-having/) — The major difference between the SQL GROUP BY and HAVING clauses — grouping rows for aggregate calculations versus filtering grouped results —…
- [Scala Functions and Methods](/blog/scala-functions/) — What Scala functions and methods are — defining a function, methods as members of an object, local functions, higher-order functions, and function…
- [What are User Defined Functions(UDF) in Apache Hive?](/blog/user-defined-functions-udf-hive/) — What User Defined Functions (UDFs) are in Apache Hive, the three types — UDF, UDAF, and UDTF — how to develop and deploy a UDF as a JAR file, and…

## Key Takeaways

- Aggregate functions collapse many rows into one value, and `GROUP BY` produces one row per group.
- `WHERE` filters rows before grouping; `HAVING` filters groups after aggregating.
- `COUNT(*)` counts all rows, while `COUNT(column)` counts only non-null values.
- Aggregates ignore nulls, except `COUNT(*)`, and an all-null group returns null, not zero.
- Scalar functions transform one value at a time, row by row.
- `MID()` extracts a substring, `RAND()` returns a random float between 0 and 1, and `ROUND()` rounds to a specified number of decimals.
- Function names vary by dialect: `LEN()` vs `LENGTH()`, and `UCASE()` and `LCASE()` vs `UPPER()` and `LOWER()`.
- `FIRST()` and `LAST()` are dialect-specific to MS Access, not standard SQL.

## Resources

- PostgreSQL Aggregate Functions — https://www.postgresql.org/docs/current/functions-aggregate.html
- MySQL Aggregate Functions — https://dev.mysql.com/doc/refman/8.0/en/aggregate-functions.html
- SQL Server Aggregate Functions — https://learn.microsoft.com/en-us/sql/t-sql/functions/aggregate-functions-transact-sql
- W3Schools SQL Functions — https://www.w3schools.com/sql/sql_ref_sqlserver.asp

---

*Originally published on nitendratech.com on 2024-04-06, updated 2024-04-06.*
