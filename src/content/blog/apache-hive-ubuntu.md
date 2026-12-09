---
title: "Installing Apache Hive on Ubuntu"
description: "A step-by-step guide to installing Apache Hive on Ubuntu, from the Java and Hadoop prerequisites through HIVE_HOME setup and Derby metastore initialization, verified by creating a database and table and running Hive queries."
pubDate: 2018-03-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "batch-processing", "data-engineering"]
image: "/images/featured/apache-hive-ubuntu.jpg"
imageAlt: "Installing Apache Hive on Ubuntu"
---

Apache Hive is a data warehouse system that lets you query large datasets stored in distributed storage using Hive Query Language, or HQL, a SQL-like language. Hive translates those queries into jobs that run on a processing engine, and it records table definitions in a catalog called the metastore. This guide installs Hive on a single Ubuntu machine, initializes the embedded Derby metastore, and verifies the setup by creating a database and table and running queries.

Treat this as a learning and development setup. A single Ubuntu host with an embedded Derby metastore is the fastest way to learn Hive concepts, but it is not a production architecture. Production deployments use a standalone metastore backed by a real relational database such as MySQL or PostgreSQL, and many teams today run managed services or query engines such as [Spark](/blog/installing-apache-spark-on-linux/) SQL and Trino instead of operating Hive themselves.

## How Hive Fits Together

Three pieces matter for this installation. First, the warehouse directory holds the actual data files, usually in the Hadoop Distributed File System, or HDFS. Second, the metastore holds metadata: database names, table names, column definitions, partitions, and the storage location of each table. Third, the Hive client parses your HQL, builds an execution plan, and submits work to the underlying engine.

## Prerequisites for Hive Installation

Hive does not run on its own in this setup. Install and configure Java and Apache Hadoop first, and confirm that HDFS starts and accepts commands before you install Hive. The Java version must match the Hive and Hadoop releases you choose, so check the compatibility notes in the Hive documentation for your versions instead of assuming the newest JDK works. Older Hive releases in the 2.x line, for example, were built for Java 8.

## Install Java

Update the package index first so Ubuntu installs current package metadata.

```bash
sudo apt-get update
```

Then install the OpenJDK development kit that matches your Hive and Hadoop versions. For the older Hive 2.x line used in the original version of this guide, that package is the Java 8 headless JDK.

```bash
sudo apt-get -y install openjdk-8-jdk-headless
```

Note the installation path that Ubuntu reports, because you will point the JAVA_HOME environment variable at it later. A common defect in older guides is installing OpenJDK and then setting JAVA_HOME to an Oracle JDK path that does not exist on the machine. The variable must name the JDK you actually installed, or Hive fails at startup with a Java home error.

## Download and Install Apache Hive

Download the binary release archive from the Apache Hive releases page, choosing a version that matches your Hadoop and Java versions. Release mirrors and archive locations change over time, so start from the official Hive site rather than copying a download address from an old tutorial.

Extract the archive and move the extracted directory to a stable installation location such as /usr/local/hive.

```bash
cd /tmp
tar -xvf apache-hive-<version>-bin.tar.gz
sudo mv apache-hive-<version>-bin /usr/local/hive
```

If a non-root user will run Hive, give that user ownership of the installation directory.

```bash
sudo chown -R hduser /usr/local/hive
```

## Set HIVE_HOME and Related Paths

Add the Hive paths to the shell profile of the user who runs Hive, typically the .bashrc file in that user's home directory. HIVE_HOME names the installation directory, HIVE_CONF_DIR names the configuration directory, and adding the bin directory to PATH lets you run the hive command from any directory.

```bash
# Hive paths
export HIVE_HOME=/usr/local/hive
export HIVE_CONF_DIR=$HIVE_HOME/conf
export PATH=$HIVE_HOME/bin:$PATH
```

Confirm that the Hadoop and Java variables point at real installations on the same machine. HADOOP_HOME names the Hadoop installation, and JAVA_HOME names the JDK you installed in the earlier step. Adjust both paths to match your machine.

```bash
export HADOOP_HOME=/usr/local/hadoop
export PATH=$HADOOP_HOME/bin:$HADOOP_HOME/sbin:$PATH
export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64
export PATH=$JAVA_HOME/bin:$PATH
```

Reload the profile, then verify each tool before you continue. The jps command lists running Java processes and confirms whether the Hadoop daemons are up.

```bash
source ~/.bashrc
java -version
hadoop version
hive --version
jps
```

## Create the Warehouse Directory and Initialize Derby

Hive stores managed table data under a warehouse directory in HDFS, and it uses a temporary directory in HDFS during query execution. Create both directories and grant write permission to the group that runs Hive. The Hive documentation uses group write permission for these directories in a development setup; a production cluster restricts access with proper ownership, access control lists, and authentication instead.

