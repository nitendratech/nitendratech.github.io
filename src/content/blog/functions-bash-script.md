---
title: "Functions in Bash Script"
description: "How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters."
pubDate: 2019-06-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/functions-bash-script.jpg"
imageAlt: "Functions in Bash Script"
---

A function is a small piece of code which can be used multiple times in a script. A function in bash can be created using the `function` keyword. It is one of the best ways to make a [Bash script](/blog/bash-script/) modular, as small chunks of code are easier to develop and maintain. Instead of copying the same ten lines into five places, you write them once and call it five times; when the logic changes, you change it in one place.

## The Syntax for Function Creation

To define a function, you can use either one of two forms, as shown below.

```bash
# First form
function functname {
  shell commands
}

# Second Form
functname ()
{
  shell commands
}
```

There is no functional difference between the two. Defining a function tells the shell to store its name and definition in memory; to run it later, type its name followed by any arguments, as if it were a shell command. A function must be defined before it is called — bash reads a script top to bottom, and calling one that has not been defined yet produces a `command not found` error.

## Simple Function in Shell

Let's create a simple script named `helloWorld.sh`.

```bash
#!/bin/bash

function helloWorld() {
  echo "Hello World!"
}

# Calling Function
helloWorld
helloWorld
```

Make the script executable by using `chmod u+x helloWorld.sh` and run the script.

```bash
~$ chmod u+x helloWorld.sh
:~$ ./helloWorld.sh
Hello World!
Hello World!
```

Calling the function twice runs its body twice. You can call it anywhere in the script after its definition, including from inside another function.

## Functions with Parameters

Functions receive arguments like a script does: through the positional parameters `$1`, `$2`, and so on. Inside a function, `$1` is the function's first argument, not the script's. The special variable `$#` holds the number of arguments passed, and `$@` holds all of them.

Let's create a bash script named `function_with_param.sh` which takes parameters.

```bash
#!/bin/bash

## Function which takes two parameters
function printMyName() {
  first_name=$1
  last_name=$2
  echo "My Name is $first_name $last_name"
}

printMyName Nitendra Gautam
```

```bash
~$ chmod u+x function_with_param.sh
:~$ ./function_with_param.sh
My Name is Nitendra Gautam
```

The function is called with its arguments separated by spaces, like any other command. There are no parentheses and no commas — `printMyName(Nitendra, Gautam)` is not valid bash. If an argument contains a space, quote it: `printMyName "Mary Jane" Watson`.

## Return Values and Exit Codes

Bash functions do not return values the way functions in other languages do. A function has two ways of communicating a result to its caller.

The first is the **exit status**, a number from 0 to 255: `0` means success and anything else means failure. The last command in the function sets its exit status, unless you use an explicit `return`. The caller reads it with `$?`, but must do so immediately — every command overwrites `$?`.

```bash
is_file_present() {
  if [[ -f "$1" ]]; then
    return 0
  else
    return 1
  fi
}

if is_file_present "/etc/hostname"; then
  echo "File exists"
fi
```

Using the function directly as an `if` condition is the cleanest way to test an exit status — no `$?` handling is needed.

The second way is to **print the result** and capture it with command substitution, which is how a function returns a string or a number.

```bash
get_timestamp() {
  date +"%Y-%m-%d_%H%M%S"
}

backup_name="backup_$(get_timestamp).tar.gz"
echo "$backup_name"
```

The `$(...)` syntax runs the function and substitutes its standard output into the surrounding command. Anything the function prints, including debug messages, becomes part of the captured value, so keep value-returning functions quiet and send diagnostics to standard error with `echo "message" >&2`.

## Local Variables and Scope

By default, a variable assigned inside a function is global — visible everywhere after the function runs, and able to overwrite a variable of the same name the caller was using. The `local` keyword prevents that.

```bash
counter=100

printMyName() {
  local first_name=$1
  local last_name=$2
  local greeting="Hello"
  echo "$greeting, $first_name $last_name"
  counter=5   # no 'local' here, so this changes the global counter
}

printMyName Nitendra Gautam
echo "$counter"   # prints 5, not 100
```

Here, `first_name`, `last_name`, and `greeting` are local and disappear when the function returns, but `counter` is global and stays changed. The rule is simple: always declare variables `local` inside a function unless you deliberately want to change a global. This one habit prevents many confusing shell bugs in long scripts where two functions use the same variable name.

## Reusing Functions: Sourcing a Library File

When several scripts need the same functions, put them in a library file and load it with the `source` command (or its shorthand, `.`). Sourcing runs the file in the current shell, so the functions it defines become available.

```bash
# lib/utils.sh — shared helper functions
log_info() {
  local message=$1
  echo "[$(date +"%Y-%m-%d %H:%M:%S")] INFO: $message"
}

log_error() {
  local message=$1
  echo "[$(date +"%Y-%m-%d %H:%M:%S")] ERROR: $message" >&2
}
```

