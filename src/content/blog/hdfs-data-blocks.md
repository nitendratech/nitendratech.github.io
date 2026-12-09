---
title: "What are HDFS Data Blocks?"
description: "What HDFS data blocks are, how block size and replication work in Hadoop, the benefits of block transfer, and how HDFS differs from Network Attached Storage (NAS)."
pubDate: 2021-06-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "HDFS"
draft: false
tags: ["hdfs", "distributed-systems", "data-storage"]
image: "/images/featured/hdfs-data-blocks.jpg"
imageAlt: "What are HDFS Data Blocks?"
---

A block is the smallest unit of storage that a file system reads and writes as one piece. In [HDFS (Hadoop Distributed File System)](/blog/hadoop-hdfs/), a file is split into blocks, and those blocks are distributed across the nodes of a cluster. The file itself is a logical name in a directory tree. The blocks are the physical units that HDFS places, replicates, moves, and repairs.

HDFS stores very large files reliably across many machines built from commodity hardware. A single file can be far larger than any one disk in the cluster, and replicating each block several times means the loss of a disk or a node does not lose data. Each block is a separate file in the local file system of its DataNode, with a small metadata file carrying checksums that verify its contents.

## How a File Becomes Blocks

When a client writes a file, the NameNode creates the file entry and records its name, permissions, and block list, but never stores the data. The client writes through a pipeline of DataNodes chosen by the NameNode, requesting the next block and replica locations as each block fills.

Two settings govern this process, and both are configurable per file: the block size and the replication factor, which decides how many copies of each block HDFS maintains. An application can set both at creation time, and replication can be changed later; HDFS then creates or removes copies in the background.

A file smaller than one block occupies a single block of its own size. If a file is 50 MB and the block size is 128 MB, HDFS creates one 50 MB block. The remaining capacity is not reserved or wasted on disk, because the block is an ordinary file in the DataNode's local file system and takes only the space its data needs. The cost of a small file is not disk space. The cost is metadata, which is covered below.

![HDFS Block Size Configuration](/images/HDFS_Data_blocks_drawio.png)

## Block Size: Why HDFS Blocks Are Large

A traditional Linux file system uses disk blocks measured in kilobytes, commonly 4 KB, for small files and random access. HDFS blocks are far larger: 128 MB by default in [Hadoop](/blog/rack-awareness-hadoop-hdfs/) 2.x and later, and 64 MB in Hadoop 1.x, set through `dfs.blocksize` and tunable per workload.

The reason is seek cost. Reading an HDFS file is normally a sequential scan, as in a MapReduce, Spark, or Hive job streaming through terabytes, so transfer time should dominate seek time. Large blocks also keep the block count low, which keeps NameNode in-memory metadata small: a 1 TB file is about 8,000 blocks at 128 MB, but about one million blocks at 1 MB, and every block is an object the NameNode tracks.

Block size also shapes parallelism, because one MapReduce input split usually corresponds to one block. Oversized blocks reduce parallelism for medium files; undersized blocks create many tasks with scheduling overhead. Teams often raise the size to 256 MB for very large sequential datasets and keep the default otherwise.

## Replication and Rack Awareness

The default replication factor in HDFS is three, set through `dfs.replication`. Each block is stored on three different DataNodes, so the cluster holds three copies of every byte. That is a deliberate exchange of disk capacity for fault tolerance and read availability. If a DataNode fails, its blocks still exist on two other nodes, and HDFS creates new replicas on surviving nodes to restore the target replication factor.

Placement is rack-aware, not random. With the default policy, the first replica goes on a node in one rack, the second on a different node in the same rack, and the third on a node in a different rack. This survives the loss of a node or an entire rack while keeping two copies within one rack for write efficiency. Reads use the replica closest to the client, ideally on the same node or rack as the compute task. That locality is a core HDFS idea: move computation to the data, not data to computation.

Replication also multiplies write traffic, since every write goes to three DataNodes. For cold data, [Hadoop](/blog/apache-hadoop-interview-questions/) 3.x offers erasure coding, which uses data and parity fragments for comparable fault tolerance with less storage overhead, at the price of more CPU work during reads and reconstruction. Replication remains the default for hot data.

## The Small Files Problem

The most common HDFS design mistake is storing millions of small files. Every file, directory, and block is an object in NameNode memory, so ten million small files can exhaust its heap even when total data volume is modest. Each small file also tends to become its own task, so task overhead dominates the actual work.

The remedies are to compact small files during ingestion, use container formats such as Avro, ORC, or Parquet that pack many records into one file, and partition at a granularity that produces reasonably sized files. Files in HDFS should be at least one block in size, and preferably several blocks.

## Benefits of Block Transfer

Because a file is a set of independent blocks, HDFS reads blocks from different DataNodes in parallel, and frameworks schedule tasks on nodes that already hold the needed blocks. If one replica is unavailable, the client reads another transparently. Block checksums detect silent corruption, so HDFS can serve a healthy copy while the bad replica is replaced.

Blocks also make operations manageable. The HDFS balancer moves blocks to even out disk usage, decommissioning re-replicates a node's blocks elsewhere before it leaves, and `hdfs fsck` reports under-replicated and corrupt blocks. These operations work at the block level, which is exactly the level at which hardware fails.

## HDFS Compared with Network Attached Storage

Network Attached Storage, or NAS, is a dedicated file server connected to a network. Clients mount its file systems over protocols such as NFS or SMB and read and write files that live on that appliance. HDFS takes the opposite approach. It spreads blocks across the local disks of many commodity machines and exposes a file system interface designed for large sequential access from distributed processing frameworks.

NAS capacity and throughput are bounded by the appliance, and computation usually runs elsewhere, so data travels over the network to the compute. HDFS scales by adding nodes, and Spark or MapReduce schedules work where blocks already sit. NAS offers full POSIX semantics, including random writes; HDFS files are write-once and append-oriented, optimized for streaming reads. NAS suits shared file shares. HDFS suits large analytical datasets processed in bulk. Choosing between them is choosing an access pattern, not just a storage product.

## Related Reading

- [Difference between Apache Hadoop/HDFS and HBase](/blog/apache-hadoop-hdfs-hbase/) — How HDFS and Apache HBase differ: HDFS stores very large files for sequential access, while HBase adds random real-time read and write access on…
- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [Hadoop Tutorials](/blog/hadoop-tutorials/) — An index of Hadoop tutorials — the basics of Hadoop, HDFS, and MapReduce, plus advanced topics such as YARN, data compression, speculative…

## Key Takeaways

- An HDFS file is a logical name; its blocks, 128 MB by default, are the physical units that HDFS places, replicates, and repairs across DataNodes.
- Three-way replication with rack-aware placement survives node and rack failures, and replica locality lets compute run where the data already is.
- Large blocks minimize seek cost and NameNode metadata, while millions of small files exhaust NameNode memory and processing efficiency.
- NAS centralizes files on a dedicated appliance with POSIX semantics; HDFS distributes blocks on commodity hardware for large sequential analytical workloads.

## Resources

- Apache Hadoop HDFS Architecture — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html
- Apache Hadoop HDFS User Guide — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsUserGuide.html
- Apache Hadoop HDFS Erasure Coding — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HDFSErasureCoding.html
- Apache Hadoop Commands Guide — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-common/FileSystemShell.html
