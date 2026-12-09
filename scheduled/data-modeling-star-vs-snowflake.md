---
title: "Data Modeling Deep Dive: Star vs Snowflake"
description: "Star schema vs snowflake schema explained with examples: structure, joins, storage, and query performance, plus conformed dimensions and factless fact tables — and how they fit a lakehouse gold layer."
pubDate: 2027-02-03
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Warehouse"
draft: false
tags: ["data-modeling", "data-warehouse", "data-engineering", "databases"]
image: "/images/featured/data-modeling-star-vs-snowflake.jpg"
imageAlt: "Data Modeling Deep Dive: Star vs Snowflake"
---

Dimensional modeling is the design discipline behind most data warehouses and lakehouse gold layers. Its central decision is how dimension tables are structured: denormalized into a star schema, or normalized into a snowflake schema. That decision determines join counts, query performance, storage cost, and how easily business users can query the model. This post compares the two shapes directly, then covers conformed dimensions, factless fact tables, and where each shape belongs in a medallion architecture.

## What Is a Dimensional Model?

**Definition:** A dimensional model organizes data into fact tables and dimension tables so that business users can answer questions fast. A fact table holds the measurements of a business process — sales amount, quantity, discount — and a dimension table holds the context — who bought it, what product, when, and where.

The model exists because analytical queries are not transactional queries. An operational system asks "what is the status of order 48291?" A warehouse asks "how did revenue by region change this quarter versus last?" The first needs one row, fast. The second needs to scan millions of rows and group them. Dimensional modeling is the shape of data that makes the second question cheap.

**Data engineering example:** A retail orders feed lands in the lakehouse as raw JSON. Nobody queries the raw feed directly. The gold layer publishes a `fact_sales` table joined to `dim_customer`, `dim_product`, and `dim_date` — that is the dimensional model, and it is what the BI tool reads.

**The trade-off:** "A dimensional model trades write-time flexibility for read-time speed. You decide the questions up front, and the model makes those questions fast."

## The Star Schema

**Definition:** In a star schema, every dimension connects directly to the fact table with a single join, and dimensions are denormalized — each dimension is one flat table, even if that means repeating values.

Picture a sales fact table in the middle and four dimension tables around it, like points of a star:

| Table | Grain | Key columns |
|---|---|---|
| `fact_sales` | one row per order line | `order_id`, `customer_key`, `product_key`, `date_key`, `sales_amount`, `quantity` |
| `dim_customer` | one row per customer | `customer_key`, `customer_name`, `city`, `state`, `country`, `segment` |
| `dim_product` | one row per product | `product_key`, `product_name`, `category`, `subcategory`, `brand` |
| `dim_date` | one row per calendar day | `date_key`, `date`, `month`, `quarter`, `year`, `is_holiday` |

Notice that `dim_customer` stores `city`, `state`, and `country` in the same table. A [normalized design](/blog/database-normalizations/) would split those into three tables. The star does not — because the query "revenue by country" should need exactly one join, not three.

**Why it is fast:** Analytical engines love star schemas. The fact table is scanned once, the small dimension tables are broadcast or hash-joined, and the grouping columns are right there in the dimension. In [Apache Spark](/blog/apache-spark/), a star join is typically a broadcast hash join against small dimensions, which avoids shuffling the large fact table when the dimensions are small enough to broadcast.

**Why it costs storage:** Denormalization repeats data. If a million customers live in the same 50 cities, the string "Chicago" is stored a million times. On modern columnar storage (Parquet, Delta Lake) this barely matters — dictionary encoding compresses repeated values away — which is one reason the star schema won.

**The trade-off:** "I accept redundant storage in exchange for fewer joins and faster queries. Storage is cheap; joins are not."

## The Snowflake Schema

**Definition:** A snowflake schema normalizes the dimensions. Instead of one flat `dim_customer`, you get `dim_customer` → `dim_city` → `dim_state` → `dim_country`, each a separate table. The shape branches out like a snowflake.

**When it helps:** Snowflaking saves storage when dimensions are large and the repeated values are long — and it makes updates easier, because changing a country name means updating one row in `dim_country` instead of a million rows in `dim_customer`. It also enforces consistency: there is exactly one place where "United States" is spelled.

