---
title: "What is an ACID property in the Database?"
description: "The ACID properties of a relational database transaction explained — atomicity, consistency, isolation, and durability — with use case examples and popular ACID-compliant databases."
pubDate: 2018-06-11
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-storage", "data-engineering"]
image: "/images/featured/acid-property-database.jpg"
imageAlt: "What is an ACID property in the Database?"
---

A transaction is a single logical unit of work in a database. It groups one or more statements, written in SQL, which is the Structured Query Language used to read and modify relational data, so that the database treats the group as one operation. A relational database organizes data into tables of rows and columns, with defined relationships between tables. When an application transfers money, places an order, or reserves inventory, several rows usually change together, and the business cannot accept a state in which only some of those changes survive. ACID, which stands for atomicity, consistency, isolation, and durability, names the four properties that make such grouped changes reliable.

## Atomicity: All or Nothing

Atomicity requires that a transaction either completes in full or has no effect at all. If any statement inside the transaction fails, or the process crashes before the transaction commits, the database rolls back every change the transaction made and returns the data to its prior state. Commit means the database accepts the transaction as permanent. Rollback means the database discards the transaction as if it never ran.

Consider a transfer between two bank accounts. The transaction debits the source account and credits the destination account. If the system fails after the debit but before the credit, atomicity guarantees that the debit does not stand alone. The database either records both movements or neither, so money neither disappears nor appears from nowhere. The application does not need its own repair logic for that partial state, because the database never exposes it.

## Consistency: Valid State to Valid State

Consistency means a transaction moves the database from one valid state to another valid state. Valid means the data satisfies every rule the schema defines. A schema is the formal definition of tables, columns, data types, and rules. Those rules include primary keys, which uniquely identify each row, foreign keys, which require a reference to point at an existing row, uniqueness constraints, check constraints that limit allowed values, and triggers that enforce procedural rules when data changes.

If a transaction attempts to insert an order for a customer who does not exist, the foreign key rule rejects the change and the transaction fails. The database therefore never holds an order that points nowhere. Consistency in this sense depends partly on the application and the schema designer, because the database can enforce only the rules that someone defined. A schema without constraints gives the database little to enforce, and the consistency guarantee becomes correspondingly weak. Data engineers should treat constraint design as part of correctness, not as decoration added after the tables exist.

## Isolation: Concurrent Transactions Without Interference

Isolation controls what one transaction can see while other transactions run concurrently. Without isolation, a transaction could read a half-finished update from another transaction, act on a value that later rolls back, or overwrite a change it never saw. Isolation makes concurrent execution produce a result equivalent to some orderly sequence, with the exact strength depending on the [isolation level](/blog/isolation-level-database/) the application selects.

Isolation levels form a trade-off between correctness and concurrency. Lower levels allow more parallel work but permit certain anomalies, such as reading a row that another transaction changed between two reads inside the same transaction. Higher levels prevent more anomalies but can increase locking, waiting, and transaction retries. Locking means one transaction temporarily prevents others from modifying, and sometimes from reading, the data it holds. Multiversion concurrency control, often shortened to MVCC, is an alternative approach in which readers see a consistent snapshot of the data as of a point in time while writers create newer versions.

The practical guidance is to choose the level deliberately rather than accept a default blindly. A reporting query that tolerates slightly stale data can run with weaker isolation and avoid blocking writers. A financial posting routine that reads a balance and then writes based on that balance needs stronger protection, or an atomic update pattern that avoids the read-then-write gap entirely. Long-running transactions deserve special attention, because they hold resources, delay cleanup of old row versions, and raise the chance of conflict with other work.

## Durability: Committed Means Permanent

Durability guarantees that once the database reports a successful commit, the change survives power loss, process crashes, and operating system failure. The database achieves this by writing the transaction record to non-volatile storage, which retains data without power, before acknowledging the commit. Write-ahead logging serves durability as well as atomicity, because recovery can replay the log after a crash and restore every committed transaction.

