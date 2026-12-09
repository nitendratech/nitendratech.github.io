---
title: "Difference between SQL GROUP By and HAVING Clause"
description: "The major difference between the SQL GROUP BY and HAVING clauses — grouping rows for aggregate calculations versus filtering grouped results — explained with examples."
pubDate: 2024-01-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-group-by-having.jpg"
imageAlt: "Difference between SQL GROUP By and HAVING Clause"
---

In a [relational database](/blog/relational-database/), `GROUP BY` and `HAVING` both work with aggregate functions, which is exactly why they get confused. They do different jobs at different stages of a query. `GROUP BY` collapses rows that share the same values into one summary row per group, so aggregate functions such as `SUM`, `AVG`, and `COUNT` can compute a result for each group. `HAVING` then filters those groups, keeping only the ones that satisfy a condition on the aggregate result. One clause builds the groups; the other decides which groups survive. Most `GROUP BY` bugs come from putting a filter in the wrong one of the two, or from asking `WHERE` to do `HAVING`'s job.

## The Sample Data

The examples below use a small `employees` table with one row per employee:

| employee | department | salary |
| --- | --- | --- |
| Alice | Engineering | 120000 |
| Bob | Engineering | 95000 |
| Carol | Engineering | 80000 |
| Dan | Sales | 70000 |
| Erin | Sales | 65000 |
| Frank | HR | 60000 |
| Grace | HR | 55000 |

Three departments, seven rows. Every query in this post runs against this table, so each result can be checked by hand.

## GROUP BY Clause

The `GROUP BY` clause groups rows that have the same values in the specified columns into summary rows, like a summary report. It is typically used with aggregate functions to perform calculations on each group of rows. To find the average salary and headcount per department:

```sql
SELECT department,
       COUNT(*)    AS headcount,
       AVG(salary) AS average_salary
FROM employees
GROUP BY department;
```

| department | headcount | average_salary |
| --- | --- | --- |
| Engineering | 3 | 98333.33 |
| Sales | 2 | 67500 |
| HR | 2 | 57500 |

Seven input rows became three output rows, one per department. Every column in the `SELECT` list is now either a grouping column (`department`) or an aggregate over the group (`COUNT`, `AVG`). That constraint is the defining rule of grouped queries, and it is where the first common mistake lives, covered below.

## HAVING Clause

The `HAVING` clause filters the results of a `GROUP BY` query based on a condition over the grouped values. It reads like the `WHERE` clause, but it operates on groups after aggregation instead of on individual rows before it. To keep only departments whose average salary is above 75000:

```sql
SELECT department,
       AVG(salary) AS average_salary
FROM employees
GROUP BY department
HAVING AVG(salary) > 75000;
```

Only Engineering survives, with an average salary of 98333.33. Sales and HR were grouped and aggregated exactly as before, then discarded by `HAVING`. The order of clauses in the written query is fixed: `GROUP BY` comes first, followed by `HAVING`, because the filter cannot be evaluated until the groups exist.

## WHERE vs HAVING: The Order of Operations

The written order of a query is not the order the database evaluates it. Logically, a grouped query runs in this sequence:

1. `FROM` and `JOIN` assemble the input rows.
2. `WHERE` filters individual rows.
3. `GROUP BY` collapses the surviving rows into groups.
4. `HAVING` filters the groups.
5. `SELECT` computes the output columns.
6. `ORDER BY` sorts, and `LIMIT` truncates.

This sequence explains the fundamental difference between `WHERE` and `HAVING`. `WHERE` selects input rows before groups and aggregates are computed, so it controls which rows go into the aggregate calculation. `HAVING` selects group rows after groups and aggregates are computed. Two consequences follow. First, `WHERE` must not contain aggregate functions: asking `WHERE AVG(salary) > 75000` is meaningless, because no average exists yet when rows are being filtered, and every database rejects it. Second, a condition that needs no aggregate belongs in `WHERE`, where it shrinks the input before grouping instead of after. Filtering out the HR department is a `WHERE` job; filtering out departments with low average salary is a `HAVING` job.

