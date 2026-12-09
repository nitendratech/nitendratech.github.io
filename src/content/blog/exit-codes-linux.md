---
title: "What are Exit Codes on Linux?"
description: "Exit codes in Linux explained — the 0–255 return code every command leaves behind, how to read it with the $? variable in bash, a table of the commonly used codes, and a worked shell script example."
pubDate: 2019-04-06
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/exit-codes-linux.jpg"
imageAlt: "What are Exit Codes on Linux?"
---

An exit code, sometimes known as a return code, is the number between 0 and 255 returned to a parent process by an executable or command when it returns control to its parent process. Every command returns an exit code, which can be either a return status or an exit status of the application. A successful command returns 0 (zero) as an exit code, whereas a failed command returns a non-zero value as an error code. Failure codes must be integers between 1 and 255.

Exit codes are the contract between a command and the code that calls it. A pipeline step that returns 0 says "I succeeded", and a step that returns 1 says "I failed". Every scheduler, orchestrator, and shell script in a data platform reads these codes to decide whether the next step should run.

We use the special variable called `$?` in Linux [bash scripts](/blog/bash-script/) to check the exit code. When a program in the shell terminates, it assigns an exit code to this variable.

We will first display all the files and directories in the present working directory using the `ls` command. After that, we will store the exit code of this `ls` command using the variable EXIT_CODE.

```bash
:~/tutorials$ ls
hive  rdbms  shell_Scripts  spark
:~/tutorials$ EXIT_CODE=$?
:~/tutorials$ echo $EXIT_CODE
0
```

As you can see above, the value of the exit code is 0. It means the code has executed successfully.

The variable `$?` holds the exit code of the most recent command only. Every new command overwrites it, so you must capture it immediately after the command you care about. A script that runs an `echo` before reading `$?` reads the exit code of the `echo`, which is always 0, and the real failure disappears.

## Commonly Used Important Exit Codes

| Exit Code | Meaning |
| --- | --- |
| 0 | Successful termination |
| 1 | General errors like a typo |
| 2 | Syntax issue in the shell |
| 126 | Command invoked cannot execute. It can be a permission problem or command is not an executable |
| 127 | Command not found. It can be an invalid command or a typo |
| 128 | Invalid argument to exit. Valid values for exit are from 0 to 255 |
| 130 | Shell terminated by CTRL + C |

Codes above 128 follow a convention: a process killed by a signal returns 128 plus the signal number. Code 130 means the process received signal 2, which is the interrupt from Ctrl+C. Code 137 means signal 9, the kill signal, which is what you see when the Linux out-of-memory killer terminates a process. A Spark executor that exits with 137 did not fail in Spark code; the container ran out of memory.

## Shell Script Example

Let's take an example in which we get the current user using the `whoami` command and check for the exit codes.

```bash
#!/usr/bin/env bash
THIS_USER=$(whoami)
EXIT_CODE=$?
echo "Current User is $THIS_USER"
# Check if exit code value is 0 or something else
# Here -ne means not equals
if [[ "$EXIT_CODE" -ne 0 ]]; then
    echo "Failed to get the current user. Exit code is $EXIT_CODE"
    exit "$EXIT_CODE"
else
    echo "Exit code is $EXIT_CODE"
fi
```

Two details matter in this script. First, `EXIT_CODE=$?` runs immediately after `whoami`, before any other command, so it captures the exit code of `whoami` and not the exit code of a later `echo`. Second, the two branches do different things: the failure branch reports the error and exits with the same code, while the success branch continues. A branch that prints the same message in both cases hides the failure it was written to catch.

Let's create and execute a shell script named exit_code_example.sh with the above example.

```bash
~$/tutorials/bash$ ls
exit_code_example.sh
$ ./exit_code_example.sh
Current User is nitendragautam
Exit code is 0
```

## Exit Codes in Pipelines

Exit codes become critical in pipelines, where a command is a chain of commands joined by pipes. In a pipeline such as `spark-submit job.py | tee log.txt`, the variable `$?` holds the exit code of the last command in the chain, which is `tee`. A failing `spark-submit` returns 0 to the caller because `tee` succeeded. The fix is `set -o pipefail`, which makes the pipeline return the exit code of the first command that failed. The array `${PIPESTATUS[@]}` holds the exit code of every command in the pipeline, so a script can report exactly which stage failed.

The command `set -e` makes a script exit immediately when any command returns a non-zero code. It is useful in a pipeline step, but it does not catch failures inside a pipeline without `pipefail`, and it does not catch failures inside an `if` condition. Use both settings together at the top of a production script: `set -eo pipefail`.

## Exit Codes in Data Pipelines

Orchestrators such as Airflow and schedulers such as cron read exit codes to decide success and failure. A Spark job that exits with 0 marks the task as successful, even if the job wrote zero rows because its input was empty. An exit code says the process finished, not that the data is correct. Pair exit-code checks with a data quality check: count the output rows, compare them against the input rows, and fail the task explicitly when the numbers do not match. The failure mode in production is a pipeline that reports success every night while writing empty tables, because nobody checked the row counts.

## Related Reading

- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [Using Date Command In Bash Script](/blog/date-command-bash-script/) — How to use the Linux date command in bash scripts — basic syntax, showing the date in another time zone, relative and past dates, yesterday's…

## Key Takeaways

- Every Linux command returns an exit code between 0 and 255, where 0 means success and any other value means failure.
- Read the code with `$?` immediately after the command, because every new command overwrites it.
- Codes above 128 mean the process was killed by a signal; 130 is Ctrl+C and 137 is the out-of-memory killer.
- Use `set -eo pipefail` in production scripts so a failure inside a pipeline is not hidden.
- An exit code of 0 means the process finished, not that the data is correct, so pair it with a row-count check.

## Resources

- Bash Manual: Exit Status — https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html
- Bash Manual: Pipelines — https://www.gnu.org/software/bash/manual/html_node/Pipelines.html
- Advanced Bash-Scripting Guide: Exit Codes — https://tldp.org/LDP/abs/html/exitcodes.html
- Linux man page: bash — https://man7.org/linux/man-pages/man1/bash.1.html

---

*Originally published on nitendratech.com on 2019-04-06, updated 2022-06-06.*
