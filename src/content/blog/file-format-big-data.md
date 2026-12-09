---
title: "How do we Choose File Format in Big Data Framework?"
description: "How to choose a file format in a big data framework like Hadoop by weighing write, partial read, and full read performance along with environmental factors such as schema evolution, processing tools, and query requirements."
pubDate: 2018-07-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "File Formats"
draft: false
tags: ["file-formats", "data-storage", "data-engineering"]
image: "/images/featured/file-format-big-data.jpg"
imageAlt: "How do we Choose File Format in Big Data Framework?"
---

File format choice shapes the cost and speed of every data platform. The format decides how much storage you pay for, how much data a query must read, how quickly writers can land new data, and which tools can read the result. Teams often treat the format as an afterthought and then spend months compensating with extra compute. Decide deliberately, based on how the data will be written and read.

Start with the questions that drive the decision. Does the application process batch data, streaming data, or both? Will analysts run ad-hoc queries over the data, or will fixed jobs read it in a known pattern? Is the data transactional, time series, or reference data? Will reporting tools query it directly? Must the data be archived for years? How often does the schema change? Each answer pushes the format choice in a different direction.

## Row-Oriented and Columnar Storage

The deepest divide separates row-oriented formats from columnar formats. A row-oriented format stores all fields of one record together. It writes quickly, appends naturally, and reads a complete record in one pass. CSV, JSON, and Apache Avro work this way.

A columnar format stores all values of one column together. Analytical queries usually read a few columns from many rows, so the engine reads only the columns the query names and skips the rest. Similar values sit side by side, so compression works far better than it does across mixed records. Apache Parquet and Apache ORC are the dominant columnar formats in big data systems.

That single distinction explains most performance differences. Columnar formats accelerate analytical reads and shrink storage, at the cost of slower, more complex writes. Row formats accept writes cheaply and preserve full records, at the cost of scanning everything on read.

## The Three Performance Dimensions

Evaluate every format against three kinds of performance. Write performance measures how fast producers can land data, which matters for ingestion and streaming. Partial read performance measures how fast a query reads selected columns or a filtered subset, which dominates analytical workloads. Full read performance measures how fast a job reads every field of every record, which matters for exports, reprocessing, and machine learning feature extraction.

No format wins all three. A compressed columnar format such as Parquet or ORC optimizes partial reads and storage, but writers must buffer, encode, and compress column chunks before closing a file. Uncompressed CSV writes almost instantly, yet every query parses text and reads columns it does not need. Many platforms therefore keep more than one copy: a row-oriented landing copy for faithful ingestion, and a columnar curated copy for querying.

## Comparing the Common Formats

| Format | Layout | Strengths | Weaknesses | Typical use |
| --- | --- | --- | --- | --- |
| CSV | Row, text | Universal, human-readable, easy exchange | No types, no compression, slow parsing, quoting hazards | Extracts, bulk load into databases |
| JSON | Row, text | Flexible nested structure, ubiquitous in APIs | Verbose, weak typing, expensive to scan | Event landing, semi-structured sources |
| Avro | Row, binary | Compact, strong schema evolution, splittable | Full-record reads, weaker analytical scans | Streaming, message payloads, landing zones |
| Parquet | Columnar, binary | Column pruning, predicate pushdown, broad engine support | Write overhead, small-file sensitivity | Lakehouse analytics with Spark, Trino, and similar engines |
| ORC | Columnar, binary | Column pruning, indexes, strong Hive integration | Narrower tooling outside its ecosystem | Hive-centric warehouses |

Two features deserve definition because they drive query speed. Column pruning means the engine reads only the columns a query references. Predicate pushdown means the reader uses statistics stored in the file, such as minimum and maximum values per chunk, to skip data that cannot match the filter. Both reduce input and output, and input and output usually dominate analytical query cost.

Splittability matters for parallel processing. A splittable format lets many workers read different parts of one large file at the same time. Compressed text formats often defeat splitting when the compression codec, the algorithm that compresses and decompresses data, requires reading from the start. Parquet, ORC, and Avro support parallel reads by design.

## Schema Evolution and Data Types

Schema evolution describes how a format absorbs change when producers add, remove, or rename fields. Avro carries its schema with the data and defines compatibility rules, which makes it a strong choice when event schemas change frequently. Parquet and ORC store column metadata in the file and support adding columns well, while renames and type changes need care and testing against your engine.

