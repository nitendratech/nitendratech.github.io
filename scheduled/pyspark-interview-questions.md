---
title: "PySpark Interview Questions and Answers for Data Engineers"
description: "The PySpark questions that actually come up in data engineering interviews — DataFrames, partitioning, shuffles, skew, and production debugging — with clear, practical answers."
pubDate: 2027-03-01
author: "nitendratech"
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "interview-questions", "data-engineering", "programming", "batch-processing"]
image: "/images/featured/pyspark-interview-questions.jpg"
imageAlt: "PySpark Interview Questions and Answers for Data Engineers"
---

PySpark is where most [Apache Spark](/blog/apache-spark/) interviews actually happen, and interviewers rarely ask for syntax trivia. They probe whether you understand what Spark does under the hood: partitioning, shuffles, memory, and production debugging. These answers pair with [Apache Spark SQL](/blog/apache-spark-sql/), because the DataFrame API and SQL share the same optimizer and execution engine.

## Core Concepts

**1. What is PySpark, and how does it execute your code?**

**Python plans, JVM executes.** PySpark is the Python API for Apache Spark, and it talks to the JVM through Py4J. Your Python code builds a logical plan on the driver, while executors run the actual data processing as JVM tasks. That boundary explains the classic trap: a Python user-defined function forces rows across the Python and JVM boundary and runs far slower than a built-in function.

**2. RDD vs DataFrame vs Dataset — which should you use?**

**DataFrames for production PySpark.** RDDs are the low-level, unstructured API with full control and no optimization. DataFrames are structured, so the Catalyst optimizer and Tungsten execution make them significantly faster. Datasets add typing in Scala and Java, which leaves DataFrame as the practical Python choice. Reaching for RDDs without a custom-partitioning reason signals legacy habits in an interview.

**3. What is the difference between transformations and actions, and why does lazy evaluation matter?**

**Transformations plan, actions execute.** Transformations such as filter, select, and groupBy only extend the logical plan, while actions such as count, write, and collect trigger execution. Laziness lets Catalyst optimize the whole chain before any task runs. The trap is code that appears to run instantly and then explodes at the first action, because nothing executed before that point.

**4. What does the Catalyst optimizer do?**

**Optimize the plan before execution.** Catalyst builds a logical plan, applies rule-based optimizations such as predicate pushdown, column pruning, and constant folding, chooses a physical plan including join strategy, and generates code through whole-stage code generation. Calling explain shows that plan, and reading it is the first step when a job runs slowly. Tuning configuration before reading the plan is guessing.

## Partitioning, Shuffles, and Performance

**5. What causes a shuffle, and why is it expensive?**

**Shuffles move data across machines.** Wide transformations such as groupBy, joins, distinct, and repartition need records with the same key in the same place, so data crosses the network and spills to disk. Network, disk, and serialization costs stack into usually the most expensive stage. Filter early, pre-aggregate, and broadcast small sides to shrink shuffle volume before adding executors.

**6. What is the difference between repartition() and coalesce()?**

**Repartition shuffles, coalesce merges.** Repartition performs a full shuffle and redistributes data evenly, so use it to increase partition count or repair skew. Coalesce merges partitions without a full shuffle, so use it to reduce partition count before writing output. The failure mode is writing thousands of tiny files because nobody reduced partitions before the write.

**7. How do you handle data skew?**

**Find the hot key first.** Skew shows up in the Spark UI as most tasks finishing fast while a few run far longer. Broadcast the small side when it truly is small, salt hot keys on both sides and aggregate back, enable adaptive query execution skew handling, or handle a null or default key separately. Adding executors never fixes one overloaded task.

**8. A join between a 1 TB table and a 5 MB table is slow. What do you do?**

**Broadcast the small table.** Broadcasting sends a full copy of the 5 MB table to every executor, so the large table never shuffles and each task joins locally. Verify the small side stays small as data grows, because broadcasting gigabytes exhausts driver memory. The trap is forcing broadcast from habit after the dimension table outgrows the threshold.

**9. What is the difference between cache() and persist()?**

