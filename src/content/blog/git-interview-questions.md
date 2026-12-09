---
title: "Important Git Interview Questions"
description: "Essential Git interview questions and answers — repositories, cloning, branching, git rm, git log, pull, stash, staging, commit messages, merge versus rebase, fetch versus pull, reset versus revert, cherry-pick, HEAD, and conflict resolution."
pubDate: 2022-03-14
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Interview Questions"
draft: false
tags: ["interview-questions", "git", "software-engineering"]
image: "/images/featured/git-interview-questions.jpg"
imageAlt: "Important Git Interview Questions"
---

The answers below cover the Git commands and concepts interviewers test most often, from repository basics to history rewriting and conflict resolution.

## What is Git?

**Distributed version control system.** Git is an open-source distributed version control system designed to handle projects of any size with efficiency. Every developer holds a complete copy of the repository history, so commits, branches, and history searches work locally without a network connection.

## Who invented Git?

**Linus Torvalds, in 2005.** Torvalds created Git to manage development of the Linux kernel after the project lost access to its previous version control system. The design priorities were speed, data integrity, and support for distributed, nonlinear workflows with thousands of parallel branches.

## What is a repository in Git?

**Project history plus metadata.** A repository is where Git stores a project's files and their complete change history. Running Git at the root of a project creates a `.git` subdirectory that holds all internal metadata, including objects, references, and configuration.

## How can we create a repository in Git?

**Initialize with git init.** The `git init` command creates a new repository in the current directory by adding the `.git` subdirectory. Existing project files remain untouched and become candidates for the first commit.

## How can we clone a repository in Git?

**Copy with git clone.** The `git clone` command creates a local copy of a remote repository, including its full history and branches. Cloning is the standard way new team members obtain a project, because the result is a fully functional repository rather than a simple file download.

## What language is Git written in?

**Primarily C, with scripts.** Git is written mainly in C for performance, with additional components in shell script and Perl. The C core handles object storage, diffing, and transport operations where speed matters most. Interviewers ask this question to check general knowledge rather than daily working skill.

## How can we create a new branch in Git?

**Branch cheaply, work independently.** The modern command is `git switch -c <branchname>`, which creates a branch and moves to it in one step. The older `git checkout -b <branchname>` does the same thing and remains widely used.

## How can we change branches when working with Git?

**Switch branches with git switch.** The `git switch <branchname>` command moves the working directory to another branch, updating files to match that branch's latest commit. The older `git checkout <branchname>` performs the same operation.

## How can we delete a branch in Git?

**Safe delete versus force.** The `git branch -d <branchname>` command deletes a branch only when its commits are already merged, which protects unmerged work. The `git branch -D <branchname>` command force-deletes the branch along with any unmerged changes, so it should be used only when discarding that work is intentional.

## When do we use the `git rm` command?

**Remove files from tracking.** The `git rm` command removes a file from the working tree and from the index, staging the deletion for the next commit. The `git rm -r` form removes directories recursively.

## How can we see the most recent commits in Git?

**Inspect history with git log.** The `git log` command lists commits in reverse chronological order with author, date, and message. Adding a number limits the output, so `git log -2` shows the two most recent commits.

## What happens when we use the `git pull` command?

**Fetch, then integrate changes.** The `git pull` command downloads new commits from the remote repository and integrates them into the current local branch. By default the integration step is a merge, although teams can configure pull to rebase instead.

## What is the difference between `git fetch` and `git pull`?

**Fetch downloads; pull integrates.** The `git fetch` command retrieves commits and updates remote-tracking branches without touching the working directory or current branch. The `git pull` command performs a fetch and then immediately merges or rebases the fetched changes into the current branch.

## How can we start working using Git?

**Initialize or clone first.** Developers start in one of two ways. They create a new repository with `git init` for a project that does not exist yet, or they clone an existing repository with `git clone` to join a project already under version control.

## What is git stash?

**Shelve work in progress.** The `git stash` command saves the current state of the working directory and index, then restores a clean working tree. Developers stash unfinished work when they must switch branches for an urgent fix without committing incomplete code.

## What is the use of the `git add` command?

**Stage changes before committing.** The `git add` command moves changes from the working directory into the staging area, also called the index. Staging lets a developer assemble a commit from selected changes instead of committing everything at once, which keeps commits focused and reviewable.

## When do we use the `git log` command for searching?

