---
title: "What are Database Indexes?"
description: "What a database index is in SQL, how indexes are stored, how to create indexes in MySQL with a worked example, and the types of indexes — unique, clustered, and non-clustered."
pubDate: 2021-03-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/database-indexes.jpg"
imageAlt: "What are Database Indexes?"
---

## What Is a Database Index in SQL?

An index in a [database](/blog/learn-database/) is a data structure that stores selected column values in an organized order together with a way to locate the corresponding table rows. A database administrator or developer creates an index on one column or on a combination of columns that queries frequently use for filtering, joining, sorting, or grouping. The main goal is to help the database find a specific row or a range of rows without reading every row in the table.

An index works much like the index at the back of a book. A reader who wants every page that mentions a topic does not read the entire book. The reader checks the sorted index, finds the page numbers, and goes directly to those pages..

## How an Index Is Stored

Most relational databases implement ordinary indexes with a B-tree or a B+ tree structure. The structure keeps key values in sorted order across a hierarchy of pages. Internal pages contain separator keys and pointers to child pages, and leaf entries contain the indexed values together with a row locator. Because each level narrows the search, the engine can locate a value by following a small number of page references instead of scanning the whole table.

The exact row locator depends on the database engine and the table organization. In some systems, a secondary index stores a physical row identifier. In MySQL with the InnoDB storage engine, a secondary index stores the primary key value, and the engine uses that value to find the full row in the clustered primary key structure. In SQL Server, a nonclustered index on a clustered table stores the clustered index key as the row locator.

## The Cost of Maintaining Indexes

Indexes accelerate many read operations, but they do not make every database operation faster. Every insert must add an entry to each index on the table. Every delete must remove the corresponding entries, and an update to an indexed column must maintain the affected index structures. A table with many indexes therefore pays more work on each write and uses more disk space and cache memory.

## Creating an Index in MySQL

The following example creates a small MySQL table that stores a country and its continent. The table definition creates a composite index on country and continent, an index on country alone, and an index on continent alone. The example deliberately shows the syntax, although a production designer would normally question whether all three indexes earn their maintenance cost.

```sql
CREATE DATABASE IF NOT EXISTS testIndexDB;

USE testIndexDB;

CREATE TABLE IF NOT EXISTS COUNTRYDETAILS (
    id INTEGER,
    COUNTRY VARCHAR(20),
    CONTINENT VARCHAR(20),
    INDEX (COUNTRY, CONTINENT),
    INDEX (COUNTRY),
    INDEX (CONTINENT)
);
```

The next statements insert sample records into the table. These records provide a small data set for inspecting the table and its indexes.

```sql
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (1, 'Nepal', 'Asia');
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (2, 'China', 'Asia');
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (3, 'USA', 'North America');
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (4, 'Mexico', 'North America');
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (5, 'Canada', 'North America');
INSERT INTO COUNTRYDETAILS (id, COUNTRY, CONTINENT) VALUES (6, 'Sri Lanka', 'Asia');
```

A query that filters by continent can use the continent index or the composite index, depending on the optimizer decision and the table statistics. On a six-row table, the optimizer may still choose a full table scan because reading the whole table is cheaper than using an index. That behavior is normal. Indexes deliver their value when the table is large and the predicate selects a small fraction of its rows.

```sql
SELECT id, COUNTRY, CONTINENT
FROM COUNTRYDETAILS
WHERE CONTINENT = 'Asia';

SHOW INDEX FROM COUNTRYDETAILS;

EXPLAIN SELECT id, COUNTRY, CONTINENT
FROM COUNTRYDETAILS
WHERE CONTINENT = 'Asia';
```

The show index command lists each index, its column sequence, and its index type. For InnoDB tables, the ordinary indexes in this example use a B-tree structure, which MySQL reports as BTREE. The explain command shows the access method that the optimizer expects to use, the candidate indexes, the selected index, and an estimate of the rows examined. Engineers should read the execution plan before assuming that a new index improved a query.

