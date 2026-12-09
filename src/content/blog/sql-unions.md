---
title: "What are SQL Unions?"
description: "SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from MINUS and INTERSECT."
pubDate: 2020-06-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-unions.jpg"
imageAlt: "What are SQL Unions?"
---

SQL stands for Structured Query Language. SQL UNION combines the results of two or more queries into a single result set in a [database](/blog/learn-database/) that includes all the rows that belong to all queries in the union. If you have two tables with the same shape — for example, sales records from the first half of the year and sales records from the second half — UNION combines them into one result you can query as a whole. It is one of the most useful set operations in SQL, and it comes up constantly in data engineering: combining daily extracts, merging data from two source systems, or building a single view over partitioned data.

```sql
SELECT 1 AS [Column1], 2 AS [Column2] UNION SELECT 3 AS [Column1], 4 AS [Column2]
```

![SQL Union](/images/union.jpg)

Figure: [Union](https://stackoverflow.com/questions/905379/what-is-the-difference-between-join-and-union)

## The Rules for UNION

UNION is simple to use but strict about shape. Every query in the union must follow the same rules, and the database will reject the query if any of them is broken:

1. **The same number of columns.** Each `SELECT` must return the same number of columns. A three-column query cannot be unioned with a two-column query. If the tables do not match, add a placeholder column — for example, `SELECT name, NULL AS email FROM customers` — to make the counts line up.
2. **Compatible data types.** Columns in the same position must have compatible types: a number with a number, a date with a date, text with text. Most databases will convert types where it is safe, such as `INT` with `BIGINT`, but a date and a string in the same position is an error.
3. **Column names come from the first query.** The result set takes its column names from the first `SELECT`. Later queries contribute rows, not names, so alias the columns in the first query if you want readable names.
4. **Column order matters, not column names.** The database matches columns by position, not by name. If the first query selects `name, city` and the second selects `city, name`, the values land in the wrong columns without any error. Check the order carefully.

## A Worked Example

Suppose two regional offices keep their own sales tables with the same shape:

```sql
CREATE TABLE sales_north (
  order_id INT,
  product VARCHAR(50),
  amount DECIMAL(10, 2)
);

CREATE TABLE sales_south (
  order_id INT,
  product VARCHAR(50),
  amount DECIMAL(10, 2)
);

INSERT INTO sales_north VALUES
  (1, 'Laptop', 899.00),
  (2, 'Mouse', 25.00);

INSERT INTO sales_south VALUES
  (3, 'Laptop', 899.00),
  (4, 'Keyboard', 49.00);
```

Combining the two regions into one result is a single query:

```sql
SELECT order_id, product, amount FROM sales_north
UNION
SELECT order_id, product, amount FROM sales_south;
```

The result has four rows: orders 1, 2, 3, and 4. Now suppose the south region recorded the same laptop sale twice — order 3 appears in both tables. UNION removes the duplicate, so the result still has four rows instead of five. If you need every row including duplicates, use UNION ALL, which is the next section. This example also shows a common data engineering pattern: two source systems with the same schema, combined into one dataset for reporting. The same idea scales to combining daily files, regional extracts, or the output of two pipeline branches.

## UNION vs UNION ALL

UNION combines two tables and removes duplicates, whereas UNION ALL combines two tables and includes all data, even if it contains duplicates. The difference sounds small, but it has two consequences that matter.

First, correctness: if duplicates are meaningful — for example, two customers who genuinely bought the same product for the same amount — UNION will silently drop one of them, and your totals will be wrong. When the two sides cannot overlap, or when duplicates are real data, use UNION ALL.

Second, performance: UNION has to find and remove duplicates, which means sorting the combined result or building a hash table over it. On large tables that work is expensive. UNION ALL just stacks the results and returns them, which is much faster. In data pipelines that combine millions of rows, UNION ALL is the default choice unless you have a specific reason to deduplicate. A good rule of thumb: use UNION ALL unless you know the inputs overlap and you need the duplicates removed.

```sql
-- Removes duplicates, slower on large data
SELECT product FROM sales_north
UNION
SELECT product FROM sales_south;

-- Keeps duplicates, faster
SELECT product FROM sales_north
UNION ALL
SELECT product FROM sales_south;
```

The first query returns three products: Laptop, Mouse, Keyboard. The second returns four rows, because Laptop appears once in each table and is kept twice. Which one is correct depends on the question you are asking: distinct products, or every sale.

## ORDER BY in a UNION

`ORDER BY` goes at the very end of the whole union, after the last `SELECT`, and it applies to the combined result. You cannot put an `ORDER BY` in the middle of a union, and you cannot sort one side independently:

```sql
SELECT order_id, product, amount FROM sales_north
UNION ALL
SELECT order_id, product, amount FROM sales_south
ORDER BY amount DESC;
```

The result is sorted by amount across both regions. Note that `ORDER BY` refers to the column names of the first query's result, so aliasing the first query's columns makes the sort easier to read. If you need a limit, `LIMIT` goes after the `ORDER BY` in the same way.

## Differences Between UNION, MINUS, and INTERSECT

- UNION combines the results from two tables and eliminates duplicate records from the result set.
- The MINUS operator (called `EXCEPT` in some databases, including PostgreSQL, SQL Server, and Spark SQL), when used between two tables, returns all the rows from the first table except the rows that are present in the second table. It is useful for finding records that exist in one source but not the other — for example, customers in the old system who never made it into the new one.
- INTERSECT returns only the matching or common rows between two result sets. It answers the question "what do these two tables have in common?" — for example, products sold in both regions.

All three operators follow the same shape rules: the same number of columns, compatible types, matched by position. Together they cover the set operations you need for comparing and combining datasets, which is a large part of data quality work: UNION to combine, EXCEPT to find what is missing, INTERSECT to find what overlaps.

## Related Reading

- [What are Joins in SQL?](/blog/sql-joins/) — SQL joins explained — how a join combines data from two or more tables based on a common field, covering INNER JOIN, LEFT JOIN, RIGHT JOIN, and…
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…
- [Analyze retail DB using Structured Query Language(SQL)](/blog/retail-data-sql/) — Load the Cloudera retail database into MySQL and analyze it with SQL — creating the database and user, granting privileges, loading the data, and…
- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [Most Useful Database Queries](/blog/learn-database-queries/) — A handy collection of commonly used SQL database queries — listing databases and tables, filtering with WHERE, IN, BETWEEN, and LIKE, joins and…

## Key Takeaways

- UNION stacks the results of two or more queries into one result set, combining rows from tables with the same shape.
- Every query in the union must return the same number of columns with compatible types, matched by position — not by name.
- UNION removes duplicates; UNION ALL keeps them. UNION ALL is faster, so use it unless you need deduplication.
- `ORDER BY` goes at the end of the whole union and sorts the combined result.
- MINUS (or EXCEPT) returns rows in the first table but not the second; INTERSECT returns only the rows in both.

## Resources

- PostgreSQL Documentation: SELECT (UNION, INTERSECT, EXCEPT) — https://www.postgresql.org/docs/current/sql-select.html
- MySQL Documentation: UNION — https://dev.mysql.com/doc/refman/8.0/en/union.html
- Microsoft SQL Server Documentation: UNION — https://learn.microsoft.com/en-us/sql/t-sql/language-elements/set-operators-union-transact-sql
- Apache Spark SQL Documentation — https://spark.apache.org/docs/latest/sql-ref-syntax-qry-select-setops.html

---

*Originally published on nitendratech.com on 2020-06-05, updated 2024-08-03.*
