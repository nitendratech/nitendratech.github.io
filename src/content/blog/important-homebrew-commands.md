---
title: "Important Homebrew Commands"
description: "A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command line."
pubDate: 2020-05-02
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "macOS Tools"
draft: false
tags: ["linux", "programming", "tutorials"]
image: "/images/featured/important-homebrew-commands.jpg"
imageAlt: "Important Homebrew Commands"
---

Homebrew is a free and open-source package management system that makes it easier to install software on Apple MacOS and Linux. It is easy to use and integrates well into the Command-Line. It was written by Max Howell in 2009. Likewise, it is one of the most popular projects on GitHub. Furthermore, it is written in the Ruby programming language. This blog post will list out some important Homebrew commands for installing and maintaining packages using the command line.

A package manager matters because manual installs drift. Downloading binaries by hand leaves no record of what is installed, which version it is, or how to remove it cleanly. Homebrew keeps that record, so an environment can be reproduced on a new machine from a single list of packages. [Data engineers](/blog/sql-coding-interview-questions/) rely on that reproducibility for local Spark, Kafka, and database installs that must match the versions running in production.

## How Homebrew Works

Homebrew installs each package, called a formula, into its own directory under the Cellar, then symlinks the binaries into a single bin directory on the PATH. That layout is what makes upgrades and rollbacks safe: a new version installs beside the old one, and the symlink flips. Graphical applications, called casks, install the same way, but into the Applications folder. The formula definitions themselves live in a Git repository called a tap, and `brew update` refreshes those definitions from the remote.

## Installing Homebrew

