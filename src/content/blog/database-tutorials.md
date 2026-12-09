---
title: "Database Tutorials"
description: "An index of database tutorials — basic topics, advanced topics, data warehouse, and a Database SQL tutorial — with links to each guide."
pubDate: 2021-09-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/database-tutorials.jpg"
imageAlt: "Database Tutorials"
---

The database is an organized collection of related data or information that is treated as a single unit. The main purpose of the database is to store, collect, and retrieve information to be used by database-related applications.

This page guides you through various topics one needs for learning databases and related topics. The tutorials are organized in four groups: basic topics, advanced topics, data warehouse, and a Database SQL tutorial. Each link below carries a one-line description so you can find the right guide without opening every page.

## How to Use This Index

Work through the groups in order. The basic topics cover what a database is, how relational tables work, and how transactions protect data. The advanced topics build on that foundation with joins, normalization, NoSQL, and the CAP theorem. The data warehouse group covers analytical systems, and the SQL tutorial group covers the statements you write every day.

If you already know the basics, jump straight to the group that matches your current problem.

## Basic Topics

- [What is a Database?](/blog/learn-database/) — A database stores related data as a single unit.
- [What is Relational Database (RDBMS)?](/blog/relational-database/) — A relational database organizes data into tables linked by keys.
- [What is an ACID property in the Database?](/blog/acid-property-database/) — ACID guarantees atomic, consistent, isolated, and durable transactions.
- [What are Keys in a Database Table?](/blog/database-table-keys/) — Primary and foreign keys identify rows and link tables.
- [What do you understand by Entity and Table Relationship (E-R) Model?](/blog/entity-table-relationship/) — The E-R model maps entities and relationships into tables.
- [What is Isolation Level in Database?](/blog/isolation-level-database/) — Isolation levels control what one transaction sees of another.
- [Database Constraints](/blog/database-constraints/) — Constraints enforce rules such as uniqueness on every write.
- [What is Database View?](/blog/database-view/) — A view is a saved query that behaves like a virtual table.
- [What is Database Indexes?](/blog/database-indexes/) — An index speeds up lookups on a column.
- [Aggregate and Scalar Functions in Database](/blog/aggregate-scalar-functions-database/) — Aggregate functions summarize rows; scalar functions transform single values.

## Advanced Topics

- [What are Joins in SQL?](/blog/sql-joins/) — Joins combine rows from two or more tables.
- [What is Slowly Changing Dimensions?](/blog/slowly-changing-dimensions/) — Slowly changing dimensions track how a dimension changes over time.
- [Database Normalizations](/blog/database-normalizations/) — Normalization removes redundant data by splitting tables.
- [Analyze retail DB using Structured Query Language (SQL)](/blog/retail-data-sql/) — This tutorial loads a retail database and analyzes it with SQL.
- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — A bash script can run a SQL query from the command line.
- [What is CAP Theorem?](/blog/cap-theorem/) — A distributed system can guarantee only two of consistency, availability, and partition tolerance.
- [What are SQL Unions?](/blog/sql-unions/) — A UNION combines the results of two queries.
- [What is Polyglot Persistence?](/blog/polyglot-persistence/) — Polyglot persistence uses different databases for different parts of one application.
- [What is NoSQL Database? NoSQL Database Explained](/blog/nosql-databases/) — A NoSQL database stores data in a non-relational model.
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — SQL databases enforce a fixed schema; NoSQL trades rigidity for flexibility.
- [What do you understand by Data Steward?](/blog/data-steward/) — A data steward owns the quality and governance of a dataset.
- [What is Data Modelling? Overview and Concepts](/blog/data-modelling/) — Data modeling designs the tables and relationships of a business domain.
- [What is Stored Procedure?](/blog/stored-procedure-database/) — A stored procedure is a named block of SQL saved in the database.
- [What is ETL Testing and its Importance?](/blog/etl-testing/) — ETL testing validates that data moves correctly from source to target.
- [What is Metadata and why it’s important?](/blog/metadata-data-applications/) — Metadata describes the data itself, including its source and meaning.
- [Fill Factor in SQL Server](/blog/fill-factor/) — Fill factor controls the free space SQL Server leaves on index pages.

## Data Warehouse

- [What is Enterprise Data Warehouse (EDW)?](/blog/enterprise-data-warehouse/) — A warehouse centralizes data from many systems for analysis.
- [Metadata in Data Warehouse](/blog/metadata-data-warehouse/) — Warehouse metadata tracks where each dataset came from.
- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — A warehouse is built in layers, from raw staging to reporting.
- [What is Data Quality?](/blog/data-quality/) — Data quality measures whether data is accurate, complete, and timely.
- [How to Improve Data Quality in an Organization?](/blog/improving-data-quality/) — Data quality improves through profiling, validation rules, and monitoring.
- [What is ETL Process?](/blog/etl-process/) — ETL extracts data, transforms it, and loads it into a target system.

## Database SQL Tutorial

- [What is Structured Query Language (SQL)?](/blog/learn-sql/) — SQL is the standard language for relational databases.
- [SQL CREATE TABLE Statement](/blog/sql-create-table-statement/) — CREATE TABLE defines a table with columns and constraints.
- [SQL INSERT INTO Operator](/blog/sql-insert-into/) — INSERT INTO adds new rows to a table.
- [SQL SELECT Operator](/blog/select-operator-sql/) — SELECT retrieves rows and columns from a table.
- [Most Useful Database Queries](/blog/learn-database-queries/) — The queries a data engineer runs most often.
- [SQL Alias](/blog/sql-alias/) — An alias gives a temporary name to a column or table.
- [SQL WHERE Clause](/blog/sql-where-clause/) — WHERE filters rows before the query returns them.
- [SQL DISTINCT Statement](/blog/sql-distinct/) — DISTINCT removes duplicate values from a result set.
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — ORDER BY sorts the result set on one or more columns.
- [SQL IN Operator](/blog/sql-in-operator/) — IN tests whether a value matches any value in a list.
- [SQL LIKE Operator](/blog/sql-like/) — LIKE matches text against a pattern with wildcards.
- [Difference between SQL GROUP By and HAVING Clause](/blog/sql-group-by-having/) — GROUP BY aggregates rows; HAVING filters those groups after aggregation.

## A Suggested Learning Path

A data engineer starting from zero should follow this order. First, read the basic topics in the order listed, because each one assumes the previous one. Second, work through the SQL tutorial group with a local database, and run every example yourself. Third, read the advanced topics, and pay special attention to joins, normalization, and the CAP theorem. Fourth, read the data warehouse group. The retail database tutorial is a good capstone exercise.

## Key Takeaways

- A database stores related data as a single unit so applications can store, collect, and retrieve information.
- Learn the basic concepts first, then SQL, then advanced topics, then data warehousing.
- The SQL tutorial group covers the statements a data engineer writes every day.
- The retail database tutorial is the best capstone exercise in this index.

## Resources

- Oracle Database Concepts — https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/
- MySQL Tutorial — https://dev.mysql.com/doc/mysql-tutorial-excerpt/8.0/en/
- PostgreSQL Documentation — https://www.postgresql.org/docs/current/
- Microsoft SQL Server Documentation — https://learn.microsoft.com/en-us/sql/sql-server/

---

*Originally published on nitendratech.com on 2021-09-08, updated 2024-08-04.*
