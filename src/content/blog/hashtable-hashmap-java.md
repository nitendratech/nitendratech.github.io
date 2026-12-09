---
title: "HashTable vs HashMap in Java"
description: "The key differences between Hashtable and HashMap in Java — synchronization, null keys and values, and insertion order — and why ConcurrentHashMap is preferred when thread safety is needed."
pubDate: 2020-02-09
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/hashtable-hashmap-java.jpg"
imageAlt: "HashTable vs HashMap in Java"
---

Hashtable and HashMap are both hash-based implementations of the Map interface in [Java](/blog/java-programming-language/), and that is roughly where the similarity ends. Hashtable dates from Java 1.0 and carries design decisions from that era, including synchronization on every method. HashMap arrived with the Collections Framework in Java 1.2 and is the default map for single-threaded code. Understanding the differences matters less for choosing between these two, since the answer is almost always HashMap or ConcurrentHashMap, and more for reading legacy code correctly and avoiding concurrency bugs that only appear under load.

## Hashtable vs HashMap at a Glance

| Factor | HashMap | Hashtable |
| --- | --- | --- |
| Synchronization | Not synchronized, not thread-safe | Every method synchronized, thread-safe but slow |
| Null keys and values | One null key, multiple null values | Neither null keys nor null values allowed |
| Iteration order | No guarantee | No guarantee |
| Iterator behavior | Fail-fast iterators | Fail-fast iterators; legacy Enumeration is not fail-fast |
| Superclass | AbstractMap | Dictionary (legacy) |
| Modern guidance | Default choice for single-threaded use | Legacy class; use ConcurrentHashMap for thread safety |

```java
Map<String, List<String>> byRegion = new HashMap<>();
Map<String, List<String>> legacy = new Hashtable<>();
```

## Synchronization and Thread Safety

Every public method of Hashtable is synchronized, which means only one thread can operate on the map at a time. That makes individual calls atomic, but it does not make compound operations safe. A check-then-act sequence such as testing whether a key exists and then inserting it can still race, because another thread can interleave between the two synchronized calls. Hashtable therefore delivers the worst of both worlds: the performance cost of locking on every operation, without the correctness guarantees that real concurrent code needs.

HashMap makes no thread-safety promises at all. Concurrent mutation from multiple threads can lose updates, corrupt internal structure, and in older Java versions could even loop forever during resize. The rule is strict: a HashMap may be shared between threads only if it is safely published and never mutated afterward, or if external synchronization guards every access.

When a map genuinely needs concurrent access, ConcurrentHashMap is the modern default, covered in its own section below. Wrapping a HashMap with the synchronizedMap utility is another option, but it reproduces Hashtable's single-lock bottleneck and still requires manual synchronization during iteration.

## Why Hashtable Rejects Null and HashMap Allows It

Hashtable throws a NullPointerException for a null key or a null value. The original reasoning was defensive: in a concurrent map, a null return from a lookup would be ambiguous, because it could mean the key is absent or the key maps to null, and there is no safe way to disambiguate with a second call while other threads mutate the map. The implementation also computes the hash code of the key directly, and null has no hash code to compute.

HashMap special-cases null instead. It assigns null a hash of zero and stores it in the first bucket, so one null key is supported, and null values are stored without restriction. That convenience is occasionally useful, but it carries the same ambiguity in single-threaded code: a null result requires a containsKey check to interpret. Many senior engineers avoid null values in maps entirely and prefer an explicit sentinel or an Optional-returning API at the boundary.

## Iteration Order and LinkedHashMap

Neither HashMap nor Hashtable maintains insertion order, and neither guarantees that iteration order stays constant as entries are added and the table resizes. Code that depends on the order it happens to observe in testing is a latent bug.

