---
title: "What is Structured Query Language(SQL)? Definitions of SQL"
description: "What SQL is, how its DDL, DQL, DML, DCL, and TCL command families differ, and how a data engineer uses each one safely in production systems."
pubDate: 2018-04-18
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/learn-sql.jpg"
imageAlt: "What is Structured Query Language(SQL)? Definitions of SQL"
---

SQL, or Structured Query Language, is the standard language for defining, querying, and managing data in a [relational database management system (RDBMS)](/blog/relational-database/). A query is a request for data or information from one table or from a combination of tables. The same language also creates those tables, changes their structure, controls who may access them, and groups changes into transactions that either complete together or do not complete at all.

SQL is declarative. The engineer states the result that is required, and the database engine decides how to produce that result. The engine chooses access paths, join order, and parallel execution through its query optimizer. A well-written query remains correct as data volume grows, while a poorly written query forces expensive scans and sorts.

## Types of Language in SQL

SQL commands fall into five families. Each family answers a different question about the data. Definition commands shape the structure, query commands read the data, manipulation commands change the data, control commands govern access, and transaction commands decide when changes become permanent.

| Family | Purpose | Representative commands |
| --- | --- | --- |
| DDL | Define and change schema objects | CREATE, ALTER, DROP, TRUNCATE |
| DQL | Retrieve data | SELECT |
| DML | Insert, change, and remove rows | INSERT, UPDATE, DELETE, MERGE |
| DCL | Grant and withdraw access | GRANT, REVOKE |
| TCL | Commit or undo a unit of work | COMMIT, ROLLBACK, SAVEPOINT |

The boundaries between families are not identical in every database product. Some products classify SELECT as part of DML, because it manipulates nothing but belongs to everyday data work. The classification matters less than the operational behavior behind each command, particularly whether a command can be rolled back and what locks it takes while it runs.

### Data Definition Language (DDL)

Data Definition Language statements create, change, and drop schema objects such as tables, views, indexes, and constraints. DDL defines data types and the relationships among them. A table definition states the columns, their types, whether null values are allowed, and which constraints the database must enforce on every write.

DDL commands include the following.

- CREATE builds a new schema object, such as a table, view, or index.
- ALTER changes an existing object, for example by adding a column or a constraint.
- DROP removes an object and its dependent definitions.
- TRUNCATE removes all rows from a table while keeping the table structure.
- RENAME changes the name of an object.
- COMMENT attaches descriptive text to an object in products that support it.

Transaction behavior for DDL varies by product, and engineers must know the behavior of the platform they operate. In Oracle Database, an implicit commit occurs before a DDL statement, and the DDL statement itself commits when it completes, so a failed migration cannot simply roll back. PostgreSQL takes the opposite approach and allows most DDL to run inside a transaction, which makes schema migrations atomic. Assuming one behavior while running the other platform is a reliable way to leave a production schema half-migrated.

```sql
CREATE TABLE employees (
    employee_id   INTEGER PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    department_id INTEGER NOT NULL,
    salary        DECIMAL(12, 2) CHECK (salary >= 0),
    hire_date     DATE NOT NULL
);

ALTER TABLE employees
    ADD COLUMN email VARCHAR(200);
```

### Data Query Language (DQL)

Data Query Language consists of the SELECT statement, which retrieves records from database tables. A SELECT statement names the columns to return, the tables to read, the conditions rows must satisfy, and the grouping, aggregation, and ordering to apply. Joins combine related tables, and window functions compute values across related rows without collapsing them into one row per group.

```sql
SELECT department_id,
       COUNT(*) AS employee_count,
       AVG(salary) AS average_salary
FROM employees
WHERE hire_date >= DATE '2020-01-01'
GROUP BY department_id
HAVING COUNT(*) >= 5
ORDER BY average_salary DESC;
```

The logical order of evaluation explains many beginner errors. The database evaluates FROM and JOIN first, then WHERE, then GROUP BY and HAVING, then SELECT, and finally ORDER BY. A column alias defined in SELECT therefore cannot be referenced in WHERE, because WHERE runs before the alias exists. WHERE filters individual rows before grouping, while HAVING filters groups after aggregation. Writing queries with this order in mind prevents a large class of incorrect results.

### Data Manipulation Language (DML)

Data Manipulation Language commands change the rows inside an existing schema object. INSERT adds rows, UPDATE changes existing rows, and DELETE removes rows. MERGE, supported by several products, inserts or updates rows depending on whether a matching row already exists, which makes it useful for loading slowly changing data.

```sql
INSERT INTO employees (employee_id, full_name, department_id, salary, hire_date)
VALUES (101, 'Sample Employee', 10, 85000, DATE '2024-01-15');

UPDATE employees
SET salary = salary * 1.03
WHERE department_id = 10;

DELETE FROM employees
WHERE employee_id = 101;
```

