---
title: "What are Paths on Linux Platform?"
description: "What paths are on Linux — absolute vs. relative paths, finding the present working directory with pwd, and basic file and directory commands like mkdir and rm."
pubDate: 2017-04-09
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/linux-paths.jpg"
imageAlt: "What are Paths on Linux Platform?"
---

Linux is a family of free and open-source software operating systems built around the Linux kernel. This blog post covers the concept of paths in a Linux environment, something you will use every day while writing a [Bash script](/blog/bash-script/), navigating the terminal, or managing files on a server. Once you understand paths, most Linux commands start to make sense, because almost every command takes a path as its argument.

## Path on Linux

A path is the unique location of a file or directory on Linux: it tells the system exactly where something lives in the filesystem tree, starting from the root directory (`/`) and going down through folders to the target.

Linux has two main types of paths: the absolute path and the relative path.

- **Absolute path:** It is the full path of a file or a directory from the root directory (`/`). For example, `/home/nitendragautam/documents/report.txt` is an absolute path. It works no matter which directory you are currently in, because it always starts at the root.
- **Relative path:** It is the path relative to the present working directory. For example, from `/home/nitendragautam`, `documents/report.txt` points to the same file. Relative paths are shorter, but they only make sense when you know where you currently are.

As a rule of thumb, use absolute paths in scripts and configuration files, where the working directory is not guaranteed, and relative paths interactively, when you are in a known directory and want to type less.

### Present Working Directory (PWD) on Linux

Use the command below to find the present working directory.

```bash
~$ pwd
/home/nitendragautam
```

Every shell session has a current working directory, usually your home directory. Every relative path you type is resolved from it, so run `pwd` before a risky command — if a command behaves unexpectedly, first check where you actually are.

### The Special Directories `.` and `..`

Two special names appear in every directory on Linux:

- `.` means the current directory: `./run.sh` executes a script here, and `cp file.txt ./backup/` copies a file into this directory's `backup` folder.
- `..` means the parent directory, one level up. From `/home/nitendragautam/documents`, `cd ..` takes you to `/home/nitendragautam` and `cd ../..` goes up two levels.

For example, `../shared/data.csv` means "go up one directory, then into `shared`, then open `data.csv`." You will see `..` constantly in build scripts and deployment scripts that reach a sibling directory.

### Navigating with `cd`

The `cd` (change directory) command moves you around the filesystem. A few forms cover almost everything you will need:

```bash
cd /var/log            # absolute path
cd documents           # relative path, from the current directory
cd ..                  # up one level
cd ~                   # back to your home directory
cd -                   # back to the previous directory
cd                     # with no argument, also goes home
```

The `cd -` form is useful when you switch between two directories, for example a source folder and a log folder while debugging — the shell remembers the previous one for you.

### The `PATH` Variable

When you type a command like `ls`, the shell does not search the whole filesystem. It searches the directories listed in the `PATH` environment variable, in order, and runs the first match. You can see yours with:

```bash
echo $PATH
```

A typical value looks like `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`, with directories separated by colons. This is why you can run `ls` from anywhere, but a script in your home directory needs `./script.sh` — the current directory is not in `PATH` by default, for security reasons. If it were, a malicious file named `ls` in a directory you happened to `cd` into could run instead of the real `ls`.

You can add your own directory with `export PATH="$HOME/bin:$PATH"`, and make it permanent by adding that line to `~/.bashrc`. Be deliberate about the order, because the first match wins.

## Files and Directory Manipulations

Paths are the arguments to these everyday file commands.

### Listing and Viewing with Paths

```bash
ls /var/log              # list a directory by absolute path
ls -la ~/documents       # list your documents folder, including hidden files
cat /etc/hostname        # print a file by absolute path
cat ../notes/todo.txt    # print a file using a relative path
```

### Copying and Moving with Paths

```bash
cp report.txt report-backup.txt        # copy within the same directory
cp ~/documents/report.txt /tmp/        # copy to another directory
mv old-name.txt new-name.txt           # rename a file
mv /tmp/report.txt ~/documents/        # move a file into your documents folder
```

