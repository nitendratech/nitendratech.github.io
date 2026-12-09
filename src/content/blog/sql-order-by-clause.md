---
title: "SQL ORDER BY Clause"
description: "How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column, multiple-column, and date-column examples."
pubDate: 2022-03-21
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-order-by-clause.jpg"
imageAlt: "SQL ORDER BY Clause"
---

The `ORDER BY` clause in a [SQL](/blog/learn-sql/)-based SELECT statement sorts the rows returned by the query. Use it when the result must come back in a defined order: latest orders first, highest credit limit first, or names in alphabetical order.

SQL makes no ordering guarantee without `ORDER BY`. A query without it returns rows in whatever order the engine finds cheapest, and that order changes when the plan changes, the data grows, or an index is added. A pipeline that reads the first row of an unordered result as "the latest record" breaks silently when the plan changes. Sorting is a contract: the clause states the order, and the engine honors it.

`ORDER BY` sorts in ascending order by default when neither `ASC` nor `DESC` is specified. `DESC` reverses the order. The clause works on single or multiple columns, but every column named in `ORDER BY` must exist in the table or in the SELECT list, depending on the database.

## Syntax of ORDER BY clause

```sql
SELECT
    col1, col2...
FROM
    table_name
ORDER BY
     col1, col2,...  [ASC | DESC];
```

Here `col1`, `col2` are the names of the columns to sort. `table_name` is the name of the SQL table. `ASC` sorts the data in ascending order. `DESC` sorts the data in descending order. The `|` in the syntax means either `ASC` or `DESC` may be used, not both.

