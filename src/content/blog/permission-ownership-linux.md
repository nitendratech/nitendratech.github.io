---
title: "Permission and Ownership on Linux"
description: "How Linux file and directory permissions and ownership work — the User, Group, and Other classes, chmod modes, making scripts executable, changing ownership with chown, and commonly used permission values."
pubDate: 2018-04-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/permission-ownership-linux.jpg"
imageAlt: "Permission and Ownership on Linux"
---

Once you start working on Linux and writing a [Shell script](/blog/bash-script/), you will notice that every file and directory carries a standard set of access permissions. Those permissions control who can read, modify, or execute each resource, and they provide a fundamental layer of security on a shared system. On a data platform, where engineers, schedulers, and service accounts share landing directories and scripts, correct permissions are the difference between a pipeline that runs unattended and one that fails because a job could not read its own input.

## Ownership: One User, One Group, Three Classes

Every file and directory has exactly one owning user and one owning group, with permissions defined for three classes relative to that ownership. The kernel checks the classes in order — owner first, then group members, then everyone else — and only one class applies to any given access attempt.

- **User:** The single account that owns the resource, usually its creator.
- **Group:** Every member of the owning group. Groups are the practical way to share access: an administrator adds team members to a common group, and shared directories grant that group read and write permission.
- **Other:** Everyone else on the system. Other can hold any combination of permissions, not only read, although granting write access to other is rarely wise on a shared machine.

Inspect your identity and group memberships with `id`, and ownership and permissions with a long listing.

```bash
id
ls -l pipeline.sh
# -rwxr-x--- 1 maria_dev dataeng 2048 Oct 18 03:50 pipeline.sh
```

The first character marks the file type, the next nine hold the three permission classes, and the two names are the owning user and group.

## Permission Modes: Read, Write, and Execute

Permissions are also called modes, which is why the command that changes them is `chmod`, short for change mode. Each class receives three independent permissions, always shown in the same order.

- **Read (`r`):** On a file, read permission allows viewing the contents. On a directory, it allows listing the names inside the directory.
- **Write (`w`):** On a file, write permission allows modifying or truncating the contents. On a directory, it allows creating, renaming, and deleting entries inside the directory, even entries owned by someone else, unless the sticky bit restricts deletion.
- **Execute (`x`):** On a file, execute permission allows running it as a program or script. On a directory, it allows traversing the directory to reach files inside it, which is often called search permission.

Directory semantics cause the most confusion. Read without execute lets you list file names but not open the files; execute without read lets you open a file whose exact name you already know, but not list the directory. When debugging an access failure, check every directory on the path, because one missing execute permission anywhere blocks access.

## Changing Permissions with chmod

The `chmod` command accepts two notations. Symbolic notation names the class and the change, which reads well in scripts and documentation. Octal notation encodes all three classes as digits, which is compact and unambiguous when you want to set an exact final state.

```bash
chmod u+x pipeline.sh      # add execute for the owner
chmod g-w report.csv       # remove write from the group
chmod o-rwx secrets.env    # remove all access for other
chmod a+r README.md        # add read for all classes
chmod 754 pipeline.sh      # set an exact mode in one step
chmod 755 /data/landing    # typical shared directory mode
```

In symbolic notation, `u` means user, `g` means group, `o` means other, and `a` means all three classes. The `+` operator adds a permission, `-` removes one, and `=` sets a class to exactly the permissions listed. Note that `a` stands for all; the plus sign is what adds the permission.

In octal notation, each digit is the sum of read (4), write (2), and execute (1) for one class, in user, group, other order. The mode 754 therefore grants the owner read, write, and execute (4+2+1), the group read and execute (4+1), and other read only (4). Symbolic changes adjust the current state and preserve everything else, while octal changes replace the mode completely. For configuration management and deployment scripts, octal notation is usually safer because the result does not depend on whatever mode the file happened to have before.

## Making Scripts Executable

A Bash, Perl, or Python script needs execute permission before you can run it directly by name, and a freshly created script typically starts without it.

```bash
$ ls -l
-rw-rw-r-- 1 maria_dev maria_dev 113 Oct 18 03:50 helloworld.pl
-rw-rw-r-- 1 maria_dev maria_dev  32 Oct 18 03:55 helloWorld.sh
$ chmod u+x helloWorld.sh
$ ls -l helloWorld.sh
-rwxr--r-- 1 maria_dev maria_dev  32 Oct 18 03:55 helloWorld.sh
$ ./helloWorld.sh
```

