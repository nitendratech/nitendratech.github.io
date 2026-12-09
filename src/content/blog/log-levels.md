---
title: "Log Levels in Application"
description: "Log levels categorize the severity of application log messages — from OFF and FATAL down to TRACE and ALL — and the popular logging libraries that use them."
pubDate: 2020-07-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Logging"
draft: false
tags: ["logging", "programming", "tutorials"]
image: "/images/featured/log-levels.jpg"
imageAlt: "Log Levels in Application"
---

Log levels categorize the severity of messages an application writes to its [log files](/blog/log-files/). Every log statement carries a level, and the logging configuration sets a threshold: messages at or above the threshold are written, and everything below it is discarded. That single mechanism lets the same binary run quietly in production and verbosely during an incident, without a code change or a redeploy. Application logging is a core part of production-grade code. It provides the archaeological record of what the system did, in what order, and where it failed, and the level attached to each message is what makes that record searchable under pressure.

## The Standard Log Levels

Most logging libraries share a common set of levels, ordered here from most to least severe. The descriptions follow the conventions used by Apache Log4j 2.

| Log Level | Meaning | Typical Example |
| --- | --- | --- |
| **OFF** | Logging is disabled entirely. A configuration value, not a level you log at. | Turning off a noisy third-party library |
| **FATAL** | A severe error that prevents the application from continuing. | Corrupted configuration at startup, unrecoverable state |
| **ERROR** | An error that needs attention, though the application may keep running. | A batch job failed, a request returned a server error |
| **WARN** | A potentially harmful situation that has not caused failure yet. | A retry succeeded, disk space running low, deprecated API in use |
| **INFO** | Normal operational milestones at coarse granularity. | Job started, job finished with row counts, service listening |
| **DEBUG** | Fine-grained detail useful while diagnosing a problem. | Query parameters, partition counts, cache hit ratios |
| **TRACE** | The finest-grained detail, typically tracing execution flow. | Method entry and exit, per-record processing decisions |
| **ALL** | Every message is logged. A configuration value, not a level you log at. | Temporary full capture in a test environment |

Two entries in that table are special. `OFF` and `ALL` exist only as configuration thresholds; application code never logs at those levels. The remaining six are the levels developers choose between at each log statement, and the choice is a communication decision: it tells the next engineer, and every alerting rule downstream, how much this event matters.

## How Threshold Filtering Works

A logger configured at `INFO` emits `INFO`, `WARN`, `ERROR`, and `FATAL` messages and discards `DEBUG` and `TRACE`. Raising the threshold to `WARN` keeps only warnings and above. Because the comparison happens inside the logging library, disabled statements cost almost nothing, which is why production code can carry extensive `DEBUG` logging that only activates when needed.

Thresholds are usually set per logger, and loggers follow the package or module hierarchy. That granularity is what makes incident debugging practical: raise one package to `DEBUG` while the rest of the system stays at `INFO`, capture the detail, then lower it again. Frameworks such as Spring Boot expose this through management endpoints, and Log4j 2 supports configuration reload, so the change takes effect on a running process. The alternative, redeploying with different code to get more logs, wastes the exact window when the failure is reproducible.

## Choosing the Right Level

Level discipline is what separates useful logs from noise. The working rules are simple. Log at `FATAL` only when the process cannot continue; a `FATAL` that the application survives trains everyone to ignore it. Log at `ERROR` when an operation failed and a human or an alert should eventually look; every `ERROR` should be actionable, because alerting rules typically page on error rates. Log at `WARN` when something unexpected happened but the system recovered, such as a successful retry, a fallback path taken, or a data quality metric approaching its threshold. Log at `INFO` for the milestones an operator needs to reconstruct a run: job start and end, input and output row counts, files processed, and configuration in effect. Reserve `DEBUG` for diagnostic detail you would want during an investigation, and `TRACE` for flow-level detail you would want only while developing.

Three anti-patterns destroy log value in production. The first is logging expected conditions at `ERROR`, such as a record-not-found that the code handles routinely; alert fatigue follows, and real errors drown. The second is logging and rethrowing the same exception at every layer, which produces five stack traces for one failure; log once, at the layer that handles it. The third is flooding `INFO` with per-record messages in a high-volume pipeline, which inflates storage cost and buries the milestones. Per-record detail belongs at `DEBUG` or `TRACE`, behind a threshold that production keeps closed.

