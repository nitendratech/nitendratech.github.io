---
title: "What is Database View?"
description: "A database view is a virtual table defined by a query. Learn how views restrict access, hide join complexity, and support data independence in practice."
pubDate: 2021-03-31
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/database-view.jpg"
imageAlt: "What is Database View?"
---

A [database](/blog/learn-database/) view is a named query that the database presents as a virtual table. A view has rows and columns, and users query it with the same [SQL](/blog/learn-sql/) syntax they use for a table. The difference is storage. A regular view stores a query definition, not a copy of the data. Each time a query reads the view, the database resolves that definition against the underlying base tables and returns current results.

Base objects can be tables or other views. Used well, a view gives consumers a stable, governed interface while the physical tables underneath continue to evolve. The engineering value comes from treating a view as a contract, not as a shortcut for saving a query.

![Database View](/images/database_views.png)

## How a View Works

When a user submits a query against a view, the database expands the view definition into the query, optimizes the combined statement, and executes it against the base tables. The optimizer can usually push filters from the outer query into the view definition, prune columns that the outer query does not request, and choose indexes on the base tables. A view therefore does not automatically make a query slower, but it also does not make the underlying work disappear. The joins, aggregations, and scans in the definition still run on every access unless the platform provides a materialized form.

A materialized view, by contrast, stores the result of a query and refreshes it on a schedule or on demand, trading freshness for faster reads. A regular view always reflects the base data at query time, subject to the transaction isolation rules of the database.

| Object | Stores data | Reflects base changes | Typical use |
| --- | --- | --- | --- |
| Table | Yes | Only after a load or update | System of record, curated datasets |
| Regular view | No, definition only | Immediately at query time | Access control, stable consumer interface |
| Materialized view | Yes, query result | After refresh | Expensive aggregations read repeatedly |

## Creating a View

The `CREATE VIEW` statement names the view and supplies the query that defines it. Column aliases in the query become the column names that consumers see, so aliases deserve the same care as table column names. Renaming a published view column later can break downstream reports, dashboards, and pipelines.

```sql
CREATE VIEW customer_order_summary AS
SELECT
    c.customer_id,
    c.customer_name,
    COUNT(o.order_id) AS order_count,
    SUM(o.order_amount) AS total_order_amount
FROM customers AS c
LEFT JOIN orders AS o
    ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.customer_name;
```

Consumers then query the view without repeating the join or the aggregation logic.

```sql
SELECT customer_id, customer_name, total_order_amount
FROM customer_order_summary
WHERE order_count > 0
ORDER BY total_order_amount DESC;
```

Most databases also support `CREATE OR REPLACE VIEW`, `DROP VIEW`, and grants on the view independent of the base tables. View definitions belong in version control, because a view change is a schema change for every consumer.

## Restricting Access to Data

Security is the strongest reason to create a view. A table may hold twenty columns, including salary or tax identifiers, while a reporting team needs only ten. Instead of copying permitted columns into a second table that must be synchronized and secured, an administrator creates a view exposing only those columns and grants access to the view, not the base table.

Views restrict rows as effectively as columns. A definition can filter to one region or business unit, and it can work alongside row-level security policies. Neither mechanism helps if users also hold direct privileges on the base tables, so grants must be audited as a set.

One caution matters here. In many databases, access through a view runs with the privileges of the view owner unless the platform offers an invoker-rights option and the view uses it. That behavior is what allows a user to read a view without reading the base table, but it also means a broadly privileged owner can accidentally expose more than intended. Security reviews should examine the view definition, its owner, and its grants together.

## Hiding Complexity and Supporting Data Independence

Production schemas are normalized for write integrity, not reading convenience. Answering one business question may require joining customers, orders, order lines, and products. A view encodes that logic once, under review, and every consumer reuses the same definition. When finance and operations calculate revenue from the same view, they stop arguing about whose query is correct.

Views also provide data independence: the ability to change physical storage without changing consumer queries. If a team splits a wide table or renames a column, it updates the view definition and keeps the published column names stable. The same table can support several views for different audiences, without duplicating stored data.

## Updating Data Through a View

