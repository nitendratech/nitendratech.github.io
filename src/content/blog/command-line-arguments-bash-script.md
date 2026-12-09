---
title: "How to use Command Line Arguments in Bash Script?"
description: "How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script parameters like $0, $1, $*, and $#."
pubDate: 2020-08-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/command-line-arguments-bash-script.jpg"
imageAlt: "How to use Command Line Arguments in Bash Script?"
---

A Bash script accepts command-line arguments like any other scripting language. Arguments arrive as words separated by blanks or tabs. This post shows how to pass arguments when you call a script and how to read them inside it.

Command-line arguments are what turn a one-off script into a reusable tool. Instead of editing the script every time you need a different input file, a different hostname, or a different date, you pass the value on the command line. The same script can then back up any directory, deploy to any environment, or process any file — the arguments decide the details at run time.

## Syntax and Example

Pass arguments after the script name:

```bash
bash arguments.sh arg1 arg2 arg3
```

This example passes two arguments:

```bash
#!/bin/bash
# We will read 2 arguments from the command line
echo "Script Name " $0
echo "First Argument " $1
echo "Second Argument " $2

echo "Printing All Arguments At Once "
echo "$*"
```

Running it produces this output:

```
$ bash arguments.sh 1 2
Script Name  arguments.sh
First Argument  1
Second Argument  2
Printing All Arguments At Once
1 2
```

Two details matter here. First, `$0` is the script name as it was invoked, not the first argument — arguments start at `$1`. Second, the arguments are split on whitespace, so an argument that itself contains a space must be quoted when you call the script, for example `bash arguments.sh "hello world" 2`, otherwise it arrives as two separate arguments.

## Script Parameters

These special parameters expose the arguments inside a script:

| Parameters | Description |
| --- | --- |
| `$0` | Name of the script which ran |
| `$1` to `$n` | `$1` is the first argument, `$2` is the second argument, up to `$n` for the nth argument. We need to enclose arguments using braces after the 10th argument, like `${10}`, `${11}`, and so on |
| `"$*"` | Values of all the arguments as a single word. All arguments need to be double-quoted |
| `"$@"` | Values of all the arguments as separate words — the safe way to forward arguments to another command |
| `$#` | Total number of arguments passed to the script |
| `$?` | Exit status of the last command executed |
| `$$` | Process ID of the current shell |
| `$!` | Process ID of the most recently started background job |

The tenth-argument rule is a common source of errors: `$10` does not mean the tenth argument, it means the first argument followed by the character `0`. Always write `${10}` for arguments beyond the ninth.

## `"$*"` vs `"$@"` — a Difference That Matters

`"$*"` and `"$@"` look alike but behave differently when arguments contain spaces. `"$*"` joins all arguments into one word using the first character of `IFS` (a space by default), while `"$@"` keeps each argument as its own word. That makes `"$@"` the correct choice almost every time you pass arguments along to another command:

```bash
#!/bin/bash
# Forward all arguments unchanged to another program
./process-files.sh "$@"
```

If you used `"$*"` here, a filename like `my report.csv` would be split into two arguments, `my` and `report.csv`, and the downstream command would fail or process the wrong files. As a rule, quote your variables and prefer `"$@"` when forwarding arguments.

## Checking That Arguments Were Provided

A script that silently does the wrong thing when an argument is missing is worse than a script that fails loudly. Check `$#` at the top of the script and print a usage message when the count is wrong:

```bash
#!/bin/bash
# Usage: backup.sh <source-dir> <backup-dir>
if [ $# -ne 2 ]; then
    echo "Usage: $0 <source-dir> <backup-dir>"
    exit 1
fi

SOURCE_DIR="$1"
BACKUP_DIR="$2"
echo "Backing up $SOURCE_DIR to $BACKUP_DIR"
```

This pattern — validate first, then assign to named variables — makes scripts far easier to read and debug than scattering `$1` and `$2` through the body. Named variables document what each argument means.

## Processing Arguments One by One with `shift`

When a script accepts a variable number of arguments, `shift` moves the argument list along: after `shift`, the old `$2` becomes `$1`, the old `$3` becomes `$2`, and `$#` decreases by one. This is handy for processing a list of files:

```bash
#!/bin/bash
# Usage: count-lines.sh <file1> <file2> ...
if [ $# -eq 0 ]; then
    echo "Usage: $0 <file>..."
    exit 1
fi

while [ $# -gt 0 ]; do
    echo "--- $1 ---"
    wc -l "$1"
    shift
done
```

The loop above works through any number of files, and the quoting around `"$1"` means filenames with spaces are handled correctly.

## Named Options with `getopts`

Positional arguments are fine for one or two values, but once a script grows options, named flags are clearer. Bash provides `getopts` for exactly this:

```bash
#!/bin/bash
# Usage: greet.sh [-n name] [-v]
VERBOSE=false
NAME="World"

while getopts "n:v" opt; do
    case "$opt" in
        n) NAME="$OPTARG" ;;
        v) VERBOSE=true ;;
        *) echo "Usage: $0 [-n name] [-v]"; exit 1 ;;
    esac
done

echo "Hello, $NAME!"
if [ "$VERBOSE" = true ]; then
    echo "Verbose mode is on."
fi
```

Running `bash greet.sh -n Nitendra -v` prints `Hello, Nitendra!` followed by the verbose line. `getopts` handles combined flags such as `-v -n` and reports an error for unknown options, which is much more robust than parsing `$1`, `$2` by hand.

## A Complete Worked Example

This script ties the ideas together: it takes a directory and an output file, validates its arguments, and writes a summary of the largest files.

```bash
#!/bin/bash
# Usage: largest-files.sh <directory> <output-file>
if [ $# -ne 2 ]; then
    echo "Usage: $0 <directory> <output-file>"
    exit 1
fi

TARGET_DIR="$1"
OUTPUT_FILE="$2"

if [ ! -d "$TARGET_DIR" ]; then
    echo "Error: $TARGET_DIR is not a directory."
    exit 1
fi

echo "Largest files in $TARGET_DIR:" > "$OUTPUT_FILE"
du -ah "$TARGET_DIR" | sort -rh | head -10 >> "$OUTPUT_FILE"
echo "Report written to $OUTPUT_FILE"
```

Note the quoting on every variable expansion. Unquoted variables are the single most common source of bugs in shell scripts, and argument handling is where those bugs usually appear first.

## Common Mistakes

The most frequent mistake is forgetting to quote arguments and variables, which breaks on spaces and on empty values. The second is using `$*` where `$@` was needed when forwarding arguments. The third is writing `$10` and expecting the tenth argument — use `${10}`. Finally, remember that arguments are always strings: doing arithmetic on them needs `$((...))` or `expr`, and comparing them numerically needs `-eq` rather than `=`.

## Related Reading

- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [Using Date Command In Bash Script](/blog/date-command-bash-script/) — How to use the Linux date command in bash scripts — basic syntax, showing the date in another time zone, relative and past dates, yesterday's…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [How to Run Bash Script in Background?](/blog/bash-script-background/) — How to run Bash scripts and functions in the background — using the ampersand (&) operator, the wait command, and the nohup command to keep…
- [Loops in Bash Scripting](/blog/loops-bash-scripting/) — Loops in Bash scripting explained — the for, while, and until loops, when to use loops for repeated operations on files and tasks, and a worked…

## Key Takeaways

- Arguments start at `$1`; `$0` is the script name and `$#` is the argument count.
- Quote arguments that contain spaces, and quote variable expansions when you use them.
- Use `"$@"` to forward arguments unchanged; `"$*"` joins them into a single word.
- Validate `$#` at the top of the script and print a usage message when it is wrong.
- Use `shift` for a variable number of arguments and `getopts` for named options.
- Arguments beyond the ninth must be written as `${10}`, `${11}`, and so on.

## Resources

- Bash Reference Manual — Positional Parameters — https://www.gnu.org/software/bash/manual/html_node/Positional-Parameters.html
- Bash Reference Manual — getopts Builtin — https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html
- Bash Hackers Wiki — Handling positional parameters — https://wiki.bash-hackers.org/scripting/posparams
- Google Shell Style Guide — https://google.github.io/styleguide/shellguide.html

---

*Originally published on nitendratech.com on 2020-08-08, updated 2022-05-26.*
