---
title: "What is Slowly Changing Dimensions?"
description: "Slowly Changing Dimensions (SCD) explained — what they are, the SCD types 0, 1, 2, 3, 4, 5, and 6 for tracking current and historical dimension data in a data warehouse, and a summary of commonly used SCD techniques."
pubDate: 2018-11-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Warehouse"
tags: ["data-warehouse", "data-modeling", "data-engineering"]
image: "/images/featured/slowly-changing-dimensions.jpg"
imageAlt: "What is Slowly Changing Dimensions?"
---

A Slowly Changing Dimension, or SCD, is a dimension whose descriptive attributes change over time, but not on a regular schedule and not often enough to treat every change as a new event. A customer moves to a new city, an employee changes department, a product shifts category, or a sales representative takes over a new territory. The warehouse must decide what each change does to the dimension row and, more importantly, what it does to reports about the past. That decision, made attribute by attribute, is the SCD technique.

The question behind every SCD type is simple. When an attribute value changes, should historical facts report under the old value or the new one? If a customer moves from Chicago to Denver, last year's orders either stay attributed to Chicago or move to Denver with the customer. Both answers serve legitimate analysis, but they produce different numbers, so the model must choose deliberately. SCD handling is therefore one of the most consequential tasks in dimensional modeling and in the ETL (Extract, Transform, and Load) processes that maintain a warehouse.

## Choosing a Type per Attribute

Engineers choose an SCD type for each attribute, not for the whole table. One customer dimension can overwrite a corrected email address, keep full history for sales region, and retain the original signup channel forever. Change data capture can supply the changes, but capture only reports that a value changed. The SCD type decides what the warehouse does with that change.

## Type 0: Retain the Original

Type 0 treats an attribute as fixed. The value loaded first stays, and later source changes do not update the dimension. Teams use it for attributes defined by their original value, such as the channel through which a customer first signed up. The risk is silent divergence, because a wrong original value stays until someone runs a deliberate correction outside the normal load.

## Type 1: Overwrite the Old Value

Type 1 overwrites the existing value with the new one and keeps no history. It is the default behavior of a simple dimension load, and it suits corrections and attributes where only the current value matters. Fixing a misspelled name, removing special characters, or updating a contact email all belong here, because reporting the old value would add error rather than insight.

The consequence deserves emphasis. A Type 1 overwrite regroups every historical fact under the new value, so last quarter's report rerun after the overwrite can return different totals from the version finance already reviewed. That behavior is correct for corrections and wrong for genuine business changes.

## Type 2: Add a New Row

Type 2 keeps full history by adding a new dimension row for each change. When a tracked attribute changes, the load closes the current row, inserts a new row with the updated values, and marks the new row as current. Each version carries its own surrogate key, which is the warehouse-generated key that fact tables store, while every version shares the same natural key from the source system. Effective and expiration dates bound the period each version was valid, and a current-row indicator identifies the latest version for queries that only need the present state.

Fact loading then becomes a point-in-time lookup. Each fact joins to the dimension version that was current when the event occurred, so an order placed while the customer lived in Chicago keeps pointing at the Chicago version after the move. This is the workhorse technique for attributes that drive historical reporting, such as territory, segment, and category. Its costs are real. The dimension grows with every change, fact loads need date-aware lookups, and queries that ignore the current-row flag double-count members.

A compact example shows the shape. One customer, two versions, one current row, and no overlap between the validity periods.

| Customer Key | Customer ID | City | Effective Date | Expiration Date | Current |
| --- | --- | --- | --- | --- | --- |
| 101 | C-500 | Chicago | 2023-01-15 | 2024-06-01 | No |
| 205 | C-500 | Denver | 2024-06-01 | 9999-12-31 | Yes |

Load logic must protect the invariants in that table. Exactly one row per natural key is current, validity periods meet without gaps or overlaps, and a late-arriving change requires restating the affected periods rather than appending a row at the end.

## Type 3: Add a New Column

Type 3 keeps a limited history inside one row by adding a column for the previous value, so a report can group facts by either the current territory or the territory before a reorganization. History usually extends one step back. The technique fits a known, one-time transition and fits poorly as a general history mechanism.

## Type 4: Separate History or Mini-Dimension

