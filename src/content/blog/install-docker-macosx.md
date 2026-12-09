---
title: "Install Docker on Mac OS X"
description: "How to install Docker Desktop on Mac OS X — downloading the Docker.dmg, installing it, and verifying the setup with the hello-world container, image and container listings, and docker help."
pubDate: 2020-03-07
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "Docker"
draft: false
tags: ["linux", "docker", "devops"]
image: "/images/featured/install-docker-macosx.jpg"
imageAlt: "Install Docker on Mac OS X"
---

[Docker](/blog/docker-interview-questions/) is a development platform for building, running, and sharing applications in a containerized environment. [Containerization](/blog/learn-containerization/) packages an application with all of its dependencies and configuration, so the same container runs identically on a laptop, a CI server, and a production cluster. On a Mac, the supported way to get Docker is Docker Desktop. Containers are a Linux kernel feature and macOS cannot run them directly, so Docker Desktop runs a lightweight Linux virtual machine in the background and forwards your `docker` commands to the engine inside it. The installation takes a few minutes, but two details decide whether it works the first time: picking the installer that matches your Mac's chip, and verifying the setup properly instead of assuming it worked.

## Pick the Right Installer: Apple Silicon vs Intel

Docker Desktop ships as two separate Mac installers, one for Apple silicon and one for Intel chips, and they are not interchangeable. Installing the Intel build on an Apple silicon Mac leaves you running under emulation, with slow performance and images built for the wrong architecture. Check your chip before downloading: open the Apple menu, choose **About This Mac**, and read the line labelled **Chip** (Apple silicon, such as Apple M1 or M3) or **Processor** (Intel). From a terminal, `uname -m` prints `arm64` on Apple silicon and `x86_64` on Intel.

On Apple silicon there is one more consideration. Most public container images are still published for the `amd64` architecture, and running them requires Rosetta 2 translation. Docker Desktop no longer hard-requires Rosetta 2, but Docker recommends installing it for the best experience. Install it from the command line with:

```bash
softwareupdate --install-rosetta
```

Prefer multi-architecture images where they exist, since a native `arm64` image runs at full speed without translation. The official `hello-world` image used below is multi-architecture, which makes it a clean first test.

## System Requirements

Docker Desktop is supported on the current major macOS release and the two previous ones; as new macOS versions ship, support for the oldest drops. A Mac several releases behind therefore needs an operating system upgrade before Docker Desktop will install at all. The machine needs at least 4 GB of RAM, and in practice 8 GB or more is the comfortable floor once the Linux virtual machine, a database container, and an IDE share the machine. Reserve several gigabytes of free disk as well, because images and build cache grow quickly and Docker's disk usage is a common surprise on smaller drives.

Licensing is the requirement people miss. Docker Desktop is free for personal use, education, non-commercial open source, and small businesses with fewer than 250 employees and less than $10 million in annual revenue. Larger organizations need a paid subscription for professional use. Check which side of that line your employer sits on before installing it on a work machine.

## Download and Install Docker Desktop

Download the installer for your chip from the Docker Desktop for Mac page in the Docker documentation, linked in the Resources below. Older tutorials point at a single `Docker.dmg` download URL or the Docker Hub editions page; both predate the Apple silicon split and will hand you the wrong build or a dead page. The current documentation page carries both download buttons and the matching checksums in the release notes.

Installation is the standard Mac flow:

1. Double-click `Docker.dmg` to open the installer.
2. Drag the Docker icon into the **Applications** folder. Docker Desktop installs at `/Applications/Docker.app`.
3. Double-click `Docker.app` in Applications to start it.
4. Read and accept the Docker Subscription Service Agreement. Docker Desktop will not run until the terms are accepted.
5. Wait for the whale icon in the menu bar to settle. A steady icon means the engine is running.

No sign-in is required to use Docker Desktop or to pull public images such as `hello-world`. Signing in to Docker Hub raises pull rate limits and is needed for private repositories, but it is optional for local development. If you prefer the command line, the same installer supports a terminal install with `hdiutil attach Docker.dmg` followed by the bundled `install` command, and Homebrew users can install the `docker` cask. All three routes install the same application; the drag-and-drop route is the one Docker documents first.

