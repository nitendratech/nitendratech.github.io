---
title: "Most Useful Database Queries"
description: "A handy collection of commonly used SQL database queries — listing databases and tables, filtering with WHERE, IN, BETWEEN, and LIKE, joins and MIN, and selecting the first N records in MySQL, SQL Server, and Oracle."
pubDate: 2017-12-14
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "databases", "data-storage"]
image: "/images/featured/learn-database-queries.jpg"
imageAlt: "Most Useful Database Queries"
---

A query is a request for data or information from a [database](/blog/learn-database/) table or combination of tables. The result may be rows returned by Structured Query Language (SQL), or pictorials, graphs, or complex results such as trend analyses from data-mining tools.

This post collects the database queries used most often in daily work. The examples use the MySQL `employees` sample database, which holds employees, salaries, departments, and titles. Each section shows one query pattern, explains what it does, and notes where it breaks in production.

## List all Database

```sql
SHOW DATABASES;
```

`SHOW DATABASES` lists every database on the server. Run it first on an unfamiliar instance to see what exists before querying anything.

## Use employee Database

```sql
USE employees;
```

`USE` selects the working database so later statements need no qualified names. Qualify table names explicitly in production scripts instead of relying on session state, because a session that runs two scripts in sequence inherits the database of the first.

## List Tables

```sql
SHOW TABLES;
```

`SHOW TABLES` lists the tables in the current database. Combine it with `SHOW DATABASES` to map an unknown instance in under a minute: databases first, then tables inside the one that matters.

## SELECT only 100 records from the employee Table

```sql
SELECT
	*
FROM
	employees.employees LIMIT 100;
```

`LIMIT` caps the result at 100 rows. Use it on every exploratory query against a large table. A `SELECT *` without a limit on a table with millions of rows returns millions of rows to the client, saturates the network, and fills the client memory.

## Select all Female Employees

```sql
SELECT
	*
FROM
	employees
WHERE
	gender = 'F';
```

`WHERE` filters rows before they reach the client. The filter runs on the server, so only matching rows travel over the network. Pushing filters into `WHERE` instead of filtering in application code is the single largest performance win in most queries.

## Checking a list The word IN allows us to check if an item is in a list

```sql
SELECT
	*
FROM
	employees.employees
WHERE
	last_name IN(
		'Reistad',
		'Simmel',
		'Pettey'
	) LIMIT 10;
```

`IN` tests membership in a list. It replaces a chain of `OR` conditions with one readable predicate, and the optimizer treats it as a set of equality checks. Keep the list short: an `IN` list with thousands of values bloats the query and defeats the optimizer.

## Describe salaries database

```sql
DESCRIBE salaries;
```

`DESCRIBE` shows the columns, types, nullability, keys, and defaults of a table. Run it before writing a query against an unfamiliar table.

## Describe employee's database to Check Schema

```sql
DESCRIBE employees;

SELECT
	*
FROM
	salaries limit 10;
```

Check the schema first, then sample the data. Ten rows of real data reveal the value formats, the null patterns, and the date conventions that the schema hides.

## Display all Employees and Salary data whose Salary is between 40000 and 50000

`BETWEEN` allows range checking. The range specified is inclusive of boundary values, so salaries of exactly 40000 and exactly 50000 both match.

```sql
SELECT
	*
FROM
	employees e
INNER JOIN salaries s ON
	e.emp_no = s.emp_no
WHERE
	s.salary BETWEEN 40000 AND 50000 LIMIT 500;
```

The `INNER JOIN` combines employees with their salary rows on `emp_no`. Only employees with at least one salary row appear in the result. An employee with no salary row disappears silently, which is correct for this question but wrong when the question is "which employees lack salary data". That question needs a `LEFT JOIN` with a `WHERE s.emp_no IS NULL` filter.

## SELECT all data from employee table who join the department after 1980

```sql
SELECT * FROM employees WHERE hire_date > '1980-01-01' LIMIT 20;
```

Compare dates with date literals, not bare numbers. The original query compared `hire_date` with the integer `1980`, which relies on implicit conversion and produces database-dependent results. A date literal states the intent exactly: hired after January 1, 1980.

## Find Minimum Salaries of Employees

```sql
SELECT e.first_name, e.last_name, MIN(s.salary) FROM employees e INNER JOIN salaries s
ON
	e.emp_no = s.emp_no
GROUP BY e.emp_no, e.first_name, e.last_name;
```

