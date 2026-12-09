---
title: "Most Useful Apache Hadoop HDFS Commands"
description: "A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking usage, and more."
pubDate: 2017-08-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hadoop"
tags: ["apache-hadoop", "hdfs", "distributed-systems", "batch-processing", "data-storage"]
image: "/images/featured/apache-hadoop-hdfs-commands.jpg"
imageAlt: "Most Useful Apache Hadoop HDFS Commands"
---

The [Hadoop Distributed File System (HDFS)](/blog/hadoop-hdfs/) is a fault-tolerant distributed file system designed to run on commodity hardware. It stores large files by splitting them into blocks, replicating those blocks across DataNodes, and tracking the file namespace in a NameNode. Engineers interact with HDFS most often through the File System Shell, a command-line interface whose commands deliberately resemble Unix file commands.

Two command forms appear in the wild. The generic form works against any Hadoop-compatible file system, while the HDFS-specific form targets HDFS directly and also exposes administrative subcommands. This post groups the most useful commands by task and explains when and why each group matters in production work.

```bash
hadoop fs -ls /data        # generic form
hdfs dfs -ls /data          # HDFS-specific form
```

## Creating Directories and Organizing Data

Directory layout is the first design decision in any HDFS-based platform. Landing zones, curated zones, and archive zones usually map to top-level directories, with date partitions nested below them. Creating that structure is a routine part of pipeline setup, and the mkdir command creates one or more directories at given paths. The parent flag creates intermediate directories in one step, which makes provisioning scripts idempotent and safe to rerun.

```bash
hdfs dfs -mkdir -p /data/landing/orders/2026/12/08
hdfs dfs -mkdir /data/curated /data/archive
```

Two companion commands support automation. The touchz command creates a zero-length file, which pipelines use as a success marker that downstream jobs wait for before reading a partition. The test command checks conditions and reports the result through its exit code, which shell scripts use to branch: existence checks before a load, zero-length checks after a transfer, and directory checks before cleanup. Remember that a successful test returns exit code zero, following Unix convention.

```bash
hdfs dfs -touchz /data/landing/orders/2026/12/08/_SUCCESS
hdfs dfs -test -e /data/landing/orders/2026/12/08 && echo "partition exists"
```

## Listing and Inspecting Files

Listing commands answer the most common operational question: what actually landed? The ls command lists directory contents and shows permissions, replication factor, owner, group, file size, modification time, and name for each entry. That single line tells an engineer whether a file arrived, how large it is, and whether replication looks healthy. Options refine the output. The human-readable flag formats sizes in kilobytes and megabytes. The name-only flag prints just paths, which feeds cleanly into scripts. The recursive flag walks subdirectories, which helps audit a partition tree but can produce enormous output on deep hierarchies, so it belongs in targeted investigations rather than routine checks.

```bash
hdfs dfs -ls -h /data/landing/orders/2026/12/08
hdfs dfs -ls -C /data/landing/orders
hdfs dfs -ls -R /data/movies_data
```

The stat command prints detailed metadata for a path in a configurable format, and scripts use it to capture modification times and sizes without parsing listing output. Together, ls and stat form the inspection toolkit for verifying loads before downstream jobs consume them.

## Copying Data Between Local Disk and HDFS

Ingestion usually begins by moving files from a local disk or an edge node into HDFS, and the put command performs that copy. It accepts one or more local source files and an HDFS destination directory. The copyFromLocal command does the same work; put is simply the shorter and more common name. Relative local paths work as they do in Unix, so scripts should run from a known working directory or use absolute paths to avoid surprises.

```bash
hdfs dfs -put /home/hduser/input/accesslogs.log /data/landing/accesslogs
hdfs dfs -copyFromLocal /home/hduser/abc.txt /data/landing/abc.txt
```

The reverse direction uses get or its synonym copyToLocal, which copy HDFS files to a local path for inspection, debugging, or delivery to a system outside the cluster. Engineers reach for these commands when a downstream consumer reports bad data and the fastest diagnosis is reading the actual file. The getmerge command extends this idea: it concatenates all files in an HDFS directory into one local file. Processing engines such as Spark and Hive write many part files per output directory, and getmerge turns that directory back into a single file for tools that expect one. Use it carefully on large outputs, because the merged result must fit on local disk.

```bash
hdfs dfs -get /data/curated/orders/part-00000 /home/hduser/
hdfs dfs -getmerge /data/curated/orders /home/hduser/orders-merged.csv
```

## Moving, Copying, and Renaming Within HDFS

Within HDFS, the mv command moves or renames files and directories, and the cp command copies them. Moves are metadata operations in the NameNode, so they complete almost instantly regardless of file size. Pipelines exploit this property: a job writes output to a staging directory, validates it, and then moves it into the published location as an atomic handoff, so consumers never see a half-written dataset. Copies read and rewrite every block, so they suit genuine duplication needs such as backups.