**Cache only proven reuse.** Both keep a DataFrame in memory, and cache is shorthand for persist with the memory-and-disk storage level. Cache when multiple actions genuinely reuse the same DataFrame, and unpersist when that reuse ends. Caching just in case evicts data the job actually needs and can slow everything else down.

**10. What is spark.sql.shuffle.partitions, and how do you set it?**

**Size partitions to the data.** The setting controls how many partitions a shuffle creates, with a default of 200. Too few partitions overload each task and cause spilling, while too many let scheduling overhead dominate. Start near two to four times total executor cores, then adjust from task sizes in the Spark UI, aiming for roughly 100 to 200 MB per partition.

## Coding Questions Interviewers Love

**11. How do you find the second-highest salary per department?**

**Dense rank handles ties correctly.** Partition the window by department, order by salary descending, and keep rank two. Dense rank gives tied top salaries the same rank, so the next distinct salary becomes second, which is usually the intended business meaning. Row number would silently pick an arbitrary tied row and return a different answer.

```python
from pyspark.sql import Window
from pyspark.sql.functions import dense_rank

w = Window.partitionBy("dept").orderBy(df.salary.desc())
result = (df.withColumn("rnk", dense_rank().over(w))
            .filter("rnk = 2")
            .select("dept", "name", "salary"))
```

**12. How do you remove duplicate records, keeping the latest?**

**Window, rank, keep first.** Partition by the business key, order by the update timestamp descending, and keep row number one. State the tie-breaker explicitly when timestamps can collide, because an unstable ordering makes reruns return different survivors. Dropping duplicates without a defined survivor rule is the interview trap.

```python
from pyspark.sql import Window
from pyspark.sql.functions import row_number

w = Window.partitionBy("id").orderBy(df.updated_at.desc())
deduped = (df.withColumn("rn", row_number().over(w))
             .filter("rn = 1")
             .drop("rn"))
```

**13. Why avoid UDFs when a built-in function exists?**

**Built-ins stay inside the optimizer.** Built-in functions run entirely in the JVM and remain visible to Catalyst, so Spark can optimize and code-generate them. A Python user-defined function forces row-by-row serialization between JVM and Python processes and hides logic from the optimizer. When custom logic is unavoidable, prefer vectorized pandas UDFs over plain Python UDFs.

## Production and Scenario Questions

**14. Your Spark job ran in 20 minutes yesterday and takes 2 hours today. How do you troubleshoot?**

**Compare runs, never guess.** Open both runs in the Spark UI or history server and identify which stage grew. Check input volume and file count first, then look for skew, a broadcast join that silently became sort-merge, executor loss or preemption, and small files written upstream. Raising executor memory before comparing runs treats a symptom and usually misses the cause.

**15. How do you write output without creating the small-file problem?**

**Control partitions before writing.** Coalesce or rely on adaptive query execution to merge post-shuffle partitions, write a columnar format such as Parquet or Delta Lake, and partition by a low-to-moderate cardinality column that queries actually filter on. Compaction such as Delta Lake OPTIMIZE repairs small files afterward, but preventing them at write time costs far less.

## Related Reading

- [Spark RDD](/blog/spark-rdd/) — the low-level resilient distributed dataset model underneath the DataFrame API.
- [Caching and Persisting in Spark](/blog/caching-persisting-mechanism-spark/) — how storage levels decide where reused data lives.
- [Parallelism in Apache Spark](/blog/parallelism-apache-spark/) — how partitions and cores determine actual parallel execution.
- [Apache Spark Interview Questions](/blog/apache-spark-interview-questions/) — the broader Spark concept questions behind these PySpark answers.

## Key Takeaways

- DataFrames and built-in functions beat RDDs and Python UDFs, because Catalyst can only optimize what it can see.
- Most performance questions are really shuffle, skew, and partitioning questions in disguise.
- Window functions with an explicit tie-breaker answer the coding questions interviewers repeat most.
- Interviewers reward a debugging method — compare runs, read the UI, read the plan — over memorized configuration values.

## Resources

- PySpark documentation — https://spark.apache.org/docs/latest/api/python/
- Apache Spark SQL programming guide — https://spark.apache.org/docs/latest/sql-programming-guide.html
- Spark performance tuning guide — https://spark.apache.org/docs/latest/sql-performance-tuning.html
