---
title: "How to Manage Directories in Linux Platform?"
description: "How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving, deleting, and renaming directories with mv, rmdir, and rm."
pubDate: 2022-04-07
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/manage-directories-linux-platform.jpg"
imageAlt: "How to Manage Directories in Linux Platform?"
---

A directory in Linux is a location where files and other directories are stored. Linux organizes everything in a single hierarchical directory tree with one root, denoted by a slash, and every file and directory sits somewhere beneath it. There are no drive letters as in Windows; a second disk or a network share is mounted into the tree at some directory and then accessed through that path like any other part of the system.

Anyone who works with Linux needs the commands that create, move, rename, and delete directories, whether interactively in a shell, in scripts, or indirectly from programs. This post covers those commands, the path concepts behind them, and the safety habits that prevent common accidents.

## Paths: Absolute, Relative, and Special Names

A path describes where a directory sits in the tree. An absolute path starts from the root, such as `/home/nitendratech/projects`. A relative path starts from the current working directory, so `projects` and `./projects` both mean a directory named projects inside the current location. Two special names appear in every directory: `.` refers to the directory itself, and `..` refers to its parent. The command `pwd` prints the current working directory, `cd` changes it, and `ls` lists what a directory contains.

```bash
$ pwd
/home/nitendratech
$ cd projects
$ pwd
/home/nitendratech/projects
$ cd ..
$ cd -        # return to the previous directory
```

The `cd -` form returns to the previous working directory, which is convenient when alternating between two locations. Directory names containing spaces or special characters must be quoted, as in `cd "my projects"`, or escaped with a backslash. In scripts, quoting every variable that holds a path, such as `cd "$dir"`, prevents a path containing spaces from being split into several arguments.

## Home Directory

The home directory is the default workspace allocated to a user. It is where a login session starts, and most users organize their work there. On a typical Linux system it follows the format `/home/<user_name>`. For a user named `nitendratech`, the home directory is `/home/nitendratech`. The root user's home directory is the usual exception, located at `/root`.

Instead of typing the full path, the tilde character `~` expands to the current user's home directory, and `~/projects` means the projects directory inside it. Running `cd` with no argument, or `cd ~`, returns home from anywhere in the tree. The environment variable `$HOME` holds the same path and is the form scripts should use, because tilde expansion does not happen inside quotes or in every context where a path is expected.

## Creating Directories with mkdir

The `mkdir` command creates directories. On success it produces no output, which is the normal Unix convention: silence means the command worked.

```bash
$ mkdir dir1
$ ls -l
drwxr-xr-x 2 nitendratech nitendratech 4096 Apr 13 23:35 dir1
```

Several directories can be created in one invocation by listing them as separate arguments.

```bash
$ mkdir dir1 dir2 dir3
```

Nested directories need the `-p` option, which creates parent directories as required and does not fail if the target already exists. That second property makes `mkdir -p` the right form in scripts, because the script can run repeatedly without erroring on directories it created earlier.

```bash
$ mkdir -p ./tmp/dir1/dir2/dir3
$ cd tmp/dir1/dir2/dir3
$ pwd
/home/nitendratech/tmp/dir1/dir2/dir3
```

Without `-p`, creating `tmp/dir1` fails when `tmp` does not exist, because `mkdir` creates only the final component by default. The `-m` option sets permissions at creation time, for example `mkdir -m 700 private` creates a directory accessible only to its owner. Otherwise the permissions come from the default modified by the user's umask. The `-v` option prints each directory as it is created, which is useful in scripts whose logs need to show what was done.

## Moving and Renaming Directories with mv

The `mv` command moves a directory from a source to a destination, and renaming is the same operation where the destination is a new name in the same parent directory.

```bash
$ mv old_dir new_dir
$ ls
new_dir
```

Two behaviors deserve attention. First, if the destination is an existing directory, the source is moved inside it rather than replacing it, so `mv dir1 /tmp` produces `/tmp/dir1`. A trailing slash or a quick `ls` of the destination beforehand prevents surprises. Second, moving within the same [file system](/blog/linux-file-system/) is a rename of the directory entry, which is fast and atomic regardless of how much data the directory contains. Moving across file systems requires copying every file and then deleting the original, which is slower and can leave a partial copy if interrupted. The `-i` option prompts before overwriting, and `-n` refuses to overwrite at all; both are worth using interactively when the destination may already exist.

