---
title: "How to List Running Processes in Linux?"
description: "How to list running processes in Linux with the ps command and the top utility — viewing all processes with ps -ef and ps aux, and reading details like PID, CPU, and memory use."
pubDate: 2021-10-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/list-running-processes-linux.jpg"
imageAlt: "How to List Running Processes in Linux?"
---

## How to List Running Process in Linux?

There are many commands that can be used to check the processes that are running within Linux. We will see the most common ones that are available in all Linux distros. Listing processes is the first step in most Linux troubleshooting: a slow machine, a port already in use, or a runaway job all start with finding which process is responsible. Every process has a unique process identifier, the PID, and most process commands revolve around finding a PID and then inspecting or acting on it.

## `ps` Command

The `ps` or Process Status command is the most common way to list the processes currently running in the system. This command gives important information about the running processes under the current user that can be useful when troubleshooting the system. Unlike `top`, `ps` takes a single snapshot and exits.

```bash
root@5c8d55b982b8:/# ps
  PID TTY          TIME CMD
   10 pts/1    00:00:00 sh
   18 pts/1    00:00:00 bash
   21 pts/1    00:00:00 ps
```

The above ps command shows the list of processes running inside the terminal along with the unique PID. A bare `ps` shows only processes attached to the current terminal, which is why the list is short: it shows the shell, the shell it launched, and `ps` itself.

If we want to see all the processes running within the operating system, we need to use `ps -ef` command. It displays a single snapshot of all the processes running that are mostly used for non-interactive usage in the scripts. The `-e` flag selects every process, and `-f` selects full-format listing, which adds the parent PID (PPID), the start time, and the full command line.

The most popular option when using `ps` command is the use of options `a,u and x`. When we use this command. It displays all the processes running for all the users in the system along with other important information. It gives information related to the username of the process owner, the start time of the process, CPU(Central Processing Unit) and Memory Loads, etc.

let's take a look at the below example where we check for the first five processes using this command.

```bash
root@5c8d55b982b8:/# ps aux|head -5
USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root         1  0.0  0.0   4116  3272 pts/0    Ss+  18:30   0:00 bash
root        10  0.0  0.0   2616   532 pts/1    Ss   18:30   0:00 /bin/sh
root        18  0.0  0.0   4252  3564 pts/1    S    18:30   0:00 bash
root        23  0.0  0.0   5904  2800 pts/1    R+   18:32   0:00 ps aux
```

The columns repay a close read. `%CPU` and `%MEM` show current resource share, `VSZ` is virtual memory size, and `RSS` is the resident memory actually held in RAM. `STAT` shows the state: `R` running, `S` sleeping, `D` waiting on disk, `T` stopped, and `Z` zombie. Piping to `grep` is the usual way to find one process, and `ps aux | grep spark` is the command most engineers reach for first.

## Finding a Process by Name with `pgrep`

`ps` combined with `grep` works, but it has a flaw: the `grep` process itself matches its own pattern and appears in the output. `pgrep` avoids that by searching the process table directly and printing only matching PIDs. `pgrep -f spark` matches against the full command line, `pgrep -u nitendra` limits matches to one user, and `pgrep -a java` prints the PID with its full command. Pair it with `ps` to inspect the match: `ps -p $(pgrep -f spark)` shows the full details of the Spark processes. For scripts, `pgrep` is the cleaner choice, because its output is a plain list of PIDs.

## Custom Output with `ps -o` and Sorting with `ps --sort`

The default `ps` columns are a compromise, and `ps -o` lets you choose exactly which columns appear. `ps -eo pid,ppid,user,%cpu,%mem,etime,cmd` shows the PID, parent PID, owner, CPU and memory share, elapsed time, and command. Elapsed time matters more than start time when hunting a runaway job, because a process that has run for nine days stands out immediately. `ps --sort` orders the output: `ps aux --sort=-%mem | head -10` lists the ten processes using the most memory, and `ps aux --sort=-%cpu | head -10` lists the ten using the most CPU. The minus sign reverses the sort, so the largest values come first. Sorting before limiting is the difference between seeing the real culprit and seeing ten random processes.

## `top` Utility

The `top` utility can be used to list all the running processes. It lists out important attributes of the process such as PID(Process ID), Actual command that was run, parent process Id, Physical memory used, Percentage of CPU used, Process start time, etc. Unlike `ps`, `top` refreshes continuously, which makes it the right tool for watching a live problem.

The output below is macOS-style `top`, not Linux `top`. macOS prints a process summary with load averages, shared libraries, and memory regions, and its columns include thread and port counts. Linux `top` looks different:

```text
top - 20:17:55 up 3 days,  2:14,  1 user,  load average: 1.32, 1.41, 1.56
Tasks: 618 total,   2 running, 616 sleeping,   0 stopped,   0 zombie
%Cpu(s):  3.7 us,  2.4 sy,  0.0 ni, 93.9 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
MiB Mem :  64000.0 total,  14000.0 free,  32000.0 used,  18000.0 buff/cache
MiB Swap:   8192.0 total,   8192.0 free,      0.0 used.  30000.0 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
  529 root      20   0  123456  11264   8192 S  35.9   0.0   28:09.61 java
31752 root      20   0  234567 163840  45056 S  11.1   0.2   00:04.07 bash
31764 root      20   0   12345   6732   3200 R   7.3   0.0   00:02.05 top
```

The header shows load average, task counts, CPU breakdown, and memory totals. The `%Cpu(s)` line splits time into user, system, idle, and wait; high `wa` means processes are waiting on disk, which points at storage, not CPU. Inside `top`, press `M` to sort by memory, `P` to sort by CPU, `k` to kill a process by PID, and `q` to quit.

```text
Processes: 618 total, 2 running, 616 sleeping, 2585 threads                                                                                                            20:17:55
Load Avg: 1.32, 1.41, 1.56  CPU usage: 3.68% user, 2.41% sys, 93.89% idle  SharedLibs: 839M resident, 118M data, 347M linkedit.
MemRegions: 295953 total, 9054M resident, 351M private, 4319M shared. PhysMem: 50G used (6102M wired), 14G unused.
VM: 4026G vsize, 2320M framework vsize, 60032(0) swapins, 79348(0) swapouts. Networks: packets: 237946188/227G in, 206624735/34G out.
Disks: 15865519/270G read, 194834702/1147G written.

PID    COMMAND      %CPU TIME     #TH    #WQ  #PORTS MEM    PURG   CMPRS PGRP  PPID  STATE    BOOSTS            %CPU_ME %CPU_OTHRS UID  FAULTS     COW     MSGSENT
529    containerman 35.9 28:09.61 3      2    41-    11M+   192K   72K   529   1     sleeping  0[1355974]       0.00000 31.57804   501  65074+     168     16764734+
31752  Terminal     11.1 00:04.07 8      3    270    160M+  125M   0B    31752 1     sleeping *0[13+]           0.23558 0.34014    501  77356+     678     22131+
31764  top          7.3  00:02.05 1/1    0    28     6732K+ 0B     0B    31764 31754 running  *0[1]             0.00000 0.00000    0    12017+     111     917433+
```

## Zombie Processes

A zombie process is a process that has finished running but still has an entry in the process table, shown as state `Z` in `ps`. It happens when a child process exits and its parent has not yet read its exit status. A zombie holds no memory and no CPU, so a few of them are harmless. A growing count signals a parent that never reaps its children, which is a bug in the parent, not in the zombies. Killing a zombie does nothing, because it is already dead. The fix is to signal or restart the parent, which then reaps the children. A process stuck in state `D`, uninterruptible sleep, is different: it is waiting on disk I/O, cannot be killed, and usually clears when the storage recovers.

## A Practical Troubleshooting Flow

Start with `top` or `ps aux --sort=-%cpu` to find the hungriest process. Note its PID, its parent PID, and how long it has run. Check the full command line with `ps -p <PID> -o pid,ppid,etime,cmd` to confirm it is the process you think it is. If it is a runaway job, stop it gracefully with `kill <PID>`, which sends SIGTERM and lets the process clean up, and use `kill -9 <PID>` only when the process ignores SIGTERM, because SIGKILL gives no chance to flush buffers or release locks. If the same process keeps returning, the cause is the service or scheduler that restarts it, not the process itself.

## Related Reading

- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [What are Linux Processes?](/blog/linux-processes/) — What a Linux process is and how the kernel manages it — the types of Linux processes (interactive, batch, daemon, foreground, and background) and…
- [How to Kill a Process in Linux?](/blog/kill-process-linux/) — How to kill or terminate an unresponsive process in Linux using the kill command — by PID, SIGTERM vs.
- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…
- [Important Linux Interview Questions](/blog/linux-interview-questions/) — Linux interview questions and answers on the basics and internal workings of Linux — the kernel, system libraries and utilities, shell types,…

## Key Takeaways

- `ps` takes a single snapshot; `ps -ef` shows every process in full format, and `ps aux` adds CPU and memory columns.
- `pgrep` finds PIDs by name without the self-matching flaw of piping `ps` to `grep`.
- `ps -o` chooses the columns, and `ps --sort=-%mem` or `-%cpu` surfaces the hungriest processes.
- Linux `top` and macOS `top` print different headers and columns; read the header before trusting the numbers.
- A zombie process is already dead and holds no resources; fix or restart its parent.
- Stop a runaway process with SIGTERM first, and reserve SIGKILL for processes that ignore it.

## Resources

- ps Manual — https://man7.org/linux/man-pages/man1/ps.1.html
- top Manual — https://man7.org/linux/man-pages/man1/top.1.html
- pgrep Manual — https://man7.org/linux/man-pages/man1/pgrep.1.html
- Linux Process States — https://www.kernel.org/doc/html/latest/scheduler/index.html

---

*Originally published on nitendratech.com on 2021-10-15, updated 2022-01-27.*
