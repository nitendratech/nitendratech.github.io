---
title: "SQL DISTINCT Statement"
description: "How to use the SQL DISTINCT statement to return unique values from a table — syntax, single and multiple column examples, and DISTINCT with aggregate functions."
pubDate: 2022-02-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-distinct.jpg"
imageAlt: "SQL DISTINCT Statement"
---

SQL `DISTINCT` statements are used to return unique values from a table. There can be many occasions in a table where we can have duplicate values for certain columns. So `DISTINCT` statement is used to remove the duplicate values from the result set.

Duplicates are common in real data. An orders table holds one row per order, so a status column repeats the same few values thousands of times. A customer table holds one row per customer, but a state column repeats the same states. `DISTINCT` answers the question "which values appear here?" instead of "how many rows are there?"

## SQL DISTINCT Statement Syntax

Following is the syntax for the `DISTINCT` statement for single columns.

```sql
SELECT DISTINCT column
FROM table_name
```

Following is the syntax for `DISTINCT` statements using multiple columns.

```sql
SELECT DISTINCT col1, col2,.....colN
FROM table_name
```

The keyword applies to the whole select list, not to a single column. `SELECT DISTINCT col1, col2` returns unique combinations of the two columns together, and that distinction is the most common source of confusion with this statement.

Examples used in this tutorial are based on this SQL [file](https://github.com/nitendragautam/blog_tutorials/blob/master/database/oracle_Sample_data.sql) that you can find on my GitHub page.

## Using DISTINCT for a Single Column

Let's take an example of the use of a DISTINCT statement for a single column, where we are trying to find the unique order status from `ORDERS_DATA` table.

```sql
SELECT DISTINCT(STATUS)  FROM OT.ORDERS_DATA OD;
```

```
STATUS
Shipped
Pending
Canceled
```

As we can see, there are three unique values for column Status, which tells us the current status of customer orders. The parentheses around `STATUS` are optional. `DISTINCT STATUS` and `DISTINCT(STATUS)` mean the same thing, because `DISTINCT` is a keyword, not a function.

## Using DISTINCT for Multiple Columns

Let's take the example of using the DISTINCT statement for multiple columns, where we are trying to find the unique combination of Customer ID and Order Status from the Orders Data table.

```sql
SELECT DISTINCT CUS_ID,STATUS   FROM OT.ORDERS_DATA OD;
```

Following is the result set obtained from the above query.

```
CUS_ID	STATUS
108	Shipped
110	Shipped
101	Pending
102	Pending
104	Pending
106	Canceled
109	Shipped
107	Canceled
103	Pending
105	Canceled
```

Each row is a unique pair. Customer 108 and customer 110 both have the status Shipped, and both rows appear, because the combination of customer and status is unique in each case. If you wanted one row per customer, you would need a different query. `DISTINCT` never collapses rows on one column while keeping the others; it deduplicates the entire row.

## Using DISTINCT with Aggregate Functions

Let's try to use an aggregate function while using DISTINCT in a SQL query. In the following query, we are trying to find the total count of the distinct values of the column Status from the `orders` data table. This is one of the common scenarios in any organization where a business or a business analyst tries to find the count of the distinct values from a certain column.

```sql
SELECT COUNT(DISTINCT(STATUS))   FROM OT.ORDERS_DATA OD;
```

```
COUNT(DISTINCT(STATUS))
3
```

As we can see above, there are three unique values for column status in the `orders` data table. These unique column values are Pending, Canceled, and Shipped. `COUNT(DISTINCT column)` is the standard pattern for answering "how many different values exist?" and it appears in almost every data quality check.

## DISTINCT and NULL Values

NULL values need a special note. SQL treats all NULLs as equal for the purpose of `DISTINCT`, so a column with many NULL rows returns exactly one NULL row in the result. `COUNT(DISTINCT column)` ignores NULLs entirely, so it can return a smaller number than the count of distinct values including NULL. A data quality check that compares the two counts catches columns where missing values hide.

## DISTINCT vs GROUP BY

`SELECT DISTINCT col` and `SELECT col FROM table GROUP BY col` return the same rows. The difference is intent. `DISTINCT` says "give me the unique values". `GROUP BY` says "group the rows so I can aggregate them". Use `DISTINCT` when you only need unique values, and use `GROUP BY` when you also need counts, sums, or other aggregates per group. Some engines optimize them identically, but the reader of your query should see your intent at a glance.

## DISTINCT in Spark

In Apache Spark, the equivalent of `DISTINCT` is `dropDuplicates()`, and the same rules apply. Calling `dropDuplicates()` on a DataFrame removes duplicate rows across all columns, while passing a column list deduplicates on that subset. The operation triggers a shuffle, so it costs the same sort or hash that `DISTINCT` costs in SQL. Narrow the columns first with `select`, then deduplicate. A pipeline that deduplicates a wide DataFrame before selecting the columns it needs pays the shuffle cost on data it throws away.

## Performance and the Production Failure Mode

`DISTINCT` is not free. The database must sort or hash the result set to find duplicates, and that work grows with the number of rows. A `SELECT DISTINCT` on a wide table with millions of rows can spill to disk and dominate the runtime of a query. The failure mode in production is a dashboard query that runs fine on a small table and times out after the table grows. Fix it by restricting the columns in the select list to the ones you actually need, and by filtering with `WHERE` before deduplication. In Spark, the equivalent is `dropDuplicates()`, and the same rule applies: narrow the columns first, then deduplicate.

## Related Reading

- [Aggregate and Scalar Functions in Database](/blog/aggregate-scalar-functions-database/) — Aggregate functions operate on a set of values and return a single aggregated value, while scalar functions return a single value based on the…
- [SQL INSERT INTO STATEMENT](/blog/sql-insert-into/) — How to use the SQL INSERT INTO statement to insert one or more records into a table — with column names, without column names, and from an…
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…
- [SQL CREATE Table Statement](/blog/sql-create-table-statement/) — CREATE TABLE statement is used to create a new table in a database.
- [Essential Hive Query Language (HQL) Interview Questions](/blog/hql-interview-questions/) — Interview questions focused on Hive Query Language (HQL) — running scripts, managing tables and partitions, strict mode, CAST, GROUP BY, and more.
- [Important SQL Interview Questions](/blog/sql-interview-questions/) — Important SQL interview questions and answers covering databases and RDBMS, SQL commands (DDL, DML, DCL, TCL), subqueries, views, joins,…

## Key Takeaways

- `DISTINCT` returns unique values from a table by removing duplicate rows from the result set.
- With multiple columns, it deduplicates the whole combination, not each column separately.
- `COUNT(DISTINCT column)` answers "how many different values exist?" and ignores NULLs.
- `DISTINCT` and `GROUP BY` return the same rows for a single column; choose the one that states your intent.
- Deduplication costs a sort or a hash, so narrow the columns and filter before applying it.

## Resources

- Oracle SELECT DISTINCT Documentation — https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SELECT.html
- MySQL SELECT DISTINCT Documentation — https://dev.mysql.com/doc/refman/8.0/en/select.html
- PostgreSQL SELECT DISTINCT Documentation — https://www.postgresql.org/docs/current/sql-select.html
- Microsoft SQL Server SELECT DISTINCT Documentation — https://learn.microsoft.com/en-us/sql/t-sql/queries/select-transact-sql

---

*Originally published on nitendratech.com on 2022-02-23, updated 2024-01-23.*
