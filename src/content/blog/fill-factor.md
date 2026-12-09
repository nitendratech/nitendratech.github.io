---
title: "What is the Fill factor in SQL Server?"
description: "The fill factor in SQL Server specifies the percentage of space on each leaf-level page to be filled with data when an index is created or rebuilt, controlling free space to reduce fragmentation and improve performance."
pubDate: 2024-01-02
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/fill-factor.jpg"
imageAlt: "What is the Fill factor in SQL Server?"
---

The fill factor in the Microsoft SQL server is the setting that specifies the percentage of space on each leaf-level page to be filled with [data](/blog/data-explained/) when the index is created or rebuilt. It controls the amount of free space left on the pages to reduce fragmentation and improve performance in the [database](/blog/learn-database/).

Fill factor is a trade-off setting, not a performance knob to turn up. The setting exists because indexes serve both readers and writers, and the two workloads want opposite things from the same pages.

## How Index Pages Fill Up

SQL Server stores index data in 8 KB pages. A leaf-level page holds the actual index rows, and a clustered index leaf page holds the table data itself. When an index is created, SQL Server fills each leaf page up to the fill factor percentage and leaves the rest empty. A fill factor of 100 fills every page completely. A fill factor of 70 fills each page to 70 percent and leaves 30 percent free.

That free space has one purpose: room for new rows. An insert that belongs on a page with free space writes into that space in place. An insert that belongs on a full page forces a page split. SQL Server allocates a new page, moves about half the rows from the old page to the new page, and updates the page links. A page split is expensive work.

## Important Points of Fill Factor in Database

- **Default Fill Factor:** The default fill factor is 0 or 100% In SQL Server. It means the leaf-level pages are filled to their maximum capacity during index creation.
- **Custom Fill Factor:** The SQL server allows us to choose a custom fill factor (between 1 and 100) when creating or rebuilding the index.
- **Performance Impact:** We can have a variety of performance impacts depending upon what value of fill factor was used. A lower fill factor trades read efficiency for write efficiency. The index becomes larger, with more pages to scan, so read queries do more I/O. In exchange, inserts and updates find free space on the page and cause fewer page splits, so write throughput improves and fragmentation grows more slowly. In contrast, a higher fill factor keeps the index compact and reads fast, but may increase the likelihood of fragmentation, particularly when data is frequently inserted or updated.
- **Fragmentation Problem:** Fragmentation is the condition where the data within an index is not stored contiguously on the disk, leading to inefficient use of storage and potentially impacting query performance. The fill factor can be adjusted during index creation or rebuilding to reduce the fragmentation problem.

The earlier claim that a lower fill factor improves read performance was wrong. A lower fill factor means more pages for the same rows. A table scan or an index scan must read every one of those pages, so reads slow down and the buffer pool must hold more pages for the same data. The benefit of a lower fill factor is entirely on the write side: fewer page splits, less fragmentation, and steadier insert performance over time. Fill factor buys write efficiency with read efficiency, never the other way around.

## Where Fill Factor Applies

Fill factor applies only when an index is created or rebuilt, and only at the leaf level. Once an index exists, new rows fill whatever free space the last rebuild left, and when that space is gone, page splits happen regardless of the setting.

## Measuring Fragmentation

SQL Server exposes the actual state of an index through the dynamic management function `sys.dm_db_index_physical_stats`. The two columns that matter most are `avg_fragmentation_in_percent` and `avg_page_space_used_in_percent`. The second shows how full the pages actually are, which reveals whether the fill factor is still doing its job.

```sql
SELECT index_id,
       avg_fragmentation_in_percent,
       avg_page_space_used_in_percent,
       page_count
FROM sys.dm_db_index_physical_stats(DB_ID(), OBJECT_ID('dbo.Orders'), NULL, NULL, 'DETAILED');
```

## Choosing a Fill Factor Value

The right value follows the workload, not a rule of thumb. A read-heavy index on a table that rarely changes should use a fill factor of 100, or the default of 0, which SQL Server treats as 100.

A write-heavy index on a table with frequent inserts and updates should use a fill factor between 70 and 90. The exact value depends on the insert pattern. A table with random key inserts, such as a GUID primary key, scatters new rows across the whole index, so a lower value near 70 gives each page room to absorb its share.

## Changing the Fill Factor

We can adjust the fill factor using the `ALTER` Index statement.

```sql
ALTER INDEX [IndexName] ON [TableName] REBUILD WITH (FILLFACTOR = 70);
```

This statement rebuilds the index with a fill factor of 70%.

A rebuild drops the index and builds a new one, applying the new fill factor to every leaf page and removing fragmentation. It takes locks, consumes CPU and I/O, and generates transaction log activity, so it belongs in a maintenance window. A reorganize is the lighter alternative. It defragments the leaf level by reordering pages, but it does not apply a new fill factor. Reorganize when fragmentation is between 5 and 30 percent; rebuild when it exceeds 30 percent.

## Related Reading

- [What is a Distributed Database?](/blog/what-is-a-distributed-database/) — What a distributed database is, how fragmentation and replication work, CAP trade-offs, homogeneous vs heterogeneous types, the DDBMS, real-world…
- [Transaction Isolation Level in Database](/blog/isolation-level-database/) — How transaction isolation levels work in relational databases — dirty reads, non-repeatable reads, phantom reads, the four ANSI/ISO isolation…
- [Database Tutorials](/blog/database-tutorials/) — An index of database tutorials — basic topics, advanced topics, data warehouse, and a Database SQL tutorial — with links to each guide.
- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…

## Key Takeaways

- Fill factor sets the percentage of each leaf-level page filled with data when an index is created or rebuilt, and it applies only at the leaf level.
- The default fill factor is 0, which SQL Server treats as 100 percent, filling every leaf page completely.
- A lower fill factor trades read efficiency for write efficiency: the index grows larger and reads scan more pages, while inserts and updates find free space and cause fewer page splits.
- A higher fill factor keeps the index compact and reads fast, but increases the likelihood of fragmentation when data is frequently inserted or updated.
- Fill factor takes effect only at index creation or rebuild, so it must be paired with a regular rebuild schedule to keep working.
- `sys.dm_db_index_physical_stats` reports `avg_fragmentation_in_percent` and `avg_page_space_used_in_percent`, which show whether the current setting is working.
- Read-heavy indexes should use 100, write-heavy indexes should use 70 to 90 depending on the insert pattern, and reorganize suits moderate fragmentation while rebuild fixes heavy fragmentation.

## Resources

- Microsoft Learn, Specify Fill Factor for an Index — https://learn.microsoft.com/en-us/sql/relational-databases/indexes/specify-fill-factor-for-an-index
- Microsoft Learn, sys.dm_db_index_physical_stats — https://learn.microsoft.com/en-us/sql/relational-databases/system-dynamic-management-views/sys-dm-db-index-physical-stats-transact-sql
- Microsoft Learn, Reorganize and Rebuild Indexes — https://learn.microsoft.com/en-us/sql/relational-databases/indexes/reorganize-and-rebuild-indexes

---

*Originally published on nitendratech.com on 2024-01-02, updated 2024-02-19.*