**Why it is slower to query:** Every level of normalization is another join. "Revenue by country" now joins `fact_sales` to `dim_customer` to `dim_city` to `dim_state` to `dim_country` — four joins instead of one. On a distributed engine, each join is a shuffle or a broadcast, and the query plan grows. For a dashboard that runs hundreds of times a day, that cost compounds.

**The trade-off:** "Snowflaking trades query speed for storage savings and update simplicity. On modern columnar warehouses, the storage saving is usually not worth the join cost."

## Star vs Snowflake: Head to Head

| Aspect | Star schema | Snowflake schema |
|---|---|---|
| Dimension structure | Denormalized, one table per dimension | Normalized, dimensions split into hierarchies |
| Joins per query | Few — one per dimension | Many — one per hierarchy level |
| Query performance | Faster for analytics | Slower, more joins and shuffles |
| Storage | More redundant data | Less redundant data |
| Updates to dimension values | Harder — many rows to change | Easier — one row in one table |
| Complexity for BI tools | Simple — users see flat dimensions | Harder — users must navigate hierarchies |
| Best fit | Data warehouses, lakehouse gold layer, dashboards | Very large dimensions, strict storage constraints |

**Data engineering example:** A `dim_product` with 10 million SKUs and a long description per product is a candidate for partial snowflaking — keep `category` and `brand` in the dimension, but move the bulky description text into a separate `dim_product_detail` table that is only joined when someone actually reads descriptions. This is the pragmatic middle ground: snowflake only the parts that are expensive, not the whole model.

**The trade-off:** "Default to star. Snowflake only when a specific dimension is large enough that the storage or update cost is real — and say which one."

## Conformed Dimensions

**Definition:** A conformed dimension is a dimension shared across multiple fact tables with the same meaning, the same keys, and the same attributes. `dim_date` is the classic example: the sales fact, the returns fact, and the inventory fact all join to the same `dim_date`, so "Q3" means the same thing in every report.

**Why it matters:** Without conformed dimensions, each data mart defines its own calendar, its own customer list, its own product hierarchy — and the numbers never reconcile. Finance reports revenue of $4.2M while sales reports $4.5M, and the meeting is spent arguing about definitions instead of decisions. Conformed dimensions are the mechanism that makes one version of the truth possible.

**Data engineering example:** In a [lakehouse](/blog/what-is-lakehouse-architecture/), conformed dimensions live in the gold layer as shared Delta tables, built once by one pipeline and read by every consumer — nobody builds their own copy.

**The trade-off:** "A conformed dimension costs coordination up front — one team owns it, everyone else consumes it. The payoff is that every report agrees."

## Factless Fact Tables

**Definition:** A factless fact table is a fact table with no measures — only foreign keys. It records that an event happened, not how much of something happened.

**When to use one:** The two classic cases are coverage and attendance. A university wants to know which students attended which classes: the fact table has `student_key` and `class_key` and a date, and no measure — attendance either happened or it did not. A retailer wants to know which products were on promotion in which stores on which days: the fact table has `product_key`, `store_key`, and `date_key`, and no measure — the promotion either ran or it did not.

**Why it confuses people:** The instinct is that a fact table must have numbers. In fact, a fact table records events, and some events have no meaningful measurement, so the grain is the event itself.

**Data engineering example:** A clickstream pipeline records page views. A separate factless fact table records which promotional banners were *shown* to which users — not clicked, shown. Joining the two tells you the click-through rate of each banner. Without the factless table, you can count clicks but you cannot compute a rate, because you have no denominator.

**The trade-off:** "If the question is 'did it happen?' rather than 'how much?', the fact table needs keys, not measures."

## Star and Snowflake in a Lakehouse

**Definition:** In a bronze/silver/gold lakehouse, the dimensional model lives in gold. Bronze holds raw data as it arrived, silver holds cleaned and conformed data, and gold holds the business-ready star schema that dashboards and analysts query.

**How it maps:** Silver tables are usually normalized — close to the source systems, with surrogate keys and deduplication applied. Gold tables are denormalized into stars. The transformation from silver to gold is where the modeling happens: joins that flatten hierarchies, surrogate key assignment, and SCD handling. In practice this is a dbt project or a Spark job that reads silver and writes gold Delta tables.