```bash
hdfs dfs -mv /data/staging/orders/2026-12-08 /data/curated/orders/
hdfs dfs -cp /data/curated/orders /data/backup/orders-2026-12-08
```

## Reading File Contents

Reading commands support quick verification without copying data out of the cluster. The cat command streams a file to the console, which suits small files and head-of-file checks when combined with Unix tools. The tail command shows the last portion of a file, which is the fastest way to confirm that a load wrote complete final records rather than truncating mid-stream. The text command reads a file and outputs it as text, handling compressed and sequence file formats that plain cat would render as binary noise.

```bash
hdfs dfs -cat /data/landing/orders/2026/12/08/orders.csv | head
hdfs dfs -tail /data/landing/orders/2026/12/08/orders.csv
hdfs dfs -text /data/landing/events/part-00000.gz | head
```

## Measuring Usage and Capacity

Capacity questions need three different lenses, and HDFS provides a command for each. The du command reports disk usage for files and directories, and its summary flag collapses a directory into one total while the human-readable flag formats the numbers. Because HDFS replicates blocks, the physical storage consumed is the logical size multiplied by the replication factor, and du output helps teams see that cost per dataset. The count command reports the number of directories, files, and bytes under a path, which exposes the small-files problem: millions of tiny files strain NameNode memory even when total bytes stay modest. The df command reports overall file system capacity, showing total, used, and available space across the cluster.

```bash
hdfs dfs -du -s -h /data/landing /data/curated
hdfs dfs -count /data/landing/orders
hdfs dfs -df -h
```

## Deleting Files and Managing Trash

The rm command deletes files, and its recursive flag deletes directories with their contents. Deletion deserves respect in production because HDFS has no undo beyond the trash mechanism. When trash is enabled, deleted files move to a trash directory and remain recoverable for a configured retention period. The expunge command empties the trash immediately and permanently, so administrators use it to reclaim space quickly after confirming that recovery is no longer needed.

```bash
hdfs dfs -rm /data/landing/orders/bad-file.csv
hdfs dfs -rm -r /data/staging/orders/2026-12-01
hdfs dfs -expunge
```

Safe deletion practice follows a pattern. Verify the path with a listing first, prefer moving data to an archive location over deleting it outright, and let scheduled retention jobs perform bulk cleanup with logged, reviewable rules rather than manual recursive deletes.

## Permissions, Replication, and Administration

HDFS follows a Unix-like permission model with owners, groups, and read, write, and execute bits. The chmod and chown commands adjust permissions and ownership, and data platform teams use them to enforce zone boundaries so that only pipeline service accounts write to curated areas while analysts hold read access. The setrep command changes a file's replication factor, which balances durability against storage cost: critical curated data keeps higher replication, while reproducible staging data can run leaner.

One administrative command appears in every operations runbook. After a restart, the NameNode enters safe mode, a read-only state it holds until DataNodes report enough blocks. The dfsadmin safemode command checks or leaves that state. Only administrators run it, and forcing an early exit before block reports complete can expose missing data, so the correct response to safe mode is usually patience plus investigation rather than an immediate override.

```bash
hdfs dfs -chmod 750 /data/curated/orders
hdfs dfs -setrep 3 /data/curated/orders
hdfs dfsadmin -safemode get
```

## Related Reading

- [Most Useful Vi Text Editor Commands](/blog/most-useful-vi-text-editor-commands/) — The most useful Vi text editor commands — operation modes, starting Vi, saving and quitting files, Vi parameters, deleting content, and cursor…
- [Important Apache Hadoop Interview Questions](/blog/apache-hadoop-interview-questions/) — Important Apache Hadoop interview questions and answers covering HDFS, MapReduce, YARN, execution modes, the distributed cache, rack awareness,…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [File Movement in Linux](/blog/file-movement-linux/) — How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples.
- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…

## Key Takeaways

- The File System Shell mirrors Unix commands, with generic and HDFS-specific forms for the same everyday operations.
- Directory creation, success markers, and test checks support idempotent pipeline setup and automation.
- Listing and stat commands verify what landed, how large it is, and whether replication looks healthy.
- Put and get move data across the cluster boundary, while mv provides atomic handoffs inside HDFS.
- Usage commands separate logical size, file counts, and cluster capacity, which exposes growth and small-files problems early.
- Deletion, permissions, replication, and safe mode commands carry production risk and belong in controlled, logged procedures.

## Resources

- Apache Hadoop File System Shell Guide — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-common/FileSystemShell.html
- Apache Hadoop HDFS Architecture — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html
- Apache Hadoop HDFS Commands Guide — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HDFSCommands.html
