---
title: "What is Columnar Data Storage and its Types?"
description: "How column-oriented databases store data, and the three columnar file formats — RC files, ORC files, and Parquet — with their benefits, limitations, and how ORC improves on RC."
pubDate: 2021-05-21
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Formats"
tags: ["file-formats", "data-storage", "data-engineering"]
image: "/images/featured/columnar-data-storage.jpg"
imageAlt: "What is Columnar Data Storage and its Types?"
---

Modern [Big Data](/blog/big-data/) systems store analytical data in columnar formats because analytical queries read a few columns across millions of rows, which is the opposite of the access pattern row-oriented databases optimize for. Columnar storage appears in two forms: column-oriented databases such as the analytical engines behind data warehouses, and columnar file formats such as RC, ORC, and Parquet that sit in data lakes. This post explains how columnar storage works, then compares the three file formats that shaped the Hadoop ecosystem.

## What Is a Column-Oriented Database?

A row-oriented database stores all columns of one record together, so reading a single record is one disk seek, but computing an average over one column means reading every column of every row. A column-oriented database inverts the layout: values of the same column are stored contiguously, in blocks, with the other columns in separate blocks.

That layout produces three concrete advantages for analytical workloads. First, input/output and decompression can be skipped entirely for columns a query does not reference, so a query touching three columns of a fifty-column table reads roughly three columns' worth of bytes. Second, values within one column share a type and often repeat, so encodings such as run-length encoding and dictionary encoding compress them far better than mixed row data. Third, engines can process compressed blocks with vectorized execution, evaluating filters and aggregates over batches of values instead of one row at a time.

The trade-off is equally concrete. Fetching one complete record requires assembling it from many column blocks, and frequent small updates are expensive because a single row change touches every column block. Columnar storage fits [ETL (Extract Transform Load)](/blog/etl-process/) pipelines and data warehousing, where queries aggregate column values over large record collections. It fits transactional workloads, which read and update whole records by key, poorly. Choosing between the layouts is an access-pattern decision, not a technology preference.

## How Columnar Files Skip Data

Columnar file formats add one more mechanism on top of the layout: statistics. Files are divided into row groups or stripes, and the footer records minimum and maximum values per column for each group. When a query filters on a column, the engine compares the filter against those statistics and skips entire row groups that cannot contain matching rows. This predicate pushdown is why sorting or clustering data by a common filter column, such as event date, speeds up queries so dramatically: the statistics become tight ranges instead of overlapping ones, and most of the file is never read.

## Types of Columnar Files

Three formats mark the evolution of columnar storage in the Hadoop ecosystem:

- Record Columnar (RC) files
- Optimized Record Columnar (ORC) files
- Parquet files

### Record Columnar (RC) Files

RC files were the first columnar file format adopted in the [Hadoop MapReduce](/blog/hadoop-mapreduce-framework/) framework, designed to give Hive fast data loading, fast query processing, and efficient storage utilization. The format is a hybrid: it first partitions rows horizontally into row splits, then stores each split column by column. That structure keeps a split self-contained for MapReduce tasks while still allowing a query to read only the columns it needs. An RC file is a flat binary file of key/value pairs, similar in spirit to a Sequence File.

RC files carried two lasting limitations. Writing them required more memory and computation than non-columnar formats, so loads were slower. More importantly, the RC SerDes in Hive did not support schema evolution: adding a column meant rewriting every existing file. In a data lake that accumulates years of partitions, that limitation alone disqualifies a format.

### ORC (Optimized Record Columnar) Files

ORC was created to fix RC's weaknesses for [Hive](/blog/apache-hive/) workloads, and it improved on nearly every axis. An ORC file contains groups of rows called stripes, a file footer, and a postscript holding compression parameters and the footer size. The default stripe size is 250 MB, large enough for efficient sequential reads from [HDFS](/blog/hadoop-hdfs/). The footer lists the stripes, the row count per stripe, each column's type, and column-level aggregates such as count, minimum, maximum, and sum — the statistics that make predicate pushdown and stripe skipping possible.

