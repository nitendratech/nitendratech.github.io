---
title: "What are Database Constraints?"
description: "What database constraints are and the common types — NOT NULL, DEFAULT, PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, and INDEX — and how they enforce business rules and data accuracy in a table."
pubDate: 2019-08-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-modeling", "data-storage"]
image: "/images/featured/database-constraints.jpg"
imageAlt: "What are Database Constraints?"
---

Database constraints are rules applied to [database](/blog/learn-database/) table columns to limit the type of data that can be stored in a table. They implement business logic in the database, prevent errors, and improve the accuracy and reliability of the data.

Constraints matter because the database is the last line of defence for data quality. Application code changes and new services start writing to the same tables, but a constraint is enforced no matter which program issues the statement. A rule that lives only in application code protects the data only while every writer follows it.

Apply constraints to single or multiple columns when you create the table, or later with the `ALTER TABLE` command.

## Common Constraints

Each constraint checks a different property: nullability, uniqueness, or referential integrity — the rules that keep a relational database accurate and consistent.

| Constraint | Definition |
| --- | --- |
| NOT NULL | Prevents a NULL value from being inserted into a column |
| DEFAULT | Automatically assigns a default value for a column when none is specified |
| PRIMARY KEY | Uniquely identifies each row in a table; implies NOT NULL and UNIQUE |
| FOREIGN KEY | Enforces referential integrity by requiring values to exist in the referenced table's primary key |
| UNIQUE | Ensures that no two rows have the same value in the column |
| CHECK | Checks values in a column against a condition, such as a range or a list |
| INDEX | Not a constraint — it speeds up lookups on a column but enforces nothing about the data |

Two details in the table deserve clarification. A foreign key does not "uniquely identify rows from external tables": it requires that a value in one table matches an existing primary key value in another table, which is what keeps relationships consistent. An index is not a constraint at all: it improves read performance but does not reject any data. Only a unique index enforces uniqueness, and that enforcement comes from the unique property, not from the index itself.

## The Constraints in Detail

### NOT NULL

A `NOT NULL` constraint rejects any row where the column has no value. Use it on every column the business logic requires, such as the customer on an order and the timestamp on a sensor reading. NULLs are a common source of surprising query results, because `NULL` is not equal to anything.

### DEFAULT

A `DEFAULT` constraint supplies a value when an `INSERT` omits the column. Typical defaults are `0` for counters and `CURRENT_TIMESTAMP` for creation times. A default is not the same as a `NOT NULL` constraint, because a column with a default can still accept an explicit `NULL`.

### PRIMARY KEY

The primary key uniquely identifies each row in the table. A table has at most one primary key, though it can span several columns. A primary key implies both `NOT NULL` and `UNIQUE`, and most databases build an index on it automatically. Choose stable keys: a surrogate integer or UUID key never needs to change, while a natural key such as an email address can change.

### FOREIGN KEY

A foreign key links a column to the primary key of another table and enforces referential integrity: a row cannot reference a parent row that does not exist, and a parent row cannot be deleted while child rows reference it. The `ON DELETE` and `ON UPDATE` actions decide what happens when the parent changes: `CASCADE` deletes or updates the children, `SET NULL` clears the reference, and `RESTRICT` blocks the operation.

```sql
CREATE TABLE orders (
    order_id   INT PRIMARY KEY,
    customer_id INT NOT NULL,
    order_date DATE NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
        ON DELETE RESTRICT
);
```

### UNIQUE

A `UNIQUE` constraint guarantees that no two rows share the same value in the column. A table can have many unique constraints, unlike the single primary key. One quirk deserves attention: in most databases, a unique column still accepts multiple `NULL` values.

### CHECK

A `CHECK` constraint enforces a condition on every row, such as a range or a list of allowed values. Checks suit rules that are simple, stable, and universal — a quantity cannot be negative, and a status must be one of a known set. Rules that change often or need complex logic belong in application code instead, because changing a constraint means altering the table.

## A Complete Worked Example

The following schema uses most of the constraints together:

```sql
CREATE TABLE customers (
    customer_id INT PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    full_name   VARCHAR(200) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_status CHECK (status IN ('active', 'suspended', 'closed'))
);

CREATE TABLE orders (
    order_id    INT PRIMARY KEY,
    customer_id INT NOT NULL,
    order_total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    order_date  DATE NOT NULL,
    CONSTRAINT fk_orders_customer
        FOREIGN KEY (customer_id) REFERENCES customers (customer_id),
    CONSTRAINT chk_order_total CHECK (order_total >= 0)
);
```

