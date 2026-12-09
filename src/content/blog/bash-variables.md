---
title: "What are Bash Variables?"
description: "Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters, with examples."
pubDate: 2020-11-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/bash-variables.jpg"
imageAlt: "What are Bash Variables?"
---

Bash is the command interpreter used by default in many Linux environments and in countless automation scripts. A variable in Bash is a named place that holds a value for later use in the same script or session. Bash variables usually hold strings, meaning sequences of characters, and Bash can also hold indexed arrays, associative arrays that map keys to values, and integers when a variable is declared with an integer attribute. Understanding variables is foundational for data engineers because shell scripts still glue together schedulers, file transfers, environment setup, and command-line tools in production pipelines.

## Naming and Assignment Rules

A variable name must start with a letter or an underscore, and the remaining characters may be letters, digits, or underscores. Names are case-sensitive, so a lowercase name and the same name in uppercase letters refer to two different variables. By convention, environment variables use uppercase names, while variables created inside a script often use lowercase names so that they do not collide with system settings.

Assignment uses the equals sign with no spaces around it. Spaces change the meaning completely, because Bash treats the first word as a command name and the rest as arguments. A value that contains spaces must be quoted. Single quotes preserve every character literally, while double quotes allow variable expansion, which is the substitution of a variable name with its value, and command substitution inside the value.

```bash
blog_name="nitendratech"
greeting="Welcome to $blog_name"
literal='The price is $5'
```

Reading a variable requires the dollar sign before its name. Braces around the name make the boundary explicit when other characters follow immediately, and they also enable parameter expansion features such as default values. Removing a variable uses the unset command, after which the name expands to an empty string unless the script is configured to treat unset variables as errors.

## Local Variables and Function Scope

In everyday teaching, a local variable means a variable that belongs to the current script or shell session and is not automatically visible to programs that the script starts. Declaring one requires nothing more than an assignment. The variable lives until the script ends or until it is unset, and other scripts running at the same time cannot see it.

```bash
blog_name="nitendratech"
echo "$blog_name"
unset blog_name
```

Inside a function, the local keyword gives a variable function scope, meaning the variable exists only while that function runs and does not overwrite a variable with the same name outside the function. This protection matters in longer scripts, where a helper function that reuses a common name such as a counter or a file path can silently corrupt the caller's state. A disciplined script declares every function variable with the local keyword unless the function deliberately returns a value through a global variable.

```bash
print_blog() {
  local blog_name_local="nitendratech"
  echo "$blog_name_local"
}
```

## Environment Variables

An environment variable is a variable that Bash marks for export, meaning every child process started from the shell receives a copy of it. Programs read environment variables to learn configuration such as the home directory, the search path for commands, the preferred editor, and connection settings for tools. Exporting is what separates an ordinary shell variable from an environment variable: assignment alone keeps the value inside the shell, while the export command publishes it to children.

```bash
export MYSQL_HOME=/usr/local/mysql
export PATH="$PATH:$MYSQL_HOME/bin"
echo "$MYSQL_HOME"
```

Several environment and shell variables appear in almost every script. The home directory variable points to the current user's home. The path variable holds a colon-separated list of directories that Bash searches when a command name is typed. The present working directory variable reports where the shell currently stands. The user identifier variable holds the numeric identity of the current user, and the random variable produces a pseudo-random integer each time it is read. Some of these are exported environment variables, while others are shell variables that Bash maintains internally and does not pass to children.

| Variable | Meaning |
| --- | --- |
| HOME | Home directory of the current user |
| PWD | Present working directory |
| PATH | Colon-separated command search directories |
| UID | Numeric user identifier of the current user |
| RANDOM | Pseudo-random integer between 0 and 32767 |
| SHELL | Path of the user's login shell |
| USER | Login name of the current user |

## Positional Parameters

Positional parameters carry the arguments passed to a script or a function. The first argument is available as the first positional parameter, the second as the second, and so on. The zeroth parameter holds the name of the script or shell, the count parameter holds how many arguments were passed, and two special forms expand to all arguments at once. Arguments beyond the ninth require braces around the number so that Bash does not read only the first digit.

```bash
#!/usr/bin/env bash
echo "Script name: $0"
echo "Argument count: $#"
echo "First argument: $1"
echo "All arguments: $@"
```

| Parameter | Meaning |
| --- | --- |
| $0 | Name of the script or shell |
| $1 to $9 | First nine arguments |
| ${10} and beyond | Arguments after the ninth |
| $# | Number of arguments, excluding $0 |
| $@ | All arguments as separate words when quoted |
| $* | All arguments joined into one word when quoted |

The distinction between the two all-arguments forms matters when arguments contain spaces. Quoted, the at-sign form preserves each argument as a separate word, which is correct when forwarding arguments to another command. Quoted, the asterisk form joins every argument into a single word using the first character of the field separator. Forwarding arguments with the asterisk form, or without quotes, is a classic source of broken file names and shifted parameters.

The shift command discards the first positional parameter and renumbers the rest, which supports scripts that consume options one at a time. Well-written scripts also validate the argument count before using the values, print a short usage message when the count is wrong, and exit with a non-zero status so that a scheduler records the failure instead of treating the run as successful.

## Defaults, Safety Settings, and Production Habits

Parameter expansion can supply a default when a variable is unset or empty, which makes scripts resilient when an optional setting is missing. The same mechanism can raise an error with a clear message when a required variable is absent. Failing early with a named missing variable is far better than running a pipeline against an empty path or an unintended default database.

```bash
input_dir="${INPUT_DIR:-/data/incoming}"
: "${OUTPUT_DIR:?OUTPUT_DIR must be set}"
```

Three shell options harden production scripts. Exiting on error stops the script when a command fails instead of continuing with partial results. Treating unset variables as errors catches misspelled names that would otherwise expand to empty strings. Failing a pipeline when any stage fails prevents a broken producer command from hiding behind a successful final command. Together, these settings turn silent data corruption into a visible, debuggable failure.

```bash
#!/usr/bin/env bash
set -euo pipefail
```

## Related Reading

- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [Bash Control Characters](/blog/bash-control-characters/) — Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and…
- [Scala Variables](/blog/scala-variables/) — What Scala variables are, the difference between mutable variables declared with var and immutable variables declared with val, and how Scala's…

## Key Takeaways

- Bash variable names start with a letter or underscore, are case-sensitive, and assignment allows no spaces around the equals sign.
- Ordinary variables stay inside the script, the local keyword limits a variable to one function, and export publishes a variable to child processes.
- Positional parameters carry script and function arguments, and the quoted at-sign form forwards them without splitting values that contain spaces.
- Quoting expansions, validating argument counts, and enabling strict shell options prevent the most common production script failures.

## Resources

- GNU Bash Manual — Shell Variables — https://www.gnu.org/software/bash/manual/html_node/Shell-Variables.html
- GNU Bash Manual — Positional Parameters — https://www.gnu.org/software/bash/manual/html_node/Positional-Parameters.html
- GNU Bash Manual — Shell Parameter Expansion — https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html
- POSIX Shell Command Language — https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html