ORC also added lightweight indexes inside the file, block-mode compression chosen by data type, support for Hive's full type system including decimal and complex types, and the ability to split files for parallel reads without scanning for markers. Metadata is stored using Protocol Buffers, which allows fields to be added and removed over time, and modern ORC readers support schema evolution that RC never had. ORC remains most common in Hive-centric and Hadoop-native stacks, where its compression and predicate pushdown are excellent.

### Parquet Files

Parquet took the opposite design path from ORC: instead of optimizing for one engine, it was built as a general-purpose format with a language-agnostic specification. The same Parquet file is readable by Spark, Hive, Impala, Trino, and a long list of other engines, which is why it became the default storage format of the modern data lake and the physical layer under lakehouse table formats such as Delta Lake and Apache Iceberg.

Parquet organizes data into row groups, with each column stored as a column chunk of encoded, compressed pages. It supports dictionary and run-length encodings, page-level statistics for predicate pushdown, and schema evolution: new columns can be added and old files remain readable, with missing values read as null. The practical cost is that writing Parquet is generally slower than writing row formats, and small files destroy its advantages, because every file carries footer overhead and defeats row-group skipping. Compaction into reasonably sized files is part of operating any Parquet-based lake.

## RC vs ORC vs Parquet

| Aspect | RC | ORC | Parquet |
|---|---|---|---|
| Origin | First Hadoop columnar format, for Hive/MapReduce | Optimized successor to RC for Hive | General-purpose format, engine-agnostic |
| Layout | Row splits, columnar within each split | Stripes with footer statistics and indexes | Row groups with column chunks and page statistics |
| Schema evolution | Not supported; rewrite required | Supported in modern readers | Supported; new columns read as null in old files |
| Ecosystem fit | Legacy Hive only | Hive and Hadoop-native stacks | Spark, Trino, Impala, lakehouse formats |
| Status today | Effectively obsolete | Active in Hive-centric platforms | Default choice for new data lakes |

The ORC improvements over RC — one output file per task reducing NameNode load, full Hive type support, in-file indexes, type-aware compression, concurrent reads of the same file, and bounded memory for reading and writing — explain why RC disappeared from new systems. The choice that remains in practice is ORC versus Parquet, and it is usually decided by the query engine the organization standardizes on rather than by raw format performance.

## Choosing a Columnar Format in Practice

For a new data lake, Parquet is the safe default because every major engine reads it and lakehouse table formats build on it. For an established Hive platform, ORC remains a strong choice and migrating working data purely for format reasons rarely pays. RC files should only be read, never written, and any dataset still in RC format is a migration candidate. In all three cases, file sizing, partitioning by the columns queries actually filter on, and periodic compaction matter more to query cost than the format name on the file.

## Related Reading

- [What are Big Data File Storage Formats?](/blog/big-data-storage-formats/) — An overview of the file storage formats used in Hadoop, Spark, and Hive — text and sequence files, serialization formats such as Avro, Thrift, and…

## Key Takeaways

- Columnar storage stores each column contiguously, so analytical queries read and decompress only the columns they reference.
- Same-type values compress far better than mixed row data, and footer statistics let engines skip row groups that cannot match a filter.
- RC files pioneered columnar storage in Hadoop but lacked schema evolution and are now obsolete.
- ORC optimized the format for Hive with stripes, indexes, and rich statistics; Parquet optimized for portability across engines.
- Parquet is the default for new data lakes, ORC fits Hive-centric stacks, and file sizing plus partitioning drive real-world performance.

## Resources

- Apache Parquet Documentation — https://parquet.apache.org/docs/
- Apache ORC Documentation — https://orc.apache.org/docs/
- Apache Hive Language Manual: ORC — https://cwiki.apache.org/confluence/display/Hive/LanguageManual+ORC
- Apache Hadoop Documentation — https://hadoop.apache.org/docs/stable/

---

*Originally published on nitendratech.com on 2021-05-21, updated 2024-02-18.*