Note that `mv` serves two purposes: it renames a file when the destination is a new name, and moves it when the destination is a different directory.

### Create a Directory on Linux

The syntax is `mkdir <Directory Name>`.

```bash
mkdir my-project
mkdir /tmp/my-project
```

### Create a Directory Recursively

The syntax is `mkdir -p <Directory1/Directory2/Directory3>`.

The `-p` flag creates parent directories as needed: it creates every missing parent directory along the way, and it does not produce an error if the directory already exists.

```bash
mkdir -p /home/hduser/dir1/dir2/dir3
```

The command above creates all three directories in one step, even if none existed. Without `-p`, `mkdir` would fail because the parent directory does not exist yet. The `-p` flag also makes setup idempotent — you can run the same script twice without an error.

### Trailing Slashes: A Small Detail That Matters

A trailing slash is usually harmless, but it changes the meaning with some tools. With `rsync`, `rsync -a mydir/ backup/` copies the *contents* of `mydir` into `backup`, while `rsync -a mydir backup/` copies `mydir` itself, creating `backup/mydir`. This is a common source of duplicated folders in backup scripts, so always check whether your tool treats a trailing slash specially.

### Deleting a File in the Current Path

```bash
rm file1.txt
```

```bash
:~$ rm file1.txt
```

### Forcefully Removing Everything (Files and Directories) in the Path

```bash
rm -rf /home/hduser/dir1/dir2
```

```bash
:~$ rm -rf /home/hduser/dir1/dir2
```

## Common Mistakes with Paths

**Spaces in paths.** A path with a space must be quoted, or the shell splits it into two arguments: `rm my file.txt` tries to delete two files, `my` and `file.txt`. Write `rm "my file.txt"` or escape the space: `rm my\ file.txt`. The same rule applies to variables — always quote them: `rm "$file"`, not `rm $file`.

**`rm -rf` with a wrong path.** The `-r` flag recurses into directories and `-f` suppresses confirmation, so `rm -rf` deletes without asking. A typo, or an empty variable that expands to nothing, can delete far more than intended — the classic disaster is `rm -rf $dir/` with `$dir` unset, which the shell reads as `rm -rf /`. Before running it, run `ls` on the same path first, or use `rm -ri` to confirm each deletion.

**Relative paths in scripts.** A script that uses `cd data` or `cp config.yml /tmp` depends on the directory it is run from. If a cron job runs it from elsewhere, it breaks or operates on the wrong files. In scripts, prefer absolute paths, or resolve the script's own directory at the top.

**Forgetting where you are.** Before running a command that modifies files, run `pwd` — it takes a second and prevents deleting files in the wrong directory.

## Related Reading

- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…
- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [What is Inode in Linux?](/blog/inode-linux/) — What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to…

## Key Takeaways

- A path is the unique location of a file or directory. Absolute paths start at the root (`/`) and work from anywhere; relative paths are resolved from your present working directory.
- Use `pwd` to see where you are, `cd` to move, and `.` and `..` for the current and parent directories.
- The `PATH` variable tells the shell where to look for commands; the current directory is not in it by default, which is why local scripts need `./`.
- `mkdir -p` creates nested directories in one step and is safe to run twice. `cp` and `mv` take paths as arguments, and `mv` both renames and moves.
- Watch out for trailing slashes with tools like `rsync`, quote paths with spaces, and double-check the path before `rm -rf`.

## Resources

- [The Linux Documentation Project — Filesystem Hierarchy](https://tldp.org/LDP/Linux-Filesystem-Hierarchy/html/)
- [GNU Coreutils Manual — `cp`, `mv`, `rm`, and `mkdir`](https://www.gnu.org/software/coreutils/manual/html_node/index.html)
- [Bash Guide for Beginners (Cyberciti)](https://bash.cyberciti.biz/guide/Main_Page)

---

*Originally published on nitendratech.com on 2017-04-09, updated 2022-06-06.*
