---
title: "What is Master Data Management (MDM)? — Golden Records, Matching and Survivorship"
description: "Master Data Management creates one trusted golden record for core entities such as customer and product, using matching, survivorship, and stewardship."
pubDate: 2028-06-19
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Governance"
draft: false
tags: ["data-governance", "data-modeling", "data-quality", "metadata", "databases"]
image: "/images/featured/what-is-master-data-management.jpg"
imageAlt: "What is Master Data Management (MDM)? — Golden Records, Matching and Survivorship"
---

Master Data Management, or MDM, is the discipline of creating a single, consistent, and trusted record — often called the golden record — for each core entity an organisation depends on: customer, product, counterparty, legal entity, employee, and chart of accounts. The golden record does not replace source systems. It reconciles them: it gathers the versions of the same entity held in different systems, decides which values to trust for each attribute, assigns a mastered identifier, and distributes that identity to systems and reports that need to agree. Without shared identity, every team builds its own version of the truth.

## Why Master Data Matters

Without MDM, the same customer is five records. The same person or company may appear with a shortened name in one system, an old address in another, a different identifier in a third, and a duplicate created by a manual error in a fourth. Each record looks plausible alone. Together, they make accurate aggregation impossible.

In a regulated enterprise, that is not just an inconvenience. Know-your-customer and anti-money-laundering processes depend on knowing who the customer actually is across accounts and products. Credit aggregation depends on adding up all exposures to the same counterparty or group, not just those attached to one spelling of its name. BCBS 239 completeness — the expectation that all material risk data across the group can be captured, by legal entity and business line — is impossible if the underlying entities cannot be reliably identified and grouped.

The same problem appears elsewhere: product reporting fails when the same product has three codes, and finance reporting fails when the chart of accounts means different things in different ledgers. Entity identity is infrastructure that many controls and reports quietly assume is already solved.

Reference data sits alongside master data: the governed code lists entities rely on — for example, country codes, currency codes, product status values, or legal entity types. If master data is the record for a specific customer, reference data is the controlled vocabulary that keeps its attributes consistent across systems.

## How MDM Works

MDM starts by gathering source records for an entity from the systems that create or maintain it. Those sources rarely agree completely, so the next step is matching: finding records that refer to the same real-world entity.

Matching uses both deterministic and probabilistic approaches. Deterministic matching applies exact rules, such as an exact identifier match. Probabilistic matching weighs partial evidence — similar names, matching dates, overlapping addresses — to score how likely two records are to be the same entity. Deterministic rules are precise but miss many duplicates; probabilistic matching finds more candidates but produces uncertain cases that need careful handling.

Survivorship rules then decide which source wins for each attribute when matched records disagree, in order to build the golden record. Common logic includes preferring the most recent value, preferring the most trusted source for that attribute, or preferring the longest or most complete value. The right rule varies by attribute: the most trusted source for a legal name is not necessarily the most trusted source for a current contact address. Good survivorship logic is explicit, versioned, and reviewable, not hidden inside a pipeline.

Hierarchy management connects mastered entities into structures — linking accounts to a customer, customers to a parent group, or accounts to a legal entity. Many regulated reports depend as much on the hierarchy as on the individual record, because risk rolls up through it.

Not every match should be automated. Steward review queues handle uncertain matches and cases where merging records would have legal or customer impact. A steward can confirm a merge, reject it, or split a record merged in error, and that decision becomes part of the record's history. This stewardship is why MDM is an operating discipline, not just a matching tool.

Finally, the hub distributes mastered IDs and the golden record to consuming systems. Downstream platforms, warehouses, and reports use the mastered identifier instead of inventing their own local key, so the reconciliation work done once in MDM benefits every consumer.

## Hub Styles at a Glance

MDM hubs are usually described in four styles. A registry style keeps a central index pointing back to source records without fully consolidating them — lighter weight, but consumers fetch details from sources. A coexistence style masters data in the hub and synchronises it back to sources. A consolidation style gathers data into a central golden record mainly for reporting and analytics, without writing back to operational systems. A transaction style makes the hub the operational system of record, where entities are created centrally and consumed directly by other systems.

No style is universally best. Registry and consolidation are often faster to introduce; transaction gives the strongest control but requires the deepest process change. Hub styles and vendor approaches vary, so judge a proposal by stewardship, survivorship transparency, and distribution discipline as much as by matching features.

## What This Means for Data Engineers and Data Leaders

Consume mastered IDs. If a golden record and mastered identifier exist for a customer, counterparty, or product, use them in your pipelines, warehouse models, and reports. Do not invent a local customer key for a regulated use case because it is quicker in the short term. A local key that does not reconcile to the mastered ID recreates exactly the fragmentation MDM exists to remove, and the gap will surface at the worst moment — during a regulatory report, a customer remediation, or a risk aggregation exercise.

The MDM programme and its stewards own survivorship logic. As a data leader, you should understand the rules well enough to explain why a golden record shows a particular name or address, and to challenge a rule that produces a wrong result, but you should not quietly override survivorship in a downstream transformation. If a report needs a different view, make it an explicit, governed exception rather than a hidden fork of the truth.

You also own the quality of what you feed into MDM. Source profiling, duplicate detection in your domain, and reconciliation between your platform's entity counts and the hub's counts make the programme work. When you onboard a new source, treat matching and steward review as part of delivery, not cleanup after go-live. Keep reference data governed too: a local code list for values that already have a governed standard breaks joins even if master records are correct.

## Related Reading

- [Data Modelling](/blog/data-modelling/) — Modelling the entities MDM masters.
- [Data Steward](/blog/data-steward/) — Stewardship roles in a mastering programme.
- [Metadata Governance in Big Data](/blog/metadata-governance-bigdata/) — Governing mastered attributes at scale.
- [Data Quality](/blog/data-quality/) — Quality rules for golden records.
- [Enterprise Data Warehouse](/blog/enterprise-data-warehouse/) — Where mastered data is consumed.
- [Slowly Changing Dimensions](/blog/slowly-changing-dimensions/) — Tracking mastered attributes over time.

## Key Takeaways

- MDM creates a single, trusted golden record for core entities such as customer, product, counterparty, legal entity, employee, and chart of accounts.
- Matching combines deterministic and probabilistic methods; survivorship rules decide which source wins for each attribute.
- Hierarchy management, steward review queues, and distribution of mastered IDs are core parts of MDM, not extras.
- Reference data — the governed code lists entities rely on — needs the same discipline as master data.
- Without MDM, KYC and AML, credit aggregation, and BCBS 239 completeness across the group cannot be done reliably.
- Consume mastered IDs, never invent a local key for a regulated use case, and leave survivorship logic to the MDM programme and its stewards.

## Resources

- DAMA Body of Knowledge — https://www.dama.org/cpages/body-of-knowledge
