---
title: "Loops in Bash Scripting"
description: "Loops in Bash scripting explained — the for, while, and until loops, when to use loops for repeated operations on files and tasks, and a worked example for each loop type."
pubDate: 2020-04-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/loops-bash-scripting.jpg"
imageAlt: "Loops in Bash Scripting"
---

Loops in [Bash scripting](/blog/bash-script/) repeat a block of commands until a condition is met or a list is exhausted. Data pipelines lean on loops constantly: processing every file in a landing directory, polling for an upstream extract to arrive, retrying a flaky transfer, or running the same validation across fifty tables. Bash provides four loop constructs, `for`, `while`, `until`, and `select`, plus `break` and `continue` for controlling execution inside them. This post covers each construct with practical examples, then the patterns and pitfalls that matter when loops run unattended in production.

## The for Loop

The `for` loop iterates over a list of words and executes its body once per word. The list can come from brace expansion, a glob pattern, an array, or the script's positional parameters.

```bash
for number in {1..5}; do
  echo "Welcome $number"
done
```

The loop variable is defined without a dollar sign (`for number in ...`) and referenced with one (`$number`) inside the body. The most common production form iterates over files with a glob:

```bash
for file in /data/landing/*.csv; do
  echo "Processing $file"
  wc -l "$file"
done
```

Two details in that example are load-bearing. The variable is quoted (`"$file"`) so filenames containing spaces survive intact. And the glob expands before the loop starts, so files created during processing are not picked up mid-run. When the directory might be empty, the glob stays unexpanded and the loop runs once with the literal pattern; guard with a test such as `[[ -e $file ]] || continue` when that case matters. Omitting the list entirely, `for arg; do`, iterates over the script's positional parameters, which is the cleanest way to process command-[line arguments](/blog/command-line-arguments-bash-script/).

## The C-Style for Loop

Bash also supports an arithmetic `for` loop modeled on C, with an initializer, a condition, and an increment:

```bash
for ((attempt = 1; attempt <= 5; attempt++)); do
  echo "Attempt $attempt"
done
```

Use this form when the iteration count is numeric: retry budgets, partition offsets, or batch numbering. Arithmetic inside `(( ))` needs no dollar signs on variable names, and it is far more readable than the older `expr` command substitution that legacy scripts still carry.

## The while Loop

The `while` loop executes its body as long as its test command exits with status zero. It fits situations where the number of iterations is not known in advance:

```bash
count=0
while ((count < 10)); do
  ((count++))
  echo "We are now at number: $count"
done
```

The production pattern built on `while` is polling: wait for a condition, checking at intervals, but always with a timeout so a stuck dependency cannot hang the pipeline forever.

```bash
waited=0
while [[ ! -f /data/landing/_SUCCESS ]]; do
  if ((waited >= 1800)); then
    echo "Timed out waiting for upstream extract" >&2
    exit 1
  fi
  sleep 60
  ((waited += 60))
done
```

An unbounded polling loop is an operational incident waiting to happen. Every wait loop in a scheduled job needs a deadline and a non-zero exit when the deadline passes, so the scheduler marks the run failed and alerting fires.

## The until Loop

The `until` loop inverts `while`: it executes its body as long as the test command fails, and stops when the test succeeds. It reads naturally for wait-for-readiness checks:

```bash
until pg_isready -h db.internal -p 5432; do
  echo "Database not ready, retrying in 10 seconds"
  sleep 10
done
```

Functionally, `until` adds nothing that `while !` cannot express. Choose whichever form makes the condition read clearly, and apply the same timeout discipline as any polling loop.

## The select Loop

The `select` loop builds an interactive numbered menu. Bash prints the options, reads the user's choice, and binds the selected word to the loop variable:

```bash
select env in dev staging prod; do
  echo "Deploying to $env"
  break
done
```

`select` suits operator runbooks and setup scripts where a human picks from a short list. It has no place in scheduled pipelines, because it blocks waiting for terminal input that will never arrive.

## break and continue

