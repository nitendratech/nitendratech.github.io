---
title: "What is Apache Sedona?"
description: "Apache Sedona adds distributed geospatial processing to Apache Spark and Apache Flink, with spatial types, functions, partitioning and spatial joins."
pubDate: 2028-11-06
author: "nitendratech"
category: "Data Engineering"
subcategory: "Geospatial"
draft: false
tags: ["data-engineering", "apache-spark", "big-data", "distributed-systems"]
image: "/images/featured/what-is-apache-sedona.jpg"
imageAlt: "What is Apache Sedona?"
---

Apache Sedona is an open-source distributed computing system for processing large-scale spatial data. It extends Apache Spark and Apache Flink with spatial data types, spatial functions, and spatial query optimization, so that geospatial workloads can run across a cluster instead of on a single machine.

In practical terms, Sedona lets a data team load points, lines, and polygons into a distributed engine, express questions in SQL or in code, and run operations such as spatial joins, distance calculations, and containment checks at a scale that desktop geographic information system tools and single-node databases are not designed to handle.

## Why It Matters

A large share of operational data has a location component. Delivery events, vehicle telemetry, sensor readings, store locations, service boundaries, weather observations, and mobile application events all carry coordinates. Answering questions about that data often means asking spatial questions: which points fall inside this boundary, which two datasets are close to each other, or how many events happened near a given place.

Standard distributed engines are good at filtering by time, customer, or region stored as a plain column. They are not, by default, good at geometry. Without spatial support, a join between two large location datasets can become a very expensive cross comparison, because proximity is not the same as equality on a key.

Sedona matters because it brings that spatial logic into the same Spark and Flink pipelines teams already use for other large-scale processing, rather than requiring a separate, disconnected system for every geospatial task.

## How Apache Sedona Works

Sedona adds several layers on top of its host engine.

First, it provides spatial data types and a spatial SQL API. Users can work with geometry types and use functions for common operations, such as creating a point from longitude and latitude, testing whether one geometry contains another, computing distance, buffering a shape, or checking intersection. The same ideas are also available through DataFrame and dataset-style APIs in supported languages.

Second, it provides spatial partitioning and indexing. Spatial data does not distribute evenly the way a sequential identifier often does. Cities cluster, coastlines concentrate points, and large rural areas may be sparse. If data is partitioned without regard to location, a spatial query may scan far more data than it needs. Sedona can partition data by spatial layout and build indexes within partitions, so a query can skip partitions that cannot match and search more efficiently inside the partitions that remain.

Third, it supports spatial joins. A spatial join matches rows from two datasets based on a spatial relationship, for example points inside polygons, lines intersecting areas, or features within a given distance. This is one of the most common reasons to use a tool like Sedona, because spatial joins on large datasets are where naive approaches break down first. Partitioning, indexing, and broadcast choices for smaller reference datasets all affect whether such a join completes in a reasonable time.

Fourth, it works with common spatial and lakehouse formats. Depending on configuration and engine, that can include formats such as GeoJSON, shapefiles, GeoParquet, Apache Parquet, and other sources that can be read into Spark or Flink. Exact format support and options should be checked in the current documentation for the version in use, because readers and writers evolve between releases.

Sedona runs in two main modes: on Apache Spark for batch and interactive processing, and on Apache Flink for stream-oriented processing. The choice follows the host engine choice more than the spatial logic itself. Teams already standardized on Spark would typically evaluate the Spark integration first.

## Where Apache Sedona Fits, and Where It Does Not

Sedona is a specialist tool. That is its honest status today. Most data platforms do not need distributed geospatial processing every day, and many location questions are small enough for a relational database with spatial extensions, such as PostgreSQL with PostGIS, or for a cloud data warehouse with built-in geography functions.

Sedona becomes relevant when the data volume, the size of the spatial join, or the existing Spark or Flink pipeline makes those simpler options a poor fit. Examples include very large telemetry or event datasets, repeated joins against large boundary datasets, or a lakehouse pipeline where the spatial step is one stage in a larger distributed job.

It also adds operational complexity. A team needs to understand coordinate reference systems, geometry validity, partitioning strategy, and skew from clustered data. Choosing the wrong partitioning or ignoring invalid geometries can produce slow jobs or incorrect results, just as with any spatial system. Sedona does not remove the need for geospatial basics; it assumes them.

There is also an ecosystem consideration. Because Sedona is a niche within the broader Spark and Flink ecosystems, hiring, examples, and internal expertise will be thinner than for core Spark SQL or general data modelling tools. That does not make it a poor choice, but it should be an explicit factor in an adoption decision.

## A Simple Spatial Join Example

Suppose we have delivery events with latitude and longitude, and we have city boundary polygons. We want to know which city each delivery belongs to. In plain SQL, we cannot join on equality, because a point is not equal to a polygon. We need a spatial test, such as whether the polygon contains the point.

The following example shows the idea in Sedona SQL form. Function names can differ by version, so we should check the documentation for the version we use.

```sql
SELECT d.delivery_id, c.city_name
FROM deliveries d
JOIN cities c
  ON ST_Contains(c.boundary, ST_Point(d.longitude, d.latitude))
```

On a small dataset, a database can run this query without trouble. On a very large dataset, the join needs spatial partitioning. Without it, every point may be compared with too many polygons, and the job becomes slow.

We also need to check the coordinate reference system before we join. If one dataset uses one system and the other dataset uses a different system, the result can be wrong even when the query runs without an error. This is a data quality problem, not a compute problem.

For most teams, my advice is simple. Use the geography functions in the warehouse or database first. Move to Sedona when the data volume or the join size makes that option too slow or too costly.

## Related Reading

- [Apache Spark](/blog/apache-spark/) - the engine Sedona extends.
- [Spark SQL](/blog/apache-spark-sql/) - how we query spatial data with SQL.
- [big data storage formats](/blog/big-data-storage-formats/) - formats for large spatial datasets.
- [file formats in big data](/blog/file-format-big-data/) - choosing a format for geometry data.
- [data locality in Spark](/blog/data-locality-spark/) - why data placement affects job time.
- [parallelism in Apache Spark](/blog/parallelism-apache-spark/) - how work is split across executors.

## Key Takeaways

- Apache Sedona adds distributed geospatial processing to Apache Spark and Apache Flink, including spatial types, functions, and SQL support.
- Its main value is in large spatial joins, spatial partitioning, and indexing, where naive comparisons do not scale.
- It works with common spatial and lakehouse formats, but exact support should be confirmed against the documentation for the version in use.
- It is a specialist, niche tool, appropriate when simpler database or warehouse geography features are no longer enough.
- Correct results still depend on fundamentals: coordinate reference systems, valid geometries, and handling clustered, skewed spatial data.

## Resources

- Apache Sedona documentation — https://sedona.apache.org/latest/
- Apache Spark SQL documentation — https://spark.apache.org/docs/latest/sql-programming-guide.html
