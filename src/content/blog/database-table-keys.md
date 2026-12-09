---
title: "What are Database Keys?"
description: "What database keys are and the main types — primary key, foreign key, natural/business key, and surrogate key — with SQL examples for defining primary and foreign keys."
pubDate: 2022-05-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-modeling", "data-storage"]
image: "/images/featured/database-table-keys.jpg"
imageAlt: "What are Database Keys?"
---
Every [database](/blog/learn-database/) table is a set of rows and columns, and keys are how the database tells those rows apart and connects them to each other. A key is a column, or a group of columns, whose values identify rows in a table. Some keys guarantee uniqueness, others enforce relationships between tables, and choosing between them is one of the most consequential decisions in data modeling, because keys propagate into joins, indexes, partitioning, and every downstream system that consumes the data. This post explains the main key types, when to use each, and how the rules change in distributed systems.

## Primary Key

The primary key is the unique identifier for a row. Its values must be unique across the table and can never be null. A table has at most one primary key, and it can be built from a single column or from several columns together. The database automatically maintains a unique index on the primary key, which is why lookups by primary key are fast.

```sql
CREATE TABLE employer (
    employer_id INT NOT NULL,
    name VARCHAR(200),
    PRIMARY KEY (employer_id)
);
```

A primary key made of multiple columns is called a composite key. Neither column is unique on its own; the combination is. Composite keys are natural in junction tables that model many-to-many relationships, where the pair of foreign keys together identifies the row.

```sql
CREATE TABLE employer_employee (
    employer_id INT NOT NULL,
    employee_id INT NOT NULL,
    CONSTRAINT pk_employer_employee PRIMARY KEY (employer_id, employee_id)
);
```

## Candidate, Alternate, and Unique Keys

A candidate key is any column or column combination that could serve as the primary key because it uniquely identifies rows and contains no nulls. A table often has several: an employee table might have both an employee ID and a corporate email address as candidates. The candidate chosen as the primary key is the primary key; the remaining candidates are alternate keys, and they should be enforced with unique constraints so the database, not application code, guarantees their uniqueness.

A unique key or unique constraint enforces distinct values in a column or combination without making it the primary key. The practical difference from a primary key is that most databases allow nulls in a unique column, and a table can have many unique constraints but only one primary key. Any column that business rules say must not repeat, such as an email address, a tax identifier, or an order number from a source system, belongs in a unique constraint. Relying on application checks alone invites duplicates under concurrency.

## Foreign Key

A foreign key is a column or group of columns in one table that references the primary key, or another unique key, of a second table. The table holding the foreign key is the child table; the referenced table is the parent. The constraint guarantees referential integrity: a child row cannot point to a parent that does not exist, and the database can block or cascade deletes and updates of parent rows according to the rules you declare.

```sql
CREATE TABLE employer_stat (
    id INT NOT NULL,
    employer_id INT,
    name VARCHAR(200),
    PRIMARY KEY (id),
    FOREIGN KEY (employer_id) REFERENCES employer (employer_id)
);
```

Foreign key values are not required to be unique in the child table; many child rows normally reference the same parent. They can also be null when the relationship is optional. Two operational points matter at scale. First, index foreign key columns, because joins and parent deletes otherwise scan the child table. Second, in analytical warehouses foreign keys are often declared for documentation and query optimization but not enforced, since bulk loads validate integrity in the pipeline instead. Know which mode your platform uses before assuming the constraint protects you.

## Natural Key Versus Surrogate Key

A natural key, also called a business key, is a column or combination from the source data that identifies a row and carries business meaning: an account number, a product SKU, an email address. Natural keys appear on reports and in conversations with the business, and they are how source systems refer to entities.

A surrogate key is an artificially generated value, typically a system-managed incrementing integer or a UUID, with no business meaning. It exists purely to identify the row inside the database. Surrogate keys are stable when business identifiers change, they are compact to index and join on, and they insulate the model from source-system quirks. Their costs are an extra column, a lookup when humans need the business identifier, and the discipline of still enforcing the natural key with a unique constraint so duplicates cannot enter through the side door.

