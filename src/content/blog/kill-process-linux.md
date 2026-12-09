---
title: "How to Kill a Process in Linux?"
description: "How to kill or terminate an unresponsive process in Linux using the kill command — by PID, SIGTERM vs. the forceful SIGKILL (kill -9), and a table of common signals and their numbers."
pubDate: 2021-11-03
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/kill-process-linux.jpg"
imageAlt: "How to Kill a Process in Linux?"
---

To kill or terminate a Linux process, we can use the `kill` command. We need to kill a Linux process if it becomes unresponsive, is consuming too many resources, or is simply no longer needed — for example, a runaway job, a hung server, or a script that will not stop on its own. The `kill` command works by sending a signal to the process: by default SIGTERM, a polite request to shut down, which the process can catch and clean up after. Only SIGKILL forces an immediate end, and it should be a last resort.

## Finding the PID

Before you can kill a process, you need its PID — the process ID, a number the kernel assigns to every running process. The `kill` command takes a PID, not a process name. The `ps` command lists [running processes](/blog/list-running-processes-linux/):

```bash
# List all processes with full details
ps aux

# Find a specific process by name
ps aux | grep python
```

The `pgrep` command is shorter: it prints the PIDs of processes matching a name pattern, and `pgrep -af myapp` also shows the full command line. And `top` (or `htop`) shows processes live, sorted by CPU or memory usage, which is useful when you are looking for the process that is consuming your resources; in `top`, press `k` and enter a PID to kill a process interactively.

## Killing a Process by PID

Below is the syntax of the `kill` command.

```bash
## Kill by using PID
kill <PID>
```

Here, PID is the process identification of the process that is being executed. We can kill a Linux process in two ways:

- `kill <pid>`: This sends the signal SIGTERM, which allows the Linux process to terminate gracefully, closing open files and cleaning up before it exits.
- `kill -9 <pid>`: This sends the signal SIGKILL, which forcefully terminates the Linux process. The process cannot catch or ignore it, so it dies immediately, without any cleanup.

Note that `kill` never takes a process name. To kill by name, use `pkill` or `killall`, covered below.

## Common Signals

Signals are numbered, and each number means something specific. The table below lists the ones you will use most often, with their correct numbers on Linux x86_64.

| Signal | Number | Description |
| --- | --- | --- |
| SIGHUP | 1 | Hangup: sent when the controlling terminal closes; often used to tell a daemon to reload its configuration |
| SIGINT | 2 | Interrupt: sent when you press Ctrl+C in the terminal |
| SIGQUIT | 3 | Quit: like SIGINT, but also produces a core dump |
| SIGKILL | 9 | Forces the process to exit immediately, without any cleanup; cannot be caught or ignored |
| SIGTERM | 15 | Asks the process to exit gracefully, allowing it to close files and clean up |
| SIGCONT | 18 | Continues a process that was stopped |
| SIGSTOP | 19 | Stops (pauses) a process; cannot be caught or ignored |
| SIGTSTP | 20 | Stops the process, as when you press Ctrl+Z; unlike SIGSTOP, it can be caught |

You can list all signals and their numbers on your own system with `kill -l`. The numbers above are standard on Linux x86_64, but they can differ on other Unix systems, so check before scripting against them.

SIGTERM (15) is the default signal `kill` sends, and it is almost always the right first choice. SIGKILL (9) is the last resort: it gives the process no chance to flush buffers, close files, or release locks, so it can leave corrupted data behind.

## Graceful vs. Forceful Termination

Always try the graceful route first: send SIGTERM, wait a few seconds, and check whether the process is gone. Only if it is still running should you escalate to SIGKILL.

```bash
# Step 1: send SIGTERM
kill 1234

# Step 2: check whether it is gone
ps -p 1234

# Step 3: if it is still running, force termination
kill -9 1234
```

