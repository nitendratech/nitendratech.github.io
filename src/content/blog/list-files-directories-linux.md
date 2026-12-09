---
title: "List Files and Directories on Linux"
description: "How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories, relative paths, hidden files, and the home directory."
pubDate: 2018-02-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/list-files-directories-linux.jpg"
imageAlt: "List Files and Directories on Linux"
---

The `ls` command lists information about files and directories in the Linux filesystem. It ships in the GNU core utilities on every Linux distribution — Ubuntu, Red Hat, Fedora, and macOS — and scripts reach for it constantly when they need a directory listing.

`ls` is usually the first command a new Linux user learns, and it stays useful for years. Beyond a quick look at a directory, it answers everyday questions: which files changed recently, how large is this directory's contents, does this file exist, and who owns what. This post covers the basic listing, the long format with permissions and timestamps, and the options that make `ls` genuinely useful in daily work.

```bash
~$ cd ~
~$ pwd
/home/nitendratech
~$ ls
cars_json.json  hadoop-3.2.0-rat.txt  hadoop-3.2.0-src.tar.gz  tutorials
```

## List all Files and Directories with Permissions, Date, and Time

`ls -l` lists files and directories with permissions, date, and time.

```bash
$~/linuxtutorials$ ls -l
total 0
drwxrwxr-x 0 hduser hduser 512 Nov  9 18:14 data
-rw-rw-r-- 1 hduser hduser  20 Nov  9 18:12 file1.txt
$~/linuxtutorials$
```

### Reading the long listing

Each line of `ls -l` output is a row of fields. Taking the file line above as an example:

- `-rw-rw-r--` is the file type and permissions. The first character is the type (`-` for a regular file, `d` for a directory, `l` for a symbolic link), and the next nine characters are the read, write, and execute permissions for the owner, the group, and everyone else.
- `1` is the number of hard links to the file.
- `hduser hduser` is the owner and the group.
- `20` is the size in bytes.
- `Nov  9 18:12` is the time the file was last modified.
- `file1.txt` is the name.

For directories, the size field shows the size of the directory entry itself (often 4096 bytes), not the total size of the files inside it. To see how much disk space a directory's contents actually use, use `du -sh <directory>` instead.

### Human-readable sizes

Byte counts are hard to scan, so the `-h` flag prints sizes in kilobytes, megabytes, and gigabytes. Combined with `-l`, it is the listing most people use day to day:

```bash
$ ls -lh
total 2.1G
-rw-rw-r-- 1 hduser hduser 2.0G Nov  9 18:12 hadoop-3.2.0-src.tar.gz
-rw-rw-r-- 1 hduser hduser  45K Nov  9 18:12 cars_json.json
drwxrwxr-x 2 hduser hduser 4.0K Nov  9 18:14 tutorials
```

## List only Directories

`ls -d */` lists only the directories in the current directory. The `-d` flag tells `ls` to list the directory entries themselves rather than their contents, and the `*/` pattern matches only directories.

```bash
~/linuxtutorials$ ls -d */
data/  docs/
```

Without `-d`, `ls data docs` would list the contents of both directories, which is rarely the intended result when the goal is to check which directories exist. The plain form `ls -d /` lists information about the root directory itself.

## Sorting the Listing

By default, `ls` sorts alphabetically. The most useful sorting options are:

```bash
ls -lt    # newest first, by modification time
ls -ltr   # oldest first — the newest file is at the bottom, easy to spot
ls -lS    # largest first, by size
ls -lr    # reverse the sort order
ls -lX    # sort by file extension
```

`ls -ltr` is particularly useful when locating a file that changed recently, such as a log file that rotated or a build output that appeared. The newest entry sits at the bottom of the screen, directly above the prompt, instead of scrolling away at the top.

## Display files and directories of a relative path

```bash
ls <relative-path>
```

```bash
:~/linuxtutorials$ ls /home
hduser  nitendragautam
```

`ls` accepts any path: a relative path from the current directory, an absolute path, or several paths at once. When you pass more than one directory, `ls` prints a heading for each one:

```bash
$ ls /home /tmp
/home:
hduser  nitendragautam

/tmp:
cache  logs
```

## Display the hidden Files and Directories

Linux hides files and directories that begin with a period: `ls` skips them by default. `ls -a` shows them.