The full version of this SQL example is available in the [GitHub repository](https://github.com/nitendragautam/blog_tutorials/blob/master/database/mysql_index.sql).

## Composite Indexes and Column Order

A composite index contains more than one column, and the order of those columns matters. A B-tree index on continent and country sorts entries first by continent and then by country within each continent. A query that filters on continent alone can use the leading column. A query that filters on both columns can narrow the search further. A query that filters only on country cannot use the same ordered structure as effectively because country values repeat across different continent groups.

Designers usually place equality columns before a range column in a composite index. For example, an index on status and created date supports a query that selects one status and a date range, because the engine can enter the correct status group and then scan the relevant date interval. Reversing the columns would make that access pattern less direct. The correct order always depends on the actual predicates, joins, and sort requirements in the workload.

## Unique and Non-Unique Indexes

A unique index ensures that no two rows contain the same combination of indexed values, subject to the database rules for null values. When a team creates a unique index on a table that already contains data, the database checks the existing values and rejects the index if duplicates violate the rule. A unique index therefore serves two purposes. It supports fast lookups, and it enforces a data integrity constraint.

A non-unique index does not enforce a uniqueness rule. It simply maintains an ordered access path that can improve query performance. Most performance indexes are non-unique because business data often contains repeated values, such as many orders for one customer or many events on one date. The optimizer considers the selectivity of the values when it decides whether the index is worth using. A filter that matches most of the table often runs better as a scan.

## Clustered and Non-Clustered Indexes

A clustered index determines the physical order in which table rows are stored. Because the rows themselves can follow only one physical order, a table can have only one clustered index. In SQL Server, the leaf level of a clustered index contains the data rows. In MySQL InnoDB, the primary key acts as the clustered index, and the leaf pages contain the full rows.

A non-clustered index, often called a secondary index, is a separate structure. Its logical key order does not need to match the physical order of the table rows. Each leaf entry contains the indexed values and a locator that leads back to the full row. A table can have multiple non-clustered indexes because each one maintains its own ordered structure.

## When an Index Does Not Help

An index does not guarantee that the optimizer will use it. A query that applies a function to an indexed column may prevent a direct ordered search unless the database supports a matching functional index. A leading wildcard pattern in a text search has the same problem because the engine does not know where the matching values begin. Stale statistics, small tables, and predicates that return a large share of the rows can also lead the optimizer to choose a scan.

## Related Reading

- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [Stored Procedure in Database](/blog/stored-procedure-database/) — What a stored procedure is, how to create and call one from SQL and Java JDBC, its advantages and trade-offs, and how recursive procedures work.
- [What are Database Constraints?](/blog/database-constraints/) — What database constraints are and the common types — NOT NULL, DEFAULT, PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, and INDEX — and how they enforce…
- [Database Tutorials](/blog/database-tutorials/) — An index of database tutorials — basic topics, advanced topics, data warehouse, and a Database SQL tutorial — with links to each guide.
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…

## Key Takeaways

- An index is an ordered access structure that helps the database locate selected rows without scanning the entire table.
- B-tree indexes support equality searches, range searches, joins, and ordered retrieval when the column order matches the query pattern.
- Every additional index consumes storage and adds maintenance work to inserts, deletes, and updates of indexed columns.
- A unique index enforces a data rule, while a non-unique index exists only to provide an access path.
- A table has one clustered organization and can have multiple non-clustered or secondary indexes.
- Engineers should confirm index value with execution plans and usage statistics rather than creating indexes by habit.

## Resources

- MySQL 8.4 Reference Manual, CREATE TABLE Statement — https://dev.mysql.com/doc/refman/8.4/en/create-table.html#create-table-name
- Microsoft Learn, Clustered and Nonclustered Indexes Described — https://learn.microsoft.com/en-us/sql/relational-databases/indexes/clustered-and-nonclustered-indexes-described?view=sql-server-ver17
- PostgreSQL Documentation, Index Types — https://www.postgresql.org/docs/devel/indexes-types.html
