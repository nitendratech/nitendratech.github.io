---
title: "Window Functions for Data Engineers"
description: "Window functions explained for data engineers: ROW_NUMBER, RANK, LAG, LEAD, running totals, and window frames, with worked SQL examples and production patterns."
pubDate: 2027-01-20
author: "nitendratech"
category: "Data Engineering"
subcategory: "SQL"
draft: false
tags: ["sql", "data-engineering", "databases", "tutorials"]
image: "/images/featured/window-functions-for-data-engineers.jpg"
imageAlt: "Window Functions for Data Engineers"
---

A window function performs a calculation across a set of rows that are related to the current row, without collapsing the rows into a single result. That last part is the whole point. [GROUP BY with HAVING](/blog/sql-group-by-having/) turns ten rows into one; a window function keeps all ten rows and adds a computed column to each one. Ranking employees inside their department, comparing this month's sales with last month's, or running a moving average over a time series — these are all window function jobs.

## The Anatomy: OVER, PARTITION BY, ORDER BY

Every window function follows the same shape:

```sql
function_name([arguments]) OVER (
    [PARTITION BY column]
    [ORDER BY column]
    [frame clause]
)
```

- `PARTITION BY` divides the rows into groups. The function restarts at each partition — like a `GROUP BY` that does not collapse rows.
- `ORDER BY` defines the order inside each partition. It matters for ranking and for functions like `LAG` and `LEAD`.
- The frame clause defines which rows the function can "see" relative to the current row.

Use this sample table for the examples below:

```sql
-- employees
-- emp_id | name    | dept        | salary | hire_date
-- 1      | Anita   | Engineering | 120000 | 2021-03-01
-- 2      | Ben     | Engineering | 110000 | 2022-06-15
-- 3      | Carla   | Engineering | 120000 | 2020-01-10
-- 4      | Dev     | Sales       |  95000 | 2023-02-01
-- 5      | Erin    | Sales       | 105000 | 2021-11-20
```

## Ranking: ROW_NUMBER, RANK, and DENSE_RANK

These three look similar and are the most commonly confused ranking functions in SQL. They differ only in how they handle ties.

```sql
SELECT
    name, dept, salary,
    ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS row_num,
    RANK()       OVER (PARTITION BY dept ORDER BY salary DESC) AS rank_num,
    DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dense_rank_num
FROM employees;
```

| name  | dept        | salary | row_num | rank_num | dense_rank_num |
|-------|-------------|--------|---------|----------|----------------|
| Anita | Engineering | 120000 | 1       | 1        | 1              |
| Carla | Engineering | 120000 | 2       | 1        | 1              |
| Ben   | Engineering | 110000 | 3       | 3        | 2              |

- `ROW_NUMBER` gives every row a unique number, even when values tie. Which of the tied rows gets 1 and which gets 2 is arbitrary unless the `ORDER BY` breaks the tie — add a second key such as `hire_date` to make it deterministic.
- `RANK` gives tied rows the same number and then skips the next numbers (1, 1, 3).
- `DENSE_RANK` gives tied rows the same number and does not skip (1, 1, 2).

The practical rule of thumb: use `ROW_NUMBER` when you need exactly one row per group (dedup, top-N), `RANK` when ties should share a position and the gap matters, and `DENSE_RANK` when you want a clean 1-2-3 leaderboard with no gaps.

## Looking Back and Forward: LAG and LEAD

`LAG` reads a value from a previous row; `LEAD` reads a value from a following row. They are the standard way to do period-over-period comparisons without a [self-join](/blog/sql-joins/).

```sql
-- monthly sales, month-over-month change
SELECT
    month,
    revenue,
    LAG(revenue) OVER (ORDER BY month) AS prev_month_revenue,
    revenue - LAG(revenue) OVER (ORDER BY month) AS change_vs_prev_month
FROM monthly_sales;
```

```sql
-- employees: days between consecutive hires in each department
SELECT
    name, dept, hire_date,
    LAG(hire_date) OVER (PARTITION BY dept ORDER BY hire_date) AS prev_hire_date
FROM employees;
```