## Levels Across Libraries

Level names vary slightly between ecosystems, which matters when one platform aggregates logs from services written in several languages.

| Library | Levels, most to least severe |
| --- | --- |
| Apache Log4j 2 | FATAL, ERROR, WARN, INFO, DEBUG, TRACE |
| SLF4J API | ERROR, WARN, INFO, DEBUG, TRACE |
| Logback | ERROR, WARN, INFO, DEBUG, TRACE |
| java.util.logging | SEVERE, WARNING, INFO, CONFIG, FINE, FINER, FINEST |
| Python `logging` | CRITICAL, ERROR, WARNING, INFO, DEBUG |

SLF4J is a facade: application code logs through its five levels, and a provider such as Logback or Log4j 2 writes the output. Note that SLF4J has no `FATAL`; code written against SLF4J maps fatal conditions to `ERROR`. Python uses `CRITICAL` where Java libraries use `FATAL`, and `WARNING` where they use `WARN`. When logs from mixed services land in one index, normalize these names at ingestion so a single severity filter works across all of them. The libraries most common in data platforms are Log4j 2, Logback, Apache Commons Logging, the Java Logging API (`java.util.logging`), and SLF4J as the facade in front of them.

## Structured Logging and Production Practice

Levels work best as one field in a structured log record rather than as text inside a free-form message. Modern practice emits each event as JSON with consistent fields: timestamp, level, logger name, message, and context such as a correlation ID that ties together every line from one request or pipeline run. Structured records let operators filter by level and correlation ID in an aggregation platform instead of grepping text, and they make error-rate alerting a simple count over the level field.

Four production rules complete the picture. Never log secrets, credentials, or personal data at any level; `DEBUG` output has a way of reaching shared systems during incidents. Treat log volume as a cost line: high-volume `DEBUG` in production is a storage and ingestion bill, so sample or time-box it. Use asynchronous appenders carefully, because a full queue under load either blocks the application or drops records, and you should choose which behavior you prefer before an incident chooses for you. Finally, keep timestamps in UTC with millisecond precision and include the host or container identity, because reconstructing an incident across services depends on aligning their timelines.

## Related Reading

- [What are Access Logs?](/blog/access-logs/) — What access logs are, how the Apache Combined Log Format is configured, what each field in a log entry means, and how access logs are used in…
- [Transaction Isolation Level in Database](/blog/isolation-level-database/) — How transaction isolation levels work in relational databases — dirty reads, non-repeatable reads, phantom reads, the four ANSI/ISO isolation…
- [Production Support Models in Software Companies](/blog/production-support-models/) — How production support models work in software companies — the tiered L1/L2/L3 multi-level model, the swarm model, and the ways customers can…
- [Important Git Interview Questions](/blog/git-interview-questions/) — Essential Git interview questions and answers — repositories, cloning, branching, git rm, git log, pull, stash, staging, commit messages, merge…
- [Caching and Persisting Mechanism in Spark](/blog/caching-persisting-mechanism-spark/) — How Spark's cache() and persist() operations store RDDs for reuse in later stages, and the persistence storage levels from MEMORY_ONLY to…

## Key Takeaways

- Log levels rank message severity, and a configured threshold decides which messages are written; `OFF` and `ALL` are threshold values, not levels you log at.
- Per-logger thresholds let you raise one package to `DEBUG` during an incident without redeploying or flooding the whole system.
- Every `ERROR` should be actionable; expected conditions logged as errors create alert fatigue and hide real failures.
- Level names differ across libraries — SLF4J has no `FATAL`, Python uses `CRITICAL` and `WARNING` — so normalize names when aggregating mixed-service logs.
- Emit structured records with level, timestamp, logger, and correlation ID as fields, and never log secrets or personal data at any level.

## Resources

- Apache Log4j 2 API: Level — https://logging.apache.org/log4j/2.x/javadoc/log4j-api/org/apache/logging/log4j/Level.html
- SLF4J User Manual — https://www.slf4j.org/manual.html
- Python Logging HOWTO — https://docs.python.org/3/howto/logging.html

---

*Originally published on nitendratech.com on 2020-07-10, updated 2024-02-19.*