Examples in this tutorial use the SQL [file](https://github.com/nitendragautam/blog_tutorials/blob/master/database/oracle_Sample_data.sql) on my GitHub page, which loads the sample `CUSTOMERS_DATA` and `ORDERS_DATA` tables.

## SQL ORDER BY clause to sort values in Single columns

```sql
SELECT  *  FROM OT.CUSTOMERS_DATA ORDER BY NAME DESC
```

The above query sorts the customer data table in descending order by name.

```
CUS_ID	NAME	ADDRESS	WEBSITE	CRDT_LMT
102	Unum Group	1608 Amadeus St, Bangalore, Kar	http://www.unum.com	3,500
101	State Street Corp.	1607 Abwdrts St, Bangalore, Kar	http://www.statestreet.com	3,500
103	Reynolds American	1610 Betrayal Crt, Bangalore, Kar	http://www.reynoldsamerican.com	5,000
107	Reinsurance Group of America	1619 Footloose Rd, Bangalore - India, Kar	http://www.rgare.com	900
108	Public Service Enterprise Group	1621 Gargon! Blvd, Bangalore - India, Kar	http://www.pseg.com	600
106	Norfolk Southern	1618 Footloose St, Bangalore - India, Kar	http://www.nscorp.com	900
105	Henry Schein	1615 Crackers Crt, Bangalore - India, Kar	http://www.henryschein.com	5,000
104	Group 1 Automotive	1614 Crackers Rd, Bangalore - India, Kar	http://www.group1auto.com	2,300
109	DTE Energy	8110 Jackson Rd, Ann Arbor, MI	http://www.dteenergy.com	200
110	Assurant	101 N Falahee Rd, Jackson, MI	http://www.assurant.com	300
```

A single-column sort is the most common form. It answers one question: in what order do these rows come back. The sort key decides the shape of the output, and everything downstream, from a report to a `LIMIT`, depends on it.

## SQL ORDER BY clause to sort values in multiple columns

```sql
SELECT * FROM OT.CUSTOMERS_DATA ORDER BY NAME,CRDT_LMT ASC
```

```
CUS_ID	NAME	ADDRESS	WEBSITE	CRDT_LMT
110	Assurant	101 N Falahee Rd, Jackson, MI	http://www.assurant.com	300
109	DTE Energy	8110 Jackson Rd, Ann Arbor, MI	http://www.dteenergy.com	200
104	Group 1 Automotive	1614 Crackers Rd, Bangalore - India, Kar	http://www.group1auto.com	2,300
105	Henry Schein	1615 Crackers Crt, Bangalore - India, Kar	http://www.henryschein.com	5,000
106	Norfolk Southern	1618 Footloose St, Bangalore - India, Kar	http://www.nscorp.com	900
108	Public Service Enterprise Group	1621 Gargon! Blvd, Bangalore - India, Kar	http://www.pseg.com	600
107	Reinsurance Group of America	1619 Footloose Rd, Bangalore - India, Kar	http://www.rgare.com	900
103	Reynolds American	1610 Betrayal Crt, Bangalore, Kar	http://www.reynoldsamerican.com	5,000
101	State Street Corp.	1607 Abwdrts St, Bangalore, Kar	http://www.statestreet.com	3,500
102	Unum Group	1608 Amadeus St, Bangalore, Kar	http://www.unum.com	3,500
```

Multiple columns sort left to right. The engine sorts by `NAME` first, and only rows with equal names fall through to `CRDT_LMT`. Each column can carry its own direction, so `ORDER BY NAME ASC, CRDT_LMT DESC` sorts names alphabetically and, within each name, credit limits from highest to lowest. That combination is the standard tiebreaker pattern: a stable first key for grouping, and a second key that decides the order inside each group.

## SQL ORDER BY clause to sort Date Columns

```sql
SELECT * FROM OT.ORDERS_DATA OD ORDER BY ORDER_DATE DESC;
```

```
ORDER_ID	CUS_ID	STATUS	SLSMAN_ID	ORDER_DATE
1	104	Pending	56	2017-10-15 00:00:00.000
28	106	Canceled	57	2017-08-15 00:00:00.000
41	109	Shipped	59	2017-05-11 00:00:00.000
5	105	Canceled	56	2017-04-09 00:00:00.000
44	102	Pending	55	2017-02-20 00:00:00.000
101	103	Pending	55	2017-01-03 00:00:00.000
82	110	Shipped	60	2016-12-03 00:00:00.000
87	107	Canceled	57	2016-12-01 00:00:00.000
105	101	Pending	54	2016-11-17 00:00:00.000
4	108	Shipped	59	2015-04-09 00:00:00.000
```

Date sorting puts the newest orders first. The `DESC` direction turns the column into a recency ranking, which is the shape every "latest N records" query needs. Dates sort chronologically because the database stores them as ordered values, not as strings. Sorting a date stored as text produces lexical order instead, and `2017-10-15` sorts before `2017-2-20` as text. Store dates in a date type and the sort is always correct.

## Sorting NULL Values

NULL has no value, so its sort position depends on the database. PostgreSQL and Oracle place NULLs last on ascending sorts and first on descending sorts by default. MySQL places NULLs first on ascending sorts. SQL Server places NULLs first on ascending sorts. The behavior differs, and a pipeline that assumes one default breaks when it moves to another engine.

State the position explicitly with `NULLS FIRST` or `NULLS LAST` where the database supports it. `ORDER BY CRDT_LMT DESC NULLS LAST` puts customers with a missing credit limit at the end instead of the top. Explicit NULL handling removes the engine default from the result, which keeps the output identical across databases.

## ORDER BY with LIMIT: the Top-N Pattern

`ORDER BY` combined with `LIMIT` returns the top N rows by the sort key. The pattern powers leaderboards, latest-record lookups, and sampling.

```sql
SELECT * FROM OT.ORDERS_DATA ORDER BY ORDER_DATE DESC LIMIT 5;
```

The sort runs before the limit, so the five rows are the five newest orders. Without `ORDER BY`, `LIMIT 5` returns five arbitrary rows, and the set changes between runs. A data quality check that samples "the latest 100 rows" without `ORDER BY` samples a random 100 rows instead, and the check passes on stale data while failing on fresh data.

## Sorting Cost and Indexes

Sorting is expensive at scale. The engine reads every row, compares sort keys, and writes the sorted result, which costs O(n log n) time and memory proportional to the data. A sort that fits in memory runs fast. A sort that spills to disk runs an order of magnitude slower, and the spill shows up in the plan as an external sort or a filesort.

An index on the sort columns removes the sort entirely. When the engine reads rows in index order, the result arrives sorted and the sort step disappears from the plan. The trade-off is write cost: every insert and update maintains the index. Index the columns that feed recurring `ORDER BY` clauses on large tables, and leave ad-hoc sorts to the engine.

In Spark and other distributed engines, `ORDER BY` forces a global sort, which means a shuffle that moves all data to a single partition for ordering. A global sort on billions of rows is the most expensive operation in the query. Prefer `ORDER BY` on a filtered, aggregated result, and use `SORT BY` or `DISTRIBUTE BY` when per-partition ordering is enough. The difference between a global sort and a local sort is the difference between a job that finishes and a job that shuffles the whole dataset.

## Related Reading

- [SQL WHERE clause](/blog/sql-where-clause/) — The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs.
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…
- [SQL DISTINCT Statement](/blog/sql-distinct/) — How to use the SQL DISTINCT statement to return unique values from a table — syntax, single and multiple column examples, and DISTINCT with…
- [Difference between SQL GROUP By and HAVING Clause](/blog/sql-group-by-having/) — The major difference between the SQL GROUP BY and HAVING clauses — grouping rows for aggregate calculations versus filtering grouped results —…
- [SQL LIKE Operator](/blog/sql-like/) — How the SQL LIKE operator works in the WHERE clause: pattern matching with the percent (%) and underscore (_) wildcards, the ESCAPE clause, case…

## Key Takeaways

- `ORDER BY` is the only ordering guarantee in SQL. A query without it returns rows in whatever order the engine finds cheapest.
- The clause sorts ascending by default, `DESC` reverses the order, and multiple columns sort left to right with independent directions.
- Dates sort correctly only when stored in a date type. Text dates sort lexically and produce wrong results.
- NULL sort position varies by database, so state `NULLS FIRST` or `NULLS LAST` explicitly where supported.
- `ORDER BY` with `LIMIT` is the top-N pattern, but the sort must come first or the limit returns arbitrary rows.
- Sorting costs O(n log n) and spills to disk at scale. An index on the sort columns removes the sort, and in distributed engines a global `ORDER BY` forces a full shuffle.

## Resources

- PostgreSQL Documentation — ORDER BY — https://www.postgresql.org/docs/current/queries-order.html
- MySQL Documentation — ORDER BY Optimization — https://dev.mysql.com/doc/refman/8.0/en/order-by-optimization.html
- Oracle Database SQL Language Reference — ORDER BY Clause — https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/ORDER-BY-Clause.html
- Microsoft SQL Server Documentation — ORDER BY Clause — https://learn.microsoft.com/en-us/sql/t-sql/queries/select-order-by-clause-transact-sql

---

*Originally published on nitendratech.com on 2022-03-21, updated 2024-01-23.*
