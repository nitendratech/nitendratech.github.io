---
title: "How to Run SQL Query Using Bash Script and Command-Line?"
description: "How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column headings, saving output to a file, and running .sql files."
pubDate: 2019-01-20
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "SQL"
tags: ["sql", "bash", "programming"]
image: "/images/featured/sql-query-bash-script.jpg"
imageAlt: "How to Run SQL Query Using Bash Script and Command-Line?"
---

Data engineers and developers frequently need to automate [Structured Query Language (SQL)](/blog/learn-sql/) queries from a shell script, a scheduler, or a deployment job without opening an interactive MySQL prompt. The MySQL command-line client supports this pattern directly. A script can execute one statement, run a file of statements, pass shell variables into a query, and redirect the result into a file for the next step in a pipeline.

## Check That the MySQL Client Is Installed

Before writing a script, confirm that the MySQL client exists on the machine that will run it. A job that works on a developer workstation can fail on a scheduler host or a container image simply because the client binary is absent.

```bash
which mysql
mysql --version
mysql --help
```

## Execute a SQL Query From the Linux Command Line

The execute option runs a statement and then exits the client. This behavior makes the option suitable for scripts, health checks, and one-time administrative queries.

```bash
mysql -u USER_NAME -p -h HOSTNAME -D DATABASE -e "<SQL_QUERY>"
```

When the password option appears without a value, the client prompts for the password interactively. Interactive prompting suits manual work. Automated jobs should use a protected option file or another approved credential mechanism, as described later in this post.

| Option | Description |
| --- | --- |
| User option | Specifies the MySQL account used to connect to the server. |
| Password option | Requests password authentication for the account. |
| Database option | Selects the default database for the session. |
| Host option | Specifies the host where the MySQL server runs. |
| Execute option | Executes the supplied statement and exits. |
| Skip-column-names option | Omits column names from the result. |
| Batch option | Prints tab-separated rows without interactive formatting. |
| Table option | Prints results in bordered table format. |

The following example lists the tables in a sample customer database. It uses the database option instead of embedding a database selection statement inside the query.

```bash
mysql -u root -p -D customer -e "SHOW TABLES;"
```

A password can technically follow the password option with no intervening space. That form exposes the password in shell history and in the process list visible to other users on the same host. Use that form only for disposable local demonstrations, and never use it in production scripts, shared servers, or version-controlled code.

## Connect to an Explicit Host and Database

Production data rarely lives on the same host as the script. The host option directs the client to a named server, and the database option selects the schema before the statement runs.

```bash
mysql -u retail_dba -p -h localhost -D world \
  -e "SELECT Name, CountryCode, Population FROM city LIMIT 20;"
```

Selecting the database through an option keeps the SQL statement focused on the query itself. It also makes the target environment visible in the command, which helps reviewers confirm that a script points at development, test, or production before anyone runs it.

## Control the Output Format

Output format decides whether a result suits a human reader or a downstream program. Interactive sessions display bordered tables. Batch execution produces tab-separated values that other shell tools can parse with far less effort.

```bash
mysql -u root -p -D employees --batch \
  -e "SELECT dept_no, dept_name FROM departments ORDER BY dept_no;"
```

The skip-column-names option removes the header row. Header removal helps when a script reads a single value, such as a row count, into a shell variable.

```bash
ROW_COUNT=$(mysql -u root -p -N -B -D employees \
  -e "SELECT COUNT(*) FROM employees;")
echo "Employee rows: ${ROW_COUNT}"
```

Combining the batch and skip-column-names options produces clean, machine-readable output. Scripts that capture query results should use this combination consistently, because parsing bordered tables with shell text tools breaks whenever column widths or values change.

## Save Query Output to a File

Shell redirection writes standard output to a file. This pattern supports extracts, audit snapshots, and handoffs between pipeline steps.

```bash
mysql -u root -p -D employees --batch \
  -e "SELECT dept_no, dept_name FROM departments ORDER BY dept_no;" \
  > /home/hduser/tutorials/rdbms/result.txt
```

The resulting file contains a header row followed by tab-separated data rows. Adding the skip-column-names option removes the header when the receiving system expects data only.

```bash
#!/bin/bash
set -euo pipefail

TMP_FILE="$(mktemp)"
mysql -u root -p -D employees --batch \
  -e "SELECT dept_no, dept_name FROM departments;" > "${TMP_FILE}"
mv "${TMP_FILE}" /home/hduser/tutorials/rdbms/result.txt
```

## Run a Query From a Bash Script

A minimal script wraps the client invocation with a shebang line and explicit options. The script below lists departments from the sample employees database.

```bash
#!/bin/bash
set -euo pipefail

mysql -u root -p -D employees \
  -e "SELECT dept_no, dept_name FROM departments LIMIT 200;"
```

Grant execute permission once, and then run the script by path.