When predictable order matters, LinkedHashMap is the answer. It extends HashMap with a doubly linked list running through its entries, so iteration follows insertion [order by](/blog/sql-order-by-clause/) default. It also offers an access-order mode in which reading an entry moves it to the end of the list, which is the standard building block for a simple least-recently-used cache when combined with a size cap on insertion. When sorted order matters instead, TreeMap maintains keys in natural or comparator order at logarithmic cost per operation.

## How HashMap Works Internally

HashMap stores entries in an array of buckets. The hash code of each key is spread and masked to select a bucket, and entries that collide in the same bucket form a linked list. When a bucket grows beyond a threshold and the table is large enough, the list converts to a balanced tree, which bounds worst-case lookup in that bucket to logarithmic time and blunts hash-collision denial-of-service attacks. The table resizes when the entry count passes a load factor threshold, 0.75 by default, rehashing entries into a larger array.

Two practical consequences follow. First, key classes must implement hashCode and equals consistently, and keys must not mutate while they sit in the map, because a changed hash code strands the entry in the wrong bucket. Second, sizing a large map at construction avoids repeated resizing, which is worth doing when the expected entry count is known, as it often is in data processing code.

## ConcurrentHashMap: The Modern Default for Concurrency

ConcurrentHashMap provides thread-safe map operations without locking the whole table. Since Java 8, it uses compare-and-swap operations for inserting into empty buckets and synchronizes only on the head node of a contended bucket, so reads proceed without locking and writes to different buckets proceed in parallel. This is a substantial change from the pre-Java 8 design, which partitioned the table into fixed segments, each with its own lock.

Its semantics are designed for concurrent use rather than retrofitted. Null keys and values are prohibited, for the same ambiguity reason as Hashtable. Iterators are weakly consistent: they never throw ConcurrentModificationException and may or may not reflect updates made after iteration began. Compound operations become safe through atomic methods such as putIfAbsent, computeIfAbsent, and merge, which replace the racy check-then-act pattern with a single atomic step.

```java
ConcurrentHashMap<String, Long> counters = new ConcurrentHashMap<>();
counters.merge("events", 1L, Long::sum);
```

For aggregation workloads, including the counters and state stores common in data pipelines, ConcurrentHashMap with merge or computeIfAbsent is the correct and performant pattern. Hashtable should appear in new code never, and in old code only as a candidate for replacement during maintenance.

## Choosing the Right Map

Choose HashMap for single-threaded code, which is most code. Choose LinkedHashMap when iteration must follow insertion or access order. Choose TreeMap when keys must stay sorted. Choose ConcurrentHashMap when multiple threads read and write the same map. Choose Hashtable for nothing new; when you encounter it in a legacy codebase, treat its synchronization as a performance cost rather than a correctness guarantee, and plan its replacement.

## Related Reading

- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Most asked  Java Interview Questions](/blog/java-interview-questions/) — Core Java interview questions and answers covering what Java is, its features and platforms, primitive data types, OOP concepts including classes,…

## Key Takeaways

- Hashtable synchronizes every method, which costs performance without making compound operations atomic; HashMap is unsynchronized and must never be mutated concurrently.
- HashMap allows one null key and multiple null values by special-casing null, while Hashtable and ConcurrentHashMap reject nulls to keep concurrent lookups unambiguous.
- Neither class guarantees iteration order; LinkedHashMap provides insertion or access order, and TreeMap provides sorted order.
- HashMap buckets colliding entries, treeifies long buckets, and resizes at a 0.75 load factor, so correct hashCode and equals and immutable keys are essential.
- ConcurrentHashMap uses compare-and-swap plus per-bucket locking since Java 8, offers atomic compound operations, and is the modern default for concurrent maps.

## Resources

- Oracle Java Documentation: HashMap — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html
- Oracle Java Documentation: Hashtable — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Hashtable.html
- Oracle Java Documentation: ConcurrentHashMap — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html
- Oracle Java Documentation: LinkedHashMap — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html

---

*Originally published on nitendratech.com on 2020-02-09, updated 2022-06-05.*
