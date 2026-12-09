---
title: "Transaction Isolation Level in Database"
description: "How transaction isolation levels work in relational databases — dirty reads, non-repeatable reads, phantom reads, the four ANSI/ISO isolation levels, and the default level in SQL Server, MySQL, Oracle, and PostgreSQL."
pubDate: 2021-11-16
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/isolation-level-database.jpg"
imageAlt: "Transaction Isolation Level in Database"
---

Relational databases store and serve data for banking, airlines, retail, health care, and nearly every other industry that depends on accurate records. These systems follow the [ACID](/blog/acid-property-database/) properties when they process transactions. ACID stands for Atomicity, Consistency, Isolation, and Durability. This post focuses on isolation, the property that controls how concurrent transactions see each other's work.

## What Is a Transaction?

A transaction is a logical unit of work made up of one or more database operations. Transferring money between two accounts is the classic example. The database debits one account and credits the other, and both changes must succeed or fail together. A transaction gives the application data integrity, correct semantics, and a consistent view of data while other users work at the same time.

Concurrency control lets many transactions access the same database simultaneously without corrupting each other's results. Complete isolation, where transactions run strictly one at a time, would be safest but far too slow. Databases therefore offer isolation levels: defined trade-offs between correctness guarantees and concurrency. A stronger level prevents more anomalies but usually costs more locking, blocking, or transaction aborts.

## The Three Read Phenomena

The SQL standard describes three anomalies that weaker isolation levels allow. Understanding them makes the levels themselves easy to reason about.

### Dirty Reads

A dirty read occurs when a transaction reads data that another transaction has written but not yet committed. The danger is that the writing transaction may roll back, which means the reader acted on data that never officially existed. Consider a transaction that updates an account balance and then fails a later validation check. A second transaction that read the uncommitted balance in between has already reported a number that the database then discards. Almost no application should tolerate dirty reads, which is why most databases prevent them by default.

### Non-Repeatable Reads

A non-repeatable read occurs when a transaction reads the same row twice and gets different values because another transaction committed an update in between. The data the reader sees is real and committed, so this anomaly is less severe than a dirty read. It still breaks logic that assumes a stable view, such as a report that reads a balance, performs calculations, and then reads the balance again expecting the same number.

### Phantom Reads

A phantom read occurs when a transaction runs the same predicate query twice and the set of matching rows changes because another transaction inserted or deleted rows that match the predicate. The individual rows the first query returned may be unchanged, yet new rows appear, or existing rows disappear, on the second run. Phantom reads matter for logic based on sets, such as checking that no overlapping booking exists before inserting a new one. A phantom can let two transactions both pass that check and both insert, producing exactly the overlap the check was meant to prevent.

## The Four ANSI/ISO Isolation Levels

The ANSI/ISO SQL standard defines four isolation levels, ordered from weakest to strongest. Each level prevents a defined set of phenomena.

| Isolation level | Dirty reads | Non-repeatable reads | Phantom reads |
| --- | --- | --- | --- |
| Read Uncommitted | Possible | Possible | Possible |
| Read Committed | Prevented | Possible | Possible |
| Repeatable Read | Prevented | Prevented | Possible |
| Serializable | Prevented | Prevented | Prevented |

Read Uncommitted is the weakest level and allows dirty reads in exchange for minimal locking. It suits only rough operational counts, never correctness-sensitive reporting.

Read Committed prevents dirty reads. Each statement sees data that was committed before that statement began. Two statements in the same transaction can still see different committed states, so non-repeatable and phantom reads remain possible. This level balances correctness and concurrency well, which explains its popularity as a default.

Repeatable Read additionally guarantees that rows a transaction has read do not change underneath it. The transaction works from a stable view of the rows it touches. Under the standard definition, phantom rows can still appear, although several database engines prevent phantoms at this level as a stronger implementation choice.

Serializable is the strongest level. It guarantees that concurrent transactions produce the same result as some serial execution, one after another. It prevents all three phenomena and also subtler anomalies such as write skew, where two transactions each read a consistent state and then write changes that together violate a business rule. The cost is reduced concurrency: the database either blocks more work or aborts transactions that conflict, and applications must retry aborted transactions.

