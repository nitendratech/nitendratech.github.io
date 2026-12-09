---
title: "Important Git Command Cheat Sheet"
description: "A cheat sheet of important Git commands for everyday development — configuring a user profile, creating and switching branches, adding files, cloning, merging, rebasing, and creating repositories."
pubDate: 2017-06-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Git"
draft: false
tags: ["git", "software-engineering", "programming"]
image: "/images/featured/git-command-cheatsheet.jpg"
imageAlt: "Important Git Command Cheat Sheet"
---

Git is a distributed version control system. Version control means Git records the history of files over time, so a team can see what changed, who changed it, and why. Distributed means every developer holds a complete copy of the repository, which is the project folder together with its full history. Developers can commit and branch offline, then synchronize with a shared remote later.

## Configure Your Identity First

Git stamps every commit with an author name and an email address. A commit is a recorded snapshot of the project at a point in time, together with a message that explains the change. Teams rely on that stamp for code review and release notes, so each developer should configure a correct identity before the first commit on a new machine.

The global option writes the setting to the user-level configuration file, and Git applies it to every repository on that machine. A developer who uses both a company account and a personal account can override the global value inside one repository by running the same command without the global option. That local override takes precedence and prevents work commits from carrying a personal email address, or the reverse.

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --list
```

## Create a Repository or Clone an Existing One

A developer starts a new project by initializing a repository in an existing folder. Initialization creates a hidden directory that stores the object database, branch references, and configuration. The working files stay untouched, and nothing enters history until the developer stages and commits those files.

Cloning serves the opposite situation, where the project already exists on a remote host. A clone downloads the full history, checks out the default branch, and records the source location under the conventional remote name origin. That recorded remote later allows the developer to fetch new commits, pull updates, and push finished work without retyping the address. The choice depends only on where the history lives. If history exists remotely, clone it. If no history exists anywhere, initialize locally, make the first commit, and then connect the repository to a new remote.

```bash
mkdir my-project
cd my-project
git init

git clone https://github.com/example/my-project.git
cd my-project
```

## Stage Files Deliberately

Git separates the working tree, which holds files as the developer edits them, from the staging area, which holds the exact changes proposed for the next commit. The add command moves changes from the working tree into the staging area. This separation gives precise control over commit contents. A developer can fix a defect and update documentation in one session, yet record those changes as two focused commits that reviewers can evaluate independently.

Staging named files suits larger sessions, while staging everything suits small changes. Keep generated output, local configuration, credentials, and large data samples out of history, because a secret committed to a shared repository must be treated as exposed even after a later commit removes it. An ignore file lists paths Git should never track. Check status and read the staged diff before committing to catch debug statements and files staged by mistake.

```bash
git status
git add path/to/changed-file.py
git add .
git diff --staged
```

## Commit With a Message That Explains Why

A commit should represent one logical change. Small, coherent commits make review faster, make defects easier to isolate, and make a later revert safer because the team can undo one change without disturbing unrelated work. The commit message should state what changed in a short summary line and, when the reason is not obvious, explain why the change was necessary in the body. A message that names the affected pipeline and the failure it corrects remains useful years later during an incident review, while a vague message tells a future reader nothing.

```bash
git commit -m "Fix null handling in the orders pipeline"
git log --oneline
```

## Work on Branches, Not on the Shared Main Line

A branch is a movable pointer to a commit. Creating a branch costs almost nothing because Git copies no files; it records a new pointer and advances that pointer as the developer commits. Branches isolate work in progress from the shared main branch, so an unfinished feature or experimental pipeline change never blocks a teammate who needs a stable codebase.

Creating and switching to a branch in one step suits the start of a new task. Listing all branches also shows remote-tracking branches, which represent the shared repository at the last fetch. Switching branches updates the working tree, so commit or set aside unfinished work first. Pushing with the upstream option publishes the branch and links it to its remote counterpart, after which later pushes and pulls need no branch arguments. Delete branches after merging them so stale work does not hide active work.

```bash
git checkout -b feature/orders-pipeline
git branch
git branch -a
git checkout main
git push --set-upstream origin feature/orders-pipeline
```

## Synchronize With the Remote Repository

Fetch, pull, and push move commits between the local repository and the remote. Fetch downloads new commits and updates remote-tracking branches without touching the working tree, which makes it the safe way to inspect what teammates have published. Pull fetches and then integrates the downloaded commits into the current branch. Push uploads local commits to the remote branch.

A developer should pull before starting new work and again before opening a review request. Building on a stale base guarantees avoidable conflicts and can hide the fact that a teammate has already solved the same problem. When a push is rejected because the remote branch has moved ahead, the correct response is to integrate the remote work locally, resolve conflicts, test again, and then push. Forcing a push over shared history discards a teammate's commits and should never serve as the routine remedy. The diff command compares two states of the project, and comparing current work against the remote main branch shows exactly how a branch differs from the shared code before review.

```bash
git fetch origin
git pull
git push
git diff origin/main -- path/to/file.py
```

## Merge and Rebase Integrate Work Differently

Merging combines two branches by creating a merge commit with two parents. The history preserves the fact that work proceeded in parallel and joined at a specific point. Merge suits shared branches and release integration because it never rewrites existing commits, so every collaborator sees the same history.

Rebasing replays the commits of one branch on top of another branch, creating new commits with new identifiers. The result reads as a straight line, which many teams find easier to review. The trade-off is that rebase rewrites history. Rebasing a private feature branch before review is normally safe. Rebasing a branch that teammates have already pulled forces each of them to reconcile rewritten commits, so teams should treat shared history as fixed. Conflicts arise when both branches change the same lines. Git pauses and marks the conflicted regions, and the developer edits those files into the correct combined state, stages them, and continues. The integrated code then needs a fresh test run, because two individually correct changes can still interact badly.

```bash
git checkout main
git pull
git merge feature/orders-pipeline
git push

