---
title: "Running Hive Queries using Shell scripts"
description: "How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and tables, and running sample queries."
pubDate: 2018-11-04
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "bash", "batch-processing"]
image: "/images/featured/hive-queries-shell-scripts.jpg"
imageAlt: "Running Hive Queries using Shell scripts"
---

Data ingestion and preparation tasks on a big data platform run on a schedule, so downstream applications receive fresh data every day. Shell scripting remains one of the most widely used tools for running those batch jobs, because production servers run Linux and a Bash script can orchestrate file movement, DDL, and queries in one auditable unit. This post loads movie data in CSV format into Hive tables using a shell script, covering the three steps most ingestion jobs share:

- Copying the data from a local Linux path to [HDFS](/blog/hadoop-hdfs/)
- Creating a Hive internal (managed) table
- Creating a Hive external table over the same data

The working version of the script is available on [GitHub](https://github.com/nitendragautam/blog_tutorials/blob/master/bigdata/hive/load_movies_data_hive.sh) and [GitLab](https://gitlab.com/nitendragautam/blog_tutorials/blob/master/big_data/hive/load_movies_data_hive.sh). Running it requires a Hadoop cluster with [Apache Hive](/blog/apache-hive-ubuntu/). The script was written against the older `hive` command-line client; the final sections explain why beeline is the client to use today and how to harden the script for scheduled production runs.

## The Script Skeleton

The script starts with the shebang, strict error handling, and the paths it will use throughout. Defining locations once, as variables, keeps every later command consistent and makes the script portable between environments:

```bash
#!/bin/bash
set -euo pipefail

WORK_DIRECTORY=/tmp/movies_data
HDFS_DIR=/data/movies_data
DATABASE_NAME=moviesdata
```

The `set -euo pipefail` line is the single most valuable addition to any ingestion script. It makes the script exit on the first failing command, on unset variables, and on failures inside pipelines, instead of continuing with half-loaded data and reporting success to the scheduler. A batch job that fails loudly can be retried; a batch job that fails silently corrupts downstream tables.

Next, create the working directory if it does not exist and download the movie data if it is not already present. Both checks make the script safe to rerun, which matters because scheduled jobs get retried after failures:

```bash
if [ ! -d "$WORK_DIRECTORY" ]; then
  mkdir -p "${WORK_DIRECTORY}"
fi

cd "$WORK_DIRECTORY"

MOVIES_DATA=${WORK_DIRECTORY}/movies_data.csv

if [ ! -f "$MOVIES_DATA" ]; then
  wget https://gitlab.com/nitendragautam/samp_data_sets/raw/master/moviesdata/movies_data.csv
fi
```

## Stage the Data in HDFS

[Hive tables](/blog/apache-hive-tables/) read from HDFS, so the CSV file moves there next. Create the target directory, then copy the file only if it is not already present, using the exit code of `hdfs dfs -test` as the condition:

```bash
hdfs dfs -mkdir -p "$HDFS_DIR"

if ! hdfs dfs -test -f "${HDFS_DIR}/movies_data.csv"; then
  echo "Copying file to HDFS: hdfs dfs -put ${MOVIES_DATA} ${HDFS_DIR}"
  hdfs dfs -put "$MOVIES_DATA" "$HDFS_DIR"
fi
```

The existence check gives the script idempotent behavior: a rerun after a partial failure resumes instead of duplicating data or erroring on files that are already in place. For daily loads, the same pattern generalizes to date-partitioned directories, where each run stages its own partition and a rerun overwrites only that day's data.

## Create the Database and Internal Table

With the data staged, create the database and a managed table over the CSV structure. A managed (internal) table means Hive owns both the metadata and the data files: dropping the table deletes the data. That ownership is correct for curated tables whose lifecycle Hive should control end to end:

```sql
CREATE DATABASE IF NOT EXISTS moviesdata;
USE moviesdata;

CREATE TABLE IF NOT EXISTS movies_int (
  id INT,
  name STRING,
  year INT,
  rating DOUBLE,
  duration INT
)
COMMENT 'Movies Internal Table'
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
LINES TERMINATED BY '\n'
STORED AS TEXTFILE;

LOAD DATA LOCAL INPATH '/tmp/movies_data/movies_data.csv'
INTO TABLE movies_int;
```

Two details in this DDL deserve attention. `LOAD DATA LOCAL INPATH` copies the file from the local filesystem of the machine running the client into the table's warehouse directory; without `LOCAL`, the path is interpreted on HDFS and the file is moved rather than copied. And `STORED AS TEXTFILE` with comma delimiters is a landing format, not an analytics format: it has no compression, no column pruning, and no schema enforcement beyond position. Production pipelines land raw files this way, then convert to a columnar format such as ORC or Parquet for querying.

A quick verification query confirms the load:

```bash
hive -e "USE moviesdata; SELECT * FROM movies_int LIMIT 5;"
```

```text
1  The Nightmare Before Christmas  1993  3.9  4568
2  The Mummy                       1932  3.5  4388
3  Orphans of the Storm            1921  3.2  9062
4  The Object of Beauty            1991  2.8  6150
5  Night Tide                      1963  2.8  5126
```

A row count check, `SELECT COUNT(*) FROM movies_int`, returns 49590 rows for this dataset. Comparing that count against the source file's line count is the cheapest possible data quality gate, and it belongs in the script itself rather than in a manual check afterward.

## Create the External Table

An external table describes metadata over files that Hive does not own. The DDL points at an existing HDFS location, and dropping the table removes only the metadata, leaving the files untouched. External tables are the right choice when files arrive from another system, are shared with other engines, or must survive table redefinition:

```sql
CREATE EXTERNAL TABLE IF NOT EXISTS movies_ext (
  id INT,
  name STRING,
  year INT,
  rating DOUBLE,
  duration INT
)
COMMENT 'Movies External Table'
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
LINES TERMINATED BY '\n'
STORED AS TEXTFILE
LOCATION '/data/movies_data';
```

The original script follows this with `MSCK REPAIR TABLE movies_ext`. That command has a specific job: it scans the table's location for partition directories that were added directly to HDFS and registers them in the metastore. On a non-partitioned table like this one it has nothing to repair and is a harmless no-op, but on partitioned external tables it is essential after any out-of-band file delivery, because Hive will not see new partitions until the metastore learns about them. Querying `movies_ext` returns the same rows as the internal table, including filtered queries such as movies released after 1990, because both tables read the same underlying CSV data through different ownership models.

## hive CLI vs Beeline

The commands above use the `hive` command-line client, which embeds the Hive engine in the client process and requires direct access to HDFS and the metastore. That design is a security and operability problem in production: every user running a script needs cluster-level access, and there is no central point for authentication, authorization, or query auditing.

Beeline is the modern client. It is a JDBC shell that connects to HiveServer2, a service process that executes queries on behalf of clients over Thrift, with the default port 10000. Remote mode is the recommended production setup because users need only network access to HiveServer2, not direct HDFS or metastore permissions. The same script steps run through beeline with two changes: a connection URL, and query execution through `-e` for inline SQL or `-f` for a script file:

```bash
beeline -u "jdbc:hive2://hiveserver2-host:10000/moviesdata" \
        -n "$HIVE_USER" \
        -f load_movies.sql
```

Keeping HiveQL in a `.sql` file and invoking it with `-f` separates SQL from shell logic, which makes both easier to review, test, and version. The shell script then handles staging, parameters, and exit codes, while the SQL file holds pure DDL and DML.

## Parameterize and Harden the Script

A script that only works for one dataset on one day is a demo, not a pipeline. Three changes make this one production-shaped. First, parameterize what changes between runs — the load date, source path, and target partition — and pass values into HiveQL with beeline's `--hivevar` option, referenced in SQL as `${hivevar:load_date}`, instead of editing the script for every run. Second, propagate failures: check the exit code of every `hdfs` and `beeline` call, log timestamps with row counts, and exit non-zero on any failure so the scheduler alerts instead of publishing partial data. Third, make reruns safe: use `IF NOT EXISTS` on DDL, overwrite the target partition rather than appending blindly, and verify row counts after the load. Idempotency is what turns a 3 AM failure into a retry instead of a data incident.

## Schedule It

For a simple daily load, cron is sufficient: a crontab entry runs the script at a fixed time and redirects output to a dated log file. Once dependencies appear — the load must wait for an upstream extract, and downstream jobs must wait for the load — a workflow scheduler such as Apache Airflow earns its place, with the script invoked from a BashOperator task and retries, alerting, and dependency graphs handled by the platform. The script itself does not change between the two; only the trigger does.

## Related Reading

- [Hive Tutorials](/blog/hive-tutorials/) — An index of Apache Hive tutorials — basic concepts like Hive Query Language, tables, and partitions, plus advanced topics like vectorization, Hive…
- [What is Bash Script? A Beginner's Guide to Bash Scripts](/blog/bash-script/) — What a Bash script is and how it works — running scripts with chmod and shebangs, interactive vs.
- [Accessing Hive in HDP3 using Apache Spark](/blog/hive-hdp3-apache-spark/) — How to access Hive tables in HDP 3 from Apache Spark using the Hive Warehouse Connector (HWC), with Scala and PySpark shell launch examples.

## Key Takeaways

- Structure ingestion scripts as stage, load, verify: copy files to HDFS, create tables, and check row counts before declaring success.
- Managed tables give Hive ownership of data and metadata; external tables describe files Hive does not own, and dropping one deletes only metadata.
- `MSCK REPAIR TABLE` registers partitions added directly to HDFS; it does nothing on non-partitioned tables.
- Beeline against HiveServer2 is the modern client; the embedded `hive` CLI needs direct HDFS and metastore access and should not be the production path.
- Parameterize with `--hivevar`, fail loudly with `set -euo pipefail` and exit-code checks, and make every step safe to rerun.

## Resources

- Apache Hive DDL Documentation — https://hive.apache.org/docs/latest/language/languagemanual-ddl/
- HiveServer2 Clients and Beeline — https://cwiki.apache.org/confluence/pages/viewpage.action?pageId=38571765

---

*Originally published on nitendratech.com on 2018-11-04, updated 2024-01-23.*
