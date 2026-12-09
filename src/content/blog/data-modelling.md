---
title: "What is Data Modelling? Overview and Concepts"
description: "What data modelling is and why it matters — the three techniques (conceptual, logical, and physical data modelling) and the advantages of data modelling."
pubDate: 2022-02-09
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "data-modeling", "data-storage"]
image: "/images/featured/data-modelling.jpg"
imageAlt: "What is Data Modelling? Overview and Concepts"
---

Data modelling is the practice of defining what data an organization holds, how the pieces relate to one another, and what rules the data must obey. A data model is the documented result of that practice, usually expressed as diagrams, entity definitions, attribute lists, and relationship rules. An entity is a thing the business tracks, such as a customer, an order, or a product. An attribute is a property of an entity, such as a customer's email address. A relationship describes how entities connect, such as one customer placing many orders.

Teams model data because building tables directly from application screens or source files produces structures that are hard to query, hard to change, and easy to corrupt. A model forces the essential questions early. What does one row represent? Which values identify it uniquely? Which other data does it depend on? How does it change over time? Answering those questions on paper costs hours. Discovering the answers after pipelines, reports, and machine learning features depend on the tables costs months.

## Why Data Models Matter in Data Engineering

Data engineering moves data from operational systems into warehouses, lakehouses, and data products that analysts and applications consume. A warehouse is a database optimized for analytical queries over historical data. A lakehouse combines file-based storage with table management features such as transactions and schema enforcement. In both settings, the model determines whether consumers can trust and combine the data.

A clear model gives every dataset a defined grain. Grain means the exact meaning of one row, such as one row per order line per day. Grain errors are among the most damaging defects in analytics, because joining tables at mismatched grains silently multiplies or drops records and produces confident, wrong numbers. A documented model states the grain explicitly, names the keys that enforce it, and lets reviewers verify pipeline logic against it.

## Conceptual Data Modelling

The conceptual model is the highest level of abstraction. It identifies the major entities, their relationships, and the core business rules, without specifying attributes in detail or naming any technology. A conceptual model for retail might show customers, orders, products, and stores, with rules stating that an order belongs to one customer and contains one or more products.

Business stakeholders can read and correct a conceptual model without technical training, which is its purpose. It settles vocabulary before design begins. If sales, finance, and operations each mean something different by the word customer, the conceptual model exposes that disagreement while resolving it is still cheap. Skipping this stage does not avoid the disagreement. It embeds the disagreement into tables, where it surfaces later as irreconcilable reports.

## Logical Data Modelling

The logical model adds detail while remaining independent of any specific database product. It lists attributes for each entity, assigns business names and definitions, identifies primary keys and foreign keys, and states cardinality, which is the numeric relationship between entities, such as one-to-many or many-to-many. It also resolves many-to-many relationships through associative entities, because relational tables cannot represent them directly. An order and a product, for example, connect through an order line entity that also carries quantity and price.

Normalization is a central logical modelling discipline. Normalization organizes attributes so that each fact is stored once, in the table it describes, which prevents update anomalies where the same fact changes in one place but not another. Analytical models often denormalize deliberately, combining attributes into wide dimension tables to simplify queries and improve read performance. Neither choice is universally correct. Operational systems favor normalization for write integrity, while warehouses favor structures optimized for reading, and the logical model should record which choice was made and why.

Dimensional modelling is the best-known logical approach for analytics. It organizes data into fact tables, which hold measurable events such as sales transactions, and dimension tables, which hold descriptive context such as product, store, and date. The star schema arrangement, with one fact table joined directly to its dimensions, remains the default analytical pattern because queries stay simple and performance stays predictable.

## Physical Data Modelling

The physical model translates the logical model into an implementable design for a specific platform. It defines table and column names, data types, nullability, default values, partitioning, clustering or indexing, and constraints. Partitioning divides a large table into segments, commonly by date, so queries scan only relevant segments. Indexing creates auxiliary structures that speed up lookups on chosen columns, at the cost of storage and write overhead.

