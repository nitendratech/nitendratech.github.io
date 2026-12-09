---
title: "SQL WHERE clause"
description: "The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs. numeric fields, and numeric comparisons."
pubDate: 2022-02-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-where-clause.jpg"
imageAlt: "SQL WHERE clause"
---

The WHERE clause in SQL, the Structured Query Language used to query relational databases, filters rows by a condition. The database evaluates the condition for each candidate row and keeps only the rows for which the condition is true. Filtering sounds simple, yet the WHERE clause decides correctness, cost, and safety in almost every query a data engineer writes, from a small lookup to a partition-pruned scan over a warehouse table. This post covers the syntax, the logical operators, text and numeric comparisons, missing values, and the performance habits that separate a correct filter from an expensive one.

## Basic Syntax and Where the Clause Applies

A WHERE clause follows the table reference in a query and precedes grouping, sorting, and row-limiting clauses. One query level carries at most one WHERE clause, but that clause can combine many conditions with logical operators. A subquery, meaning a query nested inside another query, can carry its own WHERE clause at its own level.

```sql
SELECT order_id, customer_id, status, order_date
FROM orders_data
WHERE order_id = 105;
```

The WHERE clause appears in queries that read rows, in updates that change rows, and in deletes that remove rows. It does not appear directly in a plain insert statement, because an insert creates new rows rather than filtering existing ones. When an insert copies rows from a query, the filtering happens in the WHERE clause of that source query. This distinction matters during code review, since a missing filter on an update or delete affects the whole table.

## Filtering With a Single Condition

The simplest filter compares one column with one value. The database returns every row whose value satisfies the comparison and discards the rest. Selecting only the columns the caller needs, rather than every column, reduces the data moved across the network and makes the intent of the query clear to the next reader.

```sql
SELECT order_id, customer_id, status
FROM orders_data
WHERE status = 'Pending';
```

## Combining Conditions With AND, OR, and NOT

Real filters usually combine several conditions. The AND operator requires every combined condition to be true. The OR operator requires at least one condition to be true. The NOT operator reverses a condition. These three operators express nearly every row-selection rule, from a status and date window to an exclusion list.

```sql
SELECT order_id, customer_id, status, order_date
FROM orders_data
WHERE status = 'Pending'
  AND order_date >= DATE '2017-01-01';
```

```sql
SELECT order_id, customer_id, status
FROM orders_data
WHERE order_id = 105
   OR status = 'Pending';
```

Operator precedence decides how mixed conditions group when parentheses are absent. AND binds more tightly than OR, so a condition written as A OR B AND C is evaluated as A OR (B AND C). That grouping surprises many engineers and quietly changes results. Parentheses cost nothing and remove all doubt, so production queries should parenthesize every mixed AND and OR expression to state the intended grouping explicitly.

## Text Values, Numeric Values, and Quoting

Text values in standard SQL are enclosed in single quotes. Double quotes normally delimit identifiers, meaning table and column names, rather than text values, although some database products relax that rule. Writing portable SQL means reserving single quotes for text and treating double-quoted names as identifiers. Numeric values are written without quotes, and dates are best written with an explicit date literal or a typed parameter so that the database never guesses the format.

```sql
SELECT customer_id, name
FROM customers_data
WHERE customer_id = 107;
```

```sql
SELECT customer_id, name
FROM customers_data
WHERE name = 'Norfolk Southern';
```

Comparing a numeric column with a quoted text value forces the database to convert one side to the other type. Implicit conversion can disable index use, change comparison semantics, or fail outright when a value cannot convert. Matching the literal type to the column type keeps the comparison clean and predictable. In application code, bound parameters serve the same purpose while also preventing SQL injection, which is the attack in which untrusted input changes the structure of a query.

## Comparison Operators and Ranges

SQL provides the familiar comparison operators for equality, inequality, and ordering. Greater-than and less-than tests support thresholds such as credit limits, amounts, and dates. The BETWEEN operator expresses an inclusive range in one condition, and the IN operator tests membership in a list of values, which reads more clearly than a chain of OR conditions.

```sql
SELECT customer_id, name, credit_limit
FROM customers_data
WHERE credit_limit >= 1000;
```