Some views accept `INSERT`, `UPDATE`, and `DELETE` statements, and those operations modify the base tables. Updatability is restricted. A simple view over one table, without aggregation, grouping, distinct, or set operations, is usually updatable. A view built on joins or aggregates generally is not, because the database cannot map a changed output row back to a unique base row. Rules differ across PostgreSQL, MySQL, Oracle, and SQL Server, and some platforms allow triggers or rules that make otherwise read-only views writable.

The `WITH CHECK OPTION` clause protects row-filtered views by rejecting writes that would produce rows the view cannot display. In practice, most analytics views are read-only interfaces, and writes go through controlled pipelines or application services.

## Performance Considerations

A regular view consumes negligible storage because it stores only its definition. It does not follow that querying a view is free. The cost equals the cost of the underlying query, and a view that joins large tables or aggregates billions of rows will run that work for every reader. When the same expensive result is read many times and slightly stale data is acceptable, a materialized view or a curated summary table is the correct tool. PostgreSQL and Oracle provide materialized views directly, and SQL Server provides indexed views with their own restrictions.

Nested views deserve discipline. Layering can be legitimate, such as raw, conformed, and presentation layers in a warehouse. It becomes a liability when each layer adds joins nobody can explain and the optimizer cannot push predicates through the stack. Inspect execution plans for views that serve dashboards.

## Common Pitfalls

Several mistakes recur wherever views are used at scale.

- Granting access to both the view and its base tables, which defeats the column and row restrictions the view was created to enforce.
- Changing a view column name or type without checking downstream consumers, which breaks reports at the worst possible time.
- Assuming a view improves performance by itself, when it only repackages the same underlying query.
- Building deep chains of nested views with duplicated business logic, so two views calculate the same metric differently.
- Using a view to paper over a broken data model instead of fixing the tables and pipelines that produce the data.
- Forgetting that dropping or altering a base table can invalidate dependent views until they are redefined.

## When to Use a View and When Not To

Use a view when consumers need a stable, restricted, or simplified interface over data that must stay current. Use a table or materialized view when the result is expensive, read repeatedly, and can tolerate a refresh interval. Use a direct query for one-time analysis nobody else will reuse.

## Related Reading

- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — The layers of an Enterprise Data Warehouse (EDW) explained — the Integration Layer in near 3NF, the Semantic Layer of views for BI access, and the…
- [What are Joins in SQL?](/blog/sql-joins/) — SQL joins explained — how a join combines data from two or more tables based on a common field, covering INNER JOIN, LEFT JOIN, RIGHT JOIN, and…
- [Stored Procedure in Database](/blog/stored-procedure-database/) — What a stored procedure is, how to create and call one from SQL and Java JDBC, its advantages and trade-offs, and how recursive procedures work.
- [What are User Defined Functions(UDF) in Apache Hive?](/blog/user-defined-functions-udf-hive/) — What User Defined Functions (UDFs) are in Apache Hive, the three types — UDF, UDAF, and UDTF — how to develop and deploy a UDF as a JAR file, and…

## Key Takeaways

- A regular view stores a query definition, not data, and returns current results from its base tables at query time.
- Views restrict access by exposing only approved columns and rows while users hold no privileges on the base tables.
- A view hides join and aggregation complexity behind one reviewed definition, so consumers share consistent logic.
- Views provide data independence by keeping published column names stable while physical tables change underneath.
- Simple single-table views may be updatable, and `WITH CHECK OPTION` prevents writes that fall outside the view filter.
- A view does not remove query cost, so expensive repeated results belong in a materialized view or summary table.

## Resources

- PostgreSQL Documentation, CREATE VIEW — https://www.postgresql.org/docs/current/sql-createview.html
- PostgreSQL Documentation, Materialized Views — https://www.postgresql.org/docs/current/rules-materializedviews.html
- MySQL Reference Manual, CREATE VIEW Statement — https://dev.mysql.com/doc/refman/8.4/en/create-view.html
- Microsoft Learn, CREATE VIEW (Transact-SQL) — https://learn.microsoft.com/en-us/sql/t-sql/statements/create-view-transact-sql
- Oracle Database SQL Language Reference, CREATE VIEW — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/CREATE-VIEW.html
