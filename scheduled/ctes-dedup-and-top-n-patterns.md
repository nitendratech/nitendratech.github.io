---
title: "CTEs, Dedup, and Top-N Patterns in SQL"
description: "Common table expressions, dedup with ROW_NUMBER, and top-N per group — the modern SQL patterns behind reliable production queries, with worked examples."
pubDate: 2027-01-27
author: "nitendratech"
category: "Data Engineering"
subcategory: "SQL"
draft: false
tags: ["sql", "data-engineering", "data-quality", "tutorials"]
image: "/images/featured/ctes-dedup-and-top-n-patterns.jpg"
imageAlt: "CTEs, Dedup, and Top-N Patterns in SQL"
---

Three patterns show up in almost every production SQL codebase: break a hard query into readable steps, remove duplicate rows without losing data, and return the top few rows per group. They are separate skills, but they share one tool — the common table expression, or CTE — and one workhorse — `ROW_NUMBER`.

## What Is a CTE?

A CTE is a named temporary result set defined at the top of a query with `WITH`. It exists only for that query, and it exists to make the query readable.

```sql
WITH high_value_orders AS (
    SELECT order_id, customer_id, amount
    FROM orders
    WHERE amount > 1000
)
SELECT customer_id, COUNT(*) AS big_order_count
FROM high_value_orders
GROUP BY customer_id;
```

The same logic as a subquery, but the steps read top to bottom instead of inside out. That readability is not cosmetic. A named step tells the next engineer what the query is doing before they parse the SQL, which matters when a pipeline fails at night and someone else has to debug it. A CTE also lets you reference the same intermediate result more than once, which a subquery cannot do without repeating the code.

## Recursive CTEs

A recursive CTE references itself, which makes it the standard way to walk a hierarchy — an org chart, a category tree, a bill of materials.

```sql
-- all reports under manager 10, at any depth
WITH RECURSIVE org_tree AS (
    -- anchor: the starting rows
    SELECT emp_id, name, manager_id, 1 AS level
    FROM employees
    WHERE emp_id = 10
    UNION ALL
    -- recursive step: join the next level down
    SELECT e.emp_id, e.name, e.manager_id, t.level + 1
    FROM employees e
    JOIN org_tree t ON e.manager_id = t.emp_id
)
SELECT emp_id, name, level FROM org_tree;
```

The anchor selects the starting rows, `UNION ALL` adds each next level, and the recursion stops when a level produces no new rows. Two rules govern the pattern: the anchor and the recursive step must have the same columns, and the recursion needs a termination condition, because a runaway recursive CTE is a real failure mode. Support is dialect- and version-dependent: PostgreSQL, BigQuery, and MySQL 8.0 and later support recursive CTEs, and Apache Spark added them in the 4.1 line, so check the engine version before relying on one.

## CTEs vs Subqueries vs Temp Tables

| | CTE | Subquery | Temp table |
|---|---|---|---|
| Scope | One query | One place in a query | The session |
| Reusable in the same query | Yes, by name | No, must repeat | Yes |
| Materialized (computed once, stored) | Usually not — most engines inline it | No | Yes |
| Best for | Readability, multi-step logic | One-off filtering | Large intermediates reused across queries |

The performance point matters most. A CTE is usually just a named subquery: the engine inlines it and may recompute it every time it is referenced. If you reference a big CTE three times, you may pay for it three times. In PostgreSQL 12+, `MATERIALIZED` forces the engine to compute it once; in Spark, a CTE is also inlined, and for a large intermediate result you should write a temp view or a table instead. So: CTEs for readability and small intermediates, temp tables for large reused ones. Never claim a CTE is faster — it is a readability tool, not a performance tool.

## Dedup with ROW_NUMBER

Duplicates are the most common [data quality](/blog/data-quality/) problem in pipelines: double-loaded files, retried writes, joins that fan out. The standard dedup pattern is `ROW_NUMBER` over the columns that define a duplicate.

Sample table with duplicates:

```sql
-- customer_events
-- event_id | customer_id | event_type | event_ts
-- 101      | 7           | login      | 2026-11-01 09:00
-- 102      | 7           | login      | 2026-11-01 09:00
-- 103      | 7           | login      | 2026-11-01 09:05
-- 104      | 9           | purchase   | 2026-11-01 10:00
```

