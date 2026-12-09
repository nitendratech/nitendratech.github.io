---
title: "What are the Sources of Big Data and How it gets generated?"
description: "The main sources of big data — IoT sensors, social media, digital media, transactions, healthcare, and more — and how they fall into machine, people, and organization categories."
pubDate: 2017-07-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Big Data Fundamentals"
draft: false
tags: ["data-engineering", "big-data", "programming"]
image: "/images/featured/big-data-sources.jpg"
imageAlt: "What are the Sources of Big Data and How it gets generated?"
---

Digital [data](/blog/data-explained/) is now generated in every sector of the economy, by every organization that runs software, and by most of the devices people carry. [Big data](/blog/big-data/) is no longer a topic for a few specialists. Leaders in retail, healthcare, finance, manufacturing, and government all depend on data that arrives continuously, in many formats, from systems they only partly control. Understanding where that data comes from is the first step in building pipelines that can collect it reliably.

Data grows because the cost of capturing it keeps falling. Sensors, storage, and cloud computing are inexpensive enough that organizations record events they once discarded. A retailer logs every click, a vehicle reports its position, and a payment system stores every authorization. Before an organization can extract insight, it must first collect data from these sources, land it somewhere durable, and keep track of what each record means. This post covers the main sources of big data, how the data is generated, and how sources group into three categories: machines, people, and organizations.

## Main Sources of Big Data

Big data originates from many sources, and each source has its own volume, velocity, and format. The most common ones are listed below.

- **Climate and environmental sensors** — [Internet of Things (IoT)](/blog/internet-of-things/) devices measure temperature, rainfall, air quality, and soil conditions at fixed intervals.
- **Digital pictures** — photo-sharing platforms and phone cameras produce image files with embedded metadata such as time and location.
- **Digital audio** — streaming services such as Spotify and Apple Music generate listening events as well as the audio files themselves.
- **Digital video** — services such as Netflix and YouTube store video files and record playback events for every viewer.
- **Social media** — platforms such as Facebook, Instagram, and WhatsApp capture posts, reactions, messages, and social connections.
- **Retail and e-commerce** — stores and websites such as Amazon, Target, and Walmart record orders, carts, searches, and product views.
- **Financial transactions** — invoices, receipts, payments, and account movements create structured records with strict accuracy requirements.
- **Mobile phone signals** — phones emit GPS positions and connect to cell towers, producing location and network data for carriers such as Verizon, T-Mobile, and AT&T.
- **Industrial sensors** — refineries, power plants, and seismic exploration equipment stream measurements from physical processes.
- **Healthcare data** — claims, medical records, and device readings accumulate across hospitals, insurers, and public programs such as Medicare.
- **Government data** — agencies publish census results, weather observations, transport statistics, and regulatory filings.
- **Web behavior** — cookies, clickstreams, and search logs record how visitors move through websites and applications.

Notice that several entries produce two kinds of data at once. A video platform stores large media files and also generates small, high-volume events about who watched what, for how long, and on which device. The files dominate storage cost, while the events dominate analytical value. A data engineer plans for both: object storage for the media, and a streaming or batch pipeline for the events that describe it.

## How Big Data Gets Generated

Sources differ less in what they record than in how the recording happens. Three generation patterns explain most pipelines.

**Continuous streams** come from sensors, phones, and applications that emit events as things happen. A temperature sensor reports every minute whether or not anyone is watching. These sources need ingestion that never sleeps, handles late and out-of-order records, and can replay a window of data when a downstream job fails. Message queues and streaming platforms exist for exactly this pattern.

**Transactional records** come from systems that process business operations: an order is placed, a payment clears, a claim is filed. Each record represents a committed change in a database. These sources are usually structured and accurate, but they sit inside operational systems that cannot be slowed down by analytical queries. Change data capture, which reads the database transaction log, is the standard way to copy them out safely.

