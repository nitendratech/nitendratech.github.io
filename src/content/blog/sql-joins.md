---
title: "What are Joins in SQL?"
description: "SQL joins explained — how a join combines data from two or more tables based on a common field, covering INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL JOIN with examples."
pubDate: 2018-09-16
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-joins.jpg"
imageAlt: "What are Joins in SQL?"
---

A [SQL](/blog/learn-sql/) join combines rows from two or more tables based on a condition, usually a shared key. Relational databases store data in separate tables to avoid duplication: employee records live in one table, department records in another, and a join reconstructs the combined view at query time. The join type determines what happens to rows that have no match on the other side, and choosing the wrong type is one of the most common causes of silently wrong query results. This post walks through every join type against a small example, then covers the execution and performance behavior that matters in production.

## The Example Tables

Two small tables carry every example in this post. The `employees` table holds one row per employee, with a `dept_id` that references the `departments` table. Note the deliberate imperfections: Cara has no department, and the Marketing department has no employees. Those unmatched rows are exactly what separates the join types.

| emp_id | name | dept_id |
| --- | --- | --- |
| 1 | Asha | 10 |
| 2 | Ben | 20 |
| 3 | Cara | NULL |
| 4 | Dev | 10 |

| dept_id | dept_name |
| --- | --- |
| 10 | Engineering |
| 20 | Finance |
| 30 | Marketing |

## INNER JOIN

An inner join returns only the rows that match on both sides. Employees without a department disappear from the result, and departments without employees disappear as well.

```sql
SELECT e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id;
```

| name | dept_name |
| --- | --- |
| Asha | Engineering |
| Ben | Finance |
| Dev | Engineering |

Three rows come back. `INNER` is the default join type, so `JOIN` alone means the same thing. Use an inner join when unmatched rows carry no meaning for the question you are asking, for example when reporting headcount per department.

## LEFT JOIN

A left join returns every row from the left table, plus matching rows from the right table where they exist. Where no match exists, the right-side columns come back as NULL. `LEFT OUTER JOIN` is the same join with the optional `OUTER` keyword spelled out.

```sql
SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id;
```

| name | dept_name |
| --- | --- |
| Asha | Engineering |
| Ben | Finance |
| Cara | NULL |
| Dev | Engineering |

All four employees appear, and Cara's department is NULL. The left join is the workhorse of analytical SQL because it preserves the primary dataset while enriching it with reference data. It also powers the anti-join pattern: add `WHERE d.dept_id IS NULL` and the query returns exactly the employees with no department, which is a standard data quality check for orphaned foreign keys.

## RIGHT JOIN

A right join mirrors the left join: every row from the right table appears, with NULLs where the left side has no match.

```sql
SELECT e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id;
```

| name | dept_name |
| --- | --- |
| Asha | Engineering |
| Dev | Engineering |
| Ben | Finance |
| NULL | Marketing |

Marketing appears with a NULL employee name. In practice, most teams avoid right joins and rewrite them as left joins by swapping the table order, because queries read more naturally when the preserved table comes first. The MySQL documentation makes the same recommendation for portability.

## FULL JOIN

A full join combines both outer joins. Every row from both tables appears, with NULLs filling whichever side has no match.

```sql
SELECT e.name, d.dept_name
FROM employees e
FULL JOIN departments d ON e.dept_id = d.dept_id;
```

| name | dept_name |
| --- | --- |
| Asha | Engineering |
| Ben | Finance |
| Cara | NULL |
| Dev | Engineering |
| NULL | Marketing |

Five rows come back: the three matches, Cara with no department, and Marketing with no employees. Full joins earn their place in reconciliation work, where you compare two datasets and need to see rows that exist on only one side. One portability warning matters here: MySQL does not support `FULL OUTER JOIN`. On MySQL, emulate it by combining a left join and a right join with `UNION`.

![SQL Joins](/images/joins.jpg)

