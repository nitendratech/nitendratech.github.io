---
title: "SQL INSERT INTO STATEMENT"
description: "How to use the SQL INSERT INTO statement to insert one or more records into a table — with column names, without column names, and from an existing table."
pubDate: 2023-08-04
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-insert-into.jpg"
imageAlt: "SQL INSERT INTO STATEMENT"
---

In a relational database management system, or RDBMS, the INSERT INTO statement adds one or more new rows to a table. It is the write path behind application sign-ups, order placement, event capture, and most extract, transform, and load pipelines that load curated tables. The syntax is short, but the behavior around column lists, defaults, constraints, and transactions determines whether your data lands correctly.

When the database inserts a row, it validates the values against the table definition. It checks data types, primary key uniqueness, foreign key references, NOT NULL rules, and check constraints. If any check fails, the statement fails and the database inserts none of the rows from that statement. That all-or-nothing behavior protects consistency, and it also means one bad row can reject a large batch.

## Insert Rows With a Column List

The explicit form names the target columns and supplies matching values in the same order. The number of columns and the number of values must match, and the database pairs them by position.

```sql
INSERT INTO table_name (col1, col2, col3)
VALUES (col1_value, col2_value, col3_value);
```

Prefer this form in application code and pipelines. The column list documents intent, and it keeps the statement correct when someone adds a new column to the table later. Columns you omit receive their default value, a generated value, or NULL, which represents a missing value, depending on the table definition. If an omitted column is NOT NULL and has no default, the insert fails, which is the database protecting a required field.

Using a sample customers table, an explicit insert looks like this.

```sql
INSERT INTO customers_data (cus_id, name, address, website, credit_limit)
VALUES (112, 'State Country', '700 Hidden Ridge, Irving, TX', 'http://www.StateCountry.com', 800);
```

## Insert Rows Without a Column List

You may omit the column list only when you supply a value for every column in the table, in the exact order the table defines them.

```sql
INSERT INTO table_name
VALUES (col1_value, col2_value, col3_value);
```

This form is fragile. Adding a column, reordering columns during a migration, or copying a statement between environments breaks it or, worse, writes values into the wrong columns when types happen to match. It also does not trigger defaults for missing values, because you cannot leave values out: every column needs an entry, even if that entry is NULL or the DEFAULT keyword where the database supports it. Reserve the short form for quick manual tests, and write the column list everywhere else.

## Insert Multiple Rows in One Statement

Most modern databases accept several value groups in one INSERT statement. One statement with many rows costs far less than many single-row statements because the database parses, plans, and logs the work once.

```sql
INSERT INTO customers_data (cus_id, name, address, website, credit_limit)
VALUES
  (114, 'Example Retail', '100 Main Street', 'https://example.com', 1200),
  (115, 'Example Logistics', '200 Depot Road', 'https://example.org', 2500),
  (116, 'Example Foods', '300 Market Avenue', 'https://example.net', 900);
```

Remember the failure mode: the statement succeeds or fails as a unit. If row 500 violates a primary key, the database rolls back the statement and inserts nothing. Pipelines that load imperfect source data therefore validate and deduplicate before the insert, or load into a staging table first and merge clean rows into the target.

## Insert Rows From an Existing Table

The INSERT INTO ... SELECT form copies rows from a query result into a target table. Data engineers use it constantly to build curated tables, snapshots, and filtered extracts without moving data through an application.

```sql
INSERT INTO table_name (col1, col2, col3)
SELECT expression1, expression2, expression3
FROM source_table
WHERE conditions;
```

The select list must match the target column list in count and compatible types. The expressions can transform data on the way in: cast types, trim strings, compute derived values, or substitute defaults for missing values.

For example, suppose you create a new table with the same structure as the customers table and load only customers whose credit limit exceeds 300.

```sql
CREATE TABLE customers_data_new (
  cus_id NUMBER NOT NULL,
  name VARCHAR2(255) NOT NULL,
  address VARCHAR2(255),
  website VARCHAR2(255),
  credit_limit NUMBER(8, 2),
  PRIMARY KEY (cus_id)
);

INSERT INTO customers_data_new (cus_id, name, address, website, credit_limit)
SELECT cus_id, name, address, website, credit_limit
FROM customers_data
WHERE credit_limit > 300;
```

The database reports how many rows it inserted. Verify that count against an independent count of the source rows that satisfy the filter before you trust the load.