The standard practice in transactional systems and dimensional models is a surrogate primary key plus a unique constraint on the natural key. Use the natural key alone as the primary key only when it is guaranteed stable, compact, and never reused, which is rarer than it appears. Email addresses change, SKUs get recycled, and account numbers merge after acquisitions.

## Choosing Key Values: Identity, Sequence, and UUID

Surrogate values come from a few mechanisms. Identity columns and sequences generate increasing integers, which are compact and insert-friendly because new rows append to the end of the index. UUIDs are 128-bit values that any node can generate without coordination, at the cost of larger indexes and random insert patterns that fragment B-tree indexes. Time-ordered variants such as UUIDv7 and ULID restore insert locality while keeping decentralized generation, and they are the better default when UUIDs are required. Snowflake-style IDs, which pack a timestamp, a node identifier, and a sequence into 64 bits, are another common choice in distributed systems that need compact, roughly ordered, coordination-free keys.

## Keys in Distributed Systems

Distributed databases change the key conversation because there is no single node to enforce global rules. In systems such as Cassandra and DynamoDB, the primary key doubles as the partition key: its hash decides which node stores the row. A poorly chosen partition key creates hot partitions, where one node absorbs most of the traffic while the rest idle. High-cardinality keys with even access patterns, such as user ID or device ID, distribute load well; low-cardinality keys such as status or country do not.

Uniqueness and referential integrity also weaken. Many distributed stores enforce uniqueness only within a partition, offer no foreign keys at all, and leave cross-entity integrity to the application. Global auto-increment sequences disappear because coordinating them across nodes is expensive, which is why UUIDv7, ULID, and snowflake IDs dominate there. In lakehouse and warehouse tables, the same thinking appears as partitioning and clustering keys: choose columns that match the dominant query filters and distribute data evenly, and treat the business key as a merge key for upserts, enforced by pipeline deduplication rather than by the storage engine.

The design questions therefore stay constant across platforms. What identifies a row? What must never repeat? What references what? And how does the key distribute data and queries? Answer those four questions explicitly in every model, and the key types follow.

## Related Reading

- [What are Database Constraints?](/blog/database-constraints/) — What database constraints are and the common types — NOT NULL, DEFAULT, PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, and INDEX — and how they enforce…
- [Important Data Warehouse Interview Questions](/blog/data-warehouse-interview/) — Important data warehouse interview questions and answers covering what a data warehouse is, its three-tier architecture, metadata, schemas, tables…
- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [What is Entity and Table Relationship in Database?](/blog/entity-table-relationship/) — What an entity is in a relational database and the four types of table relationships — one-to-one, one-to-many, many-to-many, and self-referencing…
- [Apache Sqoop Tutorial](/blog/apache-sqoop-tutorial/) — A hands-on Apache Sqoop tutorial: connect to MySQL, list databases and tables, import to HDFS, control parallelism, and handle tables with no…

## Key Takeaways

- The primary key uniquely identifies each row, never allows nulls, and gets an automatic unique index. Multi-column primary keys are composite keys.
- Candidate keys could each serve as the primary key; enforce the ones you did not choose with unique constraints.
- Foreign keys enforce referential integrity between child and parent tables. Index them, and know whether your warehouse enforces or merely declares them.
- Prefer a surrogate primary key for stability and compact joins, and protect the natural business key with a unique constraint.
- Identity and sequence values are compact and insert-friendly; UUIDv7, ULID, and snowflake IDs suit decentralized generation.
- In distributed systems the key also partitions data, so cardinality and access pattern matter as much as uniqueness.

## Resources

- PostgreSQL Documentation, Constraints — https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL Documentation, Indexes — https://www.postgresql.org/docs/current/indexes.html
- Amazon DynamoDB Developer Guide, Partition Keys — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.Partitions.html

---

*Originally published on nitendratech.com on 2022-05-10, updated 2022-07-04.*
