---
title: "What is Data and its Types?"
description: "What data is in computer science, everyday examples of data, the qualitative and quantitative types of data, and how data storage is measured from bits to yottabytes."
pubDate: 2021-12-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Data Fundamentals"
draft: false
tags: ["data-engineering", "big-data", "programming"]
image: "/images/featured/data-explained.jpg"
imageAlt: "What is Data and its Types?"
---

Every application, report, and machine learning model runs on data. Yet the word itself is used loosely, and loose definitions cause real design mistakes: a team stores measurements as text, averages category codes, or buys storage in the wrong unit. This post defines data precisely, shows everyday examples, explains the main types used in statistics and engineering, and covers how storage is measured from a single bit to a yottabyte.

## What Exactly is Data?

In [computer science](/blog/learn-computer-science/), data is information represented in a form that a computer can store, move, and process. More precisely, data consists of recorded facts and figures: values captured from the world or produced by a system, held in a defined format. A temperature reading of 21.5, a customer name, and a photograph are all data once they are recorded.

Raw data is data in its basic, unprocessed form. A list of numbers with no labels is raw data; it carries no meaning on its own. When context is attached — these numbers are hourly temperatures in degrees Celsius, recorded by a named sensor — the data becomes information that a person or program can act on. The distinction matters in pipeline design. Raw data should be preserved exactly as received, because context and interpretations change over time, while the original record remains the only evidence of what actually arrived.

## Examples of Data

Data is collected continuously in everyday life, from sources most people never notice. Common examples include the following.

- **Communication** — emails, text messages, and notes, each with sender, recipient, time, and content.
- **Audio** — songs, voice recordings, and call records.
- **Video** — movies, recorded meetings, and security camera footage.
- **Sensor readings** — traffic counts, weather measurements, and vehicle telemetry.
- **Satellite imagery** — photographs of the Earth used for mapping, agriculture, and weather forecasting.
- **Travel records** — tickets, itineraries, and airline operations logs.
- **News and publications** — articles, reports, and reference material.
- **Retail data** — shopping baskets, purchase histories, and inventory levels.
- **Healthcare data** — insurance claims and medical records.

## What are the Types of Data?

Classification depends on context, and two views are useful: the statistical view, which describes what operations make sense on the values, and the structural view, which describes how the data is organized.

### Qualitative and quantitative data

In statistics, data divides into two main types.

- **Qualitative data** describes qualities or categories and cannot be measured on a numeric scale. It splits into **nominal** data, where categories have no order, such as blood type or country, and **ordinal** data, where categories have a meaningful order but unknown spacing, such as a satisfaction rating of low, medium, and high.
- **Quantitative data** is measured in numbers. It splits into **discrete** data, which takes countable values such as the number of orders or children in a family, and **continuous** data, which takes any value in a range, such as height, weight, or temperature.

The type controls which analysis is valid. Averaging nominal codes produces a number with no meaning, even though a spreadsheet will happily compute it. Ordinal data supports ranking and medians, but the gap between low and medium may not equal the gap between medium and high. Discrete and continuous data support full arithmetic, though they need different handling in charts and models. Data engineers encode these distinctions in schemas and validation rules so that downstream analysis cannot silently misuse a column.

### Structured, semi-structured, and unstructured data

The structural view groups data by format. **Structured data** follows a fixed schema, typically tables with typed columns, and it is queried with SQL. **Semi-structured data**, such as JSON or XML, carries its own labels and nesting but allows variation between records. **Unstructured data**, such as free text, images, and audio, has no predefined model and usually needs parsing or machine learning before it can be analyzed.

## Data Storage Measurements

Storage capacity is measured in units built on the bit and the byte. A **bit** is the smallest unit and holds a single binary value, 0 or 1. A **byte** is eight bits and can represent one character in common encodings. Larger units scale from there, and two conventions exist. Binary units multiply by 1,024 at each step and use names such as kibibyte (KiB) and mebibyte (MiB). Decimal units multiply by 1,000 and use kilobyte (KB) and megabyte (MB). Storage vendors usually quote decimal units, while operating systems have historically reported binary quantities, which is why a drive's advertised capacity and its displayed capacity often differ.

