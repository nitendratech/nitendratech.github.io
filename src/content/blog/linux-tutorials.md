---
title: "Linux Tutorials"
description: "An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide."
pubDate: 2021-09-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/linux-tutorials.jpg"
imageAlt: "Linux Tutorials"
---

Linux is open-source and one of the most popular operating systems. It is one of the most important technological advancements of the last century. It has made a huge impact on the growth of the internet. Like any operating system, it manages the system's hardware and resources such as memory, CPU (Central Processing Unit), and storage.

Linux runs the infrastructure that data engineering depends on. Spark clusters, Kafka brokers, Airflow schedulers, and cloud virtual machines all run Linux. A data engineer who works comfortably on the command line inspects a failing job where it runs, instead of guessing from a dashboard.

This page guides you through the topics needed for learning Linux and its related concepts. Work through the basics first, then files and directories, processes, permissions, and shell scripting. Each link below opens a full guide.

## Linux Basics

- [Linux Operating System](/blog/linux-operating-system/) — Explains what Linux is, how the kernel and user space divide responsibilities, and why servers run it.
- [Navigating in Linux](/blog/navigating-linux/) — Shows how to move between directories with `cd` and where the current directory sits in the filesystem.
- [Most Useful Vi Text Editor Commands](/blog/most-useful-vi-text-editor-commands/) — Lists the Vi commands for editing configuration files on a server without a graphical editor.
- [What are Exit Codes in Linux?](/blog/exit-codes-linux/) — Explains how a command reports success or failure through its exit code, and how scripts test it.
- [Linux Admin Commands](/blog/linux-admin-commands/) — Covers the admin commands for listing processes, checking uptime, killing processes, and monitoring memory.
- [Linux Networking Commands](/blog/linux-networking-commands/) — Lists the commands for inspecting interfaces, connections, and DNS on a Linux host.
- [What is MAC Address?](/blog/mac-address/) — Defines the hardware address of a network interface and explains where it appears in networking.
- [What is Inode in Linux?](/blog/inode-linux/) — Explains the inode structure that stores file metadata and links filenames to data blocks.
- [Linux File System](/blog/linux-file-system/) — Describes the directory hierarchy, from `/etc` to `/var`, and what belongs in each location.

## Files and Directories in Linux

- [List Files and Directories in Linux](/blog/list-files-directories-linux/) — Shows how to list files with `ls`, read the long-format columns, and sort the output.
- [File Movement in Linux](/blog/file-movement-linux/) — Covers moving, copying, and renaming files with `mv` and `cp`, including across filesystems.
- [Paths in Linux](/blog/linux-paths/) — Explains absolute and relative paths, the home directory, and how the shell resolves a path.
- [How to Use Word Count(wc) Command In Linux?](/blog/linux-wc-command/) — Shows how `wc` counts lines, words, and bytes, which is the fastest way to size a data file.
- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — Covers creating, removing, and navigating directory trees with `mkdir`, `rmdir`, and `rm -r`.

## Managing Processes In Linux

- [What are Linux Processes?](/blog/linux-processes/) — Defines a process, its lifecycle, and how the kernel schedules it.
- [How to List running process in Linux?](/blog/list-running-processes-linux/) — Shows how to find running processes with `ps` and filter the output for a specific program.
- [How to Kill a process in Linux?](/blog/kill-process-linux/) — Explains how to terminate a process with `kill`, the difference between SIGTERM and SIGKILL, and how to find the PID first.

## Permission Linux

- [Permission and Ownership in Linux](/blog/permission-ownership-linux/) — Explains read, write, and execute bits, ownership, and how `chmod` and `chown` change them.

## Shell Scripting in Linux

- [Introduction to Bash Script](/blog/bash-script/) — Introduces shell scripting, the shebang line, and how a script executes.
- [Array in Bash Scripts](https://www.nitendratech.com/linux/arrays-bash-script/) — Shows how to declare and iterate arrays in Bash, with indexed access and length.
- [Using Date Command In Bash Script](/blog/date-command-bash-script/) — Covers formatting dates in scripts, which is how pipeline filenames and partitions get their timestamps.
- [How to Send Email from Linux Command Line in Linux?](/blog/email-linux-command-line/) — Explains how to send mail from a script, which is how a scheduled job reports its own failures.
- [Functions in Bash Script](/blog/functions-bash-script/) — Shows how to define and call functions, pass arguments, and return values in Bash.
- [Introduction to curl Command in Linux](/blog/curl-command-linux/) — Covers fetching URLs and APIs with `curl`, the standard tool for testing endpoints from a server.
- [How to Run Bash Script in Background?](/blog/bash-script-background/) — Explains background jobs, `nohup`, and how a long-running script survives a closed terminal.
- [Loops in Bash Scripting](/blog/loops-bash-scripting/) — Shows `for` and `while` loops for processing files and lists in a script.
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — Covers positional parameters, `$@`, and `getopts` for scripts that take options.
- [Bash Control Characters](/blog/bash-control-characters/) — Explains the control characters that redirect input and output, pipe commands together, and chain execution.
- [What are Bash Variables?](/blog/bash-variables/) — Defines variables, quoting rules, and environment variables in Bash.
- [Arithmetic Operators in Bash](/blog/arithmetic-operators-bash/) — Shows integer arithmetic in Bash, including `$(( ))` expansion and `let`.

## How to Use This Guide

Start with the basics if Linux is new to you. The operating system guide and the navigation guide build the mental model: a filesystem tree, a shell that interprets commands, and a kernel that manages hardware.

Move to files and directories next. Data engineering is file manipulation at scale: listing partitions, counting rows in a file, moving outputs into place.

Processes and permissions come third. A Spark job is a set of Linux processes, and a permission error on a data directory is the most common reason a job fails on a new cluster.

Shell scripting comes last, because it combines everything before it. A Bash script that loads data, checks its own exit code, emails on failure, and runs in the background is a small pipeline. Build that script on a practice machine, break it deliberately, and fix it.

## Key Takeaways

- Linux runs the infrastructure data engineering depends on: Spark clusters, Kafka brokers, Airflow schedulers, and cloud virtual machines.
- Learn in order: basics, then files and directories, then processes and permissions, then shell scripting, because each layer uses the one before it.
- The shell is the interface to the platform. A data engineer who works comfortably on the command line inspects a failing job where it runs instead of guessing from a dashboard.
- Exit codes, file permissions, and process management are the three concepts that decide whether a scheduled job runs or fails silently.
- Practice by breaking things on a test machine: kill a process, fill a disk, and fix a permission, because the debugging skill transfers directly to production pipelines.

## Resources

- The Linux Documentation Project — https://tldp.org/
- GNU Bash Manual — https://www.gnu.org/software/bash/manual/
- Linux man-pages — https://man7.org/linux/man-pages/
- Ubuntu Server Documentation — https://ubuntu.com/server/docs

*Originally published on nitendratech.com on 2021-09-08, updated 2022-07-04.*