## Default Isolation Levels in Common Databases

Most relational database systems ship with a sensible default, and the defaults differ enough to surprise teams that move between platforms.

| Database | Default isolation level |
| --- | --- |
| Microsoft SQL Server | Read Committed |
| MySQL (InnoDB) | Repeatable Read |
| Oracle | Read Committed |
| PostgreSQL | Read Committed |

Two implementation details deserve attention. First, engines implement the same named level differently. PostgreSQL implements Repeatable Read with snapshot isolation, so a transaction sees a consistent snapshot and phantom reads do not occur in practice. MySQL InnoDB uses next-key locking at Repeatable Read, which also blocks most phantom scenarios. The standard table describes minimum guarantees, not exact engine behavior, so engineers must read the documentation for their specific database.

Second, some engines offer levels beyond the standard four. SQL Server and Oracle both provide snapshot-style options that give each transaction a consistent view without blocking readers. Oracle supports Read Committed and Serializable, plus a read-only mode, and does not offer Read Uncommitted or Repeatable Read by those names. Porting code between engines without checking these semantics is a reliable source of subtle bugs.

## How Isolation Is Implemented

Databases implement isolation with two broad techniques. Locking-based systems, often called two-phase locking, acquire locks on rows as transactions read and write them. Writers block readers or other writers depending on the level, which guarantees correctness but creates wait chains and deadlocks. A deadlock occurs when two transactions each hold a lock the other needs, and the database resolves it by aborting one of them.

Multiversion concurrency control, usually shortened to MVCC, takes a different approach. The database keeps multiple versions of each row, and each transaction reads the version that was current when it started. Readers rarely block writers and writers rarely block readers, which delivers high concurrency. The trade-off appears at commit time: if two transactions modified the same data in conflicting ways, one must abort and retry. PostgreSQL, Oracle, and MySQL InnoDB all use forms of MVCC.

## Choosing the Right Level

Start from the anomaly the business logic cannot tolerate, then pick the weakest level that prevents it. A dashboard reading committed data usually runs well at Read Committed. A multi-step calculation that must see one stable state needs Repeatable Read or a snapshot. A booking system that must never double-book a resource needs Serializable, explicit locking, or a database constraint that enforces the rule directly.

Data engineers meet these choices during ingestion. A pipeline that reads a source table while updates stream in can capture a torn view at Read Committed, where related rows reflect different moments. Reading from a consistent snapshot gives the pipeline a coherent slice of the source.

```sql
-- Set the level for the current transaction (syntax varies by engine)
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
BEGIN;
SELECT balance FROM accounts WHERE account_id = 101;
-- Later reads of this row return the same value
COMMIT;
```

## Related Reading

- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — The key differences between SQL (relational) and NoSQL (non-relational) databases — data model, schema, transaction support, joins, scalability,…
- [Log Levels in Application](/blog/log-levels/) — Log levels categorize the severity of application log messages — from OFF and FATAL down to TRACE and ALL — and the popular logging libraries that…
- [Production Support Models in Software Companies](/blog/production-support-models/) — How production support models work in software companies — the tiered L1/L2/L3 multi-level model, the swarm model, and the ways customers can…
- [Programming Languages](/blog/programming-langauge/) — An introduction to programming languages — what programming is, the three types of programming language (machine, assembly, and high-level), the…

## Key Takeaways

- Isolation controls how concurrent transactions see each other's uncommitted and committed work.
- Dirty reads, non-repeatable reads, and phantom reads are the three standard anomalies weaker levels allow.
- The four standard levels run from Read Uncommitted to Serializable, trading concurrency for stronger guarantees.
- Defaults differ by engine, and engines implement the same named level differently, so platform documentation decides.
- Locking and MVCC implement isolation with different blocking and abort behavior, and applications must handle retries.
- Choose the weakest level that prevents the anomaly the logic cannot tolerate, and back critical rules with constraints.

## Resources

- PostgreSQL Documentation, Transaction Isolation — https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL Reference Manual, InnoDB Transaction Isolation Levels — https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- Microsoft SQL Server Documentation, Transaction Isolation Levels — https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide
- Oracle Database Concepts, Data Concurrency and Consistency — https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/data-concurrency-and-consistency.html