## Copying Directories with cp

Copying a directory requires the recursive option, because a directory contains other entries that must be copied with it.

```bash
$ cp -r project project_backup
$ cp -a project project_archive
```

The `-r` option copies recursively. The `-a` option is the archive form: it copies recursively while preserving permissions, timestamps, ownership where permitted, and symbolic links as links rather than following them. For backups and for staging data before a risky operation, `cp -a` is the safer default. As with `mv`, an existing destination directory receives the copy inside it, so checking the destination first avoids nested duplicates such as `project_backup/project`.

## Deleting Directories with rmdir and rm

The `rmdir` command removes directories only when they are empty. That restriction is a safety feature: it refuses to delete a directory that still contains files, which catches mistakes before data is lost. Its `-p` option removes a chain of empty parent directories as well.

```bash
$ rmdir empty_dir
$ rmdir -p tmp/dir1/dir2/dir3
```

Deleting a directory that is not empty requires `rm` with the recursive option, which removes the directory and everything beneath it.

```bash
$ rm -r example
$ rm -rf build_output
```

The `-f` option forces removal without prompting and ignores nonexistent paths. Combined as `rm -rf`, this is the most destructive common command on a Linux system. It does not ask for confirmation, it does not use a trash folder, and recovery is generally not possible. Three habits prevent accidents. Run `ls` on the target first to confirm what will be deleted. Avoid variables that could be empty, because `rm -rf "$dir/"` with an empty variable becomes an attempt to delete from the root of the tree; modern GNU `rm` refuses to operate on `/` by default, but a wrong relative path has no such protection. Prefer `rm -r` without `-f` interactively, and reserve `-f` for scripts where the path is constructed and verified.

Permissions also govern deletion. Removing a directory requires write and execute permission on its parent directory, because deletion modifies the parent. A user can therefore delete a file they do not own inside a directory they control, and cannot delete their own file from a directory they cannot write to. When a delete fails with a permission error, the parent directory's permissions are the first place to look, which `ls -ld` displays for a directory itself rather than its contents.

## Symbolic Links to Directories

A symbolic link points to another path and commonly gives a stable name to a directory whose real location changes, such as a `current` link to the latest release.

```bash
$ ln -s /opt/app/releases/v2 current
$ cd current
```

Commands generally follow symbolic links to directories, with one important exception to know: `rm -r` on a link removes the link itself, not the target's contents, while adding a trailing slash, as in `rm -r current/`, targets the contents of the directory the link points to. Checking with `ls -l` whether a path is a link before deleting through it is a worthwhile reflex.

| Task | Command | Notes |
| --- | --- | --- |
| Create one directory | `mkdir dir1` | Silent on success |
| Create nested directories | `mkdir -p a/b/c` | Safe to re-run in scripts |
| Rename or move | `mv old_dir new_dir` | Existing destination receives it inside |
| Copy with contents | `cp -a src dst` | Preserves attributes and links |
| Remove empty directory | `rmdir dir1` | Refuses if not empty |
| Remove with contents | `rm -r dir1` | Add `-f` only when the path is verified |
| Inspect a directory itself | `ls -ld dir1` | Shows permissions of the directory |

## Related Reading

- [What are Paths on Linux Platform?](/blog/linux-paths/) — What paths are on Linux — absolute vs.
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [File Movement in Linux](/blog/file-movement-linux/) — How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples.
- [Important Linux Interview Questions](/blog/linux-interview-questions/) — Linux interview questions and answers on the basics and internal workings of Linux — the kernel, system libraries and utilities, shell types,…

## Key Takeaways

- Linux uses one directory tree rooted at `/`; absolute paths start there, relative paths start from the current directory, and `~` or `$HOME` refers to the user's home.
- `mkdir -p` creates nested directories and is safe to re-run, which makes it the standard form in scripts.
- `mv` renames instantly within a file system but copies across file systems, and an existing destination directory receives the source inside it.
- `rmdir` deletes only empty directories, while `rm -rf` deletes recursively without confirmation, so verifying the target path first is essential.

## Resources

- mkdir manual page — https://man7.org/linux/man-pages/man1/mkdir.1.html
- mv manual page — https://man7.org/linux/man-pages/man1/mv.1.html
- rm manual page — https://man7.org/linux/man-pages/man1/rm.1.html
- GNU Coreutils manual — https://www.gnu.org/software/coreutils/manual/coreutils.html