Two details matter here. First, the script also needs a valid interpreter line, such as `#!/bin/bash`, as its first line, or the shell will not know how to run it. Second, you should grant execute permission only to the classes that need it. The older habit of running `chmod a+x` makes a script executable by everyone on the system, which is unnecessary for a job that only one service account runs. Prefer `chmod u+x` for personal scripts and `chmod 750` for shared production scripts, so the owning group can run the script while other users cannot.

## Changing Ownership with chown and chgrp

The `chown` command changes the owning user, and optionally the owning group, of a file or directory. The `chgrp` command changes only the group. Changing the owning user requires administrative privilege, so in practice you run `chown` with `sudo` or as root. A regular user who owns a file can usually change its group to another group they belong to, but cannot give the file away to another user.

```bash
sudo chown root test1                 # change owner only
sudo chown maria_dev:dataeng job.sh   # change owner and group
chgrp dataeng shared_report.csv       # change group only
sudo chown -R etl_svc:dataeng /data/landing
```

The recursive flag deserves respect. Running `chown -R` or `chmod -R` against the wrong path, especially a system directory or a shared mount, can break services for every user on the machine and can take significant time to undo. Confirm the target path first, and prefer applying recursive changes only to directories your team owns. After a transfer, verify the result with `ls -l` rather than assuming the command did what you intended.

## Commonly Used Permissions

These permission values appear most often, from restrictive to open.

| Symbol | Octal | Typical use |
| --- | --- | --- |
| `-rwx------` | 700 | Private scripts and directories only the owner can access |
| `-rw-------` | 600 | Credential files, private keys, and configuration with secrets |
| `-rw-r--r--` | 644 | Regular files everyone may read but only the owner edits |
| `-rw-rw----` | 660 | Team files the group may modify and other users cannot read |
| `-rw-rw-r--` | 664 | Team files the group may modify and everyone may read |
| `drwxr-xr-x` | 755 | Directories and programs everyone may use, only the owner edits |
| `drwxrwxr-x` | 775 | Shared team directories where the group may create files |

Directories normally carry execute wherever they carry read, since listing a directory is useless if nobody can traverse it. Files should carry execute only when they are programs or scripts; granting it to data files adds risk without function.

## Special Permission Bits

Three special permission bits extend the basic model. The setuid and setgid bits on an executable make it run with the privileges of its owner or group, and setgid on a directory makes new files inside inherit the directory's group, which is genuinely useful for shared team folders. The sticky bit on a directory, shown as `t`, prevents users from deleting files they do not own, which is why world-writable directories such as `/tmp` use it. These bits appear as a fourth octal digit, so mode 2775 means a setgid directory with 775 permissions.

## Practical Guidance for Data Engineers

Apply least privilege. Give each pipeline its own service account, grant write access only to the directories it produces, and grant consumers read access through group membership rather than through other. Never solve an access failure with mode 777, which lets every account modify scripts a privileged scheduler later executes. When a job fails on permissions, check the path from the top directory down for the account that actually runs the job, not your interactive login.

## Related Reading

- [Linux Tutorials](/blog/linux-tutorials/) — An index of Linux tutorials — Linux basics, files and directories, managing processes, permissions, and shell scripting — with links to each guide.
- [What is Linux File System?](/blog/linux-file-system/) — The Linux file system explained — regular files, special files, and directories, inodes and permissions, the hierarchical directory structure…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [What is Inode in Linux?](/blog/inode-linux/) — What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to…
- [What is Data Steward?](/blog/data-steward/) — What a data steward is and the metadata they manage — data models, definitions, business rules, lineage, and ownership — plus the three types of…

## Key Takeaways

- One owning user, one owning group, and three permission classes govern every file and directory.
- Read, write, and execute behave differently on directories, and traversal needs execute on every directory in the path.
- Symbolic `chmod` adjusts the current mode; octal notation sets an exact final mode for deployment scripts.
- Changing the owner with `chown` requires administrative privilege; owners can usually change only the group.
- Group-based sharing and setgid directories solve most team access needs without mode 777.

## Resources

- GNU Coreutils Manual: File Permissions — https://www.gnu.org/software/coreutils/manual/html_node/File-permissions.html
- chmod(1) Linux Manual Page — https://man7.org/linux/man-pages/man1/chmod.1.html
- chown(1) Linux Manual Page — https://man7.org/linux/man-pages/man1/chown.1.html
- Linux Documentation Project: File Permissions — https://tldp.org/LDP/intro-linux/html/sect_03_04.html
