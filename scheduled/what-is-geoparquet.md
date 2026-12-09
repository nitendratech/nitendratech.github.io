---
title: "What is GeoParquet?"
description: "GeoParquet is a specification for storing geospatial vector data in Apache Parquet files, with standard geospatial metadata inside the file."
pubDate: 2028-12-20
author: "nitendratech"
category: "Data Engineering"
subcategory: "Geospatial"
draft: false
tags: ["data-engineering", "file-formats", "data-lake", "big-data"]
image: "/images/featured/what-is-geoparquet.jpg"
imageAlt: "What is GeoParquet?"
---

GeoParquet is a specification for representing geospatial vector data in Apache Parquet. It does not define a new file format from scratch. Instead, it defines how geometry columns and geospatial metadata should be stored inside a standard Parquet file, so that different tools can read the same file and interpret its geometries in the same way.

A regular Parquet file is a columnar storage format widely used in data lakes and lakehouses. Without a shared convention, one tool might store a geometry as an opaque binary column and another tool would have no reliable way to know what it represents, what coordinate reference system it uses, or how it is encoded. GeoParquet addresses that gap with embedded metadata.

## Why It Matters

Geospatial data has historically moved between systems in formats designed for exchange or for desktop use, such as GeoJSON and shapefiles. GeoJSON is readable and widely supported, but it is row-oriented text and becomes inefficient for large analytical datasets. Shapefiles are a long-standing standard with well-known limitations, including multiple sidecar files and constraints inherited from their age.

Analytical platforms, meanwhile, standardized on Parquet for large tabular data because it is columnar, compressed, and supports predicate filtering and column pruning. If location data is going to live in a lakehouse alongside other analytical tables, there is a practical need for location data to follow the same storage pattern without losing its spatial meaning.

GeoParquet matters because it tries to bridge those two worlds: keep the efficiency and ecosystem of Parquet, and add enough standard geospatial information for spatial tools to use the data correctly.

## How GeoParquet Works

The core idea is metadata stored in the Parquet file itself. The GeoParquet metadata describes the geometry columns in the file. For each geometry column, it can record information such as the encoding used, the geometry types present, the coordinate reference system, and summary information about the extent of the data.

Geometry values themselves are typically stored using well-known binary encoding, commonly referred to as WKB, in a binary column. Other encodings have been discussed and added as the specification has evolved, so writers and readers should be checked against the version of the specification they claim to support.

That metadata is what makes the file self-describing. A reader that understands GeoParquet can open the file, discover which column holds the geometry, understand how to decode it, and know which coordinate reference system the coordinates are expressed in. A reader that does not understand GeoParquet still sees a valid Parquet file, although it will treat the geometry column as plain binary data without spatial meaning.

Because the underlying format is Parquet, the usual lakehouse benefits apply. Queries that only need a few non-geometry columns can read only those columns. Compression and encoding options from Parquet remain available. Files can be partitioned in a dataset layout alongside other Parquet tables, and engines that already read Parquet have a clearer path to adding spatial support than they would with an entirely separate format.

GeoParquet covers vector data, points, lines, and polygons with attributes. It is not a format for raster data such as satellite imagery grids, and it is not a transactional table format. It does not by itself provide the table-level features of formats and systems built on top of Parquet, such as schema evolution rules, time travel, or atomic commits. Those concerns belong to the table format or catalog layer above the files.

## Tool Support and Current Status

Tool support is the area to describe carefully. GeoParquet is an emerging standard, not a universally finished one. Support exists across a growing part of the geospatial and data engineering ecosystem, including libraries and engines in the Python geospatial stack and distributed processing tools that work with Parquet, but the level of support varies. Some tools read and write GeoParquet fully, some read it with limitations, and some do not support it at all.

The specification itself has also evolved through versions, which means a file written to one version and a reader built for another may not align perfectly on every detail, particularly around newer encoding options and metadata fields.

For a data engineer evaluating GeoParquet today, the practical approach is narrow and test-based: confirm that the specific writing tool and the specific reading tool in the pipeline both support the same specification version, test with geometries that represent the real data including polygons and multi-geometries, and verify that the coordinate reference system survives a full round trip.

Where that testing passes, GeoParquet is a reasonable choice for storing analytical geospatial data in a lakehouse. Where a required tool does not support it, GeoJSON, a database table, or another established format may still be the safer interchange choice for that step.

It is also worth keeping expectations plain. Adopting GeoParquet does not solve spatial indexing, query performance, or data quality on its own. It is a storage specification. Partitioning strategy, file sizing, and the query engine's spatial capabilities still determine how well a pipeline performs.

## A Simple File Example

Suppose we store city boundaries in a lakehouse. Each row holds a city name, a population value, and a polygon. In a plain Parquet file, the polygon is just a binary column. A reader does not know which column holds geometry, or which coordinate reference system the polygon uses.

GeoParquet fixes this by writing metadata into the file. The metadata names the geometry column, the coordinate reference system, and the geometry types. A reader that understands the specification can then open the file and treat it as spatial data without extra instructions from us.

This matters when files move between teams and tools. We can write the file with one tool and read it with another, and both sides agree on what the geometry column means. Without the standard, each team invents its own convention, and the next team must guess.

We should still test our exact writer and reader together before we depend on the format. Support is growing, but it is not equal in every tool. A small test file with our real geometry types will show problems early, while the fix is still cheap.

## Related Reading

- [file formats in big data](/blog/file-format-big-data/) - how formats differ.
- [big data storage formats](/blog/big-data-storage-formats/) - storage choices at scale.
- [columnar data storage](/blog/columnar-data-storage/) - why Parquet reads only needed columns.
- [Spark SQL](/blog/apache-spark-sql/) - querying Parquet files with SQL.
- [data compression in Hadoop](/blog/data-compression-hadoop/) - compression and file size.
- [lakehouse architecture](/blog/what-is-lakehouse-architecture/) - where GeoParquet files live.

## Key Takeaways

- GeoParquet is a specification for storing geospatial vector data in Apache Parquet, using embedded metadata to describe geometry columns.
- Geometries are stored in the file, typically as well-known binary, along with their coordinate reference system and geometry types.
- It fits the lakehouse because it keeps Parquet's columnar storage, compression, and column pruning while adding spatial meaning.
- It is an emerging standard with growing but uneven tool support, the writer and reader in a specific pipeline should be tested together.
- GeoParquet is for vector data storage only; it does not provide raster support or transactional table features on its own.

## Resources

- GeoParquet specification — https://geoparquet.org/
- Apache Parquet documentation — https://parquet.apache.org/docs/