Type 4 moves history out of the main dimension. In its simpler form, a separate history table records attribute changes while the dimension holds current values. In the dimensional modeling form, fast-changing attributes such as age band or risk score move into a small mini-dimension, and the fact table carries a key to the profile that applied when the event occurred. The trade-off is query complexity, because analysis joins an additional table.

## Types 5 and 6: Hybrid Approaches

Hybrid types combine the basic techniques when analysts need both the historical value and the current value in one analysis. Type 5 builds on the Type 4 mini-dimension and also stores the current mini-dimension key on the base dimension as a Type 1 attribute. Type 6 combines Types 1, 2, and 3. The dimension keeps Type 2 version rows, each row also carries a current-value column that the load overwrites on every version, and reports can group by the value at event time or by today's value from the same table. Hybrids earn their complexity only when both views are genuine reporting requirements.

## Summary of Commonly Used Techniques

| SCD Type | Behavior on Change | History Kept | Typical Use |
| --- | --- | --- | --- |
| Type 0 | Retains the original value | Original only | Signup channel, opening region |
| Type 1 | Overwrites the existing value | None | Corrections, contact details |
| Type 2 | Adds a new row and closes the old row | Full history | Territory, segment, category |
| Type 3 | Adds a previous-value column | One prior value | Comparing across a reorganization |
| Type 4 | Uses a history table or mini-dimension | Full, in a separate table | Fast-changing profile attributes |
| Type 6 | Type 2 rows plus a current-value column | Full, plus current value | Reporting as-was and as-is together |

## Implementation Pitfalls

Three pitfalls account for most SCD defects in production warehouses. The first is treating every source change as Type 2, which versions corrections and noise alongside real changes. Change detection should compare only the tracked attributes, ideally through a hash of those columns. The second pitfall is loading facts before the dimension versions they need exist, which produces unmatched keys that later loads must repair. The third is deleting dimension members that disappear from the source, which orphans the facts that reference them. Expiring the current row under a documented rule preserves referential integrity instead.

## Related Reading

- [What is the Fill factor in SQL Server?](/blog/fill-factor/) — The fill factor in SQL Server specifies the percentage of space on each leaf-level page to be filled with data when an index is created or…
- [Data Compression Techniques in Hadoop Framework](/blog/data-compression-hadoop/) — An overview of data compression in Hadoop — why it helps with I/O and network bottlenecks, the trade-offs involved, and the DEFLATE, GZIP, BZIP2,…
- [Introduction to Hive Query Language(HQL)](/blog/hive-query-language/) — An introduction to Hive Query Language (HQL) with hands-on examples — changing the default metastore, creating databases and tables, loading CSV…
- [Types of Table in Apache Hive](/blog/apache-hive-tables/) — The two types of tables in Apache Hive — managed (internal) tables and external tables — how each one treats the data and schema when the table is…
- [What is Data Quality?](/blog/data-quality/) — What data quality is and why it matters — common data quality issues, root causes, the advantages of maintaining quality data, the dimensions used…
- [Permission and Ownership on Linux](/blog/permission-ownership-linux/) — How Linux file and directory permissions and ownership work — the User, Group, and Other classes, chmod modes, making scripts executable, changing…

## Key Takeaways

- A Slowly Changing Dimension is the rule for what happens to descriptive attributes when they change, and engineers choose that rule per attribute rather than per table.
- Type 0 retains the original value, Type 1 overwrites it with no history, and Type 2 adds a versioned row that preserves full history for point-in-time reporting.
- Type 3 keeps one previous value in an added column, Type 4 moves history or fast-changing attributes to a separate table, and Types 5 and 6 combine techniques for as-was and as-is reporting.
- Correct Type 2 loads maintain one current row per natural key, gapless validity periods, and change detection limited to tracked attributes.

## Resources

- Slowly Changing Dimension Transformation — https://learn.microsoft.com/fi-fi/sql/integration-services/data-flow/transformations/slowly-changing-dimension-transformation?view=sql-server-2017
- Slowly Changing Dimensions and Surrogate Keys — https://learn.microsoft.com/en-us/archive/blogs/andrew/slowly-changing-dimensions-and-surrogate-keys
- Slowly changing dimension — https://en.wikipedia.org/wiki/Slowly_changing_dimension
