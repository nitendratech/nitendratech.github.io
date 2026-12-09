---
title: "What is a Relational Database Management System(RDBMS)? Definitions and Types"
description: "What a relational database and RDBMS are — the properties of the relational data model, key terms like relations, tuples, and tables, the types of operations, and examples like Oracle, MySQL, and SQL Server."
pubDate: 2017-10-18
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/relational-database.jpg"
imageAlt: "What is a Relational Database Management System(RDBMS)? Definitions and Types"
---

A relational database stores data in tables made of rows and columns, and it connects those tables through shared values called keys. The name comes from the mathematical relation, the formal structure behind a table, not from relationships between separate databases. Edgar F. Codd introduced the relational model in 1970, and it still underpins most transactional systems, reporting platforms, and data warehouses that businesses run today.

A relational database management system, or RDBMS, is the software that creates, stores, queries, and protects that data. It accepts requests from applications and users, enforces rules about what data may enter, controls concurrent access, and recovers committed work after a failure. Oracle Database, MySQL, Microsoft SQL Server, PostgreSQL, and IBM Db2 are well-known examples.

## Core Terms of the Relational Model

The formal vocabulary maps directly to the tables you see in practice. A relation is a table: a set of rows that share the same columns. A tuple is one row, an unordered collection of attribute values, where an attribute is a column with a name and a data type. A domain is the set of values an attribute may hold, such as positive integers or valid dates. The schema defines the structure: table names, columns, types, and constraints.

| Formal term | Practical term | Meaning |
| --- | --- | --- |
| Relation | Table | A set of rows sharing the same columns |
| Tuple | Row or record | One entity or event, such as one customer |
| Attribute | Column or field | One named property, such as customer name |
| Domain | Data type and allowed values | The values a column may legally hold |
| Schema | Database structure | Tables, columns, keys, and constraints |

Two properties follow from the set foundation. Rows have no inherent order, so a query without an ORDER BY clause may return rows in any sequence. Columns also have a defined name and type, so every row in a table carries the same set of attributes, even when some values are NULL, the marker for a missing value.

## Keys and Integrity Rules

Keys give rows identity and connect tables. A primary key uniquely identifies each row in a table, and the database enforces that uniqueness on every insert and update. A foreign key is a column whose values must match primary key values in another table, which is how an orders table points at the customer who placed each order. A unique constraint forbids duplicate values in a column or column combination without making it the primary key.

Integrity rules keep the data trustworthy. Entity integrity requires every row to have a valid, non-null primary key, so no row exists without an identity. Referential integrity requires every foreign key value to reference a row that actually exists, so an order cannot point at a deleted customer. Domain integrity restricts values to their allowed type and range through data types, NOT NULL rules, and check constraints. The database enforces these rules for every writer, which is far more reliable than asking each application to validate data on its own.

## How an RDBMS Processes Operations

Applications describe what data they need, and the RDBMS decides how to retrieve or change it. That separation is the heart of the model. You write a declarative query in SQL, the standard language for relational databases, and the query optimizer chooses an execution plan: which indexes to use, in what order to join tables, and how to sort or aggregate the result.

Two broad operation types cover the work. Data definition operations create and alter structure, such as creating tables, adding columns, and building indexes. Data manipulation operations read and change rows: SELECT retrieves data, while INSERT, UPDATE, and DELETE modify it. Behind both, physical operations read pages from storage, maintain indexes, write to the transaction log, and manage memory buffers. Good design works at the logical level and lets the engine handle the physical level, intervening with indexes and statistics when performance demands it.

## Transactions and ACID Properties

Relational systems group related changes into transactions, units of work that succeed or fail together. Transferring money between accounts, for example, debits one row and credits another; either both changes commit or neither does. Four properties, known by the acronym ACID, describe the guarantee.

Atomicity means a transaction completes entirely or leaves no trace. Consistency means a transaction moves the database from one valid state to another, respecting every constraint. Isolation means concurrent transactions do not interfere with each other in ways that corrupt results; databases offer isolation levels that trade strictness for concurrency. Durability means committed data survives crashes, which the engine achieves by writing changes to a transaction log before confirming success.

These guarantees explain why relational databases remain the default for banking, commerce, inventory, and any workload where correctness matters more than raw write volume.

## Normalization and Schema Design

Normalization organizes tables to remove redundancy and the update anomalies redundancy causes. When customer addresses repeat on every order row, changing an address means updating many rows and risking disagreement. Normalization moves the address into a customers table once, and orders reference it by key. The normal forms provide a progression of rules, and most transactional schemas aim for third normal form, where every non-key attribute depends on the primary key and nothing else.

Analytics schemas often denormalize deliberately. A star schema stores one fact table of measures, such as sales amounts, surrounded by dimension tables that describe products, stores, and dates. It repeats some descriptive data to make reporting queries simpler and faster. The choice depends on the workload: transactional systems normalize for write correctness, analytical systems shape tables for read performance.

## Indexes and Query Performance

An index is a data structure, commonly a B-tree, that lets the database find rows by column values without scanning the whole table. Indexes accelerate lookups, joins, and sorting, and they enforce uniqueness for primary keys. They also cost storage and slow down inserts and updates, because the database maintains every index on each change.

Performance work therefore balances read and write needs. Index the columns that filters and joins use repeatedly, inspect execution plans to confirm the optimizer uses them, and remove indexes that no query needs. A missing index on a large table forces full scans; a surplus of indexes taxes every write.

## Relational Databases in a Modern Data Platform

The relational model now sits inside a wider ecosystem. Applications write to operational relational databases, pipelines replicate that data into warehouses and lakehouses for analysis, and many analytical engines still expose SQL and table abstractions because the model works. Non-relational stores, such as document, key-value, and graph databases, serve access patterns that fit tables poorly, such as deeply nested documents or relationship traversal.

Choose a relational database when data has clear structure, relationships matter, and transactions must stay correct. Reconsider when the access pattern is a single key lookup at extreme scale, when records have wildly varying shapes, or when graph traversal dominates.

## Related Reading

- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [Apache HBase Data Model](/blog/apache-hbase-data-model/) — The Apache HBase data model explained — tables, rows, row keys, column families, qualifiers, cells, and timestamps, plus row key design guidance.
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — The key differences between SQL (relational) and NoSQL (non-relational) databases — data model, schema, transaction support, joins, scalability,…
- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [Important Big Data Terms Everyone Should Know](/blog/important-big-data-terms/) — A glossary of important big data terms everyone should know — from AI, Avro, and batch processing to Hadoop, HDFS, MapReduce, NoSQL, Spark, and…
- [What is Entity and Table Relationship in Database?](/blog/entity-table-relationship/) — What an entity is in a relational database and the four types of table relationships — one-to-one, one-to-many, many-to-many, and self-referencing…

## Key Takeaways

- A relational database stores data in tables of rows and columns, connected by keys; the name comes from the mathematical relation.
- Primary keys give rows identity, foreign keys connect tables, and integrity rules keep references and values valid.
- SQL lets applications declare what they need while the optimizer decides how to execute the request.
- ACID transactions guarantee that grouped changes commit completely, stay consistent, avoid interference, and survive crashes.
- Normalization removes redundancy for transactional systems, while analytical schemas often denormalize for query speed.

## Resources

- PostgreSQL documentation — https://www.postgresql.org/docs/current/
- MySQL reference manual — https://dev.mysql.com/doc/refman/en/
- Oracle Database concepts — https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/
- Codd, "A Relational Model of Data for Large Shared Data Banks" — https://dl.acm.org/doi/10.1145/362384.362685
