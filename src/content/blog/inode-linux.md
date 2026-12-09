---
title: "What is Inode in Linux?"
description: "What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to view a file's inode number with ls -il."
pubDate: 2021-09-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/inode-linux.jpg"
imageAlt: "What is Inode in Linux?"
---

An inode, or index node, is a data structure within a Linux system that stores metadata about a filesystem object. A filesystem object in Linux can be a file or a directory. The inode does not store the file's name or its contents — it stores everything else the system needs to know about the object, and it points to the disk blocks where the contents live. An inode is assigned when the file or directory is created, and each inode number is unique within its filesystem. The directory entry is what maps a human-readable name to an inode number: a filename is really just a label in a directory that points at an inode.

## What an Inode Contains

An inode contains the following information:

- Access mode (read/write/execute permissions)
- Owner (UID, the User Identifier, and GID, the Group Identifier)
- File type (regular file, directory, symbolic link, and so on)
- File size
- Group
- Number of links
- Timestamps (creation, modification, and access times)
- ACL (Access Control List)
- Block list — pointers to the disk blocks holding the file's data

Notice what is missing: the filename. Because the name lives in the directory, not the inode, a single inode can have more than one name — that is exactly what a hard link is.

## Viewing Inode Numbers

To see the inode number of the files under a directory, use the `ls -il` command. The `-i` flag prints the inode number in the first column, and `-l` gives the long listing format.

```
root@5c8d55b982b8:/usr/tutorials# ls -il
total 3404
6294749 -rw-r--r-- 1 root root  576000 Sep  3 19:49 cars_data.csv
6294778 drwxr-xr-x 2 root root    4096 Sep  3 19:49 file1
6294790 drwxr-xr-x 2 root root    4096 Sep  3 19:49 file2
6294796 drwxr-xr-x 2 root root    4096 Sep  3 19:50 file3
6294821 -rw-r--r-- 1 root root 2893177 Sep  3 19:50 movies_data.csv
```

Here, `6294749` is the inode number of `cars_data.csv`, and the directories `file1`, `file2`, and `file3` have inode numbers of their own, because directories are inodes too.

## Directories Are Inodes Too

A directory is simply a special kind of file whose contents are a table of names and inode numbers. That is why a directory has a size, permissions, and an owner, just like a regular file.

## Hard Links vs. Soft Links

There are two kinds of links in Linux, and the difference comes down to inodes. A hard link is an additional directory entry that points to the same inode, so the two names are equal: neither is the "original", and deleting one name does not delete the data, because the inode survives as long as at least one link points to it. The link count in the inode records how many names point to it, and the file's data is only freed when the count drops to zero. You create a hard link with `ln source target`. Hard links cannot point to directories (in most cases) and cannot cross filesystems, because inode numbers are only meaningful within one filesystem.

A soft link, or symbolic link, is a separate inode whose contents are the path of another file. It is a shortcut: the system follows the path stored in the link to reach the target. You create one with `ln -s source target`. Soft links can point to directories and can cross filesystems, but they break if the target is moved or deleted, leaving a dangling link that points at nothing.

## Running Out of Inodes: Inode Exhaustion

A filesystem has a fixed number of inodes, set when the filesystem is created. You can run out of inodes even when plenty of disk space remains, and the symptom is confusing: writes fail with "No space left on device" even though `df -h` shows free space. The cause is usually a huge number of small files — cache directories, mail queues, or session files — each consuming one inode. Check usage with `df -i`, which shows total, used, and free inodes per filesystem; if one is at 100%, find the directories holding the most files and clean them up.

## Finding Files by Inode

Sometimes you need to work with a file by its inode number rather than its name — most often when the filename contains characters that are hard to type. The `find` command can search by inode number:

```bash
# Find the file with inode number 6294749
find /usr/tutorials -inum 6294749

# Delete the file with that inode number
find /usr/tutorials -inum 6294749 -delete
```

The `-inum` test matches the inode number, and combining it with `-delete` or `-exec rm {} \;` lets you remove a file you cannot easily name.

## What Happens When You Delete an Open File?

Deleting a file in Linux removes its directory entry and decrements the inode's link count. If the count reaches zero and no process has the file open, the inode and its data blocks are freed. If a process still has the file open, the data stays on disk until that process closes it. The file is invisible — no name points to it anymore — yet it still consumes disk space.

This is why a log file that a daemon is writing to can keep growing invisibly after you delete it, and why disk space sometimes does not come back after a `rm`. The fix is to restart or signal the process holding the file open, or to truncate the file instead of deleting it, for example with `> /var/log/app.log`.

## Common Mistakes to Avoid

A frequent mistake is assuming that deleting a file always frees disk space — as shown above, an open file keeps its blocks allocated. Another is confusing hard links with copies: editing a hard-linked file changes every name that points to the same inode. A third is running `df -h`, seeing free space, and concluding the disk is fine, when the real problem is inode exhaustion, which only `df -i` reveals.

## Related Reading

- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [Important Linux Interview Questions](/blog/linux-interview-questions/) — Linux interview questions and answers on the basics and internal workings of Linux — the kernel, system libraries and utilities, shell types,…
- [List Files and Directories on Linux](/blog/list-files-directories-linux/) — How to list files and directories on Linux with the ls command — long listings with permissions, date, and time, listing only directories,…
- [How to Manage Directories in Linux Platform?](/blog/manage-directories-linux-platform/) — How to manage directories on the Linux platform — the home directory, creating single, multiple, and nested directories with mkdir, and moving,…
- [What are Paths on Linux Platform?](/blog/linux-paths/) — What paths are on Linux — absolute vs.

## Key Takeaways

- An inode stores a file's metadata — permissions, owner, size, timestamps, and data block pointers — but not its name, which lives in the directory.
- Every file and directory has an inode number, unique within its filesystem; view it with `ls -il` or `stat`.
- Directories are inodes whose data maps filenames to inode numbers.
- A hard link is a second name for the same inode; a soft link is a separate inode holding a path.
- Filesystems have a fixed number of inodes — check with `df -i` when writes fail despite free space.
- Deleting an open file removes its name but not its data until the last process closes it.
- Use `find -inum` to locate or delete a file by inode number when its name is unusable.

## Resources

- [Linux man page: inode(7)](https://man7.org/linux/man-pages/man7/inode.7.html) — The official description of inodes and filesystem metadata.
- [Linux man page: ls(1)](https://man7.org/linux/man-pages/man1/ls.1.html) — Options including `-i` for inode numbers.
- [Linux man page: stat(1)](https://man7.org/linux/man-pages/man1/stat.1.html) — Displaying file and inode status.
- [Linux man page: ln(1)](https://man7.org/linux/man-pages/man1/ln.1.html) — Creating hard and symbolic links.
- [Linux man page: df(1)](https://man7.org/linux/man-pages/man1/df.1.html) — Reporting disk and inode usage, including `-i`.
- [The Linux Documentation Project: Filesystem Hierarchy](https://tldp.org/LDP/Linux-Filesystem-Hierarchy/html/) — How directories and files are organized on Linux.

---

*Originally published on nitendratech.com on 2021-09-10, updated 2021-12-21.*
