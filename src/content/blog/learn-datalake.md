---
title: "What is Data Lake? Feature and Architecture"
description: "What a data lake is, how schema-on-read architecture works, its layered zones and data types, and how it differs from a data warehouse in practice."
pubDate: 2019-08-01
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Lake"
draft: false
tags: ["data-lake", "data-storage", "data-engineering"]
image: "/images/featured/learn-datalake.jpg"
imageAlt: "What is Data Lake? Feature and Architecture"
---

A data lake is a centralized storage architecture that persists large volumes of [data](/blog/data-explained/) in its raw, untransformed form until a consumer needs it. It serves as a single storage point for raw and curated enterprise datasets, and those datasets support reporting, visualization, analytics, and machine learning. Unlike a traditional warehouse, a data lake does not require every source to be modeled into a fixed schema before it lands.

The practical value of this design is separation. Storage stays cheap and durable, while compute engines read the stored files only when a query or pipeline runs. Teams can ingest a new source quickly, retain the original records for later reprocessing, and build different curated views for different consumers without copying the raw data into separate systems each time.

## How a Data Lake Works

A data lake typically sits on distributed object storage or a distributed file system. On cloud platforms, object storage such as Amazon S3, Azure Data Lake Storage, or Google Cloud Storage provides the durable layer, and engines such as Apache Spark, Presto or Trino, and cloud query services read files directly from that layer. Because storage and compute scale independently, an organization can retain years of history without paying to keep large compute clusters running at all times.

Ingestion brings data from operational databases, web server logs, application events, customer relationship management systems, inventory systems, sales transactions, and third-party feeds. Ingestion runs in batch for scheduled extracts and in streaming mode for event sources that require low latency. The landing process should preserve the source records as received, record when they arrived, and avoid destructive transformations at this stage.

## Schema on Read Versus Schema on Write

The defining architectural idea of a data lake is schema on read. The schema is applied when the data is read for a specific purpose, not when the data is written. A JSON event file, for example, can land in the lake today and gain a formal table definition only when an analyst or pipeline first queries it. This flexibility suits sources whose structure changes frequently, because a new field in the source does not block ingestion.

Schema on write takes the opposite approach. A traditional data warehouse validates and reshapes records against a predefined model during loading, and records that do not conform are rejected or quarantined. That discipline produces consistent, trusted tables for reporting, but it slows down onboarding of new sources and discards detail that the model did not anticipate.

| Aspect | Schema on Read (Data Lake) | Schema on Write (Data Warehouse) |
| --- | --- | --- |
| When structure is applied | At query or processing time | At load time |
| Ingestion speed for new sources | Fast, minimal upfront modeling | Slower, modeling required first |
| Raw detail retained | Full source records retained | Only modeled fields retained |
| Governance burden | Higher; discipline must be added deliberately | Built into the load process |
| Typical consumers | Data engineers, data scientists, analysts | Business intelligence and reporting users |

## Layered Architecture and Zones

An unmanaged lake quickly becomes a data swamp, a store where nobody can tell which files are trusted, current, or safe to use. The standard defense is a layered architecture, often described with bronze, silver, and gold zones or with raw, curated, and consumption layers. The names vary, but the responsibilities stay consistent.

- **Raw or bronze zone:** Source records stored as received, partitioned by ingestion date, with no business transformations applied.
- **Curated or silver zone:** Cleaned, deduplicated, and conformed datasets with defined schemas, data quality checks, and consistent keys.
- **Consumption or gold zone:** Business-ready datasets modeled for specific reporting, dashboard, or machine learning use cases.

Data flows forward through these zones through versioned, tested pipelines. Consumers read from the curated and consumption zones by default, while the raw zone remains available for reprocessing, auditing, and new use cases that the existing curated models do not yet support. Access controls should follow the same layering, with the broadest access granted to aggregated consumption datasets and the tightest controls on raw records that may contain sensitive fields.

![Data Lake Architecture](/images/data_lake_architecture.png)

## Types of Data in a Data Lake

A data lake earns its place by holding data shapes that a relational warehouse handles poorly. Four categories cover most enterprise sources.

### Structured Data

Structured data fits rows and columns, such as database tables, transaction records, and curated business-ready datasets. In the lake, these datasets are usually stored in columnar file formats such as Apache Parquet or ORC, which compress well and let query engines read only the columns a query needs.