Naming constraints explicitly, as in `chk_order_total` and `fk_orders_customer`, is valuable because the error message names the constraint, and a clear name identifies the failed rule. Unnamed constraints receive a system-generated name such as `orders_chk_1`, which is not informative in a production error log.

## Adding and Removing Constraints Later

Add or remove constraints after a table exists, when a rule changes:

```sql
-- Add a constraint to an existing table
ALTER TABLE orders ADD CONSTRAINT chk_order_total CHECK (order_total >= 0);

-- Remove a constraint by name
ALTER TABLE orders DROP CONSTRAINT chk_order_total;

-- Add a column with a default value
ALTER TABLE customers ADD COLUMN loyalty_points INT NOT NULL DEFAULT 0;
```

Adding a constraint to a table that already holds data validates the existing rows first. If any row violates the new rule, the `ALTER TABLE` fails and nothing changes. For a large table, use a maintenance window or backfill the data first.

## Constraints in Data Engineering

In transactional systems, constraints are enforced on every write. In analytical systems, the picture is mixed: cloud data warehouses and lakehouse engines often treat constraints as informational. Databricks, for example, lets you declare primary and foreign keys, but it does not enforce them on write — it uses them to optimise queries and to document the intended relationships. The data engineering pipeline must therefore enforce the rules itself, usually with data quality checks at load time, such as a Great Expectations suite or a dbt test that asserts uniqueness, non-null values, and referential integrity.

Whether the database or the pipeline enforces the rule, the rule should be written down somewhere the data passes through, not left as an assumption. Constraints in the source system, plus tests in the pipeline, are the two layers that keep a warehouse trustworthy.

## Common Mistakes

The most common mistake is relying on application code alone and skipping database constraints, which leaves the data unprotected once a second writer appears. The second is the opposite: over-constraining a table with checks that encode business rules that change every quarter, which turns each rule change into a schema migration. The third is forgetting that foreign keys cost write performance, because every insert checks the parent table and every delete checks the children. On very high-throughput staging tables, it is common to load first and validate afterwards. A subtle case is a `UNIQUE` constraint on a nullable column, which does not prevent duplicate `NULL`s in most databases.

## Related Reading

- [What are Database Keys?](/blog/database-table-keys/) — What database keys are and the main types — primary key, foreign key, natural/business key, and surrogate key — with SQL examples for defining…
- [What are Database Indexes?](/blog/database-indexes/) — What a database index is in SQL, how indexes are stored, how to create indexes in MySQL with a worked example, and the types of indexes — unique,…
- [Apache Sqoop Tutorial](/blog/apache-sqoop-tutorial/) — A hands-on Apache Sqoop tutorial: connect to MySQL, list databases and tables, import to HDFS, control parallelism, and handle tables with no…
- [SQL INSERT INTO STATEMENT](/blog/sql-insert-into/) — How to use the SQL INSERT INTO statement to insert one or more records into a table — with column names, without column names, and from an…
- [Important Data Warehouse Interview Questions](/blog/data-warehouse-interview/) — Important data warehouse interview questions and answers covering what a data warehouse is, its three-tier architecture, metadata, schemas, tables…

## Key Takeaways

- Constraints enforce rules in the database itself, so they protect data no matter which program writes it.
- `NOT NULL`, `DEFAULT`, `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, and `CHECK` each enforce a different kind of rule.
- A foreign key enforces referential integrity; an index is not a constraint and enforces nothing.
- Name constraints explicitly so that violation errors are readable.
- In warehouses and lakehouses, constraints are often informational — enforce the same rules with pipeline tests.
- Keep stable, universal rules in constraints; keep fast-changing business logic in application code.

## Resources

- PostgreSQL Documentation — Constraints — https://www.postgresql.org/docs/current/ddl-constraints.html
- MySQL Reference Manual — Constraint Syntax — https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html
- Microsoft Learn — Table Constraints — https://learn.microsoft.com/en-us/sql/relational-databases/tables/table-constraints
- Databricks Documentation — Constraints — https://docs.databricks.com/en/sql/language-manual/sql-ref-syntax-ddl-constraints.html

---

*Originally published on nitendratech.com on 2019-08-10, updated 2024-02-19.*
