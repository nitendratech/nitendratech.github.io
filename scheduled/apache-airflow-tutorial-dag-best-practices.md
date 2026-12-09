---
title: "Apache Airflow Tutorial: Building Production Data Pipelines with DAGs"
description: "Learn Apache Airflow DAGs, scheduling, data intervals, idempotency, retries, sensors, XCom, testing, and production best practices with a TaskFlow example."
pubDate: 2027-01-06
author: "nitendratech"
category: "Data Engineering"
subcategory: "Apache Airflow"
draft: false
tags: ["data-engineering", "data-pipeline", "batch-processing", "etl", "tutorials"]
image: "/images/featured/apache-airflow-tutorial-dag-best-practices.jpg"
imageAlt: "Apache Airflow Tutorial: Building Production Data Pipelines with DAGs"
---

Apache Airflow is the orchestration layer in many enterprise data platforms, including large banking environments where batch pipelines must run in a defined order, recover cleanly from failure, and leave an auditable record of every run. Airflow does not process data at scale. It coordinates the systems that do, such as Spark jobs and SQL warehouses, and records whether each step succeeded. This tutorial covers the core concepts, a runnable TaskFlow DAG, and the practices that separate a demo pipeline from one an operations team can trust.

## What Is Apache Airflow?

Apache Airflow is an open-source platform for authoring, scheduling, and monitoring workflows as Python code. Each workflow is a DAG, or directed acyclic graph, which is a set of tasks connected by dependencies with no cycles. The DAG defines the order of execution, while each task defines one unit of work, such as extracting a file, running a transformation, or checking [data quality](/blog/data-quality/).

Airflow fits [batch-oriented data pipelines](/blog/data-pipeline/) best. A typical pipeline lands source data in a data lake, validates it, transforms it with [Apache Spark](/blog/apache-spark/) or SQL, and publishes a curated table. Airflow manages the schedule, dependencies, retries, and visibility across that chain, while the transformation belongs in the compute engine.

## Core Concepts and Architecture

A DAG is the workflow definition. A task is one node in that workflow, and an operator is the reusable template that implements a task, such as a Python operator, a SQL operator, or a provider operator that submits work to an external system. Sensors are a special class of operator that wait for an external condition, such as a file arriving or a partition becoming available.

The scheduler creates DAG runs according to each DAG schedule and submits ready tasks to the executor. The executor decides how and where tasks run, for example in local processes, on Celery workers, or as Kubernetes pods. The metadata database stores DAG state, task instance state, connections, variables, and XCom values. The webserver provides the user interface for inspecting, triggering, and debugging DAGs and tasks.

| Component | Responsibility |
| --- | --- |
| DAG | Defines tasks and their dependencies |
| Task and operator | Define one unit of work |
| Scheduler | Creates DAG runs and queues ready tasks |
| Executor | Runs tasks locally or on workers |
| Metadata database | Stores workflow and task state |
| Webserver / API server | Provides the monitoring and control interface (API server in Airflow 3) |
| Triggerer | Runs asynchronous triggers for deferrable operators |

Version awareness is essential. Airflow 3.0 was released in April 2025 and changed parts of the architecture and authoring surface. In Airflow 3, a separate DAG processor parses DAG files, an API server serves the interface and REST API in place of the older webserver model, and the TaskFlow import path moved from `airflow.decorators` to `airflow.sdk`. Confirm examples against the version in your environment.

## Building a Production DAG with the TaskFlow API

The TaskFlow API, introduced in Airflow 2.0, lets you define tasks as decorated Python functions. Calling one task function with the return value of another creates the dependency and passes the value through XCom automatically. The example below processes one daily partition, validates the result, and publishes it with an idempotent load step.