### Semi-Structured Data

Semi-structured data carries its own field labels without a rigid table definition. JSON events, XML documents, and delimited files such as CSV and TSV fall into this category. Nested JSON from application logs and clickstream events is the most common example in modern pipelines.

### Unstructured Data

Unstructured data has no predefined model. Emails, documents, and PDF files belong here. Teams typically store the original files in the lake and extract text or metadata into structured tables for search and analysis, keeping a reference back to the source file.

### Binary Data

Binary data includes images, audio, and video files from cameras, call recordings, and media systems. The lake stores the files themselves, while catalogs and metadata tables record ownership, timestamps, and classification so that machine learning pipelines can locate training examples efficiently.

## Key Features

Several properties make the data lake pattern attractive at enterprise scale.

- **Cost-effective storage:** Object storage prices retention far below provisioned warehouse storage, so keeping raw history is economically practical.
- **Horizontal scalability:** Storage and compute scale independently, and both grow by adding capacity rather than by replacing hardware.
- **Format flexibility:** One platform holds structured tables, JSON events, documents, and media side by side.
- **Simultaneous access:** Many engines and teams can read the same datasets concurrently without interfering with each other.
- **Reprocessing:** Retained raw data allows pipelines to be rebuilt and backfilled when logic changes or defects are found.
- **Lifecycle management:** Retention rules and time-to-live policies can expire or archive data automatically when its useful life ends.

## Common Pitfalls

The flexibility that makes a data lake powerful also creates predictable failure modes. Ingesting everything without a catalog produces a swamp where datasets cannot be discovered or trusted. Skipping data quality checks in the curated zone pushes defects downstream into dashboards, where they are discovered by business users instead of pipelines. Partitioning carelessly, for example by a high-cardinality field, creates millions of tiny files that slow every query engine that scans them. Finally, treating the lake as a dumping ground for sensitive records without classification and access control creates privacy and compliance exposure that is expensive to remediate later.

## When to Use a Data Lake

A data lake fits when an organization has diverse, high-volume sources, needs raw history for reprocessing or machine learning, and wants storage costs decoupled from compute. It is a weaker fit as the only platform for a small team with a handful of stable reporting tables, where a warehouse alone delivers trusted results with far less platform overhead. In practice, most large organizations run both patterns together, and table formats such as Apache Iceberg and Delta Lake increasingly bring warehouse-style transactions and schema enforcement directly to lake storage.

## Related Reading

- [What is a Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — A lakehouse combines the low-cost, flexible storage of a data lake with the transactions, schema, and performance of a data warehouse — one…
- [What is Apache HBase? Architecture and Features](/blog/apache-hbase/) — Apache HBase explained — the distributed NoSQL database built on HDFS, its data model, write and read paths, RegionServer architecture, row-key…
- [How do we Choose File Format in Big Data Framework?](/blog/file-format-big-data/) — How to choose a file format in a big data framework like Hadoop by weighing write, partial read, and full read performance along with…
- [Important Big Data Terms Everyone Should Know](/blog/important-big-data-terms/) — A glossary of important big data terms everyone should know — from AI, Avro, and batch processing to Hadoop, HDFS, MapReduce, NoSQL, Spark, and…
- [What is Big Data and Why it is important to understand? Introduction and Properties](/blog/big-data/) — An introduction to big data — what data is, how the field grew out of Google's MapReduce papers and Apache Hadoop, the three types of data, and…

## Key Takeaways

- A data lake stores raw and curated data centrally, with schema applied on read rather than on write.
- Layered zones — raw, curated, and consumption — keep the lake usable and prevent a data swamp.
- The lake holds structured, semi-structured, unstructured, and binary data on one scalable storage layer.
- Retained raw history enables reprocessing, backfills, and new use cases without re-extracting from sources.
- Cataloging, data quality checks, partition design, and access control determine whether the lake stays trustworthy.

## Resources

- Amazon Web Services, What Is a Data Lake? — https://aws.amazon.com/big-data/datalakes-and-analytics/what-is-a-data-lake/
- Microsoft Azure, Data Lake Storage Introduction — https://learn.microsoft.com/en-us/azure/storage/blobs/data-lake-storage-introduction
- Google Cloud, What Is a Data Lake? — https://cloud.google.com/learn/what-is-a-data-lake
- Apache Iceberg Documentation — https://iceberg.apache.org/docs/latest/
