---
title: "How can anyone Navigate on Linux using CD Command?"
description: "How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol, reaching the root directory, and moving one or two levels back."
pubDate: 2018-01-14
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/navigating-linux.jpg"
imageAlt: "How can anyone Navigate on Linux using CD Command?"
---

The `cd` command, also known as `chdir` (change directory), is a command-line shell command. It is used to navigate the Linux and Unix filesystem, and it is one of the first commands anyone learns on the terminal. If you work with [Shell Script](/blog/bash-script/), you will use `cd` constantly: scripts change into a project directory, move into a data folder, and return to where they started. The command itself is simple, but the ways of addressing a directory — absolute paths, relative paths, shortcuts, and the directory stack — are worth learning properly, because they save a considerable amount of typing over a working day.

## How the Linux Filesystem Is Organized

Before the examples make sense, it helps to picture the layout. Linux has a single directory tree that starts at the root directory, `/`. Everything else hangs below it: user home directories live under `/home`, system configuration under `/etc`, logs under `/var/log`, and temporary files under `/tmp`. Your own files usually live under your home directory, for example `/home/nitendratech`. There are no drive letters like on Windows — a second disk is simply mounted at some directory in the same tree.

Your shell always has a current working directory, and the prompt usually shows it. Every relative path you type is resolved from there. The command `pwd` (print working directory) shows where you currently are, and it is the natural partner of `cd`: use `pwd` to check your position before and after a move.

```bash
~$ pwd
/home/nitendratech
```

## Change from the Present Working Directory to Another Directory

The basic form of the command takes a directory name and moves into it:

```bash
cd <Directory Name>
```

If the directory is a child of your current directory, the plain name is enough:

```bash
~$ cd tutorials
~/tutorials$ pwd
/home/nitendratech/tutorials
```

If the directory is somewhere else entirely, give the full path from the root. This is called an absolute path, and it works the same no matter where you currently are:

```bash
~$ cd /home/nitendratech
```

Absolute paths are the safe choice inside scripts, because a script may be started from any directory. Relative paths are the fast choice when you are typing by hand.

## Navigate to a Certain Directory

Any path you can write, `cd` can follow. The examples below move to a specific directory by its full path:

```bash
~$ cd <directory_path>
~$ cd /home/nitendratech
```

A common mistake is typing a path that does not exist, or forgetting that [Linux paths](/blog/linux-paths/) are case sensitive: `cd Tutorials` and `cd tutorials` are two different directories. If `cd` prints "No such file or directory", check the spelling with `ls` first. Tab completion helps here — type the first few letters of a directory name and press Tab, and the shell completes it for you. Pressing Tab twice lists the possible matches.

## Navigate to the Home Directory Using the Tilde (~) Symbol

The tilde is a shortcut for your home directory. `cd ~` always takes you home, from anywhere:

```bash
cd ~
```

```bash
~$ cd ~
~$ pwd
/home/nitendratech
```

Typing `cd` with no argument at all does exactly the same thing. The tilde also works inside other paths: `cd ~/tutorials/hive` goes to the `hive` directory under your home, and `cd ~otheruser` goes to another user's home directory, provided you have permission to enter it.

## Navigate to the Root Directory

`cd /` moves to the root of the filesystem:

```bash
cd /
```

```bash
:~$ cd /
:/$ pwd
/
:/$
```

You rarely need to work at the root directly, but the shortcut is useful when a relative path has gone wrong and you need a known starting point. From the root, every absolute path in the system is within reach.

## Move to the Previous Directory

The special name `..` means the parent directory — one level up from where you are. Use it to step back without typing the full path:

```bash
:~/tutorials$ pwd
/home/nitendratech/tutorials
:~/tutorials$ cd ..
:~$ pwd
/home/nitendratech
```

You can chain it to move two levels back in a single command:

```bash
:~/tutorials/hive$ pwd
/home/nitendratech/tutorials/hive
:~/tutorials/hive$ cd ../..
:~$ pwd
/home/nitendratech
```

Here `cd ../..` goes up from `hive` to `tutorials`, then up again to the home directory. You can mix `..` with directory names as well: `cd ../spark` moves up one level and then down into a sibling directory called `spark`, which provides a convenient way to move between two folders that sit side by side.

## Jump Back to Where You Just Were

One more shortcut is worth memorizing: `cd -` returns you to the previous directory, swapping back and forth between two locations. This is useful when you are editing a script in one directory and testing data in another:

```bash
~/tutorials$ cd /var/log
/var/log$ cd -
~/tutorials
```

Each `cd -` toggles between the two most recent directories. The shell keeps the previous directory in the `OLDPWD` variable, and `cd -` simply reads it.

## The Directory Stack: pushd and popd

When you need to juggle more than two directories, the directory stack helps. `pushd` moves to a directory and remembers where you came from; `popd` returns you there. `dirs` shows the stack:

```bash
~/tutorials$ pushd /home/nitendratech/data
/home/nitendratech/data ~/tutorials
~/data$ dirs
/home/nitendratech/data ~/tutorials
~/data$ popd
~/tutorials
```

This is the same idea as `cd -`, but with a stack instead of a single saved location, so you can visit several directories and unwind them in reverse order.

## Common Mistakes

A few errors occur repeatedly. First, spaces in directory names: `cd my documents` fails because the shell sees two arguments. Quote the name — `cd "my documents"` — or escape the space with a backslash. Second, forgetting a leading slash turns an absolute path into a relative one: `cd home/nitendratech` from the root works, but from anywhere else it looks for a `home` directory below your current position. Third, `cd` into a file instead of a directory gives a "Not a directory" error; check with `ls -la` that the name you typed is actually a directory. Finally, remember that `cd` only changes the directory of the current shell. If you run `cd` inside a script, the change disappears when the script ends, because the script runs in its own shell.

## Related Reading

- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…
- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…
- [File Movement in Linux](/blog/file-movement-linux/) — How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples.

## Key Takeaways

- `cd` changes the current working directory; `pwd` shows where you are. Use them together.
- Absolute paths such as `/home/nitendratech` work from anywhere, while relative paths such as `tutorials` depend on your current directory.
- `cd` alone or `cd ~` takes you home, `cd /` takes you to the root, and `..` moves one level up.
- `cd -` toggles between your two most recent directories, and `pushd` and `popd` manage a stack of directories.
- Use Tab completion to avoid typos, and quote directory names that contain spaces.

## Resources

- GNU Bash Manual: Bourne Shell Builtins (cd) — https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html
- Linux `cd` Manual Page — https://man7.org/linux/man-pages/man1/cd.1p.html
- The Linux Command Line by William Shotts — https://linuxcommand.org/tlcl.php

---

*Originally published on nitendratech.com on 2018-01-14, updated 2024-02-18.*