Physical decisions also cover data protection. The model should flag columns that hold personal or confidential information, state how those columns are masked, encrypted, or access-controlled, and record retention rules. Security details belong in the model rather than in tribal knowledge, because pipeline developers, analysts, and auditors all need the same answer about which fields require protection.

The physical model is the direct input to data definition language, or DDL, which is the set of statements that create tables and related objects. Modern teams manage DDL as version-controlled code and generate or validate it against the model, so the deployed schema and the documented design cannot drift apart silently. Schema drift, meaning unrecorded differences between the documented and actual structure, breaks pipelines and erodes trust in documentation. Treating the model and the DDL as one reviewed artifact prevents it.

| Modelling level | Audience | Main content | Technology specific |
| --- | --- | --- | --- |
| Conceptual | Business and technical leaders | Entities, relationships, business rules | No |
| Logical | Data engineers and analysts | Attributes, keys, cardinality, normalization | No |
| Physical | Platform and pipeline engineers | Types, partitioning, indexes, security, DDL | Yes |

## Advantages of Data Modelling

A disciplined modelling practice delivers concrete advantages. It helps an organization manage data consistently, because shared definitions replace per-team interpretations. It visualizes data and its flow, which lets management and engineering discuss the same picture instead of competing assumptions. It improves communication across lines of business, because entities and relationships carry agreed names and meanings.

Modelling also protects data quality. Defining attributes, allowed values, keys, and relationships before building pipelines lets teams write validation checks against explicit rules, reject or quarantine records that violate them, and measure quality objectively. Organizing data before creating the database reduces rework, because structural mistakes surface in review rather than in production incidents.

## Common Modelling Pitfalls

Teams should avoid modelling only the current report. A model built for one dashboard usually fails the next question and forces a rebuild. Modelling the business domain, with its entities and events, supports questions nobody has asked yet. Teams should also avoid copying source system structures unchanged into the warehouse. Source schemas reflect application transaction needs, complete with codes, abbreviations, and historical accidents, and analytical consumers need business-meaningful structures instead.

History handling deserves explicit design. When a customer's address or a product's category changes, the business must decide whether reports should show the current value or the value at the time of the event. Slowly changing dimension techniques record that decision in the model. Leaving it undecided guarantees that two reports built at different times will disagree, with no documentation to explain why.

## Related Reading

- [The Modern Data Stack: Empowering Data-Driven Organizations](/blog/modern-data-stack/) — What a modern data stack is, its key components — data sources, integration, warehouse, modelling, transformation, visualization, and governance —…
- [Skills Needed For Data Scientist](/blog/skills-data-scientist/) — The skills and concepts needed to start a career as a Data Scientist — statistics, statistical modelling, R, Python, data mining, and…
- [What is Metadata in a Data Warehouse?](/blog/metadata-data-warehouse/) — What metadata is in a data warehouse — the benefits of using it, the technical, business, and operational types, and the major kinds of metadata…
- [Understanding difference between Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — Stateless and stateful systems compared — how each processes requests and manages session data, their characteristics, advantages, and use cases…
- [What is Database Normalization?](/blog/database-normalizations/) — Database normalization explained — organizing data into smaller, well-structured relations to remove redundancy and anomalies, the common normal…
- [What is Kubernetes?](/blog/learn-kubernetes/) — Kubernetes (k8s) explained — what the open-source container orchestration platform does, its declarative configuration model, why it is popular,…

## Key Takeaways

- Data modelling defines entities, attributes, relationships, and rules before tables and pipelines are built.
- Conceptual models settle business vocabulary, logical models define structure independent of technology, and physical models specify the platform implementation.
- Grain, keys, and cardinality must be explicit, because mismatched grain silently corrupts analytical results.
- Models act as contracts that support data quality checks, impact analysis, governance, and faster onboarding.
- History handling and security classification belong in the model, not in undocumented team knowledge.

## Resources

- Microsoft Learn: Dimensional Modeling — https://learn.microsoft.com/en-us/power-bi/guidance/star-schema
- PostgreSQL Documentation: Data Definition — https://www.postgresql.org/docs/current/ddl.html