### Data Control Language (DCL)

Data Control Language commands manage rights and permissions over database objects. GRANT gives a user or role a privilege, such as reading a table or executing a procedure. REVOKE withdraws that privilege. Access control in a mature environment operates through roles rather than individual users, so a team grants a role once and assigns people and service accounts to the role as responsibilities change.

Least privilege is the governing principle. An application account that reads reference data does not need permission to drop tables. A reporting account does not need permission to update source data. Narrow grants limit the damage from a compromised credential and from an honest mistake, and they make audits far easier to complete.

### Transaction Control Language (TCL)

Transaction Control Language commands manage transactions within the [database](/blog/learn-database/). A transaction is a unit of work that the database treats as indivisible. COMMIT makes all changes in the transaction permanent and visible to other sessions. ROLLBACK undoes all changes since the transaction began. SAVEPOINT marks an intermediate position, and a rollback to that savepoint undoes only the work performed after it. SET TRANSACTION configures properties such as the isolation level for the transaction that follows.

Transactions provide the ACID guarantees that relational systems are built on: atomicity, consistency, isolation, and durability. A funds transfer that debits one account and credits another must not leave the system with only the debit applied. The transaction boundary is where the engineer declares that these two changes succeed together or fail together. Long-running open transactions carry their own cost, because they hold locks, block other sessions, and prevent the database from reclaiming old row versions. Short, deliberate transactions are a production discipline, not a style preference.

## Features of Database Languages

A database language can incorporate several features, depending on the product in use. Products add their own configuration and storage engine management, such as partitioning and index types. The language provides computations that modify query results, including counting, summing, averaging, sorting, grouping, and cross-referencing through joins. Constraint enforcement rejects invalid data at write time, for example by allowing only one engine type per car model in an automotive database. Driver libraries and APIs expose the language to application code for programmer convenience.

## SQL in Data Engineering Practice

Data engineers use SQL far beyond ad hoc queries. SQL defines transformation logic in ELT pipelines, where data lands in a warehouse first and is modeled with layered SELECT statements. SQL expresses data quality checks as queries that must return zero failing rows. SQL also underlies the table formats and query engines of the modern lakehouse, so the language learned on a single database transfers directly to distributed platforms such as Spark SQL and cloud warehouses.

## Common Pitfalls

Several mistakes recur in SQL written under time pressure.

- Comparing a column to NULL with the equality operator, which never matches; IS NULL and IS NOT NULL are the correct predicates.
- Using NOT IN with a subquery that can return NULL, which produces an empty result instead of the expected rows.
- Joining tables without verifying key uniqueness, which silently multiplies rows and inflates every aggregate.
- Applying functions to indexed columns in WHERE clauses, which can prevent the engine from using the index.
- Relying on row order without an ORDER BY clause, when the database guarantees no order at all.

## Related Reading

- [Important SQL Interview Questions](/blog/sql-interview-questions/) — Important SQL interview questions and answers covering databases and RDBMS, SQL commands (DDL, DML, DCL, TCL), subqueries, views, joins,…
- [Analyze retail DB using Structured Query Language(SQL)](/blog/retail-data-sql/) — Load the Cloudera retail database into MySQL and analyze it with SQL — creating the database and user, granting privileges, loading the data, and…
- [Introduction to Hive Query Language(HQL)](/blog/hive-query-language/) — An introduction to Hive Query Language (HQL) with hands-on examples — changing the default metastore, creating databases and tables, loading CSV…
- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…

## Key Takeaways

- SQL is a declarative language for defining, querying, changing, and securing relational data, and the engine chooses how to execute each statement.
- DDL shapes schema objects, DQL retrieves data with SELECT, DML changes rows, DCL governs access, and TCL commits or rolls back units of work.
- DDL transaction behavior differs by product, so migration procedures must match the platform in use.
- Constraints, least-privilege grants, and short explicit transactions protect production data at the point of write.
- The logical evaluation order of SELECT explains alias, WHERE, and HAVING behavior and prevents common query errors.
- The same SQL skills transfer to warehouse ELT pipelines, data quality checks, and lakehouse query engines.

## Resources

- PostgreSQL Documentation, SQL Commands — https://www.postgresql.org/docs/current/sql-commands.html
- PostgreSQL Documentation, The SQL Language — https://www.postgresql.org/docs/current/sql.html
- Microsoft Learn, Transact-SQL Reference — https://learn.microsoft.com/en-us/sql/t-sql/language-reference
- Oracle Database SQL Language Reference — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/
- MySQL Reference Manual, SQL Statements — https://dev.mysql.com/doc/refman/8.4/en/sql-statements.html