Both clauses often appear together. To find departments with more than two employees earning above 70000, counting only those higher earners:

```sql
SELECT department, COUNT(*) AS high_earners
FROM employees
WHERE salary > 70000
GROUP BY department
HAVING COUNT(*) > 2;
```

`WHERE` first drops Dan, Erin, Frank, and Grace. The remaining rows group into Engineering with three rows, and `HAVING` keeps it. Moving the salary condition into `HAVING` would be wrong twice over: `HAVING` cannot reference the raw `salary` column, and even where a database allows it, the count would include employees the condition meant to exclude.

## Common Mistakes

**Selecting a column that is neither grouped nor aggregated.** `SELECT department, employee, AVG(salary) FROM employees GROUP BY department` asks for one employee name per department, but each group holds several. Standard SQL rejects this, PostgreSQL rejects it, and MySQL rejects it under the `ONLY_FULL_GROUP_BY` mode that has been on by default since MySQL 5.7. Older MySQL versions silently returned an arbitrary row's value, which produced nondeterministic reports that changed between runs. The fix is to aggregate the column (`MAX(employee)`), add it to the `GROUP BY`, or use MySQL's `ANY_VALUE()` when any row's value is genuinely acceptable.

**Filtering aggregates in WHERE.** Covered above, but it remains the most frequent error in interview and production code alike. If the condition mentions `SUM`, `COUNT`, `AVG`, `MIN`, or `MAX`, it belongs in `HAVING`.

**Filtering row conditions in HAVING.** The mirror mistake. `HAVING department <> 'HR'` can work in some databases, but it forces the engine to group rows that will be thrown away, and it obscures intent. Row-level conditions go in `WHERE`, where indexes can also help.

**Referencing a SELECT alias in HAVING.** MySQL permits `HAVING average_salary > 75000` using the output alias. PostgreSQL and standard SQL do not, because aliases are defined at the `SELECT` stage, after `HAVING` is evaluated. Portable code repeats the aggregate expression in `HAVING`.

## Edge Cases Worth Knowing

`GROUP BY` without any aggregate function behaves like `SELECT DISTINCT` on the grouping columns, returning one row per distinct combination. `HAVING` without `GROUP BY` is also legal: the whole table forms a single group, so `SELECT AVG(salary) FROM employees HAVING AVG(salary) > 70000` returns the average only when it clears the threshold, and returns no rows otherwise. Neither form is common in production code, but both follow directly from the evaluation order, and both appear in [SQL](/blog/learn-sql/) interviews precisely because they test whether the order is understood. The [database](/blog/learn-database/) does not care which clause a filter sits in for correctness of syntax; it cares deeply for correctness of the result.

## Related Reading

- [SQL WHERE clause](/blog/sql-where-clause/) — The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs.
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…

## Key Takeaways

- `GROUP BY` collapses rows into one summary row per group; `HAVING` filters those groups on aggregate conditions.
- `WHERE` filters rows before grouping and cannot contain aggregates; `HAVING` filters after grouping and exists for aggregate conditions.
- Evaluation order runs `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`, regardless of written order.
- Every selected column must be grouped, aggregated, or functionally dependent on the grouping columns, enforced by `ONLY_FULL_GROUP_BY` in MySQL.
- Put row-level conditions in `WHERE` for correctness and performance; reserve `HAVING` for conditions on the aggregate result.

## Resources

- PostgreSQL Aggregate Functions Tutorial — https://www.postgresql.org/docs/17/tutorial-agg.html
- MySQL Handling of GROUP BY — https://dev.mysql.com/doc/refman/8.0/en/group-by-handling.html

---

*Originally published on nitendratech.com on 2024-01-15, updated 2024-02-19.*
