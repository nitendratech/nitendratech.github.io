---
title: "What is the Iceberg REST Catalog?"
description: "The Iceberg REST Catalog specification explained: how engines talk to catalogs over REST, what the specification covers, and what it leaves out."
pubDate: 2027-06-07
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "Data Lakehouse"
draft: false
tags: ["data-lake", "metadata", "rest-api", "file-formats", "cloud-computing"]
image: "/images/featured/what-is-the-iceberg-rest-catalog.jpg"
imageAlt: "What is the Iceberg REST Catalog?"
---

The Iceberg REST Catalog is an open specification that defines how clients — query engines, processing frameworks, and tools — communicate with an Apache Iceberg catalog over HTTP. Apache Iceberg is a table format for large analytic datasets stored in object storage or distributed file systems. Its tables are described by metadata files that track schemas, partitions, and snapshots. A catalog is the component that knows, for each named table, which metadata file is current. The REST catalog specification standardizes the network interface to that component, so an engine does not need a custom integration for every catalog implementation.

Before this specification was widely adopted, engines often connected to catalogs in ways tied to a specific backend. A team might configure a Hadoop-style catalog, a Hive metastore, or a cloud-specific catalog, and changing the catalog could mean changing client configuration and behavior in each engine. The REST specification moves that variation behind a single HTTP API. Any catalog server that implements the specification correctly, and any client that speaks it correctly, should be able to work together for the operations the specification covers.

## Why It Matters

The main value is separation of concerns. The engine focuses on planning and executing queries. The catalog service focuses on storing table references, coordinating commits, applying access decisions, and, in many implementations, providing scoped access to storage. That separation makes a multi-engine lakehouse more realistic: Apache Spark, Apache Flink, Trino, and other engines that support the REST catalog can point at the same catalog service instead of each maintaining its own metadata view.

It also matters for operations. A REST catalog is a network service, so it can be deployed, scaled, authenticated, and monitored independently of the engines that use it. Catalog teams can upgrade the catalog implementation without requiring every client to embed a new library in the same way older, tightly coupled integrations sometimes required. For platform teams supporting several engines and several teams, that operational boundary is one of the specification's most useful properties.

A third reason is governance. When all access passes through one API, the catalog becomes a natural enforcement point. Implementations can check whether a caller may load, create, or commit to a table, and they can vend temporary credentials scoped to a table's storage location instead of expecting engines to hold broad, long-lived object storage credentials.

## How It Works

A client starts by learning the catalog's configuration. The specification defines an endpoint that returns server configuration, including defaults and overrides the client should apply. From there, the client works with namespaces and tables. Namespaces are logical containers, similar in spirit to databases or schemas, and they can be nested depending on the implementation. The API covers creating, listing, loading, and dropping namespaces, and setting namespace properties.

For tables, the core operations are listing tables in a namespace, creating a table, loading a table's current metadata, checking whether a table exists, renaming tables, and dropping tables. Loading a table returns the metadata the engine needs to plan reads — including the current snapshot and the locations of metadata files — so the engine can then read data files directly from storage.

Writing is the most important part to understand. When an engine writes new data, it does not edit files in place. It writes new data files and prepares new metadata describing a new snapshot. It then asks the catalog to commit that change. The commit request includes requirements that assert what the client believed the table state was when it started — for example, that the current snapshot is still the one it based its work on. The catalog checks those requirements and, if they hold, atomically updates the table's pointer to the new metadata. If another writer committed first and a requirement no longer holds, the commit fails and the writer must retry based on the newer state. This optimistic concurrency model is how Iceberg avoids a central lock manager while still preventing lost updates.

Authentication and authorization are handled at the HTTP layer, following common patterns such as bearer tokens, with the exact identity system depending on the catalog implementation. The specification also defines standard error responses, so clients can distinguish a missing table from a conflict, a validation failure, or a permission problem and react appropriately.

## What the Specification Does Not Do

The REST catalog is not a query engine. It does not read data files for you, run SQL, or optimize queries. It returns metadata; the engine does the data work.

It is also not a complete governance product by itself. The specification defines the protocol, but features such as user management, role design, audit reporting, and credential vending policies belong to the implementation — for example, an open-source catalog server such as Apache Polaris, or a managed catalog offered by a platform or cloud provider. Two servers can both implement the REST specification and still differ meaningfully in governance, deployment, and extra features, including views and other extensions that have been added to the specification over time.

Finally, support varies by client and version. An engine may support reading through the REST catalog before it supports every write operation, table maintenance operation, or newer feature such as views. Checking the current documentation for both the engine and the catalog implementation is a necessary step, not a formality.

## When to Use It

The REST catalog is a strong default candidate when more than one engine needs shared Iceberg tables, or when a team wants freedom to change catalog implementations without reworking every client. It is less essential for a single-engine setup where a simpler catalog already works.

## Related Reading

- [RESTful Web Services](/blog/restful-web-services/) — The API style the specification uses.
- [HTTP Methods in REST](/blog/http-methods-rest/) — Verbs behind catalog operations.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — Architecture the catalog serves.
- [Metadata in a Data Warehouse](/blog/metadata-data-warehouse/) — Metadata management in analytical systems.
- [Big Data Storage Formats](/blog/big-data-storage-formats/) — Formats catalogs coordinate.
- [Metadata Governance in Big Data](/blog/metadata-governance-bigdata/) — Governing the metadata catalogs expose.

## Key Takeaways

- The Iceberg REST Catalog is an open HTTP specification for how clients talk to an Iceberg catalog, not a catalog product itself.
- It standardizes namespace and table operations, table loading, and atomic commits based on requirements and optimistic concurrency.
- Engines read data files directly from storage; the catalog supplies metadata and coordinates who may change it.
- Governance, credential vending, and deployment are properties of the implementation, such as Apache Polaris, not of the specification alone.
- Verify read and write support in the current documentation for your specific engine and catalog versions before adopting it.

## Resources

- Apache Iceberg documentation — https://iceberg.apache.org/docs/latest/
- Apache Polaris on GitHub — https://github.com/apache/polaris