| Check | Query idea | Expected result |
| --- | --- | --- |
| Source rows matching the filter | Count source rows where credit limit exceeds 300 | Equals the inserted row count |
| Target rows after the load | Count rows in the new table | Equals the inserted count on a fresh table |
| Duplicate keys | Group target rows by primary key | No key appears twice |

## Defaults, Generated Values, and NULL

Three mechanisms fill columns you do not supply. A default value comes from the table definition, such as a status of ACTIVE or the current timestamp for a creation time. A generated or identity column produces values automatically, which is how surrogate primary keys usually work. Anything else becomes NULL if the column allows it.

Distinguish omitting a column from inserting NULL explicitly. Omitting the column lets the default apply. Inserting NULL stores a missing value and bypasses the default in most databases. Pipelines that pass through source nulls without thinking often defeat carefully chosen defaults this way.

## Constraints, Transactions, and Duplicate Handling

An insert participates in the surrounding transaction, a unit of work that commits or rolls back together. Application code should insert related rows, such as an order and its line items, in one transaction so partial writes never become visible. In autocommit mode each statement commits on its own, which suits simple scripts and surprises developers who expected grouping.

Duplicate handling varies by database, so check your dialect before you rely on it. PostgreSQL and SQLite support ON CONFLICT clauses that skip or update conflicting rows. MySQL offers INSERT IGNORE and ON DUPLICATE KEY UPDATE. Oracle and SQL Server typically use MERGE for insert-or-update logic. These upsert patterns make pipeline reruns idempotent, meaning a repeated load produces the same final state instead of duplicate rows or failures.

Some databases also return generated keys from an insert. PostgreSQL supports a RETURNING clause, and SQL Server supports an OUTPUT clause. Use those features instead of running a follow-up query that races with other writers.

## Performance Considerations for Bulk Loads

Row-by-row inserts suit transactional applications. Bulk loading needs a different approach. Batch value groups, INSERT INTO ... SELECT, and database-native bulk loaders move data far faster because they reduce per-statement overhead. Indexes slow inserts because the database maintains every index on each new row, so large initial loads sometimes build indexes after the data lands. Triggers, which run procedural code on each row change, add similar cost and deserve scrutiny on hot tables.

For warehouse pipelines, load into a staging table, validate row counts and key uniqueness there, then insert into the target in one set-based statement. That pattern isolates bad source data, keeps the target consistent, and makes reruns predictable.

## Common Pitfalls

The recurring mistakes are consistent across teams. Developers omit the column list and break when the schema evolves. They insert explicit NULL values and silently bypass defaults. They assume a failed multi-row statement inserted the good rows, when it inserted none. They rerun a load without duplicate protection and double the data. Finally, they build insert statements by concatenating user input into SQL strings, which opens the door to SQL injection; parameterized statements, where values travel separately from the SQL text, prevent that class of attack and let the database reuse execution plans.

## Related Reading

- [SQL CREATE Table Statement](/blog/sql-create-table-statement/) — CREATE TABLE statement is used to create a new table in a database.
- [SQL DISTINCT Statement](/blog/sql-distinct/) — How to use the SQL DISTINCT statement to return unique values from a table — syntax, single and multiple column examples, and DISTINCT with…
- [What is SQL Alias?](/blog/sql-alias/) — SQL aliases give a temporary name to a column or a table in a query — what they are, how they work, and the syntax for creating column and table…
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…
- [What are Database Constraints?](/blog/database-constraints/) — What database constraints are and the common types — NOT NULL, DEFAULT, PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, and INDEX — and how they enforce…
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…

## Key Takeaways

- INSERT INTO adds rows and validates types and constraints, failing the whole statement when any row violates a rule.
- Always name the target columns; the form without a column list requires a value for every column and breaks as schemas evolve.
- Omitting a column applies its default, while inserting NULL explicitly stores a missing value.
- INSERT INTO ... SELECT copies and transforms rows in one set-based operation, ideal for curated tables and snapshots.
- Batch inserts, staging tables, and dialect-specific upsert clauses keep bulk loads fast, safe, and rerunnable.

## Resources

- PostgreSQL INSERT documentation — https://www.postgresql.org/docs/current/sql-insert.html
- MySQL INSERT statement — https://dev.mysql.com/doc/refman/en/insert.html
- SQLite INSERT syntax — https://www.sqlite.org/lang_insert.html
- Microsoft SQL Server INSERT (Transact-SQL) — https://learn.microsoft.com/en-us/sql/t-sql/statements/insert-transact-sql