| Unit | Abbreviation | Size | Typical use |
| --- | --- | --- | --- |
| Bit | b | 0 or 1 | Network speeds, single flags |
| Byte | B | 8 bits | One character of text |
| Kilobyte | KB | 1,000 bytes | A short document |
| Megabyte | MB | 1,000 kilobytes | A photo or a song |
| Gigabyte | GB | 1,000 megabytes | A movie, a small database |
| Terabyte | TB | 1,000 gigabytes | A laptop drive, a data mart |
| Petabyte | PB | 1,000 terabytes | A large enterprise data lake |
| Exabyte | EB | 1,000 petabytes | Global platform scale |
| Zettabyte | ZB | 1,000 exabytes | Worldwide data estimates |
| Yottabyte | YB | 1,000 zettabytes | Theoretical scale |

Choosing the right unit is a practical skill, not trivia. Capacity planning multiplies record size by record count and retention period, then adds indexes, replicas, and growth headroom. An error of one unit level is an error of roughly a thousand times, which turns a budget estimate into fiction. Engineers also distinguish storage size from transfer size: compression can shrink text data substantially on disk, while indexes and replication multiply it again. The unit table is the starting point, and the workload decides the real number.

## Why Data Types Matter in Engineering

Types are contracts. When a pipeline declares that a column is a timestamp, a decimal amount, or one of five status values, every downstream consumer can rely on that declaration. When types are left implicit, each consumer guesses, and the guesses diverge. The most common production failures trace back to type confusion: identifiers stored as numbers lose leading zeros, amounts stored as floating-point values accumulate rounding errors, and timestamps without time zones shift by hours when systems move.

Good practice follows directly. Store identifiers as strings unless arithmetic on them is genuinely required. Store money as exact decimal values with a currency code. Store timestamps in a single reference time zone and convert only for display. Validate category columns against their allowed values at ingestion. These rules are inexpensive at design time and expensive to retrofit after years of data have accumulated in the wrong shape.

## Related Reading

- [How to Start a Career in Computer Science and get Jobs for Computer Science Majors?](/blog/career-computer-science/) — How to start a career in computer science — why the field is growing, typical employers, six steps to get in including a degree, internship, and…
- [What is Data Lake? Feature and Architecture](/blog/learn-datalake/) — What a data lake is, how schema-on-read architecture works, its layered zones and data types, and how it differs from a data warehouse in practice.
- [Data Engineering User Guide](/blog/data-engineering-user-guide/) — A step-by-step guide to learning data engineering in order: data concepts, programming, pipelines, big data tools, databases, cloud, and interview…
- [What is Big Data and Why it is important to understand? Introduction and Properties](/blog/big-data/) — An introduction to big data — what data is, how the field grew out of Google's MapReduce papers and Apache Hadoop, the three types of data, and…
- [What is Columnar Data Storage and its Types?](/blog/columnar-data-storage/) — How column-oriented databases store data, and the three columnar file formats — RC files, ORC files, and Parquet — with their benefits,…

## Key Takeaways

- Data is recorded facts in a processable form; raw data gains meaning when context is attached, and the raw record should be preserved.
- Qualitative data is nominal or ordinal; quantitative data is discrete or continuous, and the type decides which analysis is valid.
- Structured, semi-structured, and unstructured data need different storage and validation strategies.
- Storage units scale from bits and bytes upward, with decimal and binary conventions that must not be confused in capacity planning.
- Declared types act as contracts that prevent the most common and costly data failures.

## Resources

- NIST, data definition — https://csrc.nist.gov/glossary/term/data
- NIST binary prefixes — https://www.nist.gov/pml/owm/metric-si-prefixes
- MDN, data structures overview — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures
