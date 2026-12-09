---
title: "Python Interview Questions for Data Engineers"
description: "Data engineering interviews test a specific slice of Python: data structures, generators, file and API handling, error design, testing, and clean pipeline code. The recurring questions, answered concisely."
pubDate: 2027-02-17
author: "nitendratech"
category: "Core Tech & Programming"
subcategory: "Python"
draft: false
tags: ["interview-questions", "programming", "data-engineering", "software-engineering"]
image: "/images/featured/python-interview-questions-data-engineers.jpg"
imageAlt: "Python Interview Questions for Data Engineers"
---

Python rounds for data engineers are not software-engineering trivia rounds. Interviewers test the Python you use to build pipelines: moving data between files, APIs, and databases; handling records too large for memory; and writing code that survives retries, malformed input, and production schedules. The questions below follow that pattern. Each answer opens with the verdict an interviewer wants to hear, then gives the reasoning, the concrete pattern, and the failure mode to avoid.

Use these answers as a study framework rather than a script. In a live interview, connect each answer to the scale of the problem in front of you. A ten-megabyte reference file and a ten-gigabyte event export deserve different designs, and saying so explicitly is often the senior signal. The same discipline appears in broader [data engineering interview preparation](/blog/data-engineering-interview-questions/): name the constraint before naming the tool.

## Core Python

### 1. How do list, tuple, set, and dictionary differ in pipeline code?

**Pick structure by access.** Lists preserve ordered, mutable sequences; tuples represent fixed records; sets provide fast membership and deduplication; dictionaries map keys to values and naturally model one record. In pipelines, deduplicate identifiers with a set, group records with a dictionary of lists, and keep a parsed row as a dictionary. The trap is scanning a list repeatedly for membership, which turns a linear job quadratic.

### 2. What is a generator, and why does it matter for data work?

**Stream records, not files.** A generator yields one value at a time, so memory stays roughly constant regardless of input size. Use generators for file lines, API pages, and database cursors; reserve lists for results you must index, sort, or reuse. The production failure is building several full copies of a large dataset and exhausting worker memory before transformation even begins.

### 3. How should a pipeline script handle errors?

**Classify before you retry.** Retry transient failures such as timeouts and rate limits with bounded backoff; quarantine a malformed record with its raw payload; fail fast on wrong credentials or an unexpected schema. Log counts for each class so silent data loss is visible. The trap is one broad exception handler that either crashes on a single bad row or swallows every failure.

### 4. What is a context manager, and where do you use one?

**Guarantee cleanup with `with`.** A context manager releases a resource when the block exits, including when an exception interrupts processing. Wrap files, database connections, cursors, and temporary directories so handles close and transactions settle predictably. Writing one takes `contextlib.contextmanager` or `__enter__` and `__exit__` methods. The failure mode is a leaked connection pool during a long scheduled run.

### 5. Why are mutable default arguments dangerous?

**Defaults evaluate once.** A default list or dictionary is created when the function is defined and shared across calls, so appended values leak between invocations. Use `None` as the default and create a fresh object inside the function. This matters in pipeline helpers that accumulate partitions, errors, or output paths. The trap is state from one scheduled run contaminating the next.

### 6. What is the difference between shallow and deep copying?

**Copy depth matches nesting.** A shallow copy duplicates the outer container but shares nested objects, while a deep copy duplicates the full structure. Copy a flat configuration dictionary shallowly; deep-copy nested record payloads before mutating them, or build new dictionaries explicitly. The production bug is modifying a nested field and silently changing the original record retained for audit or retry.

## Working with data

### 7. How do you process a large CSV without loading it into memory?

**Iterate rows, write incrementally.** Open the file inside `with`, pass it to `csv.DictReader`, transform one row at a time, and write each result before reading the next batch. This keeps memory tied to row size rather than file size. Specify the encoding and newline handling explicitly. The trap is reading every row into a list to count or filter data that streaming handles directly.

```python
import csv

with open("events.csv", newline="", encoding="utf-8") as source:
    for row in csv.DictReader(source):
        process(row)
```

### 8. When do you use pandas, and when do you switch to Spark?

**Memory decides the boundary.** Pandas fits data that sits comfortably in one machine's memory, with room for intermediate copies, and rewards expressive single-node analysis. Spark fits data beyond one node or jobs that need distributed, repeatable execution. Estimate input size, expansion during joins, and available memory before choosing. The trap is tuning an out-of-memory pandas job instead of changing engines.

### 9. How do you call a REST API and handle pagination safely?

**Checkpoint every completed page.** Follow the cursor or next-page token from each response, stream or stage results, respect rate limits and `Retry-After`, and persist the last completed cursor for resumability. Read credentials from the environment or a secrets manager, never from source code. The failure mode is restarting a long extraction from page one after a transient error. Reviewing [HTTP methods for REST APIs](/blog/http-methods-rest/) helps separate safe retries from unsafe repeats.

### 10. How do you parse nested JSON defensively?

**Validate shape at ingestion.** Use `.get()` with explicit defaults for optional fields, require mandatory fields, and check types before transformation rather than scattering defensive code downstream. Count parse failures and quarantine the raw payload for inspection. One malformed record should not kill a batch, but silent defaulting can corrupt measures. The trap is treating missing, null, and zero as interchangeable values.

### 11. How do you deduplicate records by key while keeping the first occurrence?

**Pair set with list.** Track seen keys in a set for constant-time membership and append first occurrences to a list to preserve input order. State the survivorship rule explicitly, because keeping the first, last, or latest record produces different datasets. At scale, push the same logic into SQL or Spark. The trap is deduplicating without asking which duplicate is authoritative.

```python
seen = set()
unique = []
for record in records:
    key = record["id"]
    if key not in seen:
        seen.add(key)
        unique.append(record)
```

### 12. How do you group records by a field, and count frequencies?

**Reach for `collections` first.** `defaultdict(list)` groups records by key without manual existence checks, and `Counter` tallies frequencies and returns the most common items. These are the Python equivalents of `GROUP BY` thinking and translate directly to SQL and Spark aggregations. Watch memory when the number of distinct keys is huge. The trap is hand-rolling loops that obscure intent and invite off-by-one errors.

## Production Python

### 13. What does `if __name__ == "__main__":` do in a pipeline module?

**Separate import from execution.** The guard runs entry-point code only when the file executes directly, not when a scheduler, test, or another module imports it. Keep function definitions importable and put argument parsing and job startup behind the guard or a `main()` function. The classic failure is a transformation running twice because importing the module triggered it.

### 14. How do threads, processes, and asyncio differ for pipeline work?

**Match concurrency to bottleneck.** Threads suit I/O-bound work such as API calls because waiting releases the interpreter lock in standard CPython; processes suit CPU-bound parsing or compression because each process has its own interpreter; asyncio suits many concurrent network operations in one thread. Measure whether the job waits or computes before choosing. The trap is adding threads to CPU-bound code and gaining only complexity.

### 15. How do you structure a Python pipeline for testing?

**Isolate transformations from I/O.** Put parsing and business rules in pure functions that accept records and return records, then keep file, API, and database access in thin adapters. Test edge cases such as nulls, duplicates, late records, and schema drift with small fixtures. Mock external services at the adapter boundary. The failure mode is code testable only by running the full production job.

### 16. Why use type hints and dataclasses in data code?

**Make record contracts explicit.** Type hints document expected inputs and let static checkers catch mismatches before deployment, while dataclasses give structured records named fields instead of fragile positional tuples. Validate untrusted external data at the boundary, because annotations do not enforce types at runtime. The trap is trusting hints as validation and letting malformed source data travel deep into a pipeline.

### 17. How do you manage dependencies and configuration for a scheduled job?

**Pin versions, externalize settings.** Declare dependencies in a project file, pin or lock versions for reproducible runs, and install them into an isolated environment or container image. Read environment-specific paths, endpoints, and secrets from configuration rather than code. Promote the same artifact between environments. The production failure is a job breaking because an unpinned library upgraded itself overnight.

### 18. How do you make a Python pipeline idempotent?

**Design reruns as safe.** Derive output partitions from business dates or source keys, write to deterministic locations, and use upserts or replace-partition semantics instead of blind appends. Record processed file identifiers or API cursors so a retry skips completed work. Test the rerun path explicitly. The trap is a scheduler retry doubling revenue rows because nobody treated repetition as normal.

## How to answer coding tasks in the room

State your assumptions before writing code. Ask whether input fits in memory, whether order matters, which duplicate wins, and what should happen to malformed records. Those four questions map directly to the answers above and show production judgment. Then write the simplest correct version, name its time and memory complexity, and describe how the design changes at ten or one hundred times the volume.

Interviewers also watch how you verify your own work. Walk through a tiny example by hand, include an empty input and a duplicate key, and say what you would log in production. That closing step converts a coding exercise into evidence that you can operate data systems, which is the real subject of the round.

## Related Reading

- [Apache Spark fundamentals](/blog/apache-spark/) — The distributed engine on the other side of the pandas boundary.
- [The ETL process explained](/blog/etl-process/) — Where extraction, transformation, and loading responsibilities divide.
- [Data quality fundamentals](/blog/data-quality/) — Validation habits that complement defensive Python ingestion code.
- [Technical interview preparation](/blog/technical-interviews/) — How coding rounds connect to the wider interview loop.

## Key Takeaways

- Data-engineering Python is about memory discipline: generators, streaming reads, and incremental writes.
- Defensive I/O separates senior answers from junior ones: classify errors, quarantine bad records, and checkpoint progress.
- The standard library carries most interview tasks, especially `collections`, `csv`, `json`, and `contextlib`.
- Explain the pandas-to-Spark boundary with data size and memory arithmetic, not slogans.
- Idempotency, testing, and dependency discipline prove that your code can survive production schedules.

## Resources

- Python documentation — https://docs.python.org/3/
- Python `collections` module — https://docs.python.org/3/library/collections.html
- pandas documentation — https://pandas.pydata.org/docs/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