```sql
SELECT customer_id, name, credit_limit
FROM customers_data
WHERE credit_limit BETWEEN 500 AND 1000;
```

```sql
SELECT order_id, status
FROM orders_data
WHERE status IN ('Pending', 'Shipped', 'Delivered');
```

Range boundaries deserve deliberate thought. A half-open range, which includes the start value and excludes the end value, is the safest pattern for dates and timestamps because it never double-counts a boundary row and never misses values with a time component. Filtering a timestamp column with an equality test against a date alone is a recurring bug, since rows later in that day do not equal midnight.

## Missing Values and Three-Valued Logic

SQL represents a missing or unknown value with NULL, and comparisons involving NULL produce unknown rather than true or false. The WHERE clause keeps only rows where the condition is true, so rows with an unknown result disappear from the output. Testing a column for equality with NULL therefore returns nothing, even when missing values exist. The correct tests are the dedicated IS NULL and IS NOT NULL forms.

```sql
SELECT order_id, customer_id, status
FROM orders_data
WHERE shipped_date IS NULL;
```

Three-valued logic also affects negation. A filter that excludes one status value will also exclude rows whose status is missing, because the comparison is unknown rather than true. Engineers who need those rows must state the missing-value case explicitly. Many reconciliation differences between two reports trace back to exactly this behavior, where one query silently drops rows with missing keys and the other keeps them.

## WHERE Versus HAVING and Join Conditions

The WHERE clause filters rows before grouping and aggregation. The [HAVING clause](/blog/sql-group-by-having/) filters groups after aggregation, which makes it the right place for conditions on sums, counts, and averages. Placing a row-level condition in HAVING can still return correct results in some databases, but it forces the engine to aggregate rows that could have been discarded early.

## Performance: Indexes, Sargability, and Partition Pruning

A filter is sargable when the database can use an index to find matching rows directly instead of scanning the table. Comparing a bare column with a constant is sargable. Wrapping the column in a function, such as extracting the year from a date column, usually prevents index use because the index stores the column value, not the function result. Rewriting the condition as a range on the bare column restores index access and states the boundary precisely.

```sql
-- Prefer a range on the bare column
SELECT order_id, order_date
FROM orders_data
WHERE order_date >= DATE '2017-01-01'
  AND order_date < DATE '2018-01-01';
```

In warehouse and lakehouse tables, filters also drive partition pruning, which skips entire partitions whose values cannot match the condition. A query that filters on the partition column, commonly a date, reads a small fraction of the data. The same query without that filter can scan years of history and dominate the compute bill. Data engineers should treat the partition filter as a required part of every production query against a partitioned table, and reviewers should reject queries that omit it without a stated reason.

## Related Reading

- [SQL IN Operator](/blog/sql-in-operator/) — How the SQL IN operator works — its syntax, examples with text and numeric values, using it with a subquery, and the NOT IN operator for negative…
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…
- [What are Joins in SQL?](/blog/sql-joins/) — SQL joins explained — how a join combines data from two or more tables based on a common field, covering INNER JOIN, LEFT JOIN, RIGHT JOIN, and…
- [SQL LIKE Operator](/blog/sql-like/) — How the SQL LIKE operator works in the WHERE clause: pattern matching with the percent (%) and underscore (_) wildcards, the ESCAPE clause, case…
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…

## Key Takeaways

- The WHERE clause keeps rows whose condition is true, and one query level carries one WHERE clause that can combine many conditions.
- AND binds more tightly than OR, so parentheses should state the intended grouping in every mixed expression.
- Text values use single quotes, numeric values use no quotes, and matching literal types to column types avoids implicit conversion.
- Comparisons with NULL produce unknown, so missing values require IS NULL and must be handled explicitly in negated filters.
- Sargable conditions and partition filters decide whether a query uses an index or pruning instead of scanning the whole table.

## Resources

- PostgreSQL Documentation — SELECT — https://www.postgresql.org/docs/current/sql-select.html
- Microsoft Learn — WHERE (Transact-SQL) — https://learn.microsoft.com/en-us/sql/t-sql/queries/where-transact-sql
- Oracle Database SQL Language Reference — WHERE Clause — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/SELECT.html
- MySQL Reference Manual — SELECT Statement — https://dev.mysql.com/doc/refman/8.4/en/select.html
