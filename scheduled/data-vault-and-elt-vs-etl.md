---
title: "Data Vault and ELT vs ETL"
description: "Data Vault explained through hubs, links, and satellites, with ELT versus ETL compared on load order, lakehouse layers, auditability, and model fit."
pubDate: 2027-08-09
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Modeling"
draft: false
tags: ["data-modeling", "etl", "data-warehouse", "data-engineering", "databases"]
image: "/images/featured/data-vault-and-elt-vs-etl.jpg"
imageAlt: "Data Vault and ELT vs ETL"
---

## Two Questions Interviewers Keep Asking

Two modeling questions come up again and again in data engineering interviews, and the live posts on this site name both without explaining them. The first: what is the difference between ETL and ELT, and when do you pick one? The second: what is Data Vault, and why would anyone model data that way? They share one root: where does transformation happen, and how do you keep history when sources change underneath you?

**The trade-off to say out loud:** "ETL controls what lands. ELT preserves what landed. Data Vault preserves how it changed. Pick by the problem, not by fashion."

## ETL: Transform Before You Load

**Definition:** ETL — extract, transform, load — pulls data out of source systems, transforms it in a separate processing engine, and only then loads the finished result into the warehouse. The warehouse receives clean, modeled data and nothing else.

**Worked example:** A nightly Spark job pulls orders from a SaaS billing API, joins a customer reference file, converts currencies to USD, drops test orders, validates that every order has a customer, and writes a clean `orders` table into the warehouse. Records that fail validation never reach the warehouse — they land in an error table for someone to fix.

**What ETL is good at:** Control. Sensitive data can be masked or tokenized before it ever touches the warehouse, which matters when the warehouse is shared with analysts. And when the warehouse is expensive per query — a legacy appliance, for example — doing the heavy work outside keeps the bill down.

**What ETL costs:** The raw data is gone. If the transformation had a bug, or the business later wants the original values, you cannot recompute — you have to go back to the source, and the source may have moved on. ETL also couples ingestion to transformation: a transform change breaks the load.

**The trade-off to say out loud:** "ETL buys control and cleanliness at the cost of the raw data. Once you transform before loading, you cannot go back."

## ELT: Load First, Transform Later

**Definition:** ELT — extract, load, transform — loads the raw data into the target platform first, then transforms it there, using the platform's own compute. The raw data stays, and transformation becomes a second step that can be re-run.

**Worked example:** The same nightly orders job, done the ELT way. A lightweight loader copies the raw JSON from the billing API into a bronze table in the lakehouse — no joins, no currency conversion, no filtering. Then a dbt project runs SQL models on top of it — cleaning, joining customers, converting currencies — and writes the gold `orders` table. If the currency logic changes, you change the dbt model and re-run it — the bronze data is still there, untouched.

**What ELT is good at:** Recovery and iteration. Raw data is preserved, so a bad transform is a re-run, not a data loss incident. Transformation happens in SQL, in the same platform analysts use, so more people can read and change it. And ingestion stays simple — the loader does not care about business rules, so new sources land in hours instead of weeks.

**What ELT costs:** The raw data lives in the platform, so governance has to be stronger — access control must keep raw tables away from people who should only see gold. Transformation compute also runs on the warehouse, which is fine on a lakehouse with cheap Spark but expensive on one that bills per query.

**The trade-off to say out loud:** "ELT buys recoverability and speed of iteration at the cost of governance discipline. Raw data in the platform is an asset only if access is controlled."

## ELT vs ETL: Head to Head

| Aspect | ETL | ELT |
|---|---|---|
| Order of operations | Transform, then load | Load, then transform |
| Raw data preserved | No — only the result lands | Yes — bronze keeps the original |
| Transform engine | Separate (Spark, Airflow, custom code) | The target platform (SQL, dbt, Spark SQL) |
| Fixing a bad transform | Re-extract from source | Re-run the transform on bronze |
| Sensitive data handling | Mask before it lands — strong by default | Needs access control on raw tables |
| Ingestion speed for new sources | Slower — transform must be built first | Faster — loader is dumb and generic |
| Best fit | Legacy warehouses, strict pre-load masking | Lakehouses, cloud warehouses, fast iteration |

**The trade-off to say out loud:** "ELT is the default on a lakehouse. ETL is the answer when the target cannot be trusted with raw data, or when the target charges so much per query that transforming elsewhere is cheaper."

## ELT and the Lakehouse: Bronze, Silver, Gold

**Definition:** The medallion architecture is ELT made concrete. Bronze is the load step: raw data, as it arrived, immutable. Silver cleans, deduplicates, and conforms. Gold is business-ready and modeled.

**How it maps:** Bronze exists because ELT loads first — the raw landing zone is the whole point. Silver is where data quality gates run: schema enforcement, deduplication, surrogate keys. Gold is where the star schema lives (the star schema pattern covered in the related reading below).

**Worked example:** Clickstream events arrive as JSON files. Bronze stores them untouched, partitioned by arrival date. Silver parses the JSON, drops malformed events, and deduplicates by event ID. Gold aggregates to daily sessions per user. When the product team asks for a metric gold does not have, you write a new gold model against silver — you do not re-ingest anything.

**The trade-off to say out loud:** "Medallion layers are ELT with discipline: each layer has one job, and a failure in gold never threatens bronze."

## Data Vault: Modeling for Auditability and Change

