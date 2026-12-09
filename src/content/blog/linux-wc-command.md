---
title: "How to Use Word Count(wc) Command In Linux?"
description: "How to use the Linux wc (word count) command — its syntax and common options (-l, -c, -L), with examples counting lines, bytes, and the longest line in a CSV file."
pubDate: 2021-09-17
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/linux-wc-command.jpg"
imageAlt: "How to Use Word Count(wc) Command In Linux?"
---

## Understanding Word Count Command in Linux

In Linux, we can count lines, words, bytes, and characters in a file using the `wc` command.

`wc` is a short form for word count that displays word count, byte count, and character count, along with newline count, for the files we specify. This is one of the basic Linux commands everyone should know, ranging from Software Developer, Data Engineer to Linux DevOps or Admin person.

In this blog post, we will go over some of the common uses of this command across the industry. I am using an Ubuntu image through Docker for this tutorial.

Below is the syntax for this command.

```
wc [options] <filename>
```

## Common Options Available in wc Command

The table below gives the common uses of this command with several options.

| Command | Description |
| --- | --- |
| `wc -l` | It prints the number of lines in a file |
| `wc -c` | It displays the count of total bytes in a specified file |
| `wc -L` | It displays the length of the longest line in a file |

Three more options complete the set. `wc -w` prints the number of words, `wc -m` prints the number of characters, and running `wc` with no option prints the line, word, and byte counts together. Options combine freely: `wc -lc` prints lines and bytes in one pass.

Let's look at these commands with some examples. I have downloaded some sample Comma Separated Value (CSV) files from [this](https://raw.githubusercontent.com/nitendragautam/samp_data_sets/master/cars/cars_data.csv) GitHub repo. It's a CSV file that has the year, makes, and model of the car.

```bash
root@5c8d55b982b8:/usr/tutorials# head -2 cars_data.csv
"year","make","model"
2001,"ACURA","CL"
```

## Count Number of Lines in File

Let's look at ways to count the number of lines in a file. As we can see, we have 19773 lines in this file.

```bash
root@5c8d55b982b8:/usr/tutorials# wc -l cars_data.csv
19773 cars_data.csv
```

The `wc -l` command counts newline characters, not lines in the visual sense. A file whose last line has no trailing newline reports one fewer line than a text editor shows. That off-by-one is the most common surprise with this command, and it matters when you compare a file's line count against a database row count.

## Count Number of Words and Characters

The `wc -w` option counts words, and `wc -m` counts characters. Both are useful when the shape of the data matters more than the row count.

```bash
root@5c8d55b982b8:/usr/tutorials# wc -w cars_data.csv
118638 cars_data.csv
root@5c8d55b982b8:/usr/tutorials# wc -m cars_data.csv
576000 cars_data.csv
```

A word count that is far below the expected number usually means a delimiter problem: a field that should hold several words holds one, because the separator never split it. A character count that differs between two extracts of the same file points at an encoding change, such as a file that arrived as UTF-8 one day and as Latin-1 the next. Neither check replaces a full validation, but both are cheap enough to run on every file that lands.

## Count Number of Bytes and Characters

```bash
root@5c8d55b982b8:/usr/tutorials# wc -c cars_data.csv
576000 cars_data.csv
```

Bytes and characters are the same number for ASCII text, but they differ for multi-byte encodings such as UTF-8. A file with accented characters or emoji reports more bytes than characters. Use `wc -m` for the character count and `wc -c` for the byte count, and choose the one that matches what you are validating.

## Display Length of Longest Line

As we can see, the longest line has a length of 60 in the file cars_data.csv.

```
root@5c8d55b982b8:/usr/tutorials# wc -L cars_data.csv
60 cars_data.csv
```

We can use the `awk` command to validate this length. The command below tracks the maximum line length directly and prints it at the end.

```bash
root@5c8d55b982b8:/usr/tutorials# awk '{ if (length > max) max = length } END { print max }' cars_data.csv
60
```

The longest line is a quick data quality signal. A CSV file with a longest line far above the rest usually holds a malformed row, an unescaped quote, or a field that swallowed the delimiter. A sudden change in the longest line after a new extract is worth investigating before the file loads.

## Counting Across Multiple Files

`wc` accepts several files at once and prints a total line at the end.

```bash
wc -l part-*.csv
```

The output lists each file with its line count, followed by a total. This is the fastest way to check a partitioned extract: the total should equal the row count the source system reported, and any file with zero lines is a failed partition. A total lower than the source row count means a partition file was truncated or never written. A Spark job that writes one file per partition produces exactly this layout, and a one-line `wc -l` check after the job catches empty partitions before they reach the warehouse.

## wc in Data Pipelines

Data engineers use `wc` as a cheap validation gate. Count the lines of a landed file and compare the count against the source system's row count before the load starts. Count the lines of a generated file after an export and compare against the query result. The check costs a single pass over the file and catches truncated transfers, empty extracts, and duplicate headers. The failure mode is a pipeline that loads a truncated file and reports success, because nothing ever counted the lines.

## Related Reading

- [How to Send Email from Linux Command Line on Linux?](/blog/email-linux-command-line/) — How to send email from the Linux command line with the mail command — adding a subject and body, sending file contents, and using the -c and -b…
- [Bash Control Characters](/blog/bash-control-characters/) — Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and…
- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [What is Inode in Linux?](/blog/inode-linux/) — What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to…
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…

## Key Takeaways

- `wc` counts lines, words, bytes, and characters in a file, with `-l`, `-w`, `-c`, `-m`, and `-L` selecting each measure.
- `wc -l` counts newline characters, so a file without a trailing newline reports one fewer line.
- Bytes and characters differ for multi-byte encodings; use `-m` for characters and `-c` for bytes.
- The longest line is a quick data quality signal for malformed rows in a CSV file.
- Use `wc -l` as a cheap validation gate after every file transfer and before every load.

## Resources

- GNU Coreutils: wc Invocation — https://www.gnu.org/software/coreutils/manual/html_node/wc-invocation.html
- Linux man page: wc — https://man7.org/linux/man-pages/man1/wc.1.html
- awk Documentation — https://www.gnu.org/software/gawk/manual/html_node/index.html

---

*Originally published on nitendratech.com on 2021-09-17, updated 2021-12-21.*
