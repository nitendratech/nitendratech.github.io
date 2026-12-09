---
title: "Using Date Command In Bash Script"
description: "How to use the Linux date command in bash scripts — basic syntax, showing the date in another time zone, relative and past dates, yesterday's date, and custom formats with commonly used control sequences."
pubDate: 2019-03-06
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/date-command-bash-script.jpg"
imageAlt: "Using Date Command In Bash Script"
---

The date command displays or sets the system date and time on Linux. In [bash scripts](/blog/bash-script/), it does far more than print the current time. Scripts use it to name log files, compute processing dates, build partition paths, schedule backfills, and stamp records with a consistent timestamp.

Date handling causes a disproportionate share of pipeline failures. Time zones, daylight saving transitions, and ambiguous formats break jobs that worked for months. This article covers the syntax, formatting, relative dates, and production practices that keep script date logic correct.

## Basic Syntax

The GNU date command accepts options followed by an optional format string that begins with a plus sign. Without a format, it prints the current date and time in a default human-readable layout.

```bash
date [OPTION]... [+FORMAT]
date
# Thu Apr 18 20:51:45 CDT 2019
```

The default output shows the weekday, month, day of month, time, time zone abbreviation, and year. That layout suits a terminal but not a script, because parsing it reliably is difficult and the fields vary by locale. Scripts should always request an explicit format.

## Custom Formats with Control Sequences

A format string combines literal characters with percent-prefixed control sequences. Each sequence expands to one component of the date or time. Quoting the format protects spaces and special characters from the shell.

```bash
date +"%Y%m%d"
# 20190418

date +"%Y-%m-%d %H:%M:%S"
# 2019-04-18 20:57:56

date +"%Y%m%d_%H%M%S"
# 20190418_205846
```

The year-month-day order has a practical advantage beyond readability. Lexicographic sorting of these strings matches chronological sorting, so file listings and partition names order correctly without extra logic. Formats that start with the month or day break that property and complicate retention scripts.

The following table lists the control sequences that appear most often in scripts. Padding behavior matters because a zero-padded month keeps string sorting and fixed-width parsing consistent.

| Sequence | Meaning | Example |
| --- | --- | --- |
| %Y | Four-digit year | 2019 |
| %m | Zero-padded month | 04 |
| %d | Zero-padded day of month | 18 |
| %H | Hour in 24-hour format | 20 |
| %M | Zero-padded minute | 57 |
| %S | Zero-padded second | 56 |
| %F | Full date, equal to %Y-%m-%d | 2019-04-18 |
| %T | Full time, equal to %H:%M:%S | 20:57:56 |
| %Z | Time zone abbreviation | CDT |
| %z | Numeric time zone offset | -0500 |
| %s | Seconds since the epoch | 1555637876 |
| %u | Weekday number, Monday is 1 | 4 |
| %j | Day of year | 108 |

## Showing the Date in Another Time Zone

Servers often run in UTC while business users and source systems operate in a local time zone. The utc option prints the date in Coordinated Universal Time regardless of the system setting. The older universal spelling means the same thing.

```bash
date --utc
# Fri Apr 19 01:52:35 UTC 2019

date -u +"%Y-%m-%d %H:%M:%S %Z"
```

For a specific named zone, set the TZ environment variable for the command. Named zones from the time zone database handle daylight saving rules correctly, unlike fixed offsets. A fixed offset such as UTC minus five is wrong for half the year in regions that observe daylight saving time.

```bash
TZ="America/Chicago" date +"%Y-%m-%d %H:%M %Z"
TZ="Asia/Kathmandu" date +"%Y-%m-%d %H:%M %Z"
TZ="UTC" date +"%Y-%m-%d %H:%M %Z"
```

Production pipelines should decide explicitly which zone defines a business date. A daily job that partitions by local date but runs on a UTC server will misfile records near midnight unless the script sets the zone deliberately. Storing timestamps in UTC and converting only for presentation avoids most of this class of bug.

## Relative Dates with the Date Option

The date option, written as -d or --date, parses a human-readable description and prints that moment instead of the current time. It accepts relative offsets, named days, and explicit dates with adjustments.

```bash
date --date="next wed"
date --date="7 seconds ago"
date --date="1 day ago"
date --date="yesterday"
date --date="yesterday" +"%Y%m%d"
date --date="tomorrow" +"%F"
date --date="3 weeks ago" +"%F"
date --date="last month" +"%Y-%m"
```

Yesterday's date is the classic batch processing input, because a nightly job usually processes the completed previous day. Formatting the result directly into a partition-friendly string keeps the script simple.

```bash
PROCESS_DATE=$(date --date="yesterday" +"%Y-%m-%d")
echo "Processing ${PROCESS_DATE}"
```

Relative arithmetic also works from a supplied base date. This pattern drives backfills, where a script iterates over a range of historical dates instead of always using the current day.

