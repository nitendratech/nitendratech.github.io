---
title: "How to Run Bash Script in Background?"
description: "How to run Bash scripts and functions in the background — using the ampersand (&) operator, the wait command, and the nohup command to keep long-running jobs running even after the session disconnects."
pubDate: 2020-04-12
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/bash-script-background.jpg"
imageAlt: "How to Run Bash Script in Background?"
---

Long-running work is a fact of life in data engineering. A backfill, a large file transfer, or a complex [Extract, Transform, Load (ETL)](/blog/etl-process/) pipeline can run for hours, and tying it to an interactive terminal session is an operational risk. Bash provides several ways to run [Bash scripts](/blog/bash-script/), functions, and commands in the background, and they differ in one critical respect: what happens when the terminal closes or the SSH session disconnects. Choosing the wrong mechanism is how jobs die silently at 2 a.m.

This post covers the full toolkit in order of increasing durability: the ampersand operator, job control with jobs, fg, and bg, the nohup command, disown and setsid, output redirection discipline, and systemd as the production answer.

## Running a Command in the Background with &

Appending an ampersand to a command runs it asynchronously. Bash starts the command, prints the job number and process ID, and immediately returns the prompt.

```bash
./long_running_script.sh &
# [1] 27631
```

The number in brackets is the shell job ID, meaningful only inside that shell session. The second number is the system process ID, or PID, which identifies the process to the operating system. Capture the PID immediately if you need it later, because the special variable for the last background PID is overwritten by the next background command.

```bash
./ingest.sh &
ingest_pid=$!
echo "Started ingestion with PID ${ingest_pid}"
```

Functions can run in the background the same way, with one caveat that surprises people. A background function executes in a subshell, so any variables it sets or directory changes it makes do not propagate back to the parent shell.

```bash
print_my_name() {
  local my_name=$1
  echo "My name is ${my_name}"
  sleep 5
}

print_my_name nitendra &
print_my_name gautam &
```

Note the comment style in this script. Bash comments begin with the hash character. Double-slash comments belong to languages such as Java and C++, and Bash treats them as a command name, which produces an error at runtime.

## Waiting for Background Jobs

The wait builtin blocks until background jobs finish. With no arguments it waits for all of them. With a PID or job specification it waits for that job and returns its exit status, which is how a script learns whether parallel work actually succeeded.

```bash
./extract.sh &
extract_pid=$!
./transform.sh &
transform_pid=$!

wait "${extract_pid}"
extract_status=$?
wait "${transform_pid}"
transform_status=$?

if [ "${extract_status}" -ne 0 ] || [ "${transform_status}" -ne 0 ]; then
  echo "Pipeline stage failed" >&2
  exit 1
fi
```

Skipping exit status checks is the most common defect in parallel shell scripts. A background job that fails while the parent script exits with success will report a green pipeline over missing data.

## Job Control: jobs, fg, and bg

In an interactive shell, job control lets you manage running and suspended jobs. The jobs builtin lists them, fg brings a job back to the foreground, and bg resumes a suspended job in the background. Pressing Ctrl-Z suspends the foreground job instead of killing it.

```bash
jobs          # list jobs in this shell
fg %1         # bring job 1 to the foreground
bg %1         # resume job 1 in the background
kill %1       # terminate job 1
```

Job control is an interactive convenience, not a durability mechanism. Jobs belong to the shell session, and when that session ends, the shell sends the hangup signal, SIGHUP, to its jobs. The default action for SIGHUP is termination, which is exactly the failure mode the next tools exist to prevent.

## Surviving Disconnects: nohup

The nohup command runs a command immune to the hangup signal. When the terminal closes or the SSH connection drops, the process keeps running because it ignores SIGHUP. This is the classic way to start a long job on a server and log out safely.

```bash
nohup ./long_running_script.sh > ingest.log 2>&1 &
```

Two details in that line matter. First, redirect output explicitly. If you do not, nohup appends output to a file named nohup.out in the current directory, which fills disks and mixes output from unrelated runs. Second, redirect standard error to the same destination as standard output, so failures land in the log you will actually read. Adding an input redirect from /dev/null completes the detachment, preventing the process from blocking on terminal input that will never arrive.

```bash
nohup ./long_running_script.sh > ingest.log 2>&1 < /dev/null &
```

## disown and setsid

The disown builtin removes a job from the shell's job table after it has started, so the shell will not send it SIGHUP on exit. It rescues the situation where you started a long job in the foreground or background and then realize you need to log out.

```bash
./long_running_script.sh > ingest.log 2>&1 &
disown
```

The setsid command goes further. It runs a program in a new session with no controlling terminal at all, which fully detaches it from your login session. This is the cleanest of the shell-level options for fire-and-forget work.

```bash
setsid ./long_running_script.sh > ingest.log 2>&1 < /dev/null &
```

## Output Redirection Pitfalls

Background jobs that write to the terminal corrupt interactive output and can block when the terminal buffer fills. Background jobs that write to a pipe whose reader has exited receive SIGPIPE and die. Both failure modes present as a job that vanished without an error. The discipline is absolute: every background job gets its output redirected to a file, standard error included, and its input redirected from /dev/null unless it genuinely reads input.

Termination deserves the same care. Send SIGTERM first and give the process a chance to clean up, checkpoint, and close files. Reserve kill -9, which sends SIGKILL, for processes that ignore SIGTERM, because SIGKILL cannot be caught and leaves partial files and locked resources behind.

```bash
kill 27631        # SIGTERM: ask politely, allow cleanup
kill -9 27631     # SIGKILL: last resort only
```

## The Production Answer: systemd

For anything that must run reliably on a server, shell backgrounding is the wrong tool. A systemd service unit gives you automatic restart on failure, structured logging through the journal, resource limits, dependency ordering, and a status command that tells the truth. A systemd timer replaces fragile cron-plus-nohup combinations for scheduled work, and the systemd-run command creates a transient service for one-off long jobs with the same supervision.

```bash
systemd-run --user --unit=ingest-job ./long_running_script.sh
systemctl --user status ingest-job
journalctl --user -u ingest-job -f
```

Use the ampersand for quick parallelism inside a script, nohup or setsid for an ad hoc job on a server you are about to leave, and systemd for anything whose failure would page somebody. Matching the mechanism to the durability requirement is the whole skill.

## Related Reading

- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [Using Date Command In Bash Script](/blog/date-command-bash-script/) — How to use the Linux date command in bash scripts — basic syntax, showing the date in another time zone, relative and past dates, yesterday's…
- [Bash Control Characters](/blog/bash-control-characters/) — Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.

## Key Takeaways

- The ampersand runs a command asynchronously and returns immediately; capture the PID at once, and check exit statuses with wait so parallel failures are never silent.
- Background functions run in a subshell, so their variable and directory changes do not reach the parent shell.
- Job control with jobs, fg, and bg manages jobs inside one interactive session and offers no protection when that session ends.
- nohup ignores the hangup signal, disown detaches a running job from the shell, and setsid starts a process in a new session with no controlling terminal.
- Redirect output and error to a log file and input from /dev/null for every background job, and terminate with SIGTERM before reaching for SIGKILL.
- systemd services and timers are the production answer for supervised, restartable, observable long-running work.

## Resources

- GNU Bash Manual: Job Control — https://www.gnu.org/software/bash/manual/html_node/Job-Control.html
- GNU Coreutils Manual: nohup — https://www.gnu.org/software/coreutils/manual/html_node/nohup-invocation.html
- systemd Documentation — https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html

---

*Originally published on nitendratech.com on 2020-04-12, updated 2024-08-03.*