This matters most for stateful programs. A database that receives SIGTERM flushes its buffers, writes a checkpoint, and shuts down cleanly. The same database hit with `kill -9` may need crash recovery on the next start, and can leave data files inconsistent. The same applies to anything that writes files: a forceful kill can leave a half-written file behind. `kill -9` is therefore for processes that are truly stuck, not for ones that are merely slow to shut down.

## Killing by Name: pkill and killall

When you know the process name but not the PID, `pkill` and `killall` do the lookup for you.

```bash
# Kill all processes whose name matches "myapp"
pkill myapp

# Same, with an exact-name match only
pkill -x myapp

# Kill all processes named "myapp"
killall myapp
```

The difference between the two is in matching: `pkill` matches a pattern against the process name (and, with `-f`, against the full command line), while `killall` matches the exact process name. Both are convenient, but both are riskier than `kill` with a PID, because a broad pattern can match more processes than you intended. Always check what will match first with `pgrep`, which uses the same matching rules as `pkill` but only prints the PIDs instead of killing anything.

## Stopping and Resuming a Process

Not every problem needs a kill. Sometimes you want to pause a process temporarily. SIGSTOP (19) freezes a process in place, and SIGCONT (18) resumes it.

```bash
# Pause process 1234
kill -STOP 1234

# Resume it
kill -CONT 1234
```

This is the same mechanism behind Ctrl+Z in the terminal, which sends SIGTSTP (20) to the foreground process, and the `fg` command, which resumes it. Pausing is useful when a runaway job is consuming CPU and you need a moment to investigate before deciding whether to kill it.

## Common Mistakes to Avoid

Killing the wrong PID is the classic mistake: PIDs are recycled by the kernel, so a PID you looked up minutes ago may now belong to a different process. Always re-check the PID with `ps -p <pid>` right before you kill it. A related mistake is a broad `pkill` pattern — `pkill python` can kill every Python process on the machine, including ones you need. Reaching for `kill -9` first is another: try SIGTERM, give the process a few seconds, and escalate only if it is still alive, especially for databases and anything writing files, where a forceful kill can leave data inconsistent.

## Related Reading

- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [What are Linux Processes?](/blog/linux-processes/) — What a Linux process is and how the kernel manages it — the types of Linux processes (interactive, batch, daemon, foreground, and background) and…
- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [What is Data Mining?](/blog/data-mining/) — What data mining is, how it fits into the Knowledge Discovery in Databases (KDD) process and its seven steps, plus data mining applications,…
- [What is Inode in Linux?](/blog/inode-linux/) — What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to…

## Key Takeaways

- `kill` sends a signal to a process by its PID — it does not take a process name.
- Find the PID first with `ps`, `pgrep`, or `top`, and re-check it right before killing.
- Default to SIGTERM (15) for a graceful shutdown; use SIGKILL (9) only when the process will not stop.
- On Linux x86_64: SIGHUP is 1, SIGINT is 2, SIGQUIT is 3, SIGKILL is 9, SIGTERM is 15, SIGCONT is 18, SIGSTOP is 19, and SIGTSTP is 20.
- `pkill` and `killall` kill by name — dry-run with `pgrep` first to see what matches.
- Use `kill -STOP` and `kill -CONT` to pause and resume a process instead of killing it.
- Never `kill -9` a database or file-writing program as a first step.

## Resources

- [Linux man page: kill(1)](https://man7.org/linux/man-pages/man1/kill.1.html) — The kill command and its options.
- [Linux man page: signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) — The full list of signals, their numbers, and their default actions.
- [Linux man page: pkill(1)](https://man7.org/linux/man-pages/man1/pkill.1.html) — Finding and signalling processes by name.
- [Linux man page: ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html) — Listing processes and their PIDs.
- [Linux man page: top(1)](https://man7.org/linux/man-pages/man1/top.1.html) — Interactive process monitoring and control.

---

*Originally published on nitendratech.com on 2021-11-03, updated 2021-12-12.*
