---
title: "SQL Coding Interview Questions for Data Engineers (With Solutions)"
description: "SQL coding interview problems for data engineers, with explained solutions for ranking, duplicates, running totals, comparisons, and set logic."
pubDate: 2026-11-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "SQL"
draft: false
tags: ["sql", "interview-questions", "programming"]
image: "/images/featured/sql-coding-interview-questions.jpg"
imageAlt: "SQL Coding Interview Questions for Data Engineers (With Solutions)"
---

Most SQL interview rounds are not "what is a JOIN?" They hand you a table and a problem, then watch how you reason about ties, null values, grouping, and scale while you write working SQL. These are the problems that recur across companies, each with the solution pattern worth remembering and the trap that separates a correct answer from a plausible one. The sample schema used throughout is employees with columns for identifier, name, department, manager, salary, and hire date, plus orders with order identifier, customer identifier, order date, and amount. Supporting tables for users, customers, and sales appear where a problem requires them.

## Ranking Problems

### 1. Find the second-highest salary in the company

**Rank distinct salaries first.** Ties make a plain maximum over rows ambiguous, because two employees can share the top salary while the second distinct value sits below them. Rank salaries with a dense ranking window, then filter to rank two, or take the maximum salary below the overall maximum for the simple case. The trap is returning the top salary again when duplicates exist, or returning no row without discussing the empty and single-salary cases.

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

SELECT salary
FROM (
    SELECT salary,
           DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
    FROM employees
) ranked
WHERE rnk = 2;
```

### 2. Find the highest-paid employee in each department

**Use top-per-group ranking.** A plain group maximum returns the salary but loses the employee who earns it, because aggregation collapses rows before identity is preserved. Partition a row-number window by department, order by salary descending, and keep rank one. Clarify tie handling before writing: row number picks one arbitrary winner among equals, while rank keeps every tied employee. The trap is joining back on salary alone, which matches employees from other departments.

```sql
SELECT dept, name, salary
FROM (
    SELECT *,
           ROW_NUMBER() OVER (
               PARTITION BY dept
               ORDER BY salary DESC
           ) AS rn
    FROM employees
) ranked
WHERE rn = 1;
```

### 3. Find the top three earners in each department

**Extend ranking, clarify ties.** The storage layout is unchanged, but the result definition changes the function choice: row number returns exactly three rows per department, while dense rank returns every employee whose salary ranks in the top three distinct values. State the distinction, choose deliberately, and filter on the ranking column. The interview trap is hard-coding three correlated subqueries, which scales poorly and breaks the moment the requested count changes.

```sql
SELECT dept, name, salary
FROM (
    SELECT *,
           DENSE_RANK() OVER (
               PARTITION BY dept
               ORDER BY salary DESC
           ) AS rnk
    FROM employees
) ranked
WHERE rnk <= 3
ORDER BY dept, salary DESC;
```

### 4. Find duplicate emails and their counts

**Group, then filter groups.** Duplicates are a property of a group, not of a single row, so the predicate belongs after aggregation rather than in the row filter. Group by email and keep groups whose count exceeds one. For the common follow-up, deleting duplicates while keeping one copy, number rows within each email partition and delete every row after the first. The trap is deleting without a deterministic ordering, which keeps an arbitrary survivor.

```sql
SELECT email, COUNT(*) AS cnt
FROM users
GROUP BY email
HAVING COUNT(*) > 1;

DELETE FROM users
WHERE id IN (
    SELECT id
    FROM (
        SELECT id,
               ROW_NUMBER() OVER (
                   PARTITION BY email
                   ORDER BY id
               ) AS rn
        FROM users
    ) ranked
    WHERE rn > 1
);
```

## Aggregation and Comparison Problems

### 5. Compute a running total of daily revenue

**Aggregate first, window second.** The window operates over grouped rows, so daily totals must exist before the cumulative sum can accumulate them in date order. Sum amounts by day inside the query, then apply a window sum over those daily totals. The double sum looks strange and is exactly right. The trap is running the window over raw orders, which produces a running total per order rather than per day and misstates every date with multiple orders.

```sql
SELECT order_date,
       SUM(amount) AS daily_total,
       SUM(SUM(amount)) OVER (ORDER BY order_date) AS running_total
