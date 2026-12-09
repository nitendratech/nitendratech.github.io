---
title: "What is Entity and Table Relationship in Database?"
description: "What an entity is in a relational database and the four types of table relationships — one-to-one, one-to-many, many-to-many, and self-referencing — plus junction tables."
pubDate: 2019-08-26
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-modeling", "data-storage"]
image: "/images/featured/entity-table-relationship.jpg"
imageAlt: "What is Entity and Table Relationship in Database?"
---

When we design tables in a [relational database](/blog/relational-database/), each table holds information about one kind of thing. That thing is an entity: a real-world object, tangible or intangible, that can be identified distinctly from other objects of the same kind. A student, a professor, a department, and a course are entities in an educational institute. An order, a payment, and a shipment are entities in a commerce system.

## Entities, Attributes, and Keys

An entity type is the category, such as Student. An entity instance is one occurrence, such as a specific student. In a relational database, the entity type maps to a table, each instance maps to a row, and the properties of the entity map to columns. Those properties are called attributes: a student has a name, an enrollment date, and an email address.

Every entity needs an identifier that distinguishes one instance from another. In table design, that identifier is the primary key, a column or set of columns whose values are unique for every row and never null. A student ID is a natural primary key candidate. In practice, many systems add a surrogate key, a generated value with no business meaning, because business identifiers change, get reused, or turn out not to be unique after all. The business identifier is then protected with a unique constraint instead.

Relationships are implemented with foreign keys. A foreign key is a column in one table whose values must match primary key values in another table. The database enforces that rule, so a row cannot reference a parent that does not exist. This enforcement, called referential integrity, is one of the strongest reasons to model relationships explicitly instead of storing loose identifier values and hoping applications behave.

## Types of Relationships in Database Tables

Four relationship patterns cover nearly every schema. They differ in cardinality, which describes how many rows on each side can participate, and in optionality, which describes whether participation is mandatory or optional.

- **One-to-one:** one row in the first table relates to at most one row in the second.
- **One-to-many:** one row in the first table relates to many rows in the second.
- **Many-to-many:** many rows on each side relate to many rows on the other.
- **Self-referencing:** rows in a table relate to other rows in the same table.

Many-to-one is the same relationship as one-to-many viewed from the other side. If one department has many employees, then many employees belong to one department. Modelers name the relationship from whichever side makes the business rule clearer.

### One-to-One Relationships

In a one-to-one relationship, each row in Table A links to at most one row in Table B, and each row in Table B links back to at most one row in Table A. The row counts are similar, though they need not be exactly equal, because participation on one side may be optional.

A common example is a user account and a user profile. Every account has at most one profile, and every profile belongs to exactly one account. Splitting them keeps authentication data separate from display data and lets each table carry its own access rules. Another example is an employee and a company laptop assignment record when policy allows only one active laptop per employee.

### One-to-Many Relationships

One-to-many is the most common relationship in database design. One department has many employees. One customer places many orders. One order has many order lines. The row on the one side is the parent, and the rows on the many side are the children.

Implementation places the foreign key on the many side. Each employee row carries a department identifier referencing the department table. The department row stores nothing about its employees, because a single column cannot hold a list of them in a normalized design. This arrangement stores each fact once. The department name lives in one row, so renaming a department updates one row instead of every employee record. That avoidance of repeated data is the practical payoff of normalization.

### Many-to-Many Relationships

In a many-to-many relationship, rows on both sides relate to many rows on the other side. A student enrolls in many courses, and a course contains many students. An order contains many products, and a product appears in many orders.

A relational table cannot store this directly. Putting a list of course identifiers inside the student row breaks first normal form, prevents foreign key enforcement, and makes queries such as "which students take this course" slow and awkward. The standard solution introduces a third table, described next, that converts one many-to-many relationship into two one-to-many relationships.

### Junction Tables

A junction table, also called a bridge, link, or associative table, stores the pairings between two entities. Each row represents one pairing: this student enrolled in that course. The table carries two foreign keys, one to each entity table, and together they usually form the composite primary key. That key prevents duplicate pairings, so the same student cannot be enrolled in the same course twice.