git checkout feature/orders-pipeline
git rebase main
```

## Remove Files and Undo Mistakes Safely

Removing a file from version control and removing it from disk are separate decisions. The remove command deletes the file from the working tree and stages that deletion for the next commit. When a file should stay on disk but leave the repository, such as a local configuration file committed by mistake, the cached option removes only the tracked copy and leaves the local file in place. The team should then add the path to the ignore file so the mistake does not repeat.

```bash
git rm path/to/obsolete-file.py
git rm --cached local-config.yaml
```

## Related Reading

- [Important Git Interview Questions](/blog/git-interview-questions/) — Essential Git interview questions and answers — repositories, cloning, branching, git rm, git log, pull, stash, staging, commit messages, merge…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…
- [Introduction to curl Command on Linux](/blog/curl-command-linux/) — A beginner's guide to the curl command on Linux — transferring data with supported protocols, viewing response headers, downloading files, basic…
- [How to Use Word Count(wc) Command In Linux?](/blog/linux-wc-command/) — How to use the Linux wc (word count) command — its syntax and common options (-l, -c, -L), with examples counting lines, bytes, and the longest…
- [How to Send Email from Linux Command Line on Linux?](/blog/email-linux-command-line/) — How to send email from the Linux command line with the mail command — adding a subject and body, sending file contents, and using the -c and -b…

## Key Takeaways

- Configure author identity once, and override it per repository when work and personal accounts differ.
- Initialize a repository for new local work and clone when history already exists on a remote host.
- Stage deliberately, read the staged diff, and keep secrets and generated output out of history.
- Use short-lived branches for each task and publish them with an upstream link.
- Fetch before integrating, pull before starting work, and never force-push over shared history as a routine fix.
- Merge shared branches to preserve history, and rebase only private branches that nobody else has pulled.

## Resources

- Git Reference Documentation — https://git-scm.com/docs
- Pro Git Book — https://git-scm.com/book/en/v2
- GitHub Docs: About Git — https://docs.github.com/en/get-started/using-git/about-git
