---
title: "Stored Procedure in Database"
description: "What a stored procedure is, how to create and call one from SQL and Java JDBC, its advantages and trade-offs, and how recursive procedures work."
pubDate: 2020-08-09
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/stored-procedure-database.jpg"
imageAlt: "Stored Procedure in Database"
---

A stored procedure is a named group of [SQL (Structured Query Language)](/blog/learn-sql/) statements and procedural logic that is stored inside the [relational database management system (RDBMS)](/blog/relational-database/) and executed as a single unit. The database stores the procedure definition in its data dictionary alongside tables, views, and indexes. Applications call the procedure by name, pass parameters, and receive results or status values in return. Operations such as hire, fire, promote, and lookup on an employee database are classic candidates: each operation touches several tables, must succeed or fail as a whole, and must apply the same rules no matter which application invokes it.

Many commercial applications expose stored procedures as an application programming interface for simplicity and security. The procedure presents a controlled entry point, and the underlying table structure stays hidden behind it. Stored procedures are not part of the relational model itself. The relational model defines tables, keys, and operations on sets of rows. Procedures are a product capability layered on top, and every major database implements them with its own procedural language: PL/SQL in Oracle Database, Transact-SQL in Microsoft SQL Server, PL/pgSQL in PostgreSQL, and the SQL procedural language in MySQL.

## How a Stored Procedure Works

A procedure definition contains a name, a parameter list, and a body. Parameters carry values into the procedure, out of the procedure, or both, depending on the product and the declared mode. The body combines SQL statements with procedural constructs such as conditional branches, loops, variable assignments, and exception handlers. When a caller invokes the procedure, the database executes the body inside the database server process, close to the data, rather than shipping rows across the network for the application to process.

Execution plans matter to performance. The database parses the SQL statements in the body and can cache the resulting plans, so repeated calls avoid repeated parsing overhead. The exact compilation and caching behavior differs by product. SQL Server compiles a procedure on first execution and caches the plan for reuse. PostgreSQL plans the SQL statements in a PL/pgSQL function and caches those plans within the session. In both cases, the benefit is real but bounded: a cached plan built for one set of parameter values can perform poorly for a very different set, a problem known as parameter sniffing in SQL Server.

Transactions give procedures their operational strength. A procedure can open a transaction, perform several changes, verify the results, and commit only when every step succeeds. If any step fails, the procedure rolls the transaction back and raises an error to the caller. The caller receives one clear outcome instead of a partial sequence of changes that the application must then repair.

## Creating a Stored Procedure

Exact syntax differs across databases. The general shape declares the procedure name, its parameters with data types, and the body between begin and end markers.

```sql
CREATE PROCEDURE <owner>.<procedure name>
    <parameter> <datatype>
AS
    <body>
```

A concrete example in Transact-SQL for SQL Server returns the employees in one department. The parameter keeps the department filter inside the procedure, and the caller supplies only the value.

```sql
CREATE PROCEDURE dbo.GetEmployeesByDepartment
    @DepartmentId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT employee_id, full_name, salary, hire_date
    FROM dbo.employees
    WHERE department_id = @DepartmentId
    ORDER BY full_name;
END;
```

The caller executes the procedure by name and supplies the parameter value.

```sql
EXEC dbo.GetEmployeesByDepartment @DepartmentId = 10;
```

The same logic in PostgreSQL uses a function, because PostgreSQL procedures historically could not return result sets in the same way, and functions remain the common vehicle for query logic. Modern PostgreSQL also supports procedures with CALL, primarily for work that manages its own transactions. Knowing which construct a platform expects prevents confusion when a team moves logic between products.

```sql
CREATE OR REPLACE FUNCTION get_employees_by_department(p_department_id INTEGER)
RETURNS TABLE (employee_id INTEGER, full_name VARCHAR, salary NUMERIC)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT e.employee_id, e.full_name, e.salary
    FROM employees e
    WHERE e.department_id = p_department_id
    ORDER BY e.full_name;
END;
$$;
```

## Calling a Stored Procedure Through Java

Java applications call stored procedures through the CallableStatement interface in the [JDBC (Java Database Connectivity)](/blog/learn-jdbc/) API. The call syntax uses escape braces, placeholders mark parameter positions, and the application binds values before execution. Binding values through placeholders, rather than concatenating them into a string, is what keeps the call safe from SQL injection.

```java
String call = "{call dbo.GetEmployeesByDepartment(?)}";
try (CallableStatement cs = connection.prepareCall(call)) {
    cs.setInt(1, 10);
    try (ResultSet rs = cs.executeQuery()) {
        while (rs.next()) {
            int id = rs.getInt("employee_id");
            String name = rs.getString("full_name");
            // Process one row of the result.
        }
    }
}
```

Procedures with output parameters require one additional step. The application registers each output parameter with its SQL type before execution and reads the value after execution completes. Error handling belongs around the whole call: a SQLException from the procedure usually represents a deliberate business-rule rejection or a database failure, and the application should log the error code and message rather than retry blindly.

## Advantages of Using Stored Procedures