Both functions take an optional offset and a default: `LAG(salary, 1, 0)` looks one row back and returns 0 when there is no previous row. If a query uses a self-join only to compare a row with its neighbour, that is a `LAG`/`LEAD` problem.

## Running Totals and Moving Averages

Aggregate functions such as `SUM` and `AVG` become window functions when you add `OVER`. Combined with a frame clause, they produce running totals and moving averages.

```sql
-- daily orders: running total and 7-day moving average
SELECT
    order_date,
    daily_amount,
    SUM(daily_amount) OVER (
        ORDER BY order_date
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total,
    AVG(daily_amount) OVER (
        ORDER BY order_date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS moving_avg_7d
FROM daily_orders;
```

The running total frame starts at the first row of the partition and grows to the current row. The moving average frame is a sliding window of the current row plus the six before it — seven rows in total.

## Window Frames: ROWS vs RANGE

The frame clause decides which rows count. The two keywords behave differently, and the distinction changes results on tied data.

- `ROWS` counts physical rows: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` is always the current row plus the two rows before it.
- `RANGE` counts rows by value: `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` includes all rows whose ordering value is equal to the current row's value — so tied rows are treated together.

```sql
-- RANGE includes all peers (same salary) in the running total;
-- ROWS would stop at an arbitrary physical row among the peers
SELECT
    name, salary,
    SUM(salary) OVER (
        ORDER BY salary
        RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS range_total,
    SUM(salary) OVER (
        ORDER BY salary
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS rows_total
FROM employees;
```

The default frame, when you write `ORDER BY` but no frame clause, is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. That default surprises people: with duplicate ordering values, a running total jumps by the whole tied group at once. If you want row-by-row behaviour, write the `ROWS` frame explicitly.

## Window Functions vs GROUP BY

| | GROUP BY | Window function |
|---|---|---|
| Rows returned | One per group | All rows, with a new column |
| Typical use | Totals, counts, averages per group | Ranking, running totals, comparisons |
| Can it see individual rows after aggregating? | No | Yes — the row survives |

They are often combined: aggregate first in a subquery or CTE, then apply a window function to the result. A common pattern is computing a department average with a window function and comparing each salary to it — no join needed.

```sql
SELECT
    name, dept, salary,
    AVG(salary) OVER (PARTITION BY dept) AS dept_avg_salary,
    salary - AVG(salary) OVER (PARTITION BY dept) AS diff_from_avg
FROM employees;
```

## Production Patterns

**Top-N per group.** Rank inside each partition, then filter on the rank in an outer query. Window functions cannot appear in a `WHERE` clause, so the filter goes outside.

```sql
SELECT name, dept, salary
FROM (
    SELECT
        name, dept, salary,
        ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn
    FROM employees
) ranked
WHERE rn <= 2;
```

**Dedup.** Assign `ROW_NUMBER` over the columns that define a duplicate, ordered by the column that decides which copy survives, and keep `rn = 1`. The same ranking pattern also underpins deduplication and top-N-per-group queries in production pipelines.

**Gaps and islands (high level).** Finding consecutive sequences — for example, days a user was active without a break — is the classic hard window-function problem. The standard trick subtracts the row number from the date: for consecutive dates, that difference stays constant, so grouping by it finds each island. The exact date arithmetic is dialect-specific, but the shape of the solution is the same everywhere.

## Spark SQL Notes

Spark SQL supports the same window function syntax as standard SQL, and window functions are a first-class feature in Spark. Three things matter in production Spark jobs:

- **Window functions force a shuffle.** All rows of a partition must land on one executor, so a skewed partition key (one giant department, one hot customer) creates a straggler task. Repartition or salt the key if you see skew.
- **QUALIFY support is version-dependent.** Snowflake, BigQuery, and Databricks SQL let you write `QUALIFY rn = 1` instead of wrapping the query. Apache Spark added `QUALIFY` only in the 4.2 line, so on Spark 3.x and other engines without it, wrap the windowed query in a subquery or CTE and filter there.
- **Frames work the same**, including the `RANGE` default. Spark also supports `RANGE BETWEEN` with interval offsets for time-based windows, for example `RANGE BETWEEN INTERVAL 7 DAYS PRECEDING AND CURRENT ROW`.


## More Window Functions Worth Knowing

Ranking and offset functions cover most pipeline work, but three more functions appear regularly in production SQL. `NTILE(n)` divides a partition into `n` roughly equal buckets, which suits percentile banding and splitting a table into balanced chunks for parallel processing. `FIRST_VALUE` and `LAST_VALUE` return a value from the first or last row of the frame, which is useful for carrying an opening balance or a period-start attribute onto every row. `COUNT` and `SUM` with an empty `OVER (PARTITION BY ...)` clause attach partition-level totals to each row, so a query can show both a row value and its share of the group total in one pass.

A named window keeps repeated definitions consistent when several functions share the same partition and ordering. The `WINDOW` clause names the definition once, and each function references it by name. This reduces the risk that one function in a long select list silently uses a different partition key from the others, which is a common source of subtly wrong reports.

```sql
SELECT
    dept, name, salary,
    RANK() OVER w AS salary_rank,
    AVG(salary) OVER w AS dept_avg_salary
FROM employees
WINDOW w AS (PARTITION BY dept ORDER BY salary DESC);
```

## Window Functions in Production Pipelines

In batch pipelines, window functions do three recurring jobs. They deduplicate incoming records by ranking copies of each business key and keeping the winner. They build slowly changing dimension history by comparing each row with its predecessor through `LAG`. They compute rolling metrics, such as seven-day and thirty-day aggregates, for monitoring and feature tables. Each job depends on a deterministic ordering: if the `ORDER BY` inside the window does not break ties, reruns of the same job can keep different rows, and downstream reconciliation fails without any error being raised.

Performance follows the partition key. A window step shuffles data so that each partition lands on one executor, and a heavily skewed key concentrates work on a single task while the rest of the cluster idles. Filtering rows before the window step, choosing a balanced partition key, and avoiding unnecessary wide partitions keep the step proportional to the data it actually needs.

## Common Mistakes

- **Putting a window function in WHERE.** Window functions are evaluated after `WHERE`, so they are not allowed there. Filter on them in an outer query or a CTE.
- **Forgetting the frame default.** `ORDER BY` with no frame clause means `RANGE ... CURRENT ROW`, so tied rows move together. If you want row-by-row behaviour, write the `ROWS` frame.
- **Non-deterministic ROW_NUMBER on ties.** With duplicate ordering values, which row gets 1 is arbitrary. Add a tiebreaker column to the `ORDER BY` to make it deterministic.
- **Using RANK for top-N and getting fewer rows than expected.** Ties at the cut-off mean `RANK() <= 2` can return one row or five. If you need exactly N rows, use `ROW_NUMBER`.

## Related Reading

- [Learn SQL](/blog/learn-sql/) — SQL fundamentals that window functions build on.
- [Apache Spark SQL](/blog/apache-spark-sql/) — Running window queries on distributed data with Spark.
- [SQL DISTINCT](/blog/sql-distinct/) — Where DISTINCT works, and where ranking is the correct tool instead.
- [Retail data SQL examples](/blog/retail-data-sql/) — Applied SQL patterns on retail-style datasets.

## Key Takeaways

- A window function adds a computed column to every row; `GROUP BY` collapses rows.
- `PARTITION BY` restarts the calculation per group; `ORDER BY` defines the order inside it.
- `ROW_NUMBER` is unique, `RANK` skips after ties, `DENSE_RANK` does not.
- `LAG` and `LEAD` replace self-joins for neighbour comparisons.
- Always check the frame: the default is `RANGE`, and tied values move together.
- In Spark, window functions shuffle data — watch for skewed partition keys.

## Resources

- PostgreSQL Tutorial: Window Functions — https://www.postgresql.org/docs/current/tutorial-window.html
- PostgreSQL Documentation: Window Functions — https://www.postgresql.org/docs/current/functions-window.html
- Apache Spark SQL Documentation — https://spark.apache.org/docs/latest/
- Databricks SQL Documentation — https://docs.databricks.com/en/sql/index.html
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