```python
from datetime import timedelta

import pendulum

# Airflow 3.x import. On Airflow 2.x, use:
# from airflow.decorators import dag, task
from airflow.sdk import dag, task


@dag(
    dag_id="daily_orders_pipeline",
    schedule="@daily",
    start_date=pendulum.datetime(2026, 1, 1, tz="UTC"),
    catchup=False,
    max_active_runs=1,
    tags=["orders", "daily"],
    default_args={
        "owner": "data-engineering",
        "retries": 2,
        "retry_delay": timedelta(minutes=5),
        "execution_timeout": timedelta(hours=1),
    },
)
def daily_orders_pipeline():
    @task
    def extract(**context) -> dict:
        start = context["data_interval_start"]
        end = context["data_interval_end"]
        logical_date = context["logical_date"]

        # Support both data-interval and trigger timetables.
        if end > start:
            partition_date = start.date()
        else:
            partition_date = (logical_date - timedelta(days=1)).date()

        # Replace this sample with a read of one source partition.
        records = [
            {"order_id": 1001, "amount": 301.27},
            {"order_id": 1002, "amount": 433.21},
        ]
        return {
            "partition_date": str(partition_date),
            "record_count": len(records),
            "total_amount": sum(r["amount"] for r in records),
        }

    @task
    def validate(summary: dict) -> dict:
        if summary["record_count"] == 0:
            raise ValueError("No records found for the partition.")
        return summary

    @task
    def load(summary: dict) -> None:
        # Replace this print with an upsert or partition overwrite
        # keyed by partition_date, so a retry cannot duplicate rows.
        print(
            f"Publishing partition {summary['partition_date']} "
            f"with {summary['record_count']} records."
        )

    load(validate(extract()))


daily_orders_pipeline()
```

Three details carry most of the production value. The DAG sets `catchup=False` and `max_active_runs=1` explicitly, so enabling it cannot flood the platform with historical or overlapping runs. Retries, retry delay, and an execution timeout are declared once in `default_args`. Each task returns only a small summary, while the data stays in storage.

## Scheduling, Data Intervals, and the Logical Date

Scheduling is where new Airflow users make their most expensive mistakes. A DAG run has a logical date, which identifies the period the run is responsible for, and a data interval, which is the time range that period covers. The logical date is not the wall-clock time at which tasks execute.

The exact behavior depends on the timetable and the Airflow version. In Airflow 2.x, a `@daily` DAG run covering January 1 generally started after January 1 had ended, with a data interval from January 1 to January 2. In Airflow 3, a bare cron schedule such as `@daily` uses a trigger timetable by default, where the data interval start and end are both the trigger time. A data-interval timetable restores the contiguous window behavior when a pipeline needs it.

The practical rule is simple. Derive the partition a task processes from the logical date or the data interval, never from the current system time. A task that calls `datetime.now()` will process a different period on every retry and backfill, which destroys reproducibility. The example DAG handles both timetable styles explicitly, and a production team should standardize on one style and document it.

Catchup controls whether the scheduler creates runs for missed periods when a DAG is enabled or re-enabled after downtime. Defaults have changed across major versions, so set `catchup` explicitly in every DAG. Enable it only when each historical period can be processed independently, and use a controlled backfill to reprocess a defined range.

## Idempotency and Retries

Idempotency means that running a task more than once for the same logical date produces the same final result. Airflow retries failed tasks and operators clear task instances to rerun them, so idempotency is not an optimization. It is a correctness requirement for every production task.

Design each task around one partition or one well-defined input range. Read a specific partition instead of the latest available data, which can change between attempts. Write with an upsert, a merge, or a partition overwrite instead of a blind insert, which duplicates rows on retry. Where the target supports it, write to staging first and publish atomically, so partial output never reaches consumers.

Retries should cover transient failures, such as a network interruption. They cannot fix a schema change, a permission error, or invalid source data, and retrying those failures only delays the alert. Set a small retry count, a sensible delay, and an execution timeout, and route failure alerts to the owning team.

## Sensors, Deferrable Operators, and XCom

A sensor waits for an external condition before downstream tasks proceed. A standard sensor in poke mode occupies a worker slot for the entire wait, even while idle. At scale, idle sensors consume the capacity real tasks need. Reschedule mode releases the slot between checks, but it still polls on a fixed interval.

Deferrable operators solve this problem more completely. When one must wait, it suspends itself, frees the worker slot, and hands the waiting to a trigger running asynchronously in the triggerer process. When the trigger fires, the scheduler reschedules the task to resume. Use deferrable variants for long waits, and confirm that your deployment runs a triggerer first.