**Definition:** Data Vault is a modeling method built for one problem: sources change constantly, and the business needs a complete, auditable history of everything that ever arrived. It stores data in three table types — hubs, links, and satellites — and never updates or deletes a row.

**Why it exists:** A star schema is built for known questions. But when a new source system appears, or a regulator asks "what did you know about this customer on March 3rd, and where did it come from?", a star schema has no good answer — it overwrote the past, or never captured the source at all. Data Vault is designed for the case where the questions are not known in advance and the audit trail is non-negotiable — the norm in banking, insurance, and government.

**The three components:**

- **Hub — the business key.** One row per business entity, identified by its natural business key: one row per customer (`customer_id`), one row per order (`order_id`), one row per product (`product_code`). A hub has almost no descriptive columns — just the key, a surrogate hash key, and load metadata (when it arrived, from which source). Hubs answer "what entities exist?"
- **Link — the relationship.** One row per relationship between hubs: one row per (customer, order) pair, one row per (order, product) pair. Like a hub, it carries almost no descriptive data — just the keys of the hubs it connects, plus load metadata. Links answer "how are entities related?"
- **Satellite — the descriptive history.** The attributes of a hub or a link, as a full history: one row per change, with a load timestamp and the source. `sat_customer` has a row for every version of a customer's name, address, and segment — nothing is ever overwritten. Satellites answer "what did we know, and when?"

**Worked example:** A customer changes address twice. The hub `hub_customer` has one row: `customer_id = C-1042`. The satellite `sat_customer_address` has three rows: the original address (loaded Jan 10), the first new address (loaded Apr 2), the second (loaded Sep 19). A query for "the customer's address on May 1" picks the Apr 2 row. The satellite also records which source each version came from, and a second source can add its own satellite without touching the first — two systems disagreeing about the same customer is two satellites, not a conflict to resolve at load time.

**The trade-off to say out loud:** "Data Vault buys complete history and auditability at the cost of more tables and more joins. You never query it directly — you build a star on top of it."

## The Catch: Nobody Queries a Vault Directly

**Definition:** Data Vault is a storage model, not a consumption model. Answering "revenue by region" from hubs, links, and satellites takes dozens of joins, so the standard pattern is to build a star schema on top of the vault, usually in the gold layer, and let analysts query that.

**Data engineering example:** A regulated bank lands customer and account data from five source systems into a vault, then builds a gold star schema for the reporting team. When auditors ask where a number came from, the lineage is hub → satellite → source file. When the reporting team asks for a new metric, the star is rebuilt from the vault — nothing is re-ingested.

**The trade-off to say out loud:** "A vault without a star on top is a museum — everything is preserved and nothing is usable. A star without a vault underneath is a snapshot — usable today, unauditable tomorrow."

## When to Choose What

| Situation | Choose |
|---|---|
| Lakehouse, fast iteration, raw data must be recoverable | ELT with bronze/silver/gold |
| Legacy warehouse, or sensitive data must be masked before landing | ETL |
| Regulated industry, many changing sources, audit trail required | Data Vault as the storage layer, star on top |
| Known reporting questions, dashboards, BI tools | Star schema in gold |
| A new source lands every week and nobody knows the questions yet | ELT into bronze, model later |

**The decision rule in one line:** ELT vs ETL is about where transformation happens; Data Vault vs star is about whether you need to keep everything forever. Most real platforms use all of them, in different layers.


## Common Mistakes

- **Treating Data Vault as a replacement for star schemas.** The vault is the storage layer; the star is the consumption layer. They compose — a platform with only a vault is unusable, and one with only a star is unauditable.
- **Updating or deleting rows in a vault.** The entire point is append-only history. An update destroys the audit trail — if a correction is needed, it goes in as a new satellite row with a new timestamp, and the old row stays.
- **Putting business logic in the loader.** ELT works because the loader is dumb and fast. The moment the loader starts filtering, joining, or converting currencies, you have rebuilt ETL with worse tooling — and a loader change blocks ingestion.
- **Assuming ELT means no governance.** Loading raw data first only works if access control keeps raw tables away from the wrong readers. ELT without governance is a data leak waiting for a dashboard.

## Related Reading

- [ETL Process](/blog/etl-process/) — the classic transform-before-load pattern.
- [Data Modelling](/blog/data-modelling/) — modeling foundations and terminology.
- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — layered warehouse architecture.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — bronze, silver, and gold layers.
- [Slowly Changing Dimensions](/blog/slowly-changing-dimensions/) — history handling in dimensional models.
- [Data Quality](/blog/data-quality/) — quality gates between ELT layers.

## Key Takeaways

- ETL transforms before loading: control and cleanliness, but the raw data is gone.
- ELT loads raw first and transforms later: recoverability and fast iteration, but governance must be strong.
- On a lakehouse, ELT is the default — bronze is the load, silver and gold are the transforms.
- Data Vault stores everything as hubs (business keys), links (relationships), and satellites (full attribute history) — and never updates or deletes a row.
- Data Vault exists for auditability and agility when sources change constantly; it is a storage model, and a star schema is built on top of it for querying.
- ELT vs ETL is about where transformation happens; Data Vault vs star is about whether history must be kept forever. Real platforms use all of them, in different layers.

## Resources

- Data Vault Alliance — https://datavaultalliance.com/
- The Data Warehouse Toolkit, Ralph Kimball and Margy Ross — https://www.kimballgroup.com/
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- dbt documentation — https://docs.getdbt.com/
