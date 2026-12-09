---
title: "What is Database Normalization?"
description: "Database normalization explained — organizing data into smaller, well-structured relations to remove redundancy and anomalies, the common normal forms from 1NF to 6NF and DKNF, and the advantages and disadvantages."
pubDate: 2018-11-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-modeling", "data-storage"]
image: "/images/featured/database-normalizations.jpg"
imageAlt: "What is Database Normalization?"
---

Most modern organizations hold data in multiple [databases](/blog/learn-database/) with complex structures, and the same business fact often appears in several tables at once. When a customer's address is stored on every order row, changing that address means finding and updating every copy. Miss one copy and the database now contains two contradictory answers to the same question. Normalization exists to prevent exactly this class of failure.

Normalization is the process of successively reducing relations with anomalies into smaller, well-structured relations. It is a logical data modeling technique that organizes tables to avoid data redundancy and the three anomalies that redundancy causes: insertion anomalies, update anomalies, and deletion anomalies. It makes no assumptions about how data will be displayed, queried, or reported, and it places no constraints on physical storage. The goal is a schema in which each fact is stored once, in the table where it belongs, so that it can be inserted, updated, and deleted in exactly one place.

## The Three Anomalies

An update anomaly occurs when one fact is stored in many rows and an update changes some copies but not others, leaving the data inconsistent. An insertion anomaly occurs when a fact cannot be recorded until an unrelated fact exists; for example, a new product cannot be added to an orders table until a customer orders it, because the product details live only on order rows. A deletion anomaly is the mirror image: deleting the last order for a product also deletes the only record of that product. A well-normalized schema removes all three by giving each entity its own table and connecting the tables with keys.

## The Normal Forms

Several normal forms are defined, but a small number account for nearly all practical design work. The most commonly used are first normal form (1NF), second normal form (2NF), third normal form (3NF), and Boyce-Codd normal form (BCNF). Higher forms address narrower dependency types and appear less often in application schemas.

| Normalization Level | Description |
| --- | --- |
| First normal form | The relation has no repeating groups of attributes, and each cell holds a single atomic value |
| Second normal form | Non-prime attributes are not functionally dependent on a subset of any candidate key |
| Third normal form | Every non-prime attribute is non-transitively dependent on every candidate key |
| Elementary key normal form | Elementary key dependencies affect the functional dependencies in the table |
| Boyce-Codd normal form | Every non-trivial functional dependency in the table has a superkey as its determinant |
| Fourth normal form | Every non-trivial multivalued dependency in the table has a superkey as its determinant |
| Fifth normal form (5NF) | Every non-trivial join dependency in the table is implied by the candidate keys |
| Domain/key normal form (DKNF) | Every constraint on the table is a logical consequence of its domain constraints and key constraints |
| Sixth normal form (6NF) | The table has no non-trivial join dependencies at all |

## A Worked Example

Consider a single table that records orders with columns for order identifier, customer identifier, customer name, customer city, product identifier, product name, quantity, and unit price. This table fails at the first step if a row tries to hold several products in one cell, because 1NF requires atomic values and no repeating groups. Splitting each product onto its own row reaches 1NF, but the table still repeats the customer name on every row.

Second normal form applies when the key is composite. Here the key is the combination of order identifier and product identifier, because one order contains many products. The customer name depends only on the order identifier, which is part of the key, not on the whole key. That partial dependency violates 2NF. Moving order-level facts into an orders table, keyed by order identifier alone, and keeping quantity in an order-lines table keyed by both identifiers, removes the violation.

Third normal form addresses transitive dependency. If the orders table holds the customer identifier and also the customer city, the city depends on the customer, and the customer depends on the order key, so the city depends on the key only through another attribute. Moving customer attributes into a customers table, referenced by a foreign key, reaches 3NF. The same reasoning moves product name and unit price into a products table, although the price actually charged on a historical order is often deliberately retained on the order line, because it is a fact about that transaction rather than a fact about the product today.

BCNF is a stricter version of 3NF. It requires that for every functional dependency, the determinant is a superkey. Most 3NF tables are already in BCNF; the difference appears in tables with overlapping candidate keys, where 3NF permits a dependency that BCNF forbids. In practice, designing to 3NF or BCNF is the standard target for transactional systems.

## Advantages of Normalization

Normalization reduces database size because duplicate data is eliminated rather than stored repeatedly. Smaller, focused tables can also make maintenance easier, because fewer columns generally means fewer indexes to maintain and rebuild. The larger benefit is integrity. When each fact has one home, constraints such as foreign keys, uniqueness, and check constraints can enforce correctness at the point of writing, and concurrent updates touch fewer rows. Application code becomes simpler to reason about because there is one authoritative place to read or change a fact.

## Disadvantages and Deliberate Denormalization

The cost of normalization is that data is spread across many tables, so reading a complete business object requires joins. Those joins increase query complexity in [Structured Query Language (SQL)](/blog/learn-sql/) and can slow down read-heavy reporting workloads, particularly when many tables must be combined for every query. Over-normalization is a real failure mode: splitting attributes into separate tables without a dependency-based reason adds joins and complexity while buying no integrity.

For this reason, analytical systems deliberately denormalize. A star schema in a data warehouse keeps a central fact table joined to dimension tables that intentionally repeat descriptive attributes, because analytical queries scan and aggregate large volumes and benefit from fewer joins and predictable query shapes. Columnar storage and pre-aggregation serve the same purpose. The correct reading is not that normalization is wrong for analytics, but that the two layers optimize for different things. Source and transactional systems normalize to protect integrity at write time. Analytical models denormalize in a controlled way, with the redundancy produced by a repeatable transformation from the normalized source rather than maintained by hand.

## Choosing a Target in Practice

For transactional schemas, design to 3NF or BCNF unless a measured access pattern proves a specific exception. For reporting and warehouse models, denormalize deliberately and document the derivation. For reference data with overlapping keys or multivalued facts, check BCNF and 4NF explicitly, because those are the cases where a schema that looks clean still permits anomalies. In every case, identify the candidate keys and functional dependencies first; the normal form then follows from the dependencies rather than from intuition about table size.

## Related Reading

- [What is a Flat File ? And Why is It Important?](/blog/flat-file/) — What a flat file is and why it matters — how flat files store data in rows and columns, where they are used, the common types (CSV, TSV,…
- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [What is a Relational Database Management System(RDBMS)? Definitions and Types](/blog/relational-database/) — What a relational database and RDBMS are — the properties of the relational data model, key terms like relations, tuples, and tables, the types of…
- [Stored Procedure in Database](/blog/stored-procedure-database/) — What a stored procedure is, how to create and call one from SQL and Java JDBC, its advantages and trade-offs, and how recursive procedures work.

## Key Takeaways

- Normalization stores each fact once, which removes insertion, update, and deletion anomalies.
- Functional dependency is the governing concept: attributes belong in the table whose key determines them.
- Third normal form and BCNF are the practical targets for transactional systems.
- Analytical models denormalize deliberately, with redundancy derived from a single source of truth rather than maintained by multiple writers.

## Resources

- Database Normalization, Wikipedia — https://en.wikipedia.org/wiki/Database_normalization
- PostgreSQL Documentation — https://www.postgresql.org/docs/
- Jeffrey A. Hoffer, Ramesh Venkataraman, and Heikki Topi, Modern Database Management (10th ed.), Prentice Hall, 2010 — https://www.pearson.com/

---

