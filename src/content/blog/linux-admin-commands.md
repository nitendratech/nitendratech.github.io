---
title: "Linux Admin Commands"
description: "Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring with top, and checking memory with free."
pubDate: 2019-09-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/linux-admin-commands.jpg"
imageAlt: "Linux Admin Commands"
---

This blog lists some important [Linux](/blog/bash-script/) admin commands useful for monitoring Linux processes. These commands are the first tools to reach for when a server slows down, a Spark job stalls, or a service stops responding. They answer three questions fast: what is running, what is consuming resources, and how long has the system been up.

Admin commands divide into four groups: listing processes, checking uptime and load, terminating processes, and monitoring memory. Learn them in that order, because diagnosis follows the same sequence. List first, then check load, then act.

## List All Processes

Use the `ps` command to list the processes in the Linux system.

```bash
~$ ps
   PID TTY          TIME CMD
  1116 pts/1    00:00:00 bash
  2271 pts/1    00:00:00 ps
```

A bare `ps` shows only the processes attached to the current terminal: the shell and the `ps` command itself. The output is small by design. It answers "what is running in this session" and nothing more. For system-wide visibility, use the options below.

## List All Processes in Detail

Check all the processes in detail by their memory and consumption with the `ps aux` command.

Syntax: $`ps aux`

- a = show processes for all users
- u = displays the process listed by their user names/owners
- x = show processes not attached to a terminal. It includes processes such as services like `crond`, `upowerd`, etc.

```bash
hduser@hmaster:~$ ps aux
USER        PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root          1  0.4  0.0  37840  5784 ?        Ss   18:27   0:02
hduser     1484  6.6  3.2 2787916 244508 ?      Sl   18:32   0:10 /usr/lib/jvm/java-8-oracle/bin/ja
root       1799  0.0  0.0      0     0 ?        R    18:32   0:00 [kworker/u256:0]
hduser     1891  5.6  2.4 2781908 183660 ?      Sl   18:32   0:08 /usr/lib/jvm/java-8-oracle/bin/ja
hduser     2137  4.4  2.3 2750992 177272 ?      Sl   18:32   0:06 /usr/lib/jvm/java-8-oracle/bin/ja
hduser     2278  0.0  0.0  37364  3284 pts/1    R+   18:34   0:00 ps aux
```

Read the columns left to right. `USER` owns the process, `PID` identifies it, `%CPU` and `%MEM` show its share of resources, `VSZ` is virtual memory size, `RSS` is resident memory actually held in RAM, `STAT` is the process state, and `COMMAND` is the program. The `S` state means sleeping, `R` means running, and `+` means the process is in the foreground of its terminal. The Java processes above are Hadoop daemons: high `VSZ` from the JVM heap reservation, and `RSS` showing the memory actually touched.

Sort the output when hunting a resource hog. `ps aux --sort=-%mem` lists the largest memory consumers first, and `ps aux --sort=-%cpu` lists the busiest CPU consumers first.

## System Uptime

Check the system uptime using the `uptime` command. It gives information about the current time, how long the system has been running, how many users are currently logged on, and the system load averages for the past 1, 5, and 15 minutes.

```bash
~$ uptime
 18:53:33 up 26 min,  3 users,  load average: 0.00, 0.04, 0.054

# Use -p option to display information in Pretty format
~$uptime -p
up 26 minutes
```

Load average is the number of processes waiting for CPU, averaged over 1, 5, and 15 minutes. A load of 0.00 means the CPUs are idle. A load equal to the number of CPU cores means the system is fully busy. A load several times the core count means processes are queueing, and response times grow. Compare the three numbers: a 1-minute load far above the 15-minute load means a spike just started, while all three high together means sustained pressure.

## Kill/Terminate a process

Use the `kill` command on Linux to kill or terminate a process.

```text
Syntax:
~$kill [options] <pid>
```

```text
Example:
~$kill 18766
```

Kill a process forcefully using option `-9`.

```text
Example:
~$kill -9 18766
```

A plain `kill` sends SIGTERM, which asks the process to shut down cleanly. The process catches the signal, flushes buffers, closes files, and exits. SIGKILL (`-9`) cannot be caught: the kernel terminates the process immediately, without cleanup. Use SIGTERM first and wait. Use SIGKILL only when the process ignores SIGTERM, because a killed process leaves temporary files, half-written output, and locked resources behind. A Spark executor killed with `-9` leaves its shuffle files on disk, and the next stage recomputes them from scratch.

Find the PID before killing anything. `pgrep -f <name>` returns the PIDs matching a pattern, and `pkill -f <name>` signals them directly. Never kill by guessing a PID from a stale screenshot.

## Clearing the terminal

If you have a lot of clutter on the screen and want to clear the information on the existing screen, use the `clear` command.

```text
~$clear
```

Clearing only affects the display. It does not stop processes, free memory, or change system state. It is a readability tool, not an administration action.

## Check if a Linux Script is running or not

```text
Syntax:
~$pgrep -fl <Name of Script>
```

`pgrep -fl` lists the PID and full command line of every matching process. The `-f` flag matches against the full command line instead of just the process name, so a script invoked as `bash /opt/jobs/nightly_load.sh` matches on its path. A scheduled job that checks `pgrep` before starting prevents duplicate runs: when the previous load is still running, the new invocation exits instead of loading the same data twice.

