---
title: "Most Useful Vi Text Editor Commands"
description: "The most useful Vi text editor commands — operation modes, starting Vi, saving and quitting files, Vi parameters, deleting content, and cursor movement keys."
pubDate: 2019-02-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/most-useful-vi-text-editor-commands.jpg"
imageAlt: "Most Useful Vi Text Editor Commands"
---

The Vi editor, short for Visual Editor, ships with the majority of Linux and Unix distributions. A data engineer who can edit a configuration file or a [bash script](/blog/bash-script/) in Vi can work on any server, including minimal container images and recovery environments where no graphical editor exists. Vi commands are case-sensitive, and the editor rewards a small set of commands learned well.

This post covers the commands that handle daily editing work. It explains modes, file handling, display parameters, deletion, cursor movement, copying and pasting, search and replace, and undo. Vim, the improved editor found on most modern systems, accepts these commands and adds features such as syntax highlighting and multiple undo levels.

## Operation Modes

Vi separates typing text from issuing commands. This modal design explains both the speed of experienced users and the confusion of beginners, because the same key inserts a character in one mode and performs an action in another.

- **Normal mode**, traditionally called command mode, is where Vi starts. Keystrokes move the cursor, delete text, copy lines, and invoke other commands. No typed character enters the file in this mode.
- **Insert mode** accepts typed text into the file. Pressing the insert key in normal mode enters insert mode at the cursor position. Pressing the escape key returns to normal mode.

## Starting the Vi Text Editor

Typing the editor name followed by a file name opens that file for editing. An existing file appears with its current content. A missing file opens as an empty buffer, and the file is created on disk only when the user saves.

```bash
vi filename
vi -r filename
vi +120 filename
```

The recovery option restores a file from the swap data Vi keeps during editing, which matters after a crashed session or a dropped connection. The plus option with a line number opens the file with the cursor on that line, which helps when a log message or compiler error names the line to fix.

![Vi New File](/images/vi_newfile-1.png)

## Saving and Quitting Files

Vi edits a buffer in memory rather than modifying the file with every keystroke. Changes reach disk only when the user writes the buffer. This design lets a user experiment freely and abandon the session without touching the original file.

Press escape to reach normal mode, then type a colon to open the command line. The cursor moves to the bottom of the screen, and enter executes the typed command.

| Command | Description |
| --- | --- |
| Write command | Saves the buffer to the file and keeps the editor open. |
| Quit command | Exits the editor when no unsaved changes exist. |
| Write-and-quit command | Saves the buffer and then exits the editor. |
| Force quit command | Exits without saving and discards all changes. |
| Re-edit command | Reloads the file from disk and discards unsaved changes. |
| Write to named file | Saves the buffer under a different file name. |

In colon notation these commands are `:w`, `:q`, `:wq`, `:q!`, and `:e!`. The exclamation mark forces an action that the editor would otherwise refuse. A plain quit refuses to exit when unsaved changes exist, which protects work from accidental loss. The force variant overrides that protection, so it deserves deliberate use.

![Vi Save File](/images/vi_savefile-2.png)

## Useful Vi Parameters

Colon set commands control display and editing behavior for the current session. Placing the same settings in the editor startup file applies them to every session.

| Parameter | Description |
| --- | --- |
| Show invisible characters | Displays tabs and line endings visibly. |
| Show line numbers | Numbers every line in the left margin. |
| Show matching brackets | Highlights the matching parenthesis or bracket. |
| Show all parameters | Lists the value of every parameter. |
| Automatic indentation | Indents new lines to match the previous line. |
| Highlight search matches | Marks every match of the current search. |

## Deleting Content

Deletion commands combine an operator with a motion, and the editor applies the operator across the motion range. This grammar is the core of Vi efficiency, because a small set of operators and motions combines into hundreds of precise edits.

| Command | Effect |
| --- | --- |
| Delete character | Removes the character under the cursor. |
| Delete word | Removes from the cursor to the end of the word. |
| Delete line | Removes the entire current line. |
| Delete to line end | Removes from the cursor to the end of the line. |
| Delete to file end | Removes from the cursor to the end of the file. |
| Delete all lines | Removes every line in the buffer. |

In key notation, these actions are `x`, `dw`, `dd`, `D`, `dG`, and `:%d`. In the delete-all command, the percent sign addresses every line in the file and the delete operator removes them. A count before a command repeats it, so deleting three lines takes one command with a count of three rather than three separate commands.

## Cursor Movement

| Key | Movement |
| --- | --- |
| h | Moves one character left. |
| j | Moves one line down. |
| k | Moves one line up. |
| l | Moves one character right. |
| 0 | Moves to the start of the line. |
| $ | Moves to the end of the line. |
| ^ | Moves to the first non-blank character of the line. |
| w | Moves to the start of the next word. |
| b | Moves to the start of the previous word. |
| gg | Moves to the first line of the file. |
| G | Moves to the last line of the file. |

## Copying, Pasting, and Undo

Copying uses the yank operator, which follows the same grammar as deletion. Yanking a line, moving to the target location, and pasting inserts the copied line below the cursor. Pasting with the capital variant inserts above the cursor instead. Character-wise yanks paste inline, while line-wise yanks paste as whole lines, and the editor tracks which form each register holds.

## Search and Replace

Searching starts with a slash followed by the pattern and enter. The editor jumps to the next match, and two keys repeat the search forward and backward. Searching backward uses a question mark instead of a slash. Patterns accept regular expressions, which makes searches precise for structured text such as log lines and configuration entries.

Substitution extends search into editing. The substitute command addresses a range of lines, finds a pattern, and replaces it with new text. Using the percent address applies the substitution to the whole file, and the global flag replaces every match on each line rather than only the first. Adding the confirm flag asks before each replacement, which protects against unintended matches in a large file.

```bash
:%s/old_host/new_host/g
:%s/old_host/new_host/gc
```

Renaming a host, a table, or a variable across a script becomes a single reviewed command. The confirm variant suits production configuration files, where each replacement deserves a human decision.

## Related Reading

- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [File Movement in Linux](/blog/file-movement-linux/) — How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples.
- [Linux Networking Commands](/blog/linux-networking-commands/) — Useful Linux networking commands — ssh, telnet, sftp, and ftp for remote access, scp for securely copying files between hosts, uname and hostname…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [Most Important Data Engineering Interview Questions](/blog/data-engineering-interview-questions/) — A compiled set of frequently asked data engineering interview questions with answers, covering the basics, big data and analytics, databases and…

## Key Takeaways

- Vi is modal, and escape always returns the user toward normal mode.
- Colon commands save, quit, force actions, and control display parameters.
- Operators combined with motions produce precise deletions, copies, and changes.
- Word, line, and file motions navigate code faster than arrow keys.
- Search and substitution rename values across a file in one reviewed command.

## Resources

- Vim Documentation — https://www.vim.org/docs.php
- Vim User Manual — https://vimhelp.org/usr_toc.txt.html
- POSIX Vi Specification — https://pubs.opengroup.org/onlinepubs/9699919799/utilities/vi.html