```bash
OLD_DATE=20190615
NEW_DATE=$(date +%Y%m%d -d "$OLD_DATE +1 day")
echo "$NEW_DATE"
# 20190616
```

Month arithmetic requires care at month ends. Adding one month to January 31 rolls into March in GNU date because February has no thirty-first day. Scripts that compute monthly boundaries should anchor on the first of a month and add months from there, which avoids overflow surprises.

## Computing Differences and Epoch Time

The %s sequence prints seconds since the Unix epoch, which converts date subtraction into integer arithmetic. Scripts use epoch values to measure elapsed time, check file age, and compare timestamps without parsing formatted strings.

```bash
START=$(date +%s)
# ... work happens here ...
END=$(date +%s)
echo "Elapsed seconds: $((END - START))"
```

Converting an epoch value back to a formatted date uses the date option with an at sign prefix. This round trip helps when logs store epoch timestamps but operators need readable times during an incident.

```bash
date -d "@1555637876" +"%Y-%m-%d %H:%M:%S %Z"
```

## Practical Script Patterns

Several patterns recur in data engineering scripts. A run timestamp names output files uniquely. A processing date selects the input partition. A retention cutoff deletes files older than a threshold. Each pattern benefits from computing the date once and reusing the variable, so a script that crosses midnight does not mix two dates in one run.

```bash
#!/usr/bin/env bash
set -euo pipefail

RUN_TS=$(date +"%Y%m%d_%H%M%S")
PROCESS_DATE=${1:-$(date --date="yesterday" +"%Y-%m-%d")}
LOG_FILE="pipeline_${PROCESS_DATE}_${RUN_TS}.log"

echo "Processing ${PROCESS_DATE}, logging to ${LOG_FILE}"
```

Accepting the processing date as an argument with a computed default is a key production habit. Scheduled runs use the default, while operators rerun a specific historical date by passing it explicitly. Hard-coding yesterday inside the script body forces code edits during incident recovery.

Looping over a date range uses the same relative arithmetic in a while loop. The loop advances one day at a time until it passes the end date, which supports backfill scripts that reprocess a week or a month of partitions.

```bash
CURRENT="2019-04-01"
END="2019-04-07"
while [[ "$CURRENT" < "$END" || "$CURRENT" == "$END" ]]; do
  echo "Processing $CURRENT"
  CURRENT=$(date -d "$CURRENT +1 day" +"%F")
done
```

String comparison works in that loop because the ISO format sorts chronologically. The same trick fails with month-first formats, which is another reason to standardize on year-month-day everywhere in automation.

## Portability Between GNU and BSD Date

The examples in this article use GNU date, which ships with Linux distributions. macOS and the BSD family ship a different date implementation with different options. The BSD version lacks the GNU date option for free-form relative dates and uses its own adjustment flags instead.

Scripts that must run on both platforms face three choices. They can require GNU coreutils on the Mac, detect the platform and branch, or move date logic into a language such as Python with a consistent library. For server-side data pipelines, standardizing on GNU date is normally acceptable because production hosts run Linux.

## Common Pitfalls

Quoting errors cause many date bugs. An unquoted format containing spaces splits into multiple arguments, and the command fails or prints something unexpected. Command substitution without quotes invites word splitting on the result. Consistent quoting prevents both.

Time zone assumptions cause the rest. A script tested in the afternoon behaves differently when the scheduler runs it shortly after midnight UTC. Testing date logic with explicit TZ settings and boundary times, including daylight saving transition days, catches these defects before production does.

Finally, scripts should validate a user-supplied date before using it in paths or queries. Passing an arbitrary string into a file path or SQL statement creates correctness and security problems. A strict format check plus a parse test with the date command rejects invalid input early.

## Related Reading

- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [How to Run Bash Script in Background?](/blog/bash-script-background/) — How to run Bash scripts and functions in the background — using the ampersand (&) operator, the wait command, and the nohup command to keep…
- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…

## Key Takeaways

- Scripts should always request an explicit format, preferably year-month-day order for correct sorting.
- Named time zones handle daylight saving rules, while fixed offsets do not.
- The date option computes relative dates such as yesterday, tomorrow, and offsets from a base date.
- Epoch seconds turn date differences into simple integer arithmetic.
- Computing dates once, accepting a processing date argument, and quoting carefully prevent common production failures.
- GNU date and BSD date differ, so portable scripts need a deliberate strategy.

## Resources

- GNU Coreutils Date Invocation — https://www.gnu.org/software/coreutils/manual/html_node/date-invocation.html
- GNU Coreutils Date Format Specifiers — https://www.gnu.org/software/coreutils/manual/html_node/date-format-specifiers.html
- Linux Manual Page, date — https://man7.org/linux/man-pages/man1/date.1.html
- IANA Time Zone Database — https://www.iana.org/time-zones