```bash
chmod +x shell_sql_single_query.sh
./shell_sql_single_query.sh
```

## Run Multiple Queries With a Here Document

A here document feeds several statements to the client through standard input in one session. One session matters when statements depend on session state, such as a selected database, temporary tables, or session variables.

```bash
#!/bin/bash
set -euo pipefail

mysql -u root -p <<'SQL_QUERY'
USE employees;
SELECT dept_no, dept_name FROM departments ORDER BY dept_no;
SELECT COUNT(*) AS employee_count FROM employees;
SQL_QUERY
```

The opening marker tells the shell that input continues until a line containing only the closing marker. The closing marker must start at the beginning of its line unless the script uses the tab-stripping form of the operator. A stray space before the closing marker makes the shell treat the marker as SQL input, and the script then waits for more input or fails.

## Pass Shell Variables Into a Query

Unquoted here documents expand shell variables before the client receives the SQL. This mechanism parameterizes database names, table names, dates, and filter values.

```bash
#!/bin/bash
set -euo pipefail

DATABASE_NAME="employees"
TABLE_NAME="employees"
MIN_SALARY="60000"

mysql -u root -p <<SQL_QUERY
USE ${DATABASE_NAME};
SELECT dept_no, dept_name FROM departments LIMIT 200;
SELECT COUNT(*) AS employee_count FROM ${TABLE_NAME};
SELECT COUNT(*) AS high_earners
FROM salaries
WHERE salary >= ${MIN_SALARY};
SQL_QUERY
```

Variable expansion is powerful and dangerous in equal measure. The shell performs plain text substitution, so an unvalidated value can change the meaning of the statement. Scripts must validate values that come from users, files, or upstream systems, restrict identifiers such as table names to an approved list, and quote string literals correctly. Where the workload allows it, a program with parameterized queries provides stronger protection than shell substitution.

## Run a SQL File

Keeping SQL in a separate file separates query logic from shell orchestration. Reviewers can read, test, and version the SQL without editing the wrapper script.

```sql
USE employees;
SELECT emp_no, salary, from_date, to_date
FROM salaries
LIMIT 20;
```

Input redirection feeds the file to the client.

```bash
mysql -u root -p -h HOSTNAME < /home/hduser/tutorials/rdbms/sample_script.sql
```

## Protect Credentials in Automated Jobs

Credential handling separates a demonstration script from a production script. Passwords embedded in commands leak through shell history, process listings, logs, and source control. MySQL supports option files that hold connection settings in a file with restricted permissions.

```ini
[client]
user=reporting_user
password=REPLACE_WITH_SECRET
host=db.example.internal
```

The client reads the default option file from the user home directory, and scripts can point to a specific file with the defaults-file option. Restrict the file so that only the job account can read it, keep it outside version control, and provision it through the same secret-management process the organization uses for other credentials.

## Common Pitfalls

Several recurring defects deserve a final review. Scripts that omit strict shell settings hide failures and publish empty extracts. Scripts that parse bordered table output break when data changes shape. Scripts that expand unvalidated variables invite SQL injection through the shell layer. Writing to a temporary file and moving it into place only after success prevents downstream steps from consuming partial output. Testing against a non-production database, including a forced failure, confirms that exit statuses propagate before the job reaches a scheduler.

## Related Reading

- [How to Run Bash Script in Background?](/blog/bash-script-background/) — How to run Bash scripts and functions in the background — using the ampersand (&) operator, the wait command, and the nohup command to keep…
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [What is Bash Script? A Beginner's Guide to Bash Scripts](/blog/bash-script/) — What a Bash script is and how it works — running scripts with chmod and shebangs, interactive vs.
- [Using Date Command In Bash Script](/blog/date-command-bash-script/) — How to use the Linux date command in bash scripts — basic syntax, showing the date in another time zone, relative and past dates, yesterday's…
- [Running Hive Queries using Shell scripts](/blog/hive-queries-shell-scripts/) — How to load CSV movie data into Hive internal and external tables using a Bash shell script — copying the data to HDFS, creating the database and…

## Key Takeaways

- The execute option runs one statement and exits, which suits scripts and scheduled jobs.
- Batch mode with skipped column names produces output that other programs can parse reliably.
- Here documents run multiple statements in one session, and unquoted markers enable shell variable expansion.
- Separate SQL files keep query logic reviewable, while wrapper scripts handle orchestration and error checking.
- Production scripts protect credentials in restricted option files, validate substituted values, and write output through temporary files.

## Resources

- MySQL mysql Client — https://dev.mysql.com/doc/refman/8.0/en/mysql.html
- MySQL mysql Client Options — https://dev.mysql.com/doc/refman/8.0/en/mysql-command-options.html
- MySQL Option Files — https://dev.mysql.com/doc/refman/8.0/en/option-files.html
- GNU Bash Reference Manual — https://www.gnu.org/software/bash/manual/bash.html
