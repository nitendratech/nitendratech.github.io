---
title: "How to Design a Data Quality and Observability Platform"
description: "Designing a data quality and observability platform: checks at layer boundaries, freshness and volume monitoring, lineage-aware incidents, quality SLOs."
pubDate: 2027-12-29
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["data-engineering", "system-design", "data-quality", "metadata", "data-pipeline"]
image: "/images/featured/how-to-design-a-data-quality-and-observability-platform.jpg"
imageAlt: "How to Design a Data Quality and Observability Platform"
---

Every team can add a check to a pipeline. A platform makes quality a shared capability with declared checks, central results, and incidents routed with context. This design walkthrough covers that platform version.

## The Problem and Requirements

Design the platform capability that tells a company whether its data is trustworthy — before its customers and executives find out it is not. Individual pipeline checks are a Lead-level topic; this design is the platform version: standardized quality checks any team can declare, observability across every dataset (freshness, volume, schema, distribution), lineage-aware incident management, and quality SLOs that consumers can rely on. Requirements: detect a broken pipeline's bad output before it propagates, route the incident to the owner with the context to fix it, and give consumers a trustworthy answer to "is this dataset healthy right now?"

Assume hundreds of datasets across batch and streaming, produced by many teams, consumed by dashboards, models, and other pipelines.

## High-Level Architecture

**Declare.** Checks are defined as code alongside pipelines, in a shared framework: table-level checks (row counts within expected bounds, freshness within SLA), column-level checks (null rates, uniqueness, accepted values, referential integrity), and distribution checks (a measure's mean or percentiles within a learned or declared band). Frameworks such as Great Expectations, Soda, dbt tests, or Deequ share this shape; the platform decision is one standard framework with a common result format, not one tool per team.

**Execute and store.** Checks run at layer boundaries — on landing (did the source deliver what the manifest promised?), after transformation (does the output satisfy its contract?), and before publication (may consumers see this?). Results land in a central quality store: check, dataset, timestamp, outcome, measured value. This store is a data product in itself, retained long enough to show trends and to power postmortems.

**Observe.** Independently of declared checks, the platform profiles every dataset continuously: freshness (time since last successful update versus its schedule), volume anomaly (today's rows versus the seasonal pattern), schema change detection (diff against the catalog's recorded schema), and pipeline health (job success, duration drift). Declared checks catch what you predicted; observability catches what you did not — a source that silently halves its volume passes every null check and fails the business.

**Respond.** Failures open incidents routed by lineage and ownership: the owning team gets the alert with the failing check, the measured versus expected values, the upstream suspects (from lineage — which input changed), and the blast radius (which certified datasets and dashboards are downstream). Publication gates integrate with orchestration: a failed critical check blocks the publish step and marks the dataset degraded in the catalog, so consumers see status rather than silently consuming stale or bad data.

## Key Design Decisions and Trade-Offs

The first decision is gate versus monitor. Gating (block publication on failure) protects consumers and can halt the business's data when a check is wrong; monitoring-only never blocks bad data. The design tiers it: hard gates for a small set of critical, high-confidence checks on certified datasets (completeness against the source manifest, key uniqueness), monitors with alerts for everything else, and an override path with an audit trail for the day the gate itself is the problem.

The second decision is thresholds: static versus learned. Static thresholds are explainable and brittle (holiday volumes trip them); learned anomaly detection adapts and occasionally learns a broken state as normal. The design uses static bounds for contractual properties (a key is unique, a file arrived) and learned bands for behavioral properties (volume, distributions), with every learned alert showing the history it was judged against so a human can sanity-check it in seconds.

The third decision is build versus buy — observability vendors exist precisely for this platform. The design evaluates them on the same criteria as any platform choice: integration with the catalog and lineage, support for the actual engines in use, and total cost per dataset — while keeping check definitions in portable code so the company is not locked to one vendor's rule format.

## Reliability, Quality, Governance, and Cost

Reliability: the quality platform must not become a single point of failure for every pipeline — check execution failures degrade to monitoring mode and alert, rather than blocking all publication; the quality store and alerting path get their own SLOs. Quality of the quality system: measure alert precision (what share of alerts were real) and detection latency (time from breakage to alert); a platform that cries wolf gets muted, which is worse than no platform. Governance: quality status is part of the catalog contract — every certified dataset publishes its SLOs (freshness, completeness) and its current status; data contracts between producers and consumers name the checks that enforce them. Cost: full-table scans for checks are expensive at scale — design checks to run on partitions, samples, and metadata where the property allows (counts and freshness from metadata; deep content checks on samples or on the changed partition only), and attribute check compute to datasets so gold-plated checking on low-value data is visible.

## Failure Modes

The alert storm: an upstream source breaks and four hundred downstream checks fire — lineage-aware grouping collapses them into one incident with the root suspect named. The slow rot: a metric drifts a little each week, inside every daily band — countered by trend checks over longer windows, not only point-in-time bands. The check that tests the wrong thing: row counts pass because a join duplicated rows while another filter removed the same number — countered by layered checks (counts plus uniqueness plus reconciliation to source totals) on critical datasets. The muted alert: a team disables a noisy check permanently instead of fixing its thresholds — countered by expiry on suppressions, reviewed in the platform's own governance cadence.

## Lead Versus Principal Depth

A Lead implements checks for their domain, wires alerting to ownership, and runs the incident process for their pipelines. A Principal designs the platform capability company-wide: the standard framework and result model, the SLO and certification framework consumers rely on, incident management integrated with lineage and the catalog, the build-versus-buy decision, and the metrics — detection latency, alert precision, percentage of certified data under SLO — by which the platform itself is judged.

## Related Reading

- [data quality fundamentals](/blog/data-quality/) — the checks this platform standardizes.
- [improving data quality](/blog/improving-data-quality/) — practical steps teams take before a platform exists.
- [data observability](/blog/data-observability-modern-data-tech-stack/) — freshness, volume, and schema monitoring in practice.
- [Great Expectations](/blog/what-is-great-expectations/) — a declarative approach to data validation.
- [metadata governance](/blog/metadata-governance-bigdata/) — lineage and ownership for incident routing.
- [data pipeline fundamentals](/blog/data-pipeline/) — where checks attach at layer boundaries.

## Key Takeaways

- Declared checks catch what you predicted; observability catches what you did not — you need both.
- Checks belong at layer boundaries, with results in one central store.
- Gate sparingly on high-confidence checks; monitor the rest; audit every override.
- Route incidents through lineage: root suspect and blast radius in the first alert.
- Measure the quality platform itself — alert precision and detection latency decide whether anyone listens.

## Resources

- Great Expectations documentation — https://docs.greatexpectations.io/
- dbt data tests — https://docs.getdbt.com/docs/build/data-tests
- OpenLineage documentation — https://openlineage.io/docs/
- Soda documentation — https://docs.soda.io/