**Human-generated content** comes from people typing, posting, photographing, and recording. It is the least structured source: text arrives in many languages, images carry no schema, and quality varies from careful to careless. Pipelines for this data invest heavily in parsing, classification, and moderation before the content becomes usable for analysis.

| Pattern | Typical sources | Format | Main pipeline concern |
| --- | --- | --- | --- |
| Continuous streams | Sensors, GPS, clickstreams | Small events, high volume | Ordering, late data, replay |
| Transactions | Orders, payments, claims | Structured rows | Accuracy, safe extraction |
| Human content | Posts, photos, video, audio | Unstructured files and text | Parsing, quality, storage cost |

## Categories of Sources of Big Data

All of these sources fall into three main categories, based on who or what creates the data.

- **Machines** — sensors, meters, vehicles, servers, and applications generate data automatically, at high speed, without human involvement. Machine data is voluminous and regular, which makes it well suited to streaming pipelines and time-series storage.
- **People** — individuals generate data through social media, messages, searches, purchases, and the devices they carry. People data is rich in meaning but messy in format, and it carries privacy obligations that machine data usually does not.
- **Organizations** — companies and governments generate data through their operations: transactions, inventory movements, claims, filings, and records. Organization data is typically structured, governed, and retained for years because audits and regulations require it.

![Knowledge Wisdom Diagram](/images/knowledge_wisdom_pyramid.png)

**Knowledge Wisdom Diagram**

The category predicts the engineering work. Machine sources demand throughput and time handling. People sources demand parsing, identity resolution, and consent management. Organization sources demand accuracy, lineage, and retention controls. A platform that treats all three identically will over-engineer one and under-protect another. Classifying a new source before building its pipeline is a small step that prevents expensive redesign later.

## Why the Source Matters for Pipeline Design

Two properties of a source decide most design choices: how fast data arrives and how much the format can be trusted. A sensor stream that arrives every second needs buffering and partitioning by time, or queries will scan far more data than they should. A monthly government file needs neither; it needs schema checks and a clear record of which version was loaded. Designing for the actual source, rather than for an imagined worst case, keeps pipelines simple and costs predictable.

Trust matters just as much. Transactional data from a payment system can usually be taken at face value, because the source system enforced its rules before committing. Social media text cannot. It needs deduplication, language detection, and filtering before analysis. The same applies to identifiers: a source that emits stable keys joins cleanly with other datasets, while a source with free-text names requires matching logic and manual review. Asking how a source generates keys, handles corrections, and signals deletions belongs in the first design conversation, not after the first incident.

Privacy follows the source as well. Healthcare records, location traces, and payment details are regulated, so access control and retention limits belong in ingestion from the start, not after collection.

## Related Reading

- [Top Big Data Interview Questions](/blog/big-data-interview-questions/) — Common big data interview questions and answers for Data Engineer and Software Engineer roles — what big data is, its sources, the five Vs, types,…
- [Big Data Technology in Agriculture](/blog/big-data-agriculture/) — How big data is used in agriculture — smart farming and precision agriculture, big data sources and analysis techniques by agricultural area, and…
- [Big Data Tutorial](/blog/big-data-tutorial/) — An index of Big Data tutorials — Big Data basics, advanced topics, Big Data uses, Apache Pig, Apache HBase, and Big Data technologies — with links…

## Key Takeaways

- Big data comes from sensors, media platforms, social networks, retail and financial transactions, healthcare, government, and everyday web behavior.
- Data is generated as continuous streams, transactional records, or human-created content, and each pattern needs different ingestion design.
- Sources group into machines, people, and organizations, and the category predicts the main engineering concerns.
- Arrival speed, format trust, identifier quality, and privacy obligations should shape the pipeline before any tool is chosen.

## Resources

- NIST Big Data Interoperability Framework — https://www.nist.gov/programs-projects/nist-big-data-interoperability-framework
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- AWS, What is Big Data? — https://aws.amazon.com/big-data/what-is-big-data/
