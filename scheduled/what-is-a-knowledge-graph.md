---
title: "What is a Knowledge Graph?"
description: "What a knowledge graph is: entities, relationships, and properties, ontology design, RDF versus labeled property graphs, and how graphs are built and used."
pubDate: 2028-02-28
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "Knowledge Graphs"
draft: false
tags: ["artificial-intelligence", "databases", "data-modeling", "metadata"]
image: "/images/featured/what-is-a-knowledge-graph.jpg"
imageAlt: "What is a Knowledge Graph?"
---

This is a learning-oriented explainer based on public documentation and standards.

## Definition

A knowledge graph is a way of representing information as a network of facts about real-world things and how those things relate to each other. Instead of storing data only in tables with rows and columns, a knowledge graph stores entities and the relationships between them, so that connections are part of the data itself.

The basic building blocks are simple. A node, also called an entity, represents a thing: a person, a company, a product, a place, a document, or a concept. A relationship, also called an edge, represents how two nodes are connected: a person works for a company, a product belongs to a category, or a city is located in a country. Both nodes and relationships can carry properties, which are key-value details such as a person's name, a company's founding date, or the date a relationship started.

Because relationships are stored explicitly, a knowledge graph can answer questions involving paths and patterns, such as finding products supplied by companies in a particular region, or tracing how one component connects to others.

## Why Knowledge Graphs Matter

Many real questions are about connections, not isolated records. A table can store that an employee belongs to a department, but following several connections — employee to project, project to system, system to vendor — requires joining many tables.

A knowledge graph makes those connections directly traversable. You can start at one node and follow relationships outward without restructuring the data first. This is useful when the shape of the question changes often, or when data comes from several sources that describe the same entities in different ways.

Knowledge graphs also provide shared meaning. When different systems use the same entity for a customer, product, or location, the graph gives that entity a single place where information from multiple sources can be combined and kept consistent.

## Ontology and Schema Design

An ontology is the model that defines what types of entities exist in a graph, what relationships are allowed between them, and what properties they can have. In simpler terms, it is the schema and vocabulary of the graph.

Basic ontology design starts with questions the graph needs to answer. From those questions, you identify the main entity types, then the relationships that matter, then the properties needed to support filtering and display. For example, a graph for a support knowledge base might include Customer, Product, Ticket, and Article as entity types, with relationships such as PURCHASED, REPORTED, and DOCUMENTED_BY.

Good design keeps the model as small as the use case allows. Most practical graphs start with a narrow scope, prove value with real questions, and extend the ontology as new questions appear. The ontology also gives producers and consumers a shared definition of terms, reducing confusion when the same word means different things in different source systems.

## RDF Triples and Labeled Property Graphs

There are two common models for building knowledge graphs.

The Resource Description Framework, or RDF, represents facts as triples: a subject, a predicate, and an object. An example is "Ada Lovelace — worked on — Analytical Engine." RDF is a standard from the World Wide Web Consortium and is often paired with query languages and formal ontologies. It is widely used for data integration and linked open data, where shared standards matter.

A labeled property graph takes a slightly different approach. Nodes and relationships both have labels and can carry properties directly. This is the model used by Neo4j, a graph database that stores and queries property graphs using the Cypher query language. In Cypher, patterns are written in a readable form that resembles drawing the graph, which makes multi-step relationship queries straightforward to express.

Neither model is universally better. RDF emphasizes standards and formal semantics. Labeled property graphs emphasize a practical data model with properties on relationships and direct storage in a graph database. The choice usually depends on the tooling, standards requirements, and skills available.

## How Knowledge Graphs Are Built

Building a knowledge graph usually combines several methods.

Manual modeling comes first in many projects. Domain experts define the ontology and map source data to it. Existing structured data from databases and applications can then be loaded through transformation pipelines that create nodes and relationships according to that model.

Extraction pipelines handle unstructured sources such as documents. Rules and natural language processing can identify entities and relationships in text and add them to the graph.

Large language model-assisted extraction is a newer addition. A language model can read text and propose entities and relationships in a structured format, which speeds up extraction from varied documents. The output still needs validation, because models can miss entities or suggest relationships the text does not support. Human review and checks against source data remain part of a reliable pipeline. Maintenance is ongoing: entities need deduplication, changed facts need updating, and new sources need mapping to the ontology.

## Common Uses

Search and discovery benefit because entities and relationships help a system understand what a query is about, not just which words it contains, supporting results such as related entities alongside a direct answer.

Recommendation systems use graph connections to find items related through shared attributes, behavior, or categories.

Fraud detection uses graphs to look for suspicious patterns, such as accounts, devices, and transactions connected in unusual ways. The pattern across relationships is often the signal, rather than any single record.

Data integration uses the graph as a unifying layer across sources, linking records that refer to the same real-world entity.

Grounding large language model applications is a growing use. A knowledge graph can supply verified, structured facts and relationship paths as context for a model, which is the basis of GraphRAG approaches.

## Related Reading

- [Data modelling essentials](/blog/data-modelling/) — the modelling discipline behind graph schemas.
- [NoSQL databases overview](/blog/nosql-databases/) — where graph databases sit among data stores.
- [Metadata in data applications](/blog/metadata-data-applications/) — shared meaning across source systems.
- [What retrieval-augmented generation is](/blog/what-is-retrieval-augmented-generation/) — grounding model answers in structured facts.
- [Machine learning fundamentals](/blog/machine-learning/) — graph features for recommendation and fraud.
- [Databases for system design](/blog/databases-for-system-design/) — choosing storage by access pattern.

## Key Takeaways

- A knowledge graph represents information as entities, relationships, and properties, with connections stored as part of the data.
- An ontology defines the entity types, relationship types, and properties the graph uses.
- RDF represents facts as subject-predicate-object triples; labeled property graphs store labels and properties on nodes and relationships.
- Graphs are built through manual modeling, extraction pipelines, and increasingly language model-assisted extraction, with validation at each step.
- Common uses include search, recommendations, fraud detection, data integration, and grounding language model applications.
- Neo4j is one example of a graph database for storing and querying a knowledge graph, using the Cypher query language.

## Resources

- W3C — Resource Description Framework — https://www.w3.org/RDF/
- Neo4j Documentation — https://neo4j.com/docs/
- Schema.org — https://schema.org/
