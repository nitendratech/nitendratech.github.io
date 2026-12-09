---
title: "Bash Control Characters"
description: "Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and redirection operators, with what each one does."
pubDate: 2020-09-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/bash-control-characters.jpg"
imageAlt: "Bash Control Characters"
---

Bash gives special meaning to a set of characters and key combinations that control how commands run, connect, and exchange data. In [Bash scripts](/blog/bash-script/) and at the interactive prompt, these symbols act as operators, separators, and shortcuts rather than literal text.

Two different families share the name control characters. Keyboard control combinations such as Ctrl+C send signals or editing commands to the terminal. Shell metacharacters such as the pipe, ampersand, and redirection symbols structure command lines. This article covers both families, because confusing them leads to scripts that behave unexpectedly and terminal sessions that seem stuck.

## Keyboard Control Characters

Pressing the Ctrl key together with a letter sends a control character to the terminal. The terminal driver and the shell interpret these characters before most programs see them. Knowing the common combinations is essential for operating long-running data jobs interactively.

| Keys | Effect |
| --- | --- |
| Ctrl+C | Sends SIGINT and interrupts the foreground process |
| Ctrl+Z | Sends SIGTSTP and suspends the foreground process |
| Ctrl+D | Sends end-of-file on input, closing the current input stream |
| Ctrl+L | Clears the terminal screen |
| Ctrl+R | Starts reverse incremental history search |
| Ctrl+A | Moves the cursor to the start of the line |
| Ctrl+E | Moves the cursor to the end of the line |
| Ctrl+U | Deletes the line before the cursor |
| Ctrl+K | Deletes the line after the cursor |
| Ctrl+W | Deletes the word before the cursor |
| Ctrl+S | Freezes terminal output until Ctrl+Q resumes it |
| Ctrl+Q | Resumes terminal output frozen by Ctrl+S |

Ctrl+C and Ctrl+Z differ in an important way. Interrupting with Ctrl+C asks the process to terminate, and a well-behaved program cleans up and exits. Suspending with Ctrl+Z pauses the process and returns control to the shell, after which the fg command resumes it in the foreground and the bg command resumes it in the background.

## Command Separators and Logical Operators

Separators decide how multiple commands on one line relate to each other. The semicolon runs commands in sequence regardless of success or failure. Logical operators add conditions based on exit status, where zero means success and any nonzero value means failure.

```bash
make build; make test
mkdir -p output && cp report.csv output/
ping -c1 db-host || echo "database host unreachable"
```

The double ampersand runs the second command only when the first succeeds. The double pipe runs the second command only when the first fails. These operators build compact guard logic in scripts, such as creating a directory before writing into it or printing a diagnostic when a check fails.

A single ampersand at the end of a command runs it in the background and returns control immediately. Background execution suits long transfers and parallel workers, but scripts must track process identifiers and wait for completion before depending on results.

## Pipes and Redirection

The pipe character connects the standard output of one command to the standard input of the next. Pipelines compose small tools into data processing chains, such as filtering a log, extracting a field, and counting occurrences.

```bash
grep "ERROR" app.log | cut -d' ' -f1 | sort | uniq -c
```

Redirection operators connect commands to files and streams. Every process starts with three standard streams: standard input on file descriptor zero, standard output on descriptor one, and standard error on descriptor two. Redirection syntax names these descriptors explicitly or relies on defaults.

| Operator | Meaning |
| --- | --- |
| > | Write standard output to a file, truncating it first |
| >> | Append standard output to a file |
| < | Read standard input from a file |
| 2> | Write standard error to a file |
| 2>&1 | Send standard error to the same destination as standard output |
| &> | Write both output streams to a file |
| << | Here document, feeding following lines as input |
| <<< | Here string, feeding one string as input |

```bash
./pipeline.sh > run.log 2>&1
./pipeline.sh 2> errors.log > run.log
cat > config.txt <<EOF
host=db-host
port=5432
EOF
```

Pipeline exit status follows the last command by default, which can hide a failure in an earlier stage. Enabling the pipefail option makes a pipeline return failure when any stage fails. Production scripts should enable it alongside strict error handling so a failed extraction does not feed empty input into a successful-looking load.

## Variables and Special Parameters

The dollar sign introduces parameter expansion. A named variable expands to its value, and braces delimit the name when surrounding text could be mistaken as part of it. Double quotes around an expansion preserve spaces inside the value, which prevents word splitting bugs with file paths and user input.

