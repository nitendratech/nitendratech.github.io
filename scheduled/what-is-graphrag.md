---
title: "What is GraphRAG?"
description: "What GraphRAG is: Microsoft Research retrieval over a knowledge graph from documents, with community summaries and local versus global search."
pubDate: 2028-03-27
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "RAG"
draft: false
tags: ["artificial-intelligence", "machine-learning", "data-engineering", "metadata"]
image: "/images/featured/what-is-graphrag.jpg"
imageAlt: "What is GraphRAG?"
---

This is a learning-oriented explainer based on Microsoft's public GraphRAG documentation.

GraphRAG is a retrieval-augmented generation approach developed by Microsoft Research in which the retrieval layer is a knowledge graph extracted from the source corpus itself. Instead of retrieving only the text chunks whose embeddings are closest to a question, as in a plain vector-based system, GraphRAG first uses a large language model to extract entities and relationships from the documents, organizes that graph into communities, and summarizes those communities. At query time, it retrieves from that structure, so answers can draw on relationships and themes that span many documents.

The name combines a graph, representing entities and their connections, and RAG, short for retrieval-augmented generation, in which a model generates an answer grounded in retrieved material.

## Why It Matters

Plain vector RAG works well when the answer sits in one or a few passages: embed the question, find similar passages, and pass them to a model. Its limits appear when the answer is not contained in any single passage.

Some questions are about the corpus as a whole — main themes, how topics relate, or patterns across many documents. The evidence is distributed, and retrieving the top few similar chunks returns fragments that may not represent the collection.

Other questions depend on connections. An entity may be important because it connects two groups or sits on a path between concepts, not because it is mentioned near the question's wording. Similarity search does not explicitly represent those connections, so connected but differently worded material can be missed.

GraphRAG was designed for these cases. By building an explicit graph and summaries before any question is asked, it gives retrieval access to structure — entities, relationships, and themes — in addition to raw text.

## How GraphRAG Works

The GraphRAG pipeline has an indexing phase, which runs once over the corpus, and a query phase for each question. Most of the additional work compared with plain vector RAG takes place during indexing.

### Text Units

Indexing begins by dividing documents into text units — analyzable chunks that are the source material for extraction. Their size is a design choice: large enough to contain meaningful entities and relationships, small enough that extraction stays focused and the graph can be traced back to source text.

### Entity and Relationship Extraction

Next, a large language model reads each text unit and extracts entities — people, organizations, places, concepts, and other named things — along with the relationships between them. The result is a knowledge graph in which entities are nodes and relationships are edges, each supported by descriptions drawn from the source text.

This step makes GraphRAG different from simply chunking and embedding documents: the corpus becomes a structured network that can be navigated, not only a collection of passages. Graph quality depends on extraction quality, so extraction prompt design and model choice are important configuration concerns.

### Community Detection

Once the graph is built, GraphRAG groups its nodes into communities — clusters of entities that are more densely connected to each other than to the rest of the graph. The approach uses hierarchical community detection, with the Leiden algorithm named in the documentation as the method for partitioning the graph.

Communities correspond, roughly, to topics or themes. A hierarchy allows viewing the graph at different levels — smaller communities for subtopics, larger ones for broad themes — and answering questions at different levels of generality.

### Community Summaries

For each community, the pipeline generates a summary with a large language model, describing its entities, relationships, and main points, based on the graph and source material.

These summaries are precomputed during indexing, organized by community and hierarchy level, so at query time the system can retrieve and combine the summaries relevant to a question instead of summarizing a large portion of the corpus on demand.

### Local and Global Search at Query Time

The documentation describes two main search modes. Local search is suited to questions about a specific entity or narrow topic. It starts from entities relevant to the question and expands through their graph neighborhood — related entities, relationships, and associated text units — to assemble focused context for the model.

Global search is suited to questions about the corpus as a whole. It draws on community summaries, typically at a chosen level of the hierarchy, and combines partial answers derived from those summaries into a final response. This mode is designed for thematic and sense-making questions, where no single passage contains the answer.

Specific, entity-centered questions call for local search; broad, corpus-wide questions call for global search.

## What GraphRAG Answers Better Than Plain Vector RAG

GraphRAG is most relevant for global and relationship-heavy questions — main themes in a collection, how a concept connects across sources, or the relationship between two groups discussed in many places — where the answer requires aggregating information from across the corpus.

For narrow factual questions answered in a single passage, plain vector RAG remains simpler and more appropriate. The two approaches address different question shapes rather than one replacing the other, and some systems combine them.

## Indexing Cost Considerations

The additional capability comes with additional indexing work. Plain vector RAG indexing mainly involves chunking and computing embeddings. GraphRAG indexing also involves large language model calls for entity and relationship extraction and for community summaries, plus graph processing for community detection.

As a result, indexing a large corpus with GraphRAG generally requires more processing time and model usage than vector indexing alone, and re-indexing is needed when the corpus changes substantially. Teams typically weigh those costs against the value of the global and relationship-based questions they need to answer, often starting with a bounded corpus.

## Related Reading

- [What retrieval-augmented generation is](/blog/what-is-retrieval-augmented-generation/) — the plain vector approach GraphRAG extends.
- [What large language models are](/blog/what-is-large-language-modelsllm/) — extraction and summarisation inside indexing.
- [Data modelling essentials](/blog/data-modelling/) — entities and relationships as a data model.
- [NoSQL databases overview](/blog/nosql-databases/) — graph storage among database choices.
- [Data pipeline design](/blog/data-pipeline/) — indexing pipelines and re-indexing costs.
- [Metadata in data applications](/blog/metadata-data-applications/) — structure that helps retrieval find meaning.

## Key Takeaways

- GraphRAG is Microsoft Research's retrieval-augmented generation approach that retrieves from a knowledge graph extracted from the source corpus.
- Its indexing pipeline creates text units, extracts entities and relationships with a large language model, detects communities using hierarchical methods such as the Leiden algorithm, and generates community summaries.
- Local search answers specific, entity-centered questions from graph neighborhoods, while global search answers corpus-wide questions from community summaries.
- It is designed for thematic, aggregating, and relationship-based questions that plain vector RAG handles poorly because the evidence is distributed.
- For single-passage factual questions, plain vector RAG remains simpler; GraphRAG indexing also involves more large language model processing than vector indexing alone.

## Resources

- GraphRAG Documentation — https://microsoft.github.io/graphrag/
- Microsoft Research — GraphRAG project — https://www.microsoft.com/en-us/research/project/graphrag/