## Monitor all running process

Use the `top` command to monitor all [running processes](/blog/list-running-processes-linux/).

```text
~$top
top - 21:52:54 up  3:24,  3 users,  load average: 0.11, 0.04, 0.01
top - 21:52:57 up  3:24,  3 users,  load average: 0.10, 0.04, 0.01
%Cpu(s):  0.1 us,  0.2 sy,  0.0 ni, 99.7 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
%Cpu(s):  0.0 us,  0.1 sy,  0.0 ni, 99.9 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
KiB Mem :  7603884 total,  5503320 free,  1637416 used,   463148 buff/cache
KiB Swap:  3913724 total,  3913724 free,        0 used.  5685176 avail Mem

  1233 hduser    20   0 2962148 365388  23412 S   1.0  4.8   2:46.57 java
  1233 hduser    20   0 2962148 365388  23412 S   0.7  4.8   2:46.59 java
  1372 hduser    20   0 2820388 366996  23732 S   0.7  4.8   1:18.42 java
     1 root      20   0    37840   5800   3884 S   0.0  0.1   0:02.32 systemd
     2 root      20   0      0     0      0 S   0.0  0.0   0.0 0:00.02 kthreadd
```

`top` refreshes every few seconds and shows the live state of the machine. The `%Cpu(s)` line splits CPU time into user (`us`), system (`sy`), idle (`id`), and I/O wait (`wa`). High `wa` means processes are waiting on disk, which points at storage, not CPU. The memory line shows total, free, used, and buffer/cache. Press `M` inside `top` to sort by memory, `P` to sort by CPU, and `k` to kill a process by PID. `htop` is the friendlier alternative, with color and mouse support, when it is installed.

```bash
$w :List Users processes
~$ps -ef :Shows all processes in full format with PID numbers
~$ps -ef|grep jps :Search jps from linux machine and shows its PID number
~$ps -ef |grep 2490 :Search which PID is for what Process
~$bg :Shows the jobs running in background and suspended jobs
```

The `ps -ef` variant lists every process with the full command line, which is the fastest way to find a specific JVM: `ps -ef | grep java` shows every Java process with its classpath and arguments. Pipe through `grep -v grep` to exclude the grep process itself from the results.

### Checking the memory on Linux

Use the `free` command to check the memory on Linux. Use the different options to display the memory in a different format.

```bash
~$free - see amount of used and free memory
Options : -m : memory in megabytes
          -g :memory in gigabytes
          -k :amounts in Kilobytes
          -t :Displays line showing column totals
          -c :Count the result  times .Need to pass the -s option
          -S continuously display the result  second apart
```

```bash
~$ free
               total        used        free      shared  buff/cache   available
 Mem:        7603884     1405440     5745632        9160      452812     5917308
 Swap:       3913724           0     3913724
```

```bash
~$ free -m
              total        used        free      shared  buff/cache   available
Mem:           7425        1372        5610           8         442        5778
Swap:          3821           0        3821
```

Read `available`, not `free`, when judging memory pressure. Linux uses spare RAM for filesystem cache, so `free` looks small on a healthy machine. `available` estimates how much memory new processes can actually allocate, including cache that the kernel can reclaim. A server with `available` near zero and swap in use is already paging, and the next large allocation triggers the out-of-memory killer. Monitor `available` in production, and alert on it before the killer acts.

## Related Reading

- [How to Kill a Process in Linux?](/blog/kill-process-linux/) — How to kill or terminate an unresponsive process in Linux using the kill command — by PID, SIGTERM vs.
- [What are Linux Processes?](/blog/linux-processes/) — What a Linux process is and how the kernel manages it — the types of Linux processes (interactive, batch, daemon, foreground, and background) and…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [Linux Networking Commands](/blog/linux-networking-commands/) — Useful Linux networking commands — ssh, telnet, sftp, and ftp for remote access, scp for securely copying files between hosts, uname and hostname…

## Key Takeaways

- `ps` lists processes in the current session, while `ps aux` and `ps -ef` list every process on the system with resource usage and full command lines.
- Load average measures processes waiting for CPU. Compare the 1, 5, and 15-minute values to distinguish a spike from sustained pressure.
- `kill` sends SIGTERM for a clean shutdown. Use `kill -9` only when the process ignores SIGTERM, because SIGKILL skips cleanup and leaves partial state behind.
- `top` shows live CPU and memory state. High I/O wait points at storage, and the memory line distinguishes free RAM from reclaimable cache.
- `free` reports the memory situation, but `available` is the number that matters. Alert on `available` approaching zero before the out-of-memory killer acts.

## Resources

- GNU Coreutils Documentation — ps, free, uptime — https://www.gnu.org/software/coreutils/manual/
- Linux man-pages — ps(1) — https://man7.org/linux/man-pages/man1/ps.1.html
- Linux man-pages — top(1) — https://man7.org/linux/man-pages/man1/top.1.html
- Linux man-pages — free(1) — https://man7.org/linux/man-pages/man1/free.1.html
- Linux man-pages — kill(1) — https://man7.org/linux/man-pages/man1/kill.1.html

---

*Originally published on nitendratech.com on 2019-09-27, updated 2024-08-03.*