An aggregate such as `MIN` needs a `GROUP BY` when the query also selects non-aggregated columns. The original query omitted it, which MySQL accepts in lenient mode but most databases reject, and which returns an arbitrary first and last name alongside the minimum salary. The `GROUP BY` makes the grouping explicit: one row per employee, with that employee's minimum salary. Strict SQL mode rejects the ungrouped form, and strict mode is the correct default for production.

## Find all the Employees whose last name starts with "A"

The `LIKE` operator of SQL fetches filtered data by searching for a particular pattern in the `WHERE` clause. When the `%` symbol is used after A, it means any character is fine after A.

```sql
SELECT * FROM employees.employees WHERE last_name LIKE 'A%';
```

A leading literal with a trailing wildcard can use an index on the column, because the engine seeks to the first matching prefix and scans forward. That is the only `LIKE` pattern that stays fast at scale.

## Find all the Employees whose last name ends with A

When `%` is used before A, it means we are only interested in the last_name which ends in character A.

```sql
SELECT * FROM employees.employees WHERE last_name LIKE '%A';
```

A leading wildcard cannot use an index. The engine scans every row and tests the pattern, which costs a full table scan on every execution. A query that runs `LIKE '%A'` on a table with millions of rows scans millions of rows. Full-text search or a reversed-column index serves suffix matching better, and both belong in the design discussion before the query ships.

## Generate row number in SQL Without ROWNUM

```sql
SELECT name ,salary , (SELECT COUNT(*) FROM EMPLOYEE
e WHERE o.name >= e.name) row_num
FROM EMPLOYEE o
ORDER BY row_num
```

The correlated subquery counts how many names sort before each row, which produces a row number. The technique predates window functions and works on databases that lack them. It costs a full scan per row, so it scales quadratically and collapses on large tables. Modern SQL replaces it with `ROW_NUMBER()`, which computes the row number in a single pass.

```sql
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY name) AS row_num
FROM EMPLOYEE;
```

## Select the first 5 records from a table

### SQL server (Use TOP Command)

```sql
SELECT TOP 5 * FROM EMPLOYEE;
```

### Oracle (Use ROW NUM Command)

```sql
SELECT * FROM EMPLOYEE WHERE ROWNUM <=5
```

```sql
# Generic Method

SELECT name FROM EMPLOYEE o WHERE
(SELECT COUNT(*) FROM EMPLOYEE i WHERE i.name < o.name)
< 5;
```

Each database spells "first N rows" differently: `TOP` in SQL Server, `ROWNUM` in Oracle, `LIMIT` in MySQL and PostgreSQL. The generic correlated-subquery form works everywhere but costs a scan per row. In practice, write the dialect-specific form for the target database and keep the query readable. A first-N query without `ORDER BY` returns five arbitrary rows, so pair every top-N query with an explicit sort key, or the result changes between runs.

## Related Reading

- [SQL Coding Interview Questions for Data Engineers (With Solutions)](/blog/sql-coding-interview-questions/) — SQL coding interview problems for data engineers, with explained solutions for ranking, duplicates, running totals, comparisons, and set logic.
- [Analyze retail DB using Structured Query Language(SQL)](/blog/retail-data-sql/) — Load the Cloudera retail database into MySQL and analyze it with SQL — creating the database and user, granting privileges, loading the data, and…
- [What are SQL Unions?](/blog/sql-unions/) — SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from…
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…
- [Running Hive Queries using Shell scripts](/blog/hive-queries-shell-scripts/) — How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and…

## Key Takeaways

- Explore with `SHOW DATABASES`, `SHOW TABLES`, and `DESCRIBE` before querying an unfamiliar instance. Schema first, data second.
- Filter in `WHERE`, not in application code. The database reads less, transfers less, and returns faster.
- `IN` replaces `OR` chains for small lists. Load large sets into a temporary table and join instead.
- Aggregates need `GROUP BY` when the query selects non-aggregated columns. Lenient mode hides the error and returns arbitrary values.
- A trailing wildcard can use an index, while a leading wildcard forces a full scan. Design suffix matching with full-text search instead.
- `ROW_NUMBER()` replaces correlated-subquery row numbering with a single pass. Pair every top-N query with an explicit `ORDER BY`.

## Resources

- MySQL Documentation — SELECT Statement — https://dev.mysql.com/doc/refman/8.0/en/select.html
- MySQL Documentation — Window Functions — https://dev.mysql.com/doc/refman/8.0/en/window-functions.html
- PostgreSQL Documentation — Queries — https://www.postgresql.org/docs/current/queries.html
- MySQL Employees Sample Database — https://github.com/datacharmer/test_db

---

*Originally published on nitendratech.com on 2017-12-14, updated 2024-02-18.*