Durability has practical limits that operators should understand. It protects against the failures the storage design covers. A disk that physically fails, a storage array that loses acknowledged writes, or an entire site that becomes unavailable can still destroy data unless replication and backups extend the protection. Replication copies data to additional machines, and backups preserve point-in-time copies for recovery from deletion or corruption. ACID durability and disaster recovery solve related but distinct problems, and production systems need both.

## A Worked Example: Transferring Money

The four properties appear together in a simple account transfer. The application begins a transaction, debits the source account, credits the destination account, records an entry in a transaction ledger, and commits. Atomicity ensures the debit, the credit, and the ledger entry succeed or fail as one unit. Consistency ensures account references exist and balances obey defined rules, such as a prohibition on negative balances where the business requires one. Isolation ensures a concurrent transfer touching the same accounts does not read an intermediate balance and compute a wrong result. Durability ensures that once the customer sees a confirmation, a server crash cannot erase the transfer.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE account_id = 101;
UPDATE accounts SET balance = balance + 100 WHERE account_id = 202;
INSERT INTO ledger (from_account, to_account, amount)
VALUES (101, 202, 100);
COMMIT;
```

## Where ACID Applies and Where It Does Not

Relational database management systems such as PostgreSQL, MySQL with its transactional storage engine, Oracle Database, Microsoft SQL Server, and SQLite provide ACID transactions as a core feature. Some non-relational systems also provide transactional guarantees for a defined scope, such as a single document, a partition, or a set of keys, and the exact scope matters more than the marketing label. Engineers evaluating any database should ask which operations the guarantee covers, at what isolation level, and under which failure conditions.

For data engineering work, ACID also appears in lakehouse table formats that bring transactional guarantees to files in object storage, so that readers see a consistent table state while writers append, update, or delete data. The setting differs from a relational database, yet the underlying need is identical. Pipelines that publish data for reporting and machine learning must never expose a half-written table to consumers, and transactional table formats address exactly that risk.

## Common Pitfalls

Several recurring mistakes weaken ACID protection in practice. Applications that run each statement in its own automatic transaction lose atomicity across the group, even though the database supports it. Transactions held open across user think time or external network calls hold locks, block other work, and fail more often. Missing constraints leave consistency unenforced. Retrying a failed transaction without checking whether the first attempt actually committed can apply a change twice, so retry logic needs idempotency, which means repeating the operation produces the same result as running it once.

## Related Reading

- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [Important Database Interview Questions](/blog/database-interview-questions/) — Database interview questions and answers covering databases, DBMS and RDBMS, transactions and ACID, normalization, keys, NoSQL, indexes, stored…
- [Databases for System Design: SQL vs NoSQL, Replication, Partitioning](/blog/databases-for-system-design/) — How to choose a database by access pattern, how replication and partitioning actually work, and the consistency trade-offs interviewers probe —…
- [What is a Distributed Database?](/blog/what-is-a-distributed-database/) — What a distributed database is, how fragmentation and replication work, CAP trade-offs, homogeneous vs heterogeneous types, the DDBMS, real-world…
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — The key differences between SQL (relational) and NoSQL (non-relational) databases — data model, schema, transaction support, joins, scalability,…

## Key Takeaways

- Atomicity makes a transaction all or nothing, so partial changes never survive a failure.
- Consistency moves the database between valid states, but only for rules the schema actually defines.
- Isolation controls what concurrent transactions can see, and its levels trade correctness against concurrency.
- Durability makes a committed transaction survive crashes, while replication and backups cover wider disasters.
- Transaction boundaries, constraints, and safe retries determine whether an application receives the full ACID guarantee in practice.

## Resources

- PostgreSQL Documentation: Transactions — https://www.postgresql.org/docs/current/tutorial-transactions.html
- MySQL Reference Manual: InnoDB and ACID Compliance — https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html
- SQLite Documentation: Atomic Commit — https://www.sqlite.org/atomiccommit.html
- Microsoft Learn: ACID Properties — https://learn.microsoft.com/en-us/sql/odbc/reference/develop-app/acid-properties