Bash also maintains special parameters that report script state. These values support argument handling, error checks, and process management in automation.

| Parameter | Meaning |
| --- | --- |
| $0 | Name of the script or shell |
| $1, $2 | Positional arguments by position |
| $# | Number of positional arguments |
| $@ | All positional arguments as separate words when quoted |
| $* | All positional arguments joined into one word when quoted |
| $? | Exit status of the last foreground command |
| $$ | Process identifier of the current shell |
| $! | Process identifier of the last background command |
| $- | Current shell option flags |
| $_ | Last argument of the previous command |

The distinction between the quoted forms of the all-arguments parameters matters when forwarding arguments to another command. The quoted at-sign form preserves each argument exactly, including arguments containing spaces. The quoted star form joins arguments into a single string. Wrapper scripts should forward arguments with the at-sign form.

## Wildcards, Braces, and Quotes

Wildcard characters, also called glob patterns, expand to matching file names before a command runs. The star matches any number of characters within a name component, and the question mark matches exactly one character. Bracket expressions match one character from a set or range.

```bash
ls *.csv
ls report_2024-0?.log
ls data_[0-9].txt
```

```bash
mkdir -p project/{data,logs,output}
echo file{1..3}.txt
```

Quotes control how much interpretation the shell applies. Single quotes preserve every character literally. Double quotes allow variable and command expansion while preventing word splitting and glob expansion. The backslash escapes the next character, removing its special meaning for one position.

## Grouping, Tests, and Comments

Braces group commands in the current shell, while parentheses run commands in a subshell whose variable changes do not affect the parent. A function definition uses braces for its body. Case statements end each pattern block with a double semicolon.

Square brackets invoke the test command for conditional expressions, and the double bracket form is the Bash-native version with safer string handling and pattern matching. Inside a test, comparison operators differ for strings and integers, and using the wrong family produces incorrect results rather than obvious errors.

```bash
if [[ -f "$CONFIG" && "$MODE" == "prod" ]]; then
  echo "production configuration found"
fi
```

The hash character begins a comment when it starts a word, and the shell ignores the rest of the line. Inside a word or inside quotes, the hash is literal text. Comments should explain intent and constraints, since the commands themselves already show mechanics.

The dot command, also spelled as the source builtin, reads and executes commands from a file in the current shell. Scripts use it to load shared configuration and function libraries. Executing a file as a separate program would discard its variable assignments when the child process exits.

## Common Pitfalls

Unquoted expansions cause the most frequent Bash defects. A variable containing spaces splits into multiple arguments, and a variable containing a star expands into file names. Quoting expansions by default and unquoting only with a specific reason prevents both classes of bug.

## Related Reading

- [Arithmetic Operators in Bash](/blog/arithmetic-operators-bash/) — The operators available in Bash scripts — arithmetic, assignment, bitwise, logical, and relational operators — with their descriptions and…
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [What are Bash Variables?](/blog/bash-variables/) — Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters,…
- [How to Run Bash Script in Background?](/blog/bash-script-background/) — How to run Bash scripts and functions in the background — using the ampersand (&) operator, the wait command, and the nohup command to keep…
- [How to Use Word Count(wc) Command In Linux?](/blog/linux-wc-command/) — How to use the Linux wc (word count) command — its syntax and common options (-l, -c, -L), with examples counting lines, bytes, and the longest…

## Key Takeaways

- Keyboard control combinations send signals and editing commands, with Ctrl+C interrupting, Ctrl+Z suspending, and Ctrl+D signaling end of input.
- Semicolons sequence commands, double ampersands and double pipes add exit-status conditions, and a trailing ampersand backgrounds a command.
- Pipes connect command streams, and redirection operators route output, errors, and input between files and descriptors.
- Special parameters expose arguments, exit status, and process identifiers to scripts.
- Quoting expansions, handling unmatched globs, and enabling pipefail prevent common production script failures.

## Resources

- GNU Bash Reference Manual — https://www.gnu.org/software/bash/manual/bash.html
- GNU Bash Manual, Redirections — https://www.gnu.org/software/bash/manual/html_node/Redirections.html
- GNU Bash Manual, Special Parameters — https://www.gnu.org/software/bash/manual/html_node/Special-Parameters.html
- Linux Manual Page, signal — https://man7.org/linux/man-pages/man7/signal.7.html