FROM orders
GROUP BY order_date
ORDER BY order_date;
```

### 6. Compute month-over-month revenue growth

**Compare with lagged rows.** Period comparison is a row-to-row problem, and self-joining the monthly table works but obscures intent and doubles the scan logic. Use the lag window function to pull the previous month's revenue beside the current month, then compute the difference and percentage change. Guard the division against a zero or null previous value. The trap is assuming months are contiguous; a missing month makes lag compare against the last present month, not the calendar predecessor.

```sql
SELECT month,
       revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change,
       ROUND(
           100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
           / NULLIF(LAG(revenue) OVER (ORDER BY month), 0),
           2
       ) AS pct_change
FROM monthly_revenue
ORDER BY month;
```

### 7. Find customers who ordered in consecutive months

**Deduplicate months before comparing.** Multiple orders in one month would otherwise create false adjacencies and repeated comparisons. Reduce orders to distinct customer-month pairs, lag the month within each customer, and keep rows exactly one month after the previous month. Date arithmetic varies by dialect, so name that explicitly. The trap is comparing raw order dates, which confuses consecutive orders with consecutive calendar months and fails at month boundaries.

```sql
SELECT DISTINCT customer_id
FROM (
    SELECT customer_id,
           order_month,
           LAG(order_month) OVER (
               PARTITION BY customer_id
               ORDER BY order_month
           ) AS prev_month
    FROM (
        SELECT DISTINCT
               customer_id,
               DATE_TRUNC('month', order_date) AS order_month
        FROM orders
    ) monthly
) compared
WHERE order_month = prev_month + INTERVAL '1 month';
```

### 8. Find departments whose average salary exceeds the company average

**Compare aggregates at two levels.** The department average and the company average live at different grouping levels, so one aggregation pass cannot produce both values side by side. Compute department averages in a common table expression, cross join the single company average, and filter. A scalar subquery in the having clause expresses the same logic. The trap is averaging department averages, which weights small and large departments equally and gives a different company figure.

```sql
WITH dept_avg AS (
    SELECT dept, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept
)
SELECT dept, avg_salary
FROM dept_avg
WHERE avg_salary > (SELECT AVG(salary) FROM employees);
```

### 9. Find each customer's second order

**Rank orders within customer.** Chronology is a partition-local ordering problem, so number each customer's orders by date and keep the second row. Add the order identifier as a tiebreaker, because two orders can share a timestamp and an unstable ordering makes the answer nondeterministic. Customers with one order correctly disappear from the result. The trap is using an offset without partitioning, which returns the second order overall rather than the second order per customer.

```sql
SELECT customer_id, order_id, order_date, amount
FROM (
    SELECT *,
           ROW_NUMBER() OVER (
               PARTITION BY customer_id
               ORDER BY order_date, order_id
           ) AS rn
    FROM orders
) ranked
WHERE rn = 2;
```

## Set and Logic Problems

### 10. Find employees who earn more than their manager

**Self-join with two roles.** One table holds both employees and managers, so the join must alias the table twice and let each alias play a different role in the comparison. Join each employee row to the manager row through the manager identifier, then compare salaries. Employees without a manager drop out through the inner join, which is correct here. The trap is forgetting the aliases, which makes every column reference ambiguous.

```sql
SELECT e.name AS employee,
       e.salary AS employee_salary,
       m.name AS manager,
       m.salary AS manager_salary
FROM employees e
JOIN employees m
  ON e.manager_id = m.id
WHERE e.salary > m.salary;
```

### 11. Find customers who never placed an order

**Use an anti-join pattern.** The question asks for rows with no match, so preserve every customer with a left join and keep rows where the order side is null, or state the same logic directly with a not-exists subquery. Mention both forms and prefer not-exists for clarity at scale. The classic trap is not-in: if the subquery returns any null customer identifier, the predicate never evaluates true and the result comes back empty.

```sql
SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;

