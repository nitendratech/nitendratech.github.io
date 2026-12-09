---
title: "File Movement in Linux"
description: "How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples."
pubDate: 2020-09-30
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/file-movement-linux.jpg"
imageAlt: "File Movement in Linux"
---

The `cp` utility copies files and directories in Linux-based operating systems, and the `mv` utility moves and renames them. Together they cover almost everything you do with files on the command line: staging a dataset, archiving a result, renaming a file, or reorganizing a project directory. Both commands are used constantly when automating tasks with [bash scripts](/blog/bash-script/), so it is worth knowing their syntax and their common options properly rather than guessing each time.

## Copying Files from Source to Destination

`cp` needs two mandatory arguments along with any optional parameters. Those two arguments are the source and the destination. Once the command completes, a copy of the file exists at the destination, and the original source is untouched.

```bash
cp <source> <destination>
```

The source can be a file or a directory, and the destination can be a directory or a new file name:

```bash
cp /home/user1/file1.txt /home/user2/
```

This copies the file `file1.txt` from the `/home/user1/` directory to the `/home/user2/` directory. The original file stays where it was. If you give a file name as the destination instead of a directory, the copy takes that name:

```bash
cp /home/user1/file1.txt /home/user2/file1-backup.txt
```

Now there are two copies with different names. This is the simplest way to make a backup before editing a file — copy it, edit the original, and you can always go back.

## Copying Directories and Preserving Attributes

Copying a directory needs the `-r` flag for recursive copying. Without it, `cp` refuses to copy a directory:

```bash
cp -r /home/user1/project/ /home/user2/project-backup/
```

A few options make `cp` safer and more useful. The `-i` flag asks for confirmation before overwriting an existing file, which has saved many people from overwriting a file they needed. The `-v` flag prints what is being copied, so you can see progress on a large copy. The `-p` flag preserves the original file's permissions, ownership, and timestamps, which matters when you are copying configuration files or scripts that need to stay executable:

```bash
cp -i /home/user1/report.csv /home/user2/
cp -rp /home/user1/scripts/ /home/user2/scripts/
```

One common mistake is forgetting the trailing slash on a directory destination. `cp file.txt dir/` copies the file into the directory, while `cp file.txt dir` does the same thing when `dir` already exists — but if `dir` does not exist, `cp` creates a file called `dir` instead. When in doubt, use the trailing slash for directories.

## Moving and Renaming Files from Source to Destination

If you want to move a file instead of copying it, use the `mv` command. It cuts and pastes the file: the source disappears and the file appears at the destination. It is also the command you use to rename a file, because renaming is just moving a file to a new name in the same directory.

```bash
mv <source> <destination>
```

```bash
mv /home/user1/file1.txt /home/user2/file2.txt
```

This moves `file1.txt` out of `/home/user1/` and places it in `/home/user2/` under the new name `file2.txt`. The original is gone — the move both copies and renames the file in one step. To rename a file in place, give the old and new names in the same directory:

```bash
mv old-name.txt new-name.txt
mv /home/user1/report.csv /home/user1/report-2024.csv
```

Moving a directory works the same way, and needs no `-r` flag:

```bash
mv /home/user1/old-project/ /home/user1/archive/old-project/
```

The same `-i` flag works with `mv` and is just as valuable: `mv -i` asks before overwriting a file at the destination. That matters because `mv` deletes the source, so an accidental overwrite is harder to undo than a bad copy.

## Copy or Move: Which One to Use

The rule is simple. Use `cp` when you want two copies — a backup, a template, a file shared between two locations. Use `mv` when you want one copy in a new place — reorganizing a directory, renaming a file, or moving a finished result into an archive folder. In scripts, prefer `cp` when the source must survive the step, and `mv` when the step is meant to consume the source, such as moving a processed file out of an incoming folder so it is not processed twice.

One detail surprises many people: moving a file within the same filesystem is instant, because only the directory entry changes. Moving it to a different filesystem — another disk, or a mounted network share — actually copies the data and then deletes the original, so a large move across filesystems takes as long as a copy. If a move seems slow, a cross-filesystem copy is usually the reason.

## Copying Multiple Files with Wildcards

Both `cp` and `mv` accept several sources at once, as long as the destination is a directory. Wildcards make this fast: `cp *.csv /home/user2/data/` copies every CSV file in the current directory, and `mv 2023-*.log archive/` moves every log file from 2023 into the archive folder. The shell expands the wildcard before the command runs, so `cp` simply sees a list of files. One warning applies: `cp *.txt backup/` fails if no `.txt` files exist, because the shell passes the literal pattern to `cp` instead of a list. If a script depends on a wildcard match, check that the files exist first, or use `find` to build the list explicitly.

## Verifying and Moving Large Files

After a large copy, it is good practice to verify that the copy is complete. The simplest check is comparing file sizes with `ls -lh`, and a stronger check is comparing checksums:

```bash
md5sum /home/user1/big-file.tar.gz /home/user2/big-file.tar.gz
```

If the two checksums match, the copy is identical. For repeated or very large transfers, `rsync` is a better tool than `cp`: it copies only the differences, can resume interrupted transfers, and verifies as it goes:

```bash
rsync -av /home/user1/data/ /home/user2/data/
```

`rsync` is the right choice for syncing directories between machines over `ssh`, while `cp` and `mv` remain the right choice for quick local operations.

## Related Reading

- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…
- [What are Paths on Linux Platform?](/blog/linux-paths/) — What paths are on Linux — absolute vs.
- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [Most Useful Vi Text Editor Commands](/blog/most-useful-vi-text-editor-commands/) — The most useful Vi text editor commands — operation modes, starting Vi, saving and quitting files, Vi parameters, deleting content, and cursor…

## Key Takeaways

- `cp <source> <destination>` copies a file and leaves the original in place. Add `-r` for directories, `-p` to preserve permissions and timestamps, and `-i` to ask before overwriting.
- `mv <source> <destination>` moves a file and deletes the original. The same command renames a file when the destination is a new name in the same directory.
- Use `cp` when you need two copies and `mv` when you need one copy in a new place.
- Verify large copies with `md5sum`, and use `rsync` for repeated or cross-machine transfers.

## Resources

- GNU Coreutils Manual: cp — https://www.gnu.org/software/coreutils/manual/html_node/cp-invocation.html
- GNU Coreutils Manual: mv — https://www.gnu.org/software/coreutils/manual/html_node/mv-invocation.html
- Linux `cp` Manual Page — https://man7.org/linux/man-pages/man1/cp.1.html
- rsync Documentation — https://rsync.samba.org/documentation.html

---

*Originally published on nitendratech.com on 2020-09-30, updated 2022-05-26.*
