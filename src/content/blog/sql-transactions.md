---
title: "What are SQL Transactions?"
description: "What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, and SET TRANSACTION."
pubDate: 2022-07-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-transactions.jpg"
imageAlt: "What are SQL Transactions?"
---

A transaction is a logical unit of database work that executes atomically: one statement or many, applied together or not at all. SQL transactions satisfy the ACID properties — atomicity, consistency, isolation, durability — and end in either a commit or a rollback.

Transactions are the mechanism that lets a database stay correct when things go wrong. Without them, a multi-step operation — moving money between two accounts, or loading a day's worth of orders — could fail halfway through and leave the data in a state that never should have existed. With them, the database guarantees that either every step of the operation is applied, or none of them is. That guarantee is what this post explains.

## The ACID Properties

Every transaction satisfies four properties, known by the acronym ACID:

- **Atomicity.** All statements in the transaction succeed together, or all of them are undone. There is no halfway state. If the third statement of five fails, the effects of the first two are rolled back as if they never happened.
- **Consistency.** A transaction moves the database from one valid state to another valid state. All rules — constraints, foreign keys, checks — hold when the transaction finishes.
- **Isolation.** Concurrent transactions do not see each other's unfinished work. One transaction's half-written changes are invisible to the others until it commits.
- **Durability.** Once a transaction commits, its changes survive crashes, power loss, and restarts. The database writes the changes to durable storage before reporting success.

Isolation keeps each transaction's unfinished work invisible to the others. When a transaction commits, the database persists its changes durably. It can hold `INSERT`, `DELETE`, or `UPDATE` statements against the underlying [data](/blog/data-explained/). The transaction ends with `COMMIT` or `ROLLBACK`; if any statement in the block errors, the entire transaction rolls back.

## Transaction Controls

Five controls manage transactions:

- **BEGIN TRANSACTION** starts a transaction.
- **COMMIT** saves all changes made in the transaction.
- **ROLLBACK** reverts the changes made in the transaction.
- **SAVEPOINT** marks a point to roll back to without abandoning the transaction.
- **SET TRANSACTION** names a transaction and sets its characteristics, such as the [isolation level](/blog/isolation-level-database/) or whether it is read-only.

The exact syntax varies by database — PostgreSQL and MySQL use `BEGIN` or `START TRANSACTION`, SQL Server uses `BEGIN TRANSACTION`, and Oracle uses neither, starting a transaction implicitly with the first statement. The ideas are the same everywhere; only the keywords differ.

## A Worked Example

Consider a bank transfer: subtract 500 from account A and add 500 to account B. Done as two separate statements, a crash between them would destroy 500. Done inside a transaction, the transfer is all or nothing:

```sql
BEGIN TRANSACTION;

UPDATE accounts SET balance = balance - 500 WHERE account_id = 'A';
UPDATE accounts SET balance = balance + 500 WHERE account_id = 'B';

COMMIT;
```

If the second `UPDATE` fails — say account B does not exist — the transaction rolls back and account A keeps its original balance. To handle that explicitly, wrap the work in error handling. In SQL Server it looks like this:

```sql
BEGIN TRANSACTION;

BEGIN TRY
    UPDATE accounts SET balance = balance - 500 WHERE account_id = 'A';
    UPDATE accounts SET balance = balance + 500 WHERE account_id = 'B';
    COMMIT;
END TRY
BEGIN CATCH
    ROLLBACK;
END CATCH;
```

In PostgreSQL the equivalent pattern is a `DO` block or application-level handling, but the shape is identical: begin, do the work, commit on success, roll back on failure.

## Rolling Back to a Savepoint

Sometimes you want to undo only part of a transaction. A savepoint marks a position inside the transaction that you can roll back to without abandoning the whole thing:

```sql
BEGIN TRANSACTION;

UPDATE inventory SET quantity = quantity - 10 WHERE product_id = 101;
SAVEPOINT before_discount;

UPDATE orders SET discount = 0.2 WHERE order_id = 5001;
-- The discount turns out to be wrong; undo just that step.
ROLLBACK TO SAVEPOINT before_discount;

COMMIT;
```

Here the inventory update is kept, the discount update is discarded, and the transaction still commits cleanly. Savepoints are useful in long batch operations where one step might fail but the earlier steps are still valid.

## Isolation Levels

Isolation is not all-or-nothing — SQL defines four levels, and each database picks a default. From weakest to strongest:

- **Read uncommitted** allows dirty reads: a transaction can see changes another transaction has not committed yet.
- **Read committed** only shows committed data, but the same query run twice in one transaction can return different rows.
- **Repeatable read** guarantees that rows read once will read the same again within the transaction.
- **Serializable** makes concurrent transactions behave as if they ran one after another — the safest level, and the slowest.

Most systems default to read committed. Raising the level reduces anomalies but increases locking and contention, so the choice is a trade-off between correctness and concurrency. You set the level with `SET TRANSACTION ISOLATION LEVEL`, for example `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;` before `BEGIN`.

## Autocommit and Transactions in Practice

Many database clients run in autocommit mode: every statement is its own transaction and commits immediately. That is convenient for ad-hoc queries, but it means a multi-statement operation has no atomicity unless you explicitly begin a transaction. In application code and ETL scripts, always wrap related statements in an explicit transaction — and always commit or roll back. A transaction left open holds locks and blocks other sessions.

For data engineers, transactions matter most at load time. A daily ETL job that deletes yesterday's partition and inserts today's data should do both steps in one transaction: if the insert fails, the delete rolls back and yesterday's data is still there. Some analytical systems, such as Spark SQL and Delta Lake, provide their own transaction mechanisms — Delta Lake's ACID transactions on the lakehouse are the same idea applied to files instead of rows — but the principle is unchanged: group related writes, and make them atomic.

## Common Mistakes

The most common mistake is forgetting to commit: the statements run, the session ends, and the database rolls everything back, so the work silently disappears. The second is holding a transaction open for a long time while doing unrelated work, which blocks other sessions and can exhaust the lock table. The third is catching an error in application code and retrying without rolling back first, which leaves the transaction in a failed state where every further statement errors out.

## Related Reading

- [What is an ACID property in the Database?](/blog/acid-property-database/) — The ACID properties of a relational database transaction explained — atomicity, consistency, isolation, and durability — with use case examples…
- [What is a Relational Database Management System(RDBMS)? Definitions and Types](/blog/relational-database/) — What a relational database and RDBMS are — the properties of the relational data model, key terms like relations, tuples, and tables, the types of…
- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [What are SQL Unions?](/blog/sql-unions/) — SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from…

## Key Takeaways

- A transaction is an atomic unit of work: all of its statements succeed together, or all are rolled back.
- ACID stands for atomicity, consistency, isolation, and durability.
- `BEGIN` starts a transaction, `COMMIT` saves it, `ROLLBACK` undoes it, and `SAVEPOINT` lets you undo part of it.
- Use explicit transactions for any multi-statement operation, especially ETL loads that write to more than one table.
- Isolation levels trade correctness against concurrency; read committed is the common default.
- Never leave a transaction open, and always roll back before retrying after an error.

## Resources

- PostgreSQL Documentation — Transactions — https://www.postgresql.org/docs/current/tutorial-transactions.html
- MySQL Reference Manual — Transactional and Locking Statements — https://dev.mysql.com/doc/refman/8.0/en/commit.html
- Microsoft Learn — Transactions (SQL Server) — https://learn.microsoft.com/en-us/sql/t-sql/language-elements/transactions-transact-sql
- Use The Index, Luke — Transaction isolation levels explained — https://use-the-index-luke.com/sql/transaction/isolation-levels

---

*Originally published on nitendratech.com on 2022-07-27, updated 2024-08-03.*