According to the instructions on its official [webpage](https://brew.sh/), paste the below command in the macOS terminal.

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

The installer handles both architectures: Intel Macs install under `/usr/local`, and Apple Silicon Macs install under `/opt/homebrew`. Run the command from any directory; the installer chooses the location itself. Older guides told readers to run it from `/usr/local`, but that instruction is obsolete, and on Apple Silicon it points at the wrong prefix entirely.

Once you type this command, it will install the Homebrew on your machine.

```bash
local % /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
==> This script will install:
/usr/local/bin/brew
/usr/local/share/doc/homebrew
/usr/local/share/man/man1/brew.1
/usr/local/share/zsh/site-functions/_brew
/usr/local/etc/bash_completion.d/brew
/usr/local/Homebrew
```

The paths above come from an Intel install. On Apple Silicon, the same entries appear under `/opt/homebrew` instead. Once it is installed, you can verify by using `brew` command.

```bash
brew
Example usage:
  brew search [TEXT|/REGEX/]
  brew info [FORMULA...]
  brew install FORMULA...
```

## Important Homebrew Commands

Let's see some important Homebrew commands that can be used for installing packages. Please check the official brew [website](https://formulae.brew.sh/formula/) for a list of available packages.

`brew` is the core command for the Homebrew project and deals with command-line software.

**Global commands**

| Commands | Function |
| --- | --- |
| `brew update` | Updates Homebrew itself and downloads the latest formula list. It does not upgrade installed packages. |
| `brew list` | Lists all the installed package using brew |

**General Commands**

| Commands | Function |
| --- | --- |
| `brew install spark` | Installs a Package Spark |
| `brew upgrade spark` | Upgrades the Package to the latest version available |
| `brew uninstall spark` | Uninstalls the package |
| `brew list --versions spark` | Lists down the version that you have |
| `brew info spark` | Lists the package versions and other details |
| `brew cleanup spark` | Cleans up older versions of Spark |

Two commands from older guides no longer work as written. `brew switch spark 2.4.0` was removed in Homebrew 2.6, so switching versions that way fails on any current install. To run a specific version, install the versioned formula, such as `openjdk@11`, or use `brew unlink` and `brew link` to point the symlink at the version already in the Cellar. `brew cleanup` without arguments removes old versions of every package, which reclaims disk space after upgrades.

**Cask Commands**

`brew cask` is an extension to `brew` that allows the management of graphical applications through the cask project. The standalone `brew cask` subcommand was retired, and casks are now managed with the same `brew` commands as formulae, using the `--cask` flag.

| Commands | Function |
| --- | --- |
| `brew install --cask jupyterlab` | Installs the Jupyter Lab notebook application |
| `brew list --cask` | Lists all the applications installed using cask |

## Keeping Packages Current

An install that is never updated becomes a liability, because old versions carry known bugs and security issues. The update cycle has two steps, and confusing them is the most common Homebrew mistake. `brew update` refreshes Homebrew itself and the formula list. `brew outdated` then shows which installed packages have newer versions available. `brew upgrade` installs those newer versions. Running `brew upgrade` without `brew update` first upgrades against a stale formula list, so the pair belongs together in that order. `brew upgrade spark` upgrades a single package, while a bare `brew upgrade` upgrades everything.

| Commands | Function |
| --- | --- |
| `brew outdated` | Lists installed packages with newer versions available |
| `brew upgrade` | Upgrades all installed packages to their latest versions |
| `brew search spark` | Searches for a formula or cask by name or description |
| `brew info spark` | Shows versions, dependencies, and install options for a package |

## Diagnosing Problems and Cleaning Up

When an install fails, `brew doctor` is the first command to run. It checks the installation for common problems, such as missing command-line tools, permission errors, and conflicting files, and prints concrete fixes. `brew doctor` reports warnings, not errors, and a clean bill of health means the problem lies elsewhere. `brew leaves` lists the packages installed directly, excluding dependencies, which is the list worth keeping for reproducing an environment on a new machine.

| Commands | Function |
| --- | --- |
| `brew doctor` | Checks the installation for problems and suggests fixes |
| `brew leaves` | Lists packages installed directly, excluding dependencies |
| `brew autoremove` | Removes packages installed only as dependencies of removed packages |
| `brew uninstall --zap jupyterlab` | Uninstalls a cask and removes its configuration and support files |
| `brew services list` | Lists background services managed by Homebrew |
| `brew services start postgresql` | Starts a service, such as PostgreSQL, in the background |

Removing a package with plain `brew uninstall` leaves its configuration files behind, which is usually what you want for a command-line tool. For a cask application, `brew uninstall --zap` also removes configuration and support files, giving a clean slate for a reinstall. Background services, such as PostgreSQL or Redis, run through `brew services`, which starts them at login and restarts them after a reboot. Stopping a service with `brew services stop` is safer than killing the process, because the service manager tracks the process and its logs.

## Related Reading

- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [Most Useful Vi Text Editor Commands](/blog/most-useful-vi-text-editor-commands/) — The most useful Vi text editor commands — operation modes, starting Vi, saving and quitting files, Vi parameters, deleting content, and cursor…
- [Hadoop YARN and Its Commands](/blog/hadoop-yarn-commands/) — YARN — Yet Another Resource Negotiator — manages cluster resources and job scheduling in Hadoop, and its CLI commands list applications, nodes,…
- [Important Git Command Cheat Sheet](/blog/git-command-cheatsheet/) — A cheat sheet of important Git commands for everyday development — configuring a user profile, creating and switching branches, adding files,…

## Key Takeaways

- Homebrew installs formulae into the Cellar and symlinks binaries onto the PATH, which makes upgrades and rollbacks safe.
- Install with the `HEAD` install script; the installer chooses `/usr/local` on Intel and `/opt/homebrew` on Apple Silicon.
- `brew update` refreshes Homebrew and the formula list; `brew upgrade` upgrades installed packages.
- `brew cask install` is retired; use `brew install --cask` instead.
- `brew switch` was removed in Homebrew 2.6; use versioned formulae or `unlink` and `link`.
- `brew doctor` diagnoses problems, `brew outdated` shows available updates, and `brew uninstall --zap` removes a cask completely.

## Resources

- Homebrew Documentation — https://docs.brew.sh/
- Homebrew Installation — https://brew.sh/
- Homebrew Formulae — https://formulae.brew.sh/formula/
- Homebrew FAQ — https://docs.brew.sh/FAQ

---

*Originally published on nitendratech.com on 2020-05-02, updated 2022-06-06.*