```bash
:~$ ls -ltr -a ~
total 32000
drwxr-xr-x 1 root         root              512 Jun 29 12:48 ..
-rw-r--r-- 1 nitendratech nitendratech      220 Jun 29 12:48 .bash_logout
-rw-r--r-- 1 nitendratech nitendratech     3771 Jun 29 12:48 .bashrc
-rw-r--r-- 1 nitendratech nitendratech      807 Jun 29 12:48 .profile
-rw-r--r-- 1 nitendratech nitendratech        0 Jun 29 12:57 .sudo_as_admin_successful
-rw------- 1 root         root             1062 Jun 29 13:35 .viminfo
-rw-rw-rw- 1 nitendratech nitendratech       67 Jul 14 23:23 .gitconfig
drwxr-xr-x 1 nitendratech nitendratech      512 Jul 17 20:53 .
-rw------- 1 nitendratech nitendratech     5343 Jul 24 22:14 .bash_history
```

Hidden files are where Linux keeps per-user configuration: `.bashrc` for shell settings, `.ssh` for keys, `.gitconfig` for Git settings. The `-A` flag is a useful variant — it shows hidden files but leaves out the `.` and `..` entries, which keeps the listing shorter.

## Displays all the files and directories of the home directory

`ls ~` lists the home directory.

`ls ~`

```bash
:~$ pwd
/home/nitendratech
:~$ ls ~
cars_json.json  hadoop-3.2.0-rat.txt  hadoop-3.2.0-src.tar.gz  tutorials
```

The tilde is expanded by the shell to your home directory, so `ls ~` works from anywhere, and `ls ~/tutorials` lists a subdirectory of home without typing the full path.

## Listing Recursively and Combining Flags

The `-R` flag lists a directory tree recursively, which is useful for getting an overview of a small project, but it can flood the screen on a large tree — pair it with `less` or limit it with `head`:

```bash
ls -R ~/tutorials | head -50
ls -lhR /var/log | less
```

Flags combine freely, and the combinations are the ones experienced users use most often: `ls -lah` for everything with human-readable sizes, `ls -ltr` for the newest files last, `ls -1` to force one entry per line (useful when piping output to another command), and `ls --color=auto` to colour directories, executables, and links differently — most distributions enable colour by default through an alias.

## `ls` vs `find` — Picking the Right Tool

`ls` lists one directory at a time and is ideal for looking around. When you need to search — find every `.log` file under a tree, or every file modified in the last day — `find` is the right tool:

```bash
find /var/log -name "*.log" -mtime -1   # .log files modified in the last day
find ~/tutorials -type f -size +10M      # files larger than 10 MB
```

A common pattern in scripts is to let `find` produce the list and `ls` format it, but for everyday interactive use, `ls` with the right flags answers most questions on its own.

## Common Mistakes

The classic mistake is parsing `ls` output in a script — filenames can contain spaces, newlines, and other characters that break line-based parsing, so use globbing or `find -print0` in scripts instead. Another is forgetting that `ls` does not show hidden files unless you ask with `-a`, which leads to confusion when a configuration file seems to be missing. Finally, `ls -l` on a directory shows the size of the directory entry, not its contents — `du -sh` measures the contents.

## Related Reading

- [What are Paths on Linux Platform?](/blog/linux-paths/) — What paths are on Linux — absolute vs.
- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…
- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [How to List Running Processes in Linux?](/blog/list-running-processes-linux/) — How to list running processes in Linux with the ps command and the top utility — viewing all processes with ps -ef and ps aux, and reading details…

## Key Takeaways

- `ls` lists files and directories; `ls -l` adds permissions, owner, size, and modification time.
- `ls -lh` prints human-readable sizes; `ls -ltr` puts the newest files at the bottom.
- `ls -a` shows hidden files; `ls -A` shows them without `.` and `..`.
- `ls -d */` lists directories only; `ls -R` lists a whole tree recursively.
- `~` refers to your home directory from anywhere.
- For searching by name, age, or size across a tree, use `find` instead of `ls`.

## Resources

- GNU Coreutils Manual — ls invocation — https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html
- Linux man-pages — ls(1) — https://man7.org/linux/man-pages/man1/ls.1.html
- The Linux Command Line by William Shotts — Chapter 3, Exploring the System — https://linuxcommand.org/tlcl.php

---

*Originally published on nitendratech.com on 2018-02-10, updated 2022-06-06.*