Stored procedures offer several concrete advantages when they fit the workload.

- Reduced network traffic and latency, because one call replaces many round trips between the application and the database.
- Reused execution plans cached in database memory, which reduces parsing overhead on repeated calls.
- Encapsulated logic, so business rules live in one place instead of being duplicated across every application that touches the data.
- Execution inside the database process, close to the data, which supports set-based operations and high throughput for data-heavy work.
- Controlled access to data, because end users and applications can receive permission to execute a procedure without receiving direct read or write permission on the underlying tables.
- Protection against SQL injection, because parameters bind as values rather than as executable text, and execute-only grants remove direct table access from the caller.

The security model deserves emphasis. A database administrator grants execute rights on the procedure, and the caller holds no permissions on the base tables at all. The procedure runs with the rights defined for it, validates its inputs, and performs only the operations its author intended. This pattern gives auditors a small, reviewable surface instead of broad table grants spread across application accounts.

## Trade-Offs and When Not to Use Them

Procedures also carry real costs, and senior engineers weigh them honestly. Business logic split between application code and database code is harder to test, because procedure tests require a database instance and disciplined test data. Version control and deployment pipelines for database code lag behind application tooling in many organizations, so procedure changes can drift between environments. Procedural row-by-row logic inside a procedure often performs far worse than a single set-based statement, because it defeats the optimizer and multiplies I/O. Heavy procedure logic also ties the application to one database product, which raises the cost of any future migration.

The practical dividing line is consistent. Procedures suit data-centric operations that must be atomic, must apply identical rules for every caller, and benefit from running next to the data: posting a transaction, closing a billing period, purging expired partitions. Procedures suit general application logic poorly, especially logic that changes frequently, needs rich unit testing, or orchestrates external services. Modern data engineering adds one more consideration: transformation logic in a warehouse or lakehouse usually belongs in versioned SQL models that a pipeline tool can test and schedule, not in procedures hidden inside a database.

## Recursive Stored Procedures

A recursive stored procedure calls itself until a boundary condition stops the recursion. Each call processes one level of a hierarchy, such as an employee and the employees who report to that employee, and then invokes itself for the next level. Recursion fits naturally hierarchical data: organization charts, bill-of-materials structures, and category trees.

```sql
CREATE PROCEDURE dbo.GetReportingChain
    @EmployeeId INT,
    @Depth INT = 0
AS
BEGIN
    SET NOCOUNT ON;

    IF @Depth > 20
        RETURN;

    SELECT employee_id, full_name, manager_id, @Depth AS depth
    FROM dbo.employees
    WHERE employee_id = @EmployeeId;

    DECLARE @ManagerId INT;
    SELECT @ManagerId = manager_id
    FROM dbo.employees
    WHERE employee_id = @EmployeeId;

    IF @ManagerId IS NOT NULL
        EXEC dbo.GetReportingChain @EmployeeId = @ManagerId,
                                   @Depth = @Depth + 1;
END;
```

Improper recursion causes slowness or an infinite loop that consumes server resources until the database stops it. Every recursive procedure needs an explicit termination condition, a depth guard, and protection against cycles in the data. In most modern products, a recursive common table expression expresses the same hierarchy traversal declaratively, runs as one set-based statement, and is easier to read and optimize. Engineers should prefer the recursive query where it fits and reserve recursive procedures for cases that need procedural work at each level.

## Related Reading

- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [What are Database Indexes?](/blog/database-indexes/) — What a database index is in SQL, how indexes are stored, how to create indexes in MySQL with a worked example, and the types of indexes — unique,…
- [What is a Distributed Database?](/blog/what-is-a-distributed-database/) — What a distributed database is, how fragmentation and replication work, CAP trade-offs, homogeneous vs heterogeneous types, the DDBMS, real-world…

## Key Takeaways

- A stored procedure is named SQL and procedural logic stored in the database and executed as one unit, close to the data.
- Parameters, cached execution plans, and transaction control make procedures effective for atomic, data-centric operations.
- Execute-only grants let callers use a procedure without direct table permissions, which strengthens security and auditability.
- Java calls procedures through JDBC CallableStatement with bound parameters, never with concatenated SQL text.
- Procedures cost testability, portability, and deployment simplicity, so fast-changing application logic usually belongs in application code.
- Recursive procedures need a termination condition and a depth guard, and a recursive common table expression often serves hierarchy queries better.

## Resources

- Microsoft Learn, CREATE PROCEDURE (Transact-SQL) — https://learn.microsoft.com/en-us/sql/t-sql/statements/create-procedure-transact-sql
- PostgreSQL Documentation, CREATE PROCEDURE — https://www.postgresql.org/docs/current/sql-createprocedure.html
- Oracle Database PL/SQL Language Reference — https://docs.oracle.com/en/database/oracle/oracle-database/23/lnpls/
- MySQL Reference Manual, Stored Routines — https://dev.mysql.com/doc/refman/8.4/en/stored-routines.html
- Oracle Java Documentation, JDBC CallableStatement — https://docs.oracle.com/javase/8/docs/api/java/sql/CallableStatement.html
