---
title: "SQL CREATE Table Statement"
description: "CREATE TABLE statement is used to create a new table in a database. This statement is applicable in many databases like Oracle, Microsoft SQL Server, and MySQL. There are two ways of creating a table using SQL."
pubDate: 2022-11-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-create-table-statement.jpg"
imageAlt: "SQL CREATE Table Statement"
---

`CREATE TABLE` statement is used to create a new table in a database. This statement is applicable in many databases like Oracle, Microsoft SQL Server, and MySQL. A table is the unit of storage in a relational database: it holds rows of data, and every row follows the same column definitions.

There are two ways of creating a table using SQL.

- Creation of New Table
- Creation of Table from existing Table

## Syntax of Creating a New Table

Let's look at the syntax of creating a new table.

```sql
CREATE TABLE TABLE_NAME (
    col1 datatype,
    col2 datatype,
    col3 datatype,
    col4 datatype
   ....
);
```

Here, col1, col2, and col3 are the column names in the table. Datatype parameters are the types of data the table column can hold. Some examples of a datatype are varchar, integer, and date. The datatype is a contract: it tells the database what values a column accepts, and the database rejects anything that does not fit.

Examples used in this tutorial are based on this SQL [file](https://github.com/nitendragautam/blog_tutorials/blob/master/database/oracle_Sample_data.sql) that you can find on my GitHub page.

## SQL CREATE TABLE Example

Let's look at the flow example where we create a table called `CUSTOMERS_DATA_EXAMPLE` using the SQL statement below.

```sql
CREATE TABLE "OT"."CUSTOMERS_DATA_EXAMPLE" 
   ("CUSTOMER_ID" NUMBER  NOT NULL , 
	"NAME" VARCHAR2(255) NOT NULL , 
	"ADDRESS" VARCHAR2(255), 
	"WEBSITE" VARCHAR2(255), 
	"CREDIT_LIMIT" NUMBER(8,2), 
	 PRIMARY KEY ("CUSTOMER_ID"))
;
```

The `CUSTOMER_ID` and `CREDIT_LIMIT` columns are of type NUMBER and hold numeric values. `CREDIT_LIMIT` is declared as `NUMBER(8,2)`, which means eight digits in total with two digits after the decimal point.

Other columns such as `NAME`, `ADDRESS` and `WEBSITE` are of type varchar and hold characters. The maximum length for these fields is 255 characters.

Two constraints appear in this example, and both matter. `NOT NULL` forbids a column from holding a missing value, so every customer row must have an ID and a name. `PRIMARY KEY` declares that `CUSTOMER_ID` uniquely identifies each row, and the database enforces that uniqueness on every insert and update.

Once we create a table, it looks like the one below.

![](/images/image-1.png)

## Choosing Data Types

Choosing the right data type is a design decision, not a detail. A column declared too narrow truncates data or rejects valid rows. A column declared too wide wastes storage and slows scans. A few rules cover most cases: use an integer type for counts and IDs, a decimal type for money, a date or timestamp type for points in time, and a variable-length character type for names and free text. Never store dates as strings, because the database cannot validate them, sort them correctly, or apply date arithmetic to them.

| Data Type | Use It For | Example |
| --- | --- | --- |
| `VARCHAR(n)` | Names and free text up to n characters | `NAME VARCHAR2(255)` |
| `INTEGER` | Counts and IDs | `CUSTOMER_ID NUMBER` |
| `DECIMAL(p,s)` | Money and exact values | `CREDIT_LIMIT NUMBER(8,2)` |
| `DATE` | Calendar dates | `ORDER_DATE DATE` |
| `TIMESTAMP` | Dates with time of day | `CREATED_AT TIMESTAMP` |
| `BOOLEAN` | True or false flags | `IS_ACTIVE BOOLEAN` |

The type names vary by engine: Oracle uses `NUMBER` and `VARCHAR2`, MySQL uses `INT` and `VARCHAR`, and SQL Server uses `INT` and `VARCHAR` with different length rules. The idea is the same everywhere: the type declares what the column holds, and the database enforces it.

## Create a Table from Another Table

`CREATE TABLE` statement can also be used to copy an existing table and create a new one out of it. When we create a new table based on an existing table, it will get the same column definitions and existing values from an old table. There is also an option of selecting all columns or certain columns while using this statement.

## SQL CREATE TABLE from Existing Table Syntax

```sql
CREATE TABLE new_table_name AS
    SELECT col1, col2, col3, col4, ...
    FROM existing_table_name
    WHERE ....;
```

This form is called CREATE TABLE AS SELECT, or CTAS. It is the standard way to snapshot a table, build a staging copy, or materialize the result of a query.

## SQL CREATE TABLE from Existing Table Example

Let's take an example where we would be creating a new table called `OT.CUSTOMERS_DATA_NEW_TABLE` from an existing table.

```sql
CREATE TABLE OT.CUSTOMERS_DATA_NEW_TABLE AS 
SELECT CUS_ID, NAME, ADDRESS,WEBSITE,CRDT_LMT 
	FROM OT.CUSTOMERS_DATA;
```

![](/images/image-2.png)

## CTAS Caveats and Failure Modes

CTAS copies data and column definitions, but it does not copy everything. In most engines, the new table has no primary key, no indexes, and no constraints from the source table. A CTAS copy of a table with a primary key is an unprotected copy: duplicate rows can appear, and nothing enforces uniqueness until you add the constraint yourself. Always add the primary key and the indexes the new table needs after the copy completes.

A second failure mode is schema drift. A CTAS statement selects specific columns, so a column added to the source table later never appears in the copy. A pipeline that depends on the copy silently misses the new column. Prefer explicit column lists in the CTAS query, and add a data quality check that compares the source and target column counts after each load.

A third consideration is the `IF NOT EXISTS` clause, which most engines support. A pipeline that reruns a CREATE TABLE statement without it fails on the second run because the table already exists. Adding `IF NOT EXISTS` makes the step idempotent, so the pipeline can rerun safely after a failure.

## Related Reading

- [SQL INSERT INTO STATEMENT](/blog/sql-insert-into/) — How to use the SQL INSERT INTO statement to insert one or more records into a table — with column names, without column names, and from an…
- [SQL DISTINCT Statement](/blog/sql-distinct/) — How to use the SQL DISTINCT statement to return unique values from a table — syntax, single and multiple column examples, and DISTINCT with…
- [What is Entity and Table Relationship in Database?](/blog/entity-table-relationship/) — What an entity is in a relational database and the four types of table relationships — one-to-one, one-to-many, many-to-many, and self-referencing…
- [SQL LIKE Operator](/blog/sql-like/) — How the SQL LIKE operator works in the WHERE clause: pattern matching with the percent (%) and underscore (_) wildcards, the ESCAPE clause, case…
- [What is SQL Alias?](/blog/sql-alias/) — SQL aliases give a temporary name to a column or a table in a query — what they are, how they work, and the syntax for creating column and table…
- [SQL IN Operator](/blog/sql-in-operator/) — How the SQL IN operator works — its syntax, examples with text and numeric values, using it with a subquery, and the NOT IN operator for negative…

## Key Takeaways

- `CREATE TABLE` defines a new table with named columns, data types, and constraints.
- Choose data types deliberately: integers for counts, decimals for money, date types for time.
- `NOT NULL` and `PRIMARY KEY` are constraints the database enforces on every write.
- CTAS copies data and column definitions but not primary keys, indexes, or constraints.
- Add `IF NOT EXISTS` to make table creation idempotent in a pipeline.

## Resources

- Oracle CREATE TABLE Documentation — https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-TABLE.html
- MySQL CREATE TABLE Documentation — https://dev.mysql.com/doc/refman/8.0/en/create-table.html
- Microsoft SQL Server CREATE TABLE Documentation — https://learn.microsoft.com/en-us/sql/t-sql/statements/create-table-transact-sql
- PostgreSQL CREATE TABLE Documentation — https://www.postgresql.org/docs/current/sql-createtable.html

---

*Originally published on nitendratech.com on 2022-11-10, updated 2024-01-23.*