Figure: [Join](https://stackoverflow.com/questions/905379/what-is-the-difference-between-join-and-union)

## CROSS JOIN

A cross join pairs every row of the first table with every row of the second table, producing the Cartesian product. Four employees crossed with three departments produce twelve rows. Cross joins have legitimate uses: generating every combination of dates and stores for a reporting calendar, or pairing each product with each region for a planning grid. They are also the classic accident. A missing join condition, or a comma-separated table list with no filter, silently turns an intended inner join into a cross join, and on large tables the row count explodes multiplicatively. Write `CROSS JOIN` explicitly when you mean it, so reviewers can tell intent from error.

## SELF JOIN

A self join joins a table to itself, using aliases to treat the two copies as separate tables. The standard example is an employee hierarchy, where each employee row references a manager who is also an employee:

```sql
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;
```

Self joins also find pairs within one table, such as duplicate records that share an email address, or consecutive-day comparisons in time series data.

## Join Conditions: ON Versus WHERE

The `ON` clause defines how rows match; the `WHERE` clause filters the joined result. With inner joins the distinction rarely matters. With outer joins it changes the answer. Consider a left join that should list all employees and show department details only for Engineering. Putting the department filter in the `ON` clause preserves every employee and nulls the department for non-Engineering staff. Putting the same filter in `WHERE` discards the NULL rows after the join and silently converts the left join into an inner join. This is one of the most frequent logic errors in production SQL, and it produces plausible-looking but wrong numbers.

Two shorthand forms deserve caution. `USING (dept_id)` joins on a shared column name and returns that column once, which is convenient. `NATURAL JOIN` joins on every column the two tables happen to share, which breaks without warning when someone adds a column to either table. Prefer explicit `ON` conditions in production code.

## How the Database Executes a Join

The database engine chooses a physical algorithm for each join. A nested loop join scans the inner table once per outer row and works well when the outer side is small and the inner side has an index on the join key. A hash join builds a hash table on the smaller input and probes it with the larger one, which suits large equi-joins without useful indexes. A merge join walks both inputs in sorted order and suits large inputs that are already sorted or indexed on the join key.

Three production concerns follow from this. First, join keys need indexes in transactional databases, or the engine falls back to repeated scans. Second, the optimizer depends on table statistics; stale statistics produce bad join order choices, so keep `ANALYZE` current and read the plan with `EXPLAIN` before blaming the query text. Third, duplicate keys multiply rows. If the right table holds two rows per key where you expected one, every left row doubles, and aggregates downstream inflate without any error being raised. In data pipelines, validate key uniqueness on the dimension side before joining facts to it, because a fan-out join corrupts metrics in ways that surface weeks later.

## Related Reading

- [Joins using MapReduce Framework](/blog/mapreduce-joins/) — The three types of joins in the MapReduce framework — map-side joins, reduce-side joins, and memory-backed joins — how each one works, and the…
- [What are SQL Unions?](/blog/sql-unions/) — SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from…
- [SQL WHERE clause](/blog/sql-where-clause/) — The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs.
- [Introduction to Apache Spark SQL](/blog/apache-spark-sql/) — An introduction to Apache Spark SQL — what it is, how to interact with it using SQL and the Dataset API, creating DataFrames with SparkSession,…
- [Important SQL Interview Questions](/blog/sql-interview-questions/) — Important SQL interview questions and answers covering databases and RDBMS, SQL commands (DDL, DML, DCL, TCL), subqueries, views, joins,…

## Key Takeaways

- The join type decides the fate of unmatched rows: inner drops them, left and right preserve one side with NULLs, and full preserves both sides.
- A left join plus `WHERE right.key IS NULL` is an anti-join, the standard pattern for finding orphaned records.
- MySQL has no `FULL OUTER JOIN`; emulate it with a left join `UNION` a right join.
- Filtering an outer join in `WHERE` instead of `ON` silently converts it to an inner join.
- Duplicate keys on either side multiply result rows, so validate key uniqueness before joining in pipelines.

## Resources

- PostgreSQL Documentation: Table Expressions — https://www.postgresql.org/docs/current/queries-table-expressions.html
- MySQL 8.4 Reference Manual: JOIN Clause — https://dev.mysql.com/doc/refman/8.4/en/join.html
- PostgreSQL Documentation: Using EXPLAIN — https://www.postgresql.org/docs/current/using-explain.html

---

*Originally published on nitendratech.com on 2018-09-16, updated 2023-07-03.*