**Search history by criteria.** Developers use `git log` to search project history by author, by date range, or by content. Options such as `--author`, `--since`, and `--grep` filter commits, and the `-S` option finds commits that added or removed a specific string.

## What do you mean by a commit message in Git?

**Explain why, not what.** A commit message describes the change being recorded, including why the code was modified. The diff already shows what changed, so a useful message supplies the reasoning, context, and any ticket reference.

## Can we change a commit message in Git?

**Amend before pushing.** The `git commit --amend` command rewrites the most recent commit, allowing the message, and optionally the staged content, to change. Amending is safe before the commit is pushed to a shared remote.

## What is the difference between merge and rebase?

**Merge preserves; rebase rewrites.** A merge combines two branches with a merge commit and preserves the true history of both lines of work. A rebase replays commits from one branch onto another, producing a linear history but rewriting commit hashes.

## What is the difference between `git reset` and `git revert`?

**Reset rewrites; revert undoes safely.** The `git reset` command moves the current branch pointer backward, effectively removing commits from the branch history, with soft, mixed, and hard modes controlling what happens to the changes. The `git revert` command creates a new commit that undoes an earlier commit, preserving history.

## What is cherry-pick in Git?

**Copy one commit elsewhere.** The `git cherry-pick <commit>` command applies the changes from a specific commit onto the current branch as a new commit. Developers use it to port a bug fix from a release branch to the main branch without merging everything else.

## What is HEAD in Git?

**Pointer to current commit.** HEAD is a reference to the commit the working directory currently reflects, normally through the current branch. Commands such as `git log HEAD~1` use relative references to address earlier commits.

## What is the purpose of a `.gitignore` file?

**Exclude files from tracking.** A `.gitignore` file lists patterns for files Git should not track, such as build outputs, dependency folders, logs, and local environment files containing secrets. Ignored files do not appear as untracked and cannot be added accidentally with a broad `git add`.

## How do we resolve a merge conflict in Git?

**Edit, stage, then commit.** A conflict occurs when two branches change the same lines and Git cannot combine them automatically. Git marks the conflicting sections in the file, and the developer edits the file to the correct combined result, removes the conflict markers, stages the file with `git add`, and completes the merge with a commit.

## What is the difference between `git checkout` and `git restore`?

**Restore discards file changes.** Modern Git split the overloaded checkout command into clearer operations. The `git switch` command changes branches, and `git restore <file>` discards uncommitted changes to a file, returning it to the last committed state. The `git restore --staged <file>` form unstages a file without discarding its changes.

## Related Reading

- [Important Git Command Cheat Sheet](/blog/git-command-cheatsheet/) — A cheat sheet of important Git commands for everyday development — configuring a user profile, creating and switching branches, adding files,…
- [Log Levels in Application](/blog/log-levels/) — Log levels categorize the severity of application log messages — from OFF and FATAL down to TRACE and ALL — and the popular logging libraries that…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [Essential Hive Query Language (HQL) Interview Questions](/blog/hql-interview-questions/) — Interview questions focused on Hive Query Language (HQL) — running scripts, managing tables and partitions, strict mode, CAST, GROUP BY, and more.
- [What are Paths on Linux Platform?](/blog/linux-paths/) — What paths are on Linux — absolute vs.
- [What is Inode in Linux?](/blog/inode-linux/) — What an inode (index node) is in Linux — the metadata it stores about a file or directory, such as permissions, owner, size, and links, and how to…

## Key Takeaways

- Git is a distributed version control system where every clone carries the full history.
- Branches are lightweight pointers; `git switch -c` creates one and `git branch -d` deletes a merged branch safely, while `-D` force-deletes.
- Fetch downloads without integrating; pull fetches and then merges or rebases.
- Merge preserves branch history, while rebase rewrites commits into a linear sequence.
- Reset rewrites local history, while revert undoes a change with a new commit and is safe on shared branches.
- Stash shelves unfinished work, cherry-pick copies a single commit, and HEAD points at the current commit.
- A `.gitignore` file keeps build outputs and secrets out of the repository, and conflicts are resolved by editing, staging, and committing.

## Resources

- Git Documentation — https://git-scm.com/doc
- Pro Git Book — https://git-scm.com/book/en/v2
- Git Reference Manual — https://git-scm.com/docs
- GitHub Git Guides — https://github.com/git-guides

---

*Originally published on nitendratech.com on 2022-03-14, updated 2023-07-10.*