SELECT c.customer_id, c.name
FROM customers c
WHERE NOT EXISTS (
    SELECT 1
    FROM orders o
    WHERE o.customer_id = c.customer_id
);
```

### 12. Pivot total sales per product per quarter

**Use conditional aggregation.** A pivot turns row values into columns, and summing a case expression per quarter performs that rotation in portable SQL that runs in every dialect. Group by product and let each case contribute its amount only to the matching quarter column. Vendor pivot syntax is shorter where it exists but does not transfer. The trap is forgetting the else branch, which turns missing quarters into nulls instead of zeros.

```sql
SELECT product,
       SUM(CASE WHEN quarter = 'Q1' THEN amount ELSE 0 END) AS q1,
       SUM(CASE WHEN quarter = 'Q2' THEN amount ELSE 0 END) AS q2,
       SUM(CASE WHEN quarter = 'Q3' THEN amount ELSE 0 END) AS q3,
       SUM(CASE WHEN quarter = 'Q4' THEN amount ELSE 0 END) AS q4
FROM sales
GROUP BY product;
```

## The Meta-Lessons Interviewers Are Scoring

- Clarify before writing: ties or distinct values, null values possible, expected output shape. Thirty seconds of questions prevents the most common failure mode, which is solving a different problem from the one asked.
- Window functions are the modern dialect of SQL interviews. Ranking, top-per-group, running totals, and period comparisons are all window problems, and interviewers expect that vocabulary.
- Say the edge cases out loud: empty table, single row, all-equal salaries, missing months. Naming them unprompted reads as senior, because production data contains all of them.
- State dialect assumptions plainly. Date arithmetic and truncation differ across PostgreSQL, SQL Server, Spark SQL, and warehouse engines, and naming the difference is itself a good signal.
- Keep the solution set-based. Row-by-row reasoning translated into correlated subqueries usually works on sample data and fails the scale discussion that follows.

## Related Reading

- [Analyze retail DB using Structured Query Language(SQL)](/blog/retail-data-sql/) — Load the Cloudera retail database into MySQL and analyze it with SQL — creating the database and user, granting privileges, loading the data, and…
- [Most Useful Database Queries](/blog/learn-database-queries/) — A handy collection of commonly used SQL database queries — listing databases and tables, filtering with WHERE, IN, BETWEEN, and LIKE, joins and…
- [Back-of-the-Envelope Calculations for Data Engineers](/blog/back-of-the-envelope-calculations-for-data-engineers/) — How to estimate servers, storage, bandwidth, and latency with rough numbers — the powers of ten, latency figures, and worked examples interviewers…
- [Apache Hadoop 3 Changes](/blog/apache-hadoop-3-changes/) — The important enhancements in Apache Hadoop 3 over Hadoop 2 — Java 8, HDFS erasure coding, changed default ports, YARN Timeline Service v.2,…
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…
- [What are SQL Unions?](/blog/sql-unions/) — SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from…

## Key Takeaways

- Master five patterns — top-per-group, Nth-highest, duplicates, running totals, and lag or lead comparisons — and most SQL coding rounds are covered.
- Clarify ties, null handling, and output shape before writing, because those decisions choose the function and the filter.
- Anti-joins belong in left-join or not-exists form, and not-in is the trap when null values can appear.
- Conditional aggregation is the portable pivot, and window averages compare rows against group values without collapsing them.
- Every solution here runs on sample data only, and the patterns transfer directly to warehouse SQL in Snowflake, BigQuery, Spark SQL, and Databricks.

## Resources

- PostgreSQL Documentation, Window Functions — https://www.postgresql.org/docs/current/tutorial-window.html
- PostgreSQL Documentation, SQL Reference — https://www.postgresql.org/docs/current/sql.html
- Apache Spark SQL Programming Guide — https://spark.apache.org/docs/latest/sql-programming-guide.html
- Microsoft Learn, Transact-SQL Window Functions — https://learn.microsoft.com/en-us/sql/t-sql/queries/select-window-functions-transact-sql