```sql
CREATE TABLE student (
    student_id   BIGINT PRIMARY KEY,
    full_name    TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE
);

CREATE TABLE course (
    course_id    BIGINT PRIMARY KEY,
    title        TEXT NOT NULL
);

CREATE TABLE enrollment (
    student_id   BIGINT NOT NULL REFERENCES student (student_id),
    course_id    BIGINT NOT NULL REFERENCES course (course_id),
    enrolled_on  DATE NOT NULL,
    grade        TEXT,
    PRIMARY KEY (student_id, course_id)
);
```

Junction tables often carry attributes of the relationship itself. Enrollment date and grade belong neither to the student alone nor to the course alone. They describe the pairing, so they belong in the junction table. When a junction table accumulates enough attributes and its own lifecycle, modelers often promote it to a full entity with its own surrogate key. An order line that gets shipped, returned, and refunded independently has outgrown a pure junction role.

### Self-Referencing Relationships

A self-referencing relationship connects a table to itself. The classic example is an employee table with a manager column that references the employee primary key in the same table. Each employee has at most one manager, and a manager has many reports, so the relationship is one-to-many within a single table. Category hierarchies, account hierarchies, and bill-of-materials structures use the same pattern.

```sql
CREATE TABLE employee (
    employee_id  BIGINT PRIMARY KEY,
    full_name    TEXT NOT NULL,
    manager_id   BIGINT REFERENCES employee (employee_id)
);
```

## Referential Actions and Data Integrity

Declaring a foreign key raises a question: what happens when a parent row is deleted or its key changes? Databases offer referential actions for this case. Restrict or no action blocks the deletion while children exist. Cascade deletes the children with the parent. Set null clears the foreign key in child rows, which requires the column to allow nulls.

## Relationships in Data Engineering Practice

Dimensional modeling in a warehouse is relationship design at scale. A fact table holds measurements and foreign keys to dimension tables for customer, product, and date. Each dimension relates one-to-many to the fact table, because one customer appears in many sales. Slowly changing dimensions add a twist: the same customer entity appears as multiple dimension rows over time, each with its own surrogate key, so facts point to the version that was current when the event occurred.

## Common Pitfalls

- Storing lists of identifiers in a single column instead of modeling a junction table.
- Using a mutable business value, such as an email address, as the primary key referenced by other tables.
- Forgetting the unique constraint that turns a foreign key into a true one-to-one relationship.
- Allowing null foreign keys by default when the business rule requires a parent.
- Applying cascade deletes to shared reference data.
- Ignoring cycles in self-referencing hierarchies until a recursive query fails in production.
- Assuming relationships enforce themselves in platforms without foreign key support.

## Related Reading

- [SQL CREATE Table Statement](/blog/sql-create-table-statement/) — CREATE TABLE statement is used to create a new table in a database.
- [Types of Table in Apache Hive](/blog/apache-hive-tables/) — The two types of tables in Apache Hive — managed (internal) tables and external tables — how each one treats the data and schema when the table is…
- [Data Profiling: Foundation for Reliable Data Engineering and Analytics](/blog/learn-data-profiling/) — What data profiling is, why it matters for data engineering, its three types — structure, content, and relationship discovery — the tools and…
- [What are Database Keys?](/blog/database-table-keys/) — What database keys are and the main types — primary key, foreign key, natural/business key, and surrogate key — with SQL examples for defining…
- [Apache HBase Data Model](/blog/apache-hbase-data-model/) — The Apache HBase data model explained — tables, rows, row keys, column families, qualifiers, cells, and timestamps, plus row key design guidance.

## Key Takeaways

- An entity is an identifiable real-world object; in a relational database it maps to a table, its instances to rows, and its properties to columns.
- Primary keys identify rows, and foreign keys implement relationships while enforcing referential integrity.
- One-to-one uses a foreign key with a unique constraint, and one-to-many places the foreign key on the many side.
- Many-to-many requires a junction table, which also stores attributes of the pairing itself.
- Self-referencing relationships model hierarchies within one table and need protection against cycles.
- Referential actions decide what happens when parent rows change, and they must match the business meaning of the relationship.
- In warehouses and lakehouses the same relationship logic applies, even when pipelines rather than the database enforce it.

## Resources

- PostgreSQL Documentation, Constraints — https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL Documentation, Recursive Queries — https://www.postgresql.org/docs/current/queries-with.html
- Microsoft Learn, Database Normalization Basics — https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description