Rows 101 and 102 are exact duplicates; row 103 is the same event type but a different time. Keeping one copy of each (customer, type, timestamp) combination:

```sql
WITH ranked AS (
    SELECT
        *,
        ROW_NUMBER() OVER (
            PARTITION BY customer_id, event_type, event_ts
            ORDER BY event_id
        ) AS rn
    FROM customer_events
)
SELECT event_id, customer_id, event_type, event_ts
FROM ranked
WHERE rn = 1;
```

The `PARTITION BY` lists the columns that define "the same row". The `ORDER BY` decides which copy survives — here the lowest `event_id`, but in a pipeline it is often the latest `loaded_at` timestamp or the row from the most trusted source. To actually delete the duplicates instead of filtering them, use the same ranking to identify the losing keys and delete through an anti-join on the surviving keys; the exact `DELETE` syntax for that step is dialect-specific.

### Why DISTINCT and GROUP BY Alone Fail

[SELECT DISTINCT](/blog/sql-distinct/) removes exact duplicate rows, but it cannot carry a "keep the latest" rule or retain columns outside the duplicate definition. `GROUP BY` has the same limitation: grouping by the duplicate columns collapses rows, but any column you want to keep must be aggregated, so you lose the surviving row's identity. Both also fail when the duplicate definition is partial — for example, the same customer and event type within five minutes — because they can only group on exact equality. `ROW_NUMBER` solves all three: it ranks, it keeps the winner's full row, and its `ORDER BY` encodes the survival rule.

## Top-N Per Group

Top-N per group is one of the most common SQL patterns in data engineering — top 3 products per category, highest-paid employee per department, most recent order per customer. The pattern is: rank inside the group, filter the rank.

```sql
-- top 2 products by sales in each category
WITH ranked_sales AS (
    SELECT
        category, product_name, total_sales,
        ROW_NUMBER() OVER (
            PARTITION BY category
            ORDER BY total_sales DESC
        ) AS rn
    FROM product_sales
)
SELECT category, product_name, total_sales
FROM ranked_sales
WHERE rn <= 2;
```

Three decisions determine whether the result is correct:

1. **ROW_NUMBER vs RANK vs DENSE_RANK.** `ROW_NUMBER` returns exactly N rows per group, even with ties. `RANK` and `DENSE_RANK` return all tied rows at the cut-off, so you may get more than N. Choose `ROW_NUMBER` when the count must be exact, `DENSE_RANK` when ties must be honoured.
2. **Top-N overall is simpler.** Without a group, it is just `ORDER BY ... LIMIT N` — no window function needed. The per-group version exists precisely because `LIMIT` cannot do it.
3. **Ties at the boundary.** If two products tie for second place and you use `ROW_NUMBER`, one is dropped arbitrarily. Say so, and add a tiebreaker to the `ORDER BY` (for example, `total_sales DESC, product_name ASC`) so the result is deterministic.

## QUALIFY: Where It Exists, and the Workaround Where It Does Not

`QUALIFY` filters on window functions directly, removing the need for the wrapping CTE:

```sql
-- Snowflake, BigQuery, Databricks SQL
SELECT category, product_name, total_sales
FROM product_sales
QUALIFY ROW_NUMBER() OVER (PARTITION BY category ORDER BY total_sales DESC) <= 2;
```

Apache Spark added `QUALIFY` only in the 4.2 line, so on Spark 3.x the subquery or CTE wrap shown above is the way. The wrapped version works in every dialect, which makes it the safe default for portable pipeline SQL.

## Worked Example: Top Customer per Region

Consider a common reporting requirement: find the top customer by total spend in each region.

```sql
WITH customer_spend AS (
    SELECT
        c.region,
        c.customer_id,
        c.customer_name,
        SUM(o.amount) AS total_spend
    FROM customers c
    JOIN orders o ON o.customer_id = c.customer_id
    GROUP BY c.region, c.customer_id, c.customer_name
),
ranked AS (
    SELECT
        *,
        RANK() OVER (PARTITION BY region ORDER BY total_spend DESC) AS rnk
    FROM customer_spend
)
SELECT region, customer_id, customer_name, total_spend
FROM ranked
WHERE rnk = 1;
```