Text formats hide schema problems instead of solving them. CSV has no types at all, so every reader guesses, and a value that looks numeric in one file may arrive as text in another. JSON preserves structure but not a contract, so downstream jobs discover missing or mistyped fields at query time. For data that must stay correct for years, a format with an explicit schema protects every future reader.

## Environmental Factors

Beyond raw performance, the environment constrains the choice. Processing tools come first: confirm that every engine in the path, from ingestion to business intelligence, reads and writes the format with the data types you need, including nested types and timestamps. Query requirements follow: frequent ad-hoc SQL favors columnar formats, while record-at-a-time processing favors row formats. Extract requirements matter when data leaves the platform, because receiving systems often accept CSV or JSON most easily. Storage volume matters when retention is long, because compression differences compound across petabytes and years.

Historical context helps explain older guidance. Early [Hadoop](/blog/data-compression-hadoop/) platforms favored ORC with Hive and Parquet with Impala and Spark, and SequenceFile served as an intermediate format between MapReduce jobs. Those distribution loyalties have faded. Modern engines read Parquet broadly, ORC remains strong in Hive-based stacks, and SequenceFile is now a legacy choice for new designs.

## File Size, Partitioning, and Table Formats

Format alone does not guarantee performance. Thousands of tiny files force engines to spend more time listing files and opening readers than scanning data, a problem called the small files problem. Compaction jobs that rewrite many small files into fewer large ones are a standard part of lakehouse operations. Partitioning, which organizes files by values such as date, lets queries skip whole directories, but over-partitioning recreates the small files problem.

Table formats sit above file formats and manage the collection of files as one table. Apache Iceberg, Delta Lake, and Apache Hudi track which files belong to each table version, which enables atomic commits, time travel to earlier versions, and safe concurrent writes. They typically store data in Parquet or ORC underneath. Choose the file format for scan efficiency and the table format for transactional table management; the two decisions complement each other.

## A Practical Selection Guide

Match the format to the dominant access pattern. Land raw events in Avro or JSON when fidelity and schema change matter most, then curate analytical tables into Parquet, or ORC in a Hive-centered stack. Use CSV at system boundaries for exchange and bulk loading, not as the analytical store. Archive data in a compressed columnar format with an explicit schema so future readers can interpret it without tribal knowledge. Whatever you choose, test with representative data and real queries, because compression ratios and scan savings depend on your data, not on generic claims.

## Related Reading

- [What are Big Data File Storage Formats?](/blog/big-data-storage-formats/) — An overview of the file storage formats used in Hadoop, Spark, and Hive — text and sequence files, serialization formats such as Avro, Thrift, and…
- [What is Columnar Data Storage and its Types?](/blog/columnar-data-storage/) — How column-oriented databases store data, and the three columnar file formats — RC files, ORC files, and Parquet — with their benefits,…
- [What is a Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — A lakehouse combines the low-cost, flexible storage of a data lake with the transactions, schema, and performance of a data warehouse — one…
- [What is Electronic Data Interchange (EDI)?](/blog/electronic-data-interchange-edi/) — What Electronic Data Interchange is, how EDI documents flow between trading partners, where EDI is used, and the major standards such as X12 and…
- [Top Big Data Interview Questions](/blog/big-data-interview-questions/) — Common big data interview questions and answers for Data Engineer and Software Engineer roles — what big data is, its sources, the five Vs, types,…

## Key Takeaways

- Row-oriented formats write cheaply and preserve full records; columnar formats such as Parquet and ORC accelerate analytical reads and compress better.
- Judge formats on write performance, partial read performance, and full read performance, because no format wins all three.
- Column pruning, predicate pushdown, and splittability determine how much data a query actually reads.
- Avro handles frequent schema change well, while CSV and JSON push type and contract problems onto every reader.
- File size, partitioning, and table formats such as Iceberg, Delta Lake, and Hudi matter as much as the file format itself.

## Resources

- Apache Parquet documentation — https://parquet.apache.org/documentation/
- Apache ORC documentation — https://orc.apache.org/docs/
- Apache Avro documentation — https://avro.apache.org/docs/
- Apache Iceberg documentation — https://iceberg.apache.org/docs/latest/
- Delta Lake documentation — https://docs.delta.io/latest/index.html