```bash
hdfs dfs -mkdir -p /tmp
hdfs dfs -mkdir -p /user/hive/warehouse
hdfs dfs -chmod g+w /tmp
hdfs dfs -chmod g+w /user/hive/warehouse
```

Next, initialize the metastore schema. The schematool command creates the metadata tables that Hive needs. With the derby option, Hive uses Apache Derby, an embedded Java database, as the metastore store.

```bash
$HIVE_HOME/bin/schematool -initSchema -dbType derby
```

Understand the limits of this choice before you rely on it. Embedded Derby allows only one Hive process to open the metastore at a time, and it stores the database in a local directory named metastore_db under the directory where you run the command. If you start Hive from a different directory, it may create a fresh, empty metastore and your tables appear to vanish. Always run the client from the same working directory in this setup, and never treat the embedded metastore as shared infrastructure.

## Run Hive Queries to Verify the Installation

Start the Hive command-line shell. In newer Hive releases the legacy shell is deprecated in favor of Beeline, the client for HiveServer2, the service that accepts remote JDBC connections. For a local learning installation, the shell remains the simplest verification path where your version still provides it.

```bash
hive
```

Create a database and list the databases to confirm that the metastore accepts writes.

```sql
CREATE DATABASE IF NOT EXISTS niten_test;
SHOW DATABASES;
```

Switch to the new database and create a small table. Hive stores the table definition in the metastore and creates a corresponding directory under the warehouse location.

```sql
USE niten_test;

CREATE TABLE IF NOT EXISTS niten_table (
  id INT,
  first_name STRING,
  last_name STRING,
  website STRING
);

SHOW TABLES;
DESCRIBE niten_table;
```

Insert one record and read it back. Note that the SELECT statement names the table, not the database. Selecting from the database name is a common transcription error in older tutorials and fails because no table carries that name.

```sql
INSERT INTO TABLE niten_table VALUES (1, 'Nitendra', 'Gautam', 'nitendragautam.com');

SELECT * FROM niten_table;
```

A returned row proves the full path works: the client parsed HQL, the metastore resolved the table, and Hive wrote and read data under the warehouse directory.

## Common Installation Problems

Most failures follow a few patterns. A Java home error means JAVA_HOME points at a missing directory or an unsupported Java version. An HDFS connection error means the Hadoop daemons are not running or the configuration points at the wrong NameNode, the HDFS service that tracks file locations. A warehouse permission error means the Hive user cannot write to the HDFS paths it needs. If a table you created appears missing, check whether you started the client from a different working directory and opened a different embedded Derby database.

## Production Considerations

A production deployment differs from this guide in every important respect. The metastore runs as a service backed by MySQL or PostgreSQL so many clients share one catalog safely, HiveServer2 accepts client connections, and the cluster enforces authentication and authorization. Many organizations now reach the same goals through managed lakehouse services or engines such as [Spark](/blog/installing-apache-spark-linux/) SQL and Trino. Learn Hive here because its concepts still underpin those systems, then choose the production platform deliberately.

## Related Reading

- [Install Docker on Mac OS X](/blog/install-docker-macosx/) — How to install Docker Desktop on Mac OS X — downloading the Docker.dmg, installing it, and verifying the setup with the hello-world container,…
- [Running Hive Queries using Shell scripts](/blog/hive-queries-shell-scripts/) — How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and…
- [Accessing Hive in HDP3 using Apache Spark](/blog/hive-hdp3-apache-spark/) — How to access Hive tables in HDP 3 from Apache Spark using the Hive Warehouse Connector (HWC), with Scala and PySpark shell launch examples.
- [Hive Tutorials](/blog/hive-tutorials/) — An index of Apache Hive tutorials — basic concepts like Hive Query Language, tables, and partitions, plus advanced topics like vectorization, Hive…

## Key Takeaways

- Hive combines a warehouse directory for data files, a metastore for table definitions, and a client that turns HQL into execution jobs.
- Java and Hadoop must run correctly, with matching versions, before Hive installation begins.
- JAVA_HOME and HADOOP_HOME must point at the installations that actually exist on the machine.
- Embedded Derby suits learning only: one process at a time, stored in a local directory tied to your working directory.
- Production deployments use a standalone metastore on MySQL or PostgreSQL, or managed services and engines such as Spark SQL and Trino.

## Resources

- Apache Hive — https://hive.apache.org/
- Apache Hive Getting Started — https://cwiki.apache.org/confluence/display/Hive/GettingStarted
- Apache Hive Language Manual — https://cwiki.apache.org/confluence/display/Hive/LanguageManual
- Apache Hadoop Documentation — https://hadoop.apache.org/docs/stable/
- Apache Derby — https://db.apache.org/derby/