Two CTEs, each doing one job: the first aggregates spend per customer, the second ranks. `RANK` (not `ROW_NUMBER`) is used here because a tie for top customer should return both customers rather than dropping one silently. That choice belongs in the query design, not in an accident of row ordering.


## Chaining CTEs in a Pipeline Query

Production queries rarely use one CTE. They chain several, with each step doing one job: filter to the relevant partition, deduplicate to one row per business key, aggregate to the reporting grain, and rank for a top-N cut. Naming each step after its job turns the query into its own documentation, and a failure can be isolated by selecting from one intermediate CTE at a time.

```sql
WITH scoped AS (
    SELECT * FROM orders WHERE order_date = DATE '2027-01-15'
),
deduped AS (
    SELECT * FROM (
        SELECT *, ROW_NUMBER() OVER (
            PARTITION BY order_id ORDER BY loaded_at DESC
        ) AS rn FROM scoped
    ) WHERE rn = 1
),
customer_totals AS (
    SELECT customer_id, SUM(amount) AS total_spend
    FROM deduped GROUP BY customer_id
)
SELECT customer_id, total_spend
FROM customer_totals
ORDER BY total_spend DESC
LIMIT 10;
```

Two cautions apply at this scale. First, each CTE should narrow or reshape the data; a chain of pass-through CTEs that only rename columns adds reading cost without adding clarity. Second, when one intermediate result feeds several downstream steps and is expensive to compute, materialize it as a temporary table or a staging table instead of letting the engine recompute it for every reference. The boundary is simple: CTEs organize logic inside one query, and tables carry data between queries.

## Common Mistakes

- **Using DISTINCT for dedup and losing the survival rule.** `DISTINCT` keeps an arbitrary copy. If it matters which copy survives — latest load, trusted source — you need `ROW_NUMBER` with an explicit `ORDER BY`.
- **Filtering a window function in WHERE.** Window functions are evaluated after `WHERE`, so `WHERE rn = 1` fails. Filter in an outer query, a CTE, or `QUALIFY` where supported.
- **Assuming a CTE is materialized.** A CTE referenced three times is usually computed three times. For a large intermediate result, use a temp table or temp view instead.
- **Forgetting a tiebreaker in the ranking ORDER BY.** With ties, `ROW_NUMBER` picks a winner arbitrarily. Add a deterministic tiebreaker — a timestamp, an ID, a name — so the result is reproducible.

## Related Reading

- [Learn SQL](/blog/learn-sql/) — SQL fundamentals that these patterns build on.
- [SQL joins explained](/blog/sql-joins/) — Join types used inside multi-step CTE queries.
- [Apache Spark SQL](/blog/apache-spark-sql/) — Running these patterns on distributed data with Spark.
- [Improving data quality](/blog/improving-data-quality/) — Validation practices that catch duplicates at the source.

## Key Takeaways

- CTEs make multi-step queries readable and let you name each step; they are not a performance feature.
- Dedup is `ROW_NUMBER` over the duplicate-defining columns, keeping `rn = 1` — the `ORDER BY` is the survival rule.
- `DISTINCT` and `GROUP BY` cannot choose which copy survives.
- Top-N per group is rank-then-filter; `ROW_NUMBER` gives exactly N rows, `DENSE_RANK` honours ties.
- `QUALIFY` exists in Snowflake, BigQuery, and Databricks, and in Apache Spark from the 4.2 line; elsewhere, wrap the query in a CTE and filter outside it.
- Recursive CTEs walk hierarchies; always state the termination condition.

## Resources

- PostgreSQL Documentation: WITH Queries (CTEs) — https://www.postgresql.org/docs/current/queries-with.html
- PostgreSQL Tutorial: Window Functions — https://www.postgresql.org/docs/current/tutorial-window.html
- PostgreSQL Documentation — https://www.postgresql.org/docs/
- Apache Spark SQL Documentation — https://spark.apache.org/docs/latest/
- Databricks SQL Documentation — https://docs.databricks.com/en/sql/index.html
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