**Why star wins in gold:** The query engines that read gold — Spark SQL, Databricks SQL, Snowflake, BigQuery — are columnar and love flat dimensions. A snowflaked gold layer would force every dashboard query through extra joins for no benefit, because the storage saving is already handled by Parquet dictionary encoding.

**The trade-off:** "Normalize in silver where the data is cleaned, denormalize in gold where the data is consumed. Each layer optimizes for its own reader."

## Grain and Surrogate Keys

Two modeling decisions sit underneath the star-versus-snowflake choice, and both matter more than the shape itself. The first is the grain: the precise meaning of one fact row, declared before any table is built. One row per order line and one row per order are different grains, and mixing them in one table makes every measure in that table unreliable, because aggregations double-count some events and miss others. Dimensions must be consistent with the declared grain, since a dimension attribute that varies within the grain cannot be attached to the fact row unambiguously.

The second decision is the key strategy. Fact tables join to dimensions through surrogate keys, which are warehouse-generated integers with no business meaning, rather than through source-system business keys. Surrogate keys make Type 2 history possible, because each historical version of a dimension row receives its own key while sharing one business key. They also insulate the warehouse from source systems that reuse or reformat their identifiers. The business key remains in the dimension for traceability, but it is not the join key.

## Slowly Changing Dimensions: A Brief Recap

SCD types 0–6 are covered in depth in [What is Slowly Changing Dimensions?](/blog/slowly-changing-dimensions/). The short version is as follows.

- **Type 0 — retain original:** never change the value. Used for things that must not change, like date of birth.
- **Type 1 — overwrite:** replace the old value and keep no history. A customer's corrected email address.
- **Type 2 — new row:** keep history by inserting a new row with a new surrogate key and validity dates. A customer moving from one segment to another, where past reports must still show the old segment.
- **Type 3 — new column:** keep the current and previous value in separate columns. Rare in practice.
- **Type 4 — history table:** current values in the dimension, full history in a separate table.
- **Type 6 — hybrid:** combines types 1, 2, and 3.

In a lakehouse, Type 2 is the default for historical reporting, implemented with Delta Lake `MERGE`.


## Common Mistakes

- **Normalizing the gold layer.** Silver is the place for clean, normalized data. Gold is the place for flat, query-ready stars. Normalizing gold makes every dashboard query pay join costs for no benefit.
- **Building a separate dimension per data mart.** Two `dim_customer` tables with different keys means the same customer has two identities and no report reconciles. Build the dimension once, conform it, and share it.
- **Treating every dimension change as Type 2.** Not all history is worth keeping. Overwriting (Type 1) is correct for corrections and typos; Type 2 is for genuine business changes where past reports must stay accurate. Choosing wrong either loses history or explodes the dimension with noise.
- **Forgetting the grain.** A fact table must have one declared grain — one row per order line, or one row per order, never a mix. If the grain is unclear, every measure in the table is suspect, and no amount of modeling on top will fix it.

## Related Reading

- [What is data modelling?](/blog/data-modelling/) — Conceptual, logical, and physical modelling fundamentals.
- [Enterprise data warehouse](/blog/enterprise-data-warehouse/) — Where dimensional models sit in a warehouse architecture.
- [Enterprise data warehouse layers](/blog/enterprise-data-warehouse-layers/) — How staging, integration, and presentation layers divide the work.
- [Metadata in a data warehouse](/blog/metadata-data-warehouse/) — Cataloguing dimensions and measures so consumers can find them.

## Key Takeaways

- A dimensional model is facts (measurements) plus dimensions (context); it exists to make analytical questions cheap.
- A star schema denormalizes dimensions into single flat tables — fewer joins, faster queries, more storage. It is the default for warehouses and lakehouse gold layers.
- A snowflake schema normalizes dimensions into hierarchies — less storage, easier updates, but more joins and slower queries. Use it selectively, for large dimensions only.
- A conformed dimension is shared across fact tables with identical keys and meaning — it is what makes reports agree.
- A factless fact table has keys but no measures; it records that an event happened, and it provides the denominator for rates.
- In a lakehouse, normalize in silver, denormalize into a star in gold.
- SCD Type 2 is the default for historical reporting; implement it with Delta Lake `MERGE`.

## Resources

- The Data Warehouse Toolkit, Ralph Kimball and Margy Ross — https://www.kimballgroup.com/
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- dbt documentation — https://docs.getdbt.com/