## Test the Docker Installation

Verify the client first, then the engine. `docker --version` confirms the CLI is on your path:

```bash
$ docker --version
Docker version 27.x.x, build ...
```

The version number will differ on your machine; what matters is that the command resolves and prints a version instead of "command not found", which would mean Docker Desktop is not running or its CLI tools are not on your `PATH`. Then pull the [hello-world image](https://hub.docker.com/r/library/hello-world/) from Docker Hub and run a container from it:

```bash
$ docker run hello-world
Unable to find image 'hello-world:latest' locally
latest: Pulling from library/hello-world
...
Status: Downloaded newer image for hello-world:latest

Hello from Docker!
This message shows that your installation appears to be working correctly.
```

That single command exercises the whole chain: the CLI reached the engine, the engine pulled an image over the network, created a container, ran it, and streamed its output back. If any link in that chain is broken, this is where it fails, with an error that names the problem.

## List Images and Containers

Two listing commands confirm what the test left behind. `docker image ls` shows downloaded images:

```bash
$ docker image ls
REPOSITORY    TAG       IMAGE ID       CREATED        SIZE
hello-world   latest    ...            ...            ...
```

`docker container ls --all` shows containers, including ones that have exited. The `--all` flag matters here because the hello-world container stops immediately after printing its message, so a plain `docker container ls`, which shows only running containers, would list nothing and look like the run never happened:

```bash
$ docker container ls --all
CONTAINER ID   IMAGE         COMMAND    CREATED         STATUS                     NAMES
...            hello-world   "/hello"   ...             Exited (0) ...             ...
```

The `Exited (0)` status is the success signal: the container ran to completion with exit code zero. From here, `docker --help` lists every command group, and `docker run --help` or `docker container --help` drills into one group. The help output is the fastest reference for flags, and it always matches the version actually installed.

## After Installation: Resource Settings

Docker Desktop's defaults are conservative, and data workloads feel it first. Under **Settings** and then **Resources**, the virtual machine's CPU, memory, and disk allocation can be raised; a [Spark](/blog/installing-apache-spark-linux/) or database container that dies with an out-of-memory error on a Mac is usually hitting the virtual machine's memory ceiling, not the Mac's. The same settings area shows how much disk images, containers, and build cache consume, and `docker system df` reports it from the terminal. Prune deliberately with `docker system prune` when disk pressure appears, because it removes stopped containers and unused images that may be expensive to pull again. With the engine verified and resources sized for your workload, the Mac behaves like any other Docker host, and images built locally run unchanged in CI and production.

## Related Reading

- [Installing Oracle Database using Docker on macOS](/blog/oracle-database-docker-macos/) — Step-by-step guide to running Oracle Database Free with Docker on macOS, including Apple Silicon — choosing an image, running the container,…
- [Installing Apache Hive on Ubuntu](/blog/apache-hive-ubuntu/) — A step-by-step guide to installing Apache Hive on Ubuntu, from the Java and Hadoop prerequisites through HIVE_HOME setup and Derby metastore…
- [What is MAC Address?](/blog/mac-address/) — What a MAC address is — the 48-bit hardware address assigned to a network interface controller (NIC), its hexadecimal format and vendor OUI,…

## Key Takeaways

- Docker Desktop has separate Apple silicon and Intel installers; check your chip in About This Mac or with `uname -m` before downloading.
- Docker Desktop supports the current and two previous major macOS releases and needs at least 4 GB of RAM; larger organizations need a paid subscription.
- Install Rosetta 2 on Apple silicon so `amd64` images run correctly, and prefer native `arm64` images where available.
- Verify with `docker --version` and `docker run hello-world`; no Docker Hub sign-in is needed for public images.
- Use `docker container ls --all` to see exited containers, and raise the virtual machine's memory in Settings before blaming a workload for out-of-memory failures.

## Resources

- Install Docker Desktop on Mac — https://docs.docker.com/desktop/setup/install/mac-install/
- hello-world Official Image — https://hub.docker.com/r/library/hello-world/

---

*Originally published on nitendratech.com on 2020-03-07, updated 2024-08-03.*