```bash
#!/bin/bash
# main.sh — uses the library
source "$(dirname "$0")/lib/utils.sh"

log_info "Starting backup"
log_error "Something went wrong"
```

Using `$(dirname "$0")` makes the path relative to the script's own location rather than to the directory you ran it from. The `source` line must come before any call to the library's functions.

## Error Handling in Functions

A function that fails silently is worse than one that fails loudly. Three practices help. First, check the arguments: if a function needs a file path, verify the argument is not empty and the file exists before doing anything with it. Second, return a non-zero status on failure so the caller can react. Third, use `set -euo pipefail` at the top of scripts that must stop after an error — but note that `set -e` does not trigger on a function called inside an `if` condition or with `||`.

```bash
#!/bin/bash
set -euo pipefail

copy_file() {
  local source_file=$1
  local dest_dir=$2

  if [[ -z "$source_file" || -z "$dest_dir" ]]; then
    echo "Usage: copy_file <source> <destination>" >&2
    return 2
  fi

  if [[ ! -f "$source_file" ]]; then
    echo "Error: source file '$source_file' not found" >&2
    return 1
  fi

  mkdir -p "$dest_dir"
  cp "$source_file" "$dest_dir/"
}
```

Here, `set -u` makes the script fail on an unset variable instead of silently using an empty string, and the function validates its inputs and returns a distinct status for each failure type.

## A Practical Example: Log Rotation

A realistic use of functions is a small log-rotation routine: compress yesterday's log, archive it, and delete archives older than 30 days. Each step is its own function, so the main flow reads like a checklist.

```bash
#!/bin/bash
set -euo pipefail

LOG_DIR="/var/log/myapp"
ARCHIVE_DIR="/var/log/myapp/archive"

rotate_log() {
  local log_file=$1
  local archive_name="$(basename "$log_file").$(date +"%Y-%m-%d").gz"

  mkdir -p "$ARCHIVE_DIR"
  gzip -c "$log_file" > "$ARCHIVE_DIR/$archive_name"
  : > "$log_file"   # truncate the original log so the app keeps writing to it
  echo "Rotated $log_file to $ARCHIVE_DIR/$archive_name"
}

cleanup_old_archives() {
  local days_to_keep=${1:-30}
  find "$ARCHIVE_DIR" -name "*.gz" -mtime "+$days_to_keep" -delete
  echo "Deleted archives older than $days_to_keep days"
}

rotate_log "$LOG_DIR/app.log"
cleanup_old_archives 30
```

The `${1:-30}` syntax supplies a default of 30 days when no argument is given, and `find -mtime +30 -delete` removes only the old archives. A backup function follows the same pattern: build a timestamped filename, create the archive with `tar`, and verify the result.

## Common Mistakes

**Calling a function before defining it.** Bash executes a script in order, so the definition must appear above the call — put all definitions near the top.

**Forgetting `local`.** A variable assigned inside a function without `local` is global and can silently overwrite one the rest of the script depends on.

**Using parentheses in the call.** `my_function(arg1, arg2)` is not bash. Call it as `my_function arg1 arg2`.

**Expecting `return` to pass back a string.** `return` only sets an exit status from 0 to 255; to pass back text, print it and capture it with `$(...)`.

**Not quoting `$1` and `$@`.** An unquoted `$1` containing spaces splits into several words — always write `"$1"` and `"$@"`.

## Related Reading

- [What are Bash Variables?](/blog/bash-variables/) — Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters,…
- [What are Exit Codes on Linux?](/blog/exit-codes-linux/) — Exit codes in Linux explained — the 0–255 return code every command leaves behind, how to read it with the $?
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [Scala Functions and Methods](/blog/scala-functions/) — What Scala functions and methods are — defining a function, methods as members of an object, local functions, higher-order functions, and function…

## Key Takeaways

- A function groups reusable commands under a name; define it with `function name { ... }` or `name() { ... }`, and define it before you call it.
- Arguments arrive as `$1`, `$2`, and so on; call a function like any command, with space-separated arguments and no parentheses.
- A function communicates through its exit status and through printed output captured with `$(...)`.
- Declare variables `local` inside functions, or they will leak into the global scope and overwrite other values.
- Put shared functions in a library file and load it with `source`; validate inputs and return non-zero on failure.

## Resources

- [GNU Bash Manual — Shell Functions](https://www.gnu.org/software/bash/manual/html_node/Shell-Functions.html)
- [Bash Hackers Wiki — Functions](https://wiki.bash-hackers.org/syntax/functions)
- [Google Shell Style Guide — Functions](https://google.github.io/styleguide/shellguide.html#functions)

---

*Originally published on nitendratech.com on 2019-06-23, updated 2022-06-06.*