XCom, short for cross-communication, passes small values between tasks, and TaskFlow return values use it under the hood. Because XCom values are stored in the metadata database, they suit partition names, counts, and file paths, not datasets. Pass a reference to data in object storage or a table instead. Large XCom payloads bloat the metadata database and slow the scheduler every DAG depends on.

## Connections and Variables

Connections store credentials and endpoints for external systems, and hooks use them to interact with those systems. Variables store small pieces of runtime configuration. Both keep environment-specific values out of DAG code, so the same DAG can run in development, test, and production. Never hardcode passwords or tokens in a DAG file. Reference a connection by identifier and let the platform resolve the secret. Keep variables small and stable, because reading one at parse time adds a metadata database query to every parse cycle, and configuration that changes rarely belongs in code review.

## Testing DAGs Before Production

A DAG that imports cleanly is not yet a tested DAG. Test at three levels, because each catches a different class of failure.

- Import and structure tests load every DAG file and assert that dependencies, retries, and schedules match expectations.
- Unit tests exercise task logic with sample data, including empty partitions and malformed records.
- Integration tests run the pipeline in a test environment, so connection, permission, and schema problems surface early.

Run these tests in continuous integration on every DAG change. Also test rerunning one partition, backfilling a short range, and recovering from a rejected load. A pipeline is production ready when recovery is routine, not improvised.

## Common Production Failure Modes

Top-level code in DAG files is the most common self-inflicted failure. Airflow parses DAG files repeatedly, so any database query, API call, or heavy computation at module level runs on every parse cycle. That slows scheduling for every DAG and can exhaust external connections. Keep DAG files declarative and move real work inside tasks.

Non-idempotent tasks are the second failure mode. A task that appends rows or reads whatever data is newest corrupts output the first time it retries. The third is the catchup surprise, where a DAG with an old start date creates a large backlog of runs when unpaused. Explicit catchup settings, bounded concurrency, and partition-scoped tasks prevent all three. Large XCom payloads and poke-mode sensors are quieter versions of the same problem, and both appear only at scale.

## When Airflow Is the Wrong Tool

Airflow is a batch orchestration platform, and it is the wrong tool outside that boundary. It is not a streaming engine, so continuous event processing belongs in Kafka with a stream processor. It is not a processing engine, so large transformations belong in Spark or a warehouse. It is not a job queue for low-latency, request-driven work.

A single scheduled script with no dependencies may not need Airflow at all, because a platform brings deployment and operational ownership. Choose Airflow when a workflow has dependent steps, a schedule or trigger, retry and backfill requirements, and a need for run visibility.

## Related Reading

- [The ETL process explained](/blog/etl-process/) — Extract, transform, and load stages that Airflow typically orchestrates.
- [ETL testing practices](/blog/etl-testing/) — How to validate pipeline output before consumers depend on it.
- [What is a data lake?](/blog/learn-datalake/) — The storage layer most batch pipelines land data in first.

## Key Takeaways

- Airflow orchestrates work; processing engines such as Spark and warehouses perform the heavy computation.
- A DAG defines tasks and dependencies, while the scheduler, executor, metadata database, and webserver or API server operate the platform.
- Derive partitions from the logical date or data interval, and confirm timetable behavior for your Airflow version.
- Every task must be idempotent, because retries and reruns are normal production events.
- Use deferrable operators for long waits, keep XCom values small, and keep secrets in connections rather than DAG code.
- Set catchup and concurrency explicitly, test DAG structure and task logic in continuous integration, and keep DAG files free of heavy top-level code.

## Resources

- Apache Airflow Architecture Overview — https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/overview.html
- Apache Airflow TaskFlow API Tutorial — https://airflow.apache.org/docs/apache-airflow/stable/tutorial/taskflow.html
- Apache Airflow DAG Runs and Data Intervals — https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html
- Apache Airflow Deferrable Operators and Triggers — https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/deferring.html
- Apache Airflow Best Practices — https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html