Two builtins control loop execution from inside the body. `break` exits the loop immediately; `continue` skips to the next iteration. Both accept an optional count for nested loops, so `break 2` exits two levels at once. In file-processing loops, `continue` is the standard guard for skipping files that fail a precondition, and `break` is how a search loop stops at the first match instead of scanning everything.

## Reading Files Line by Line

The correct idiom for processing a text file line by line combines `while` with the `read` builtin and input redirection:

```bash
while IFS= read -r line; do
  echo "Row: $line"
done < tables.txt
```

Each part of that line prevents a specific bug. `IFS=` preserves leading and trailing whitespace that `read` would otherwise strip. The `-r` flag stops backslashes from being treated as escape characters. Redirecting the file into the loop with `<` keeps the loop in the current shell, so variables set inside the body remain visible after it ends.

The two common alternatives are both broken. `for line in $(cat tables.txt)` splits on whitespace, so a line containing spaces becomes several iterations, and glob characters in the data expand into filenames. Piping into the loop, `cat tables.txt | while read line`, runs the loop in a subshell, so counters and flags updated inside silently vanish when the loop ends. When the input comes from a command rather than a file, process substitution preserves the current shell: `done < <(find /data -name '*.parquet')`.

## Loops in Data Pipelines

Three patterns cover most pipeline work. The first processes a set of partitions or tables, failing fast with a clear message:

```bash
for table in customers orders payments; do
  if ! run_validation "$table"; then
    echo "Validation failed for $table" >&2
    exit 1
  fi
done
```

The second retries a transient operation with backoff, which matters for network transfers and API calls:

```bash
delay=5
for ((attempt = 1; attempt <= 4; attempt++)); do
  if aws s3 cp "$src" "$dst"; then
    break
  fi
  sleep "$delay"
  ((delay *= 2))
done
```

The third runs independent iterations in parallel with background jobs and `wait`, which cuts wall-clock time when processing many files. Parallelism needs a concurrency cap, because launching hundreds of background jobs at once exhausts file descriptors and memory; tools such as `xargs -P` enforce that cap more safely than hand-rolled job control.

Error handling deserves explicit attention. Under `set -e`, a failing command inside a loop body can terminate the script mid-iteration, leaving partial work unreported. Decide per loop whether one failure should stop everything or be collected and reported at the end, and code that decision deliberately rather than inheriting it from shell options.

## Common Pitfalls

Most loop bugs in production scripts come from a short list. Unquoted variables split on spaces and corrupt paths. Parsing `ls` output breaks on unusual filenames; use globs instead. Polling loops without timeouts hang pipelines silently. Counters incremented inside a piped loop disappear into a subshell. And modifying a directory while globbing over it produces inconsistent iteration. Quoting every expansion, bounding every wait, and reading files with `IFS= read -r` eliminates the majority of these failures before they reach production.

## Related Reading

- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [Arithmetic Operators in Bash](/blog/arithmetic-operators-bash/) — The operators available in Bash scripts — arithmetic, assignment, bitwise, logical, and relational operators — with their descriptions and…
- [Bash Control Characters](/blog/bash-control-characters/) — Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and…

## Key Takeaways

- Use `for` for known lists and file globs, the C-style `for (( ))` for numeric counts, `while` and `until` for condition-driven work, and `select` only for interactive menus.
- Every polling loop needs a timeout and a non-zero exit, or a stuck dependency hangs the pipeline silently.
- Read files with `while IFS= read -r line; do ... done < file`; never iterate over `$(cat file)` and never pipe into the loop if variables must survive it.
- Quote every variable expansion inside loops, especially file paths.
- Decide explicitly whether one failed iteration stops the loop or is collected and reported, instead of inheriting behavior from `set -e`.

## Resources

- GNU Bash Reference Manual: Looping Constructs — https://www.gnu.org/software/bash/manual/html_node/Looping-Constructs.html
- GNU Bash Reference Manual: Conditional Constructs — https://www.gnu.org/software/bash/manual/html_node/Conditional-Constructs.html

---

*Originally published on nitendratech.com on 2020-04-25, updated 2022-06-06.*
