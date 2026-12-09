---
title: "Installing Oracle Database using Docker on macOS"
description: "Step-by-step guide to running Oracle Database Free with Docker on macOS, including Apple Silicon — choosing an image, running the container, checking logs, and connecting from inside and outside the container."
pubDate: 2020-05-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "Docker"
draft: false
tags: ["databases", "linux", "docker", "devops", "data-storage"]
image: "/images/featured/oracle-database-docker-macos.jpg"
imageAlt: "Installing Oracle Database using Docker on macOS"
---

Oracle Database does not ship a native macOS installer, so Docker is the practical way to run it on a Mac for development, learning, and testing. The approach has changed since the Oracle Database 12c era. Older tutorials pulled community 12c images built for Intel processors and ran them under emulation on newer hardware. Current Oracle Database Free images run natively on both Intel and Apple Silicon Macs, and they need far less manual configuration.

## What Changed Since the 12c Approach

Three changes matter. First, Oracle now publishes an official free edition image through the Oracle Container Registry, so developers no longer depend on unofficial repackaged Enterprise Edition images of uncertain licensing. Second, starting with Oracle Database 23.5 Free, Oracle provides ARM ports, and the images are multi-architecture. An Apple Silicon Mac therefore pulls the ARM64 variant automatically and runs it natively, without Rosetta emulation and its performance penalty. Third, the free edition creates a container database named FREE with a pluggable database named FREEPDB1, and that pluggable database is where applications connect.

## Prerequisites

The setup requires the following items.

- A Mac with an Intel or Apple Silicon processor
- Docker Desktop installed and running, with enough memory allocated for a database container
- A terminal for running Docker commands
- A SQL client such as Oracle SQLcl, SQL Developer, or DBeaver for connecting from outside the container

[Install Docker](/blog/install-docker-macosx/) Desktop from the official Docker documentation and start the application before continuing. Verify that the Docker engine responds.

```bash
docker version
```

## Choosing an Image

Two image families serve this use case, and both are legitimate choices.

| Image | Source | Password variable | Notes |
|---|---|---|---|
| container-registry.oracle.com/database/free:latest-lite | Oracle Container Registry | ORACLE_PWD | Official Oracle image; lite variant starts with a smaller footprint |
| gvenzl/oracle-free:latest | Docker Hub | ORACLE_PASSWORD | Community-maintained image by an Oracle employee; adds application user creation and initialization scripts |

The official image is the conservative default. Oracle documents it directly, including the command for ARM-based MacBooks. The gvenzl image is widely used in development and continuous integration because it adds conveniences the official image lacks, notably automatic creation of an application schema user and support for initialization scripts that run on first startup. It also offers slim, full, and faststart flavors. The faststart variants trade a larger image for faster container startup, which helps automated test suites that start and discard containers frequently.

One caution applies to both. Environment variable names differ between the images, as the table shows. Copying a command written for one image and running it against the other produces a container that starts without the expected password or user. Check the variable name against the image before running anything.

## Run the Container

Start the official image with a named container, a published port, a password for the SYS and SYSTEM users, and a named volume for the data files.

```bash
docker run -d \
  --name oracle-free \
  -p 1521:1521 \
  -e ORACLE_PWD=YourStrongPassword123 \
  -v oracle-data:/opt/oracle/oradata \
  container-registry.oracle.com/database/free:latest-lite
```

Each option carries a specific responsibility.

- The detached flag runs the container in the background and returns the terminal.
- The name gives later commands a stable handle instead of a generated container ID.
- The port mapping forwards port 1521 on the Mac to port 1521 in the container. Oracle Net Listener accepts client connections on that port, so SQL clients on the Mac connect to localhost.
- The password variable sets the SYS and SYSTEM passwords during first initialization. Replace the example value with a strong password of your own, and treat it as a credential rather than sample text.
- The volume stores database files outside the container's writable layer. Data survives container removal and recreation, which matters when upgrading the image or rebuilding the container with different options.

For the gvenzl image, the equivalent command adds an application user so development work does not run as SYSTEM.

```bash
docker run -d \
  --name oracle-free \
  -p 1521:1521 \
  -e ORACLE_PASSWORD=YourStrongPassword123 \
  -e APP_USER=app_user \
  -e APP_USER_PASSWORD=AppUserPassword123 \
  -v oracle-data:/opt/oracle/oradata \
  gvenzl/oracle-free:latest
```

The application user is created inside the FREEPDB1 pluggable database. Application code and day-to-day SQL work should use that account, reserving SYSTEM for administration.

## Check Container Status and Logs

Confirm the container is running and see how Docker reports its state.

```bash
docker ps
```

The output lists the container name, image, status, and the port mapping. A running container alone does not prove the database accepts connections, because initialization continues after the container starts. The logs provide the authoritative signal.

```bash
docker logs -f oracle-free
```

Follow the log until it prints the readiness banner.

```text
#########################
DATABASE IS READY TO USE!
#########################
```

Connection attempts before that banner appears fail with listener or service errors that resolve on their own once initialization completes. The same log serves as the first diagnostic stop for later problems. It records listener startup, pluggable database opening, password policy warnings, and initialization errors in sequence, so reading it from the top usually identifies the failing stage.

## Connect From Inside the Container

The image includes SQL*Plus, so a connection test needs no additional installation. Execute it inside the running container.

```bash
docker exec -it oracle-free sqlplus system/YourStrongPassword123@localhost:1521/freepdb1
```

The connect string has three parts: the host, the listener port, and the service name. The service name is the detail most first attempts get wrong. For Oracle Database Free, applications connect to the FREEPDB1 pluggable database, not to FREE, XE, or ORCL, which belong to other editions and older tutorials. A successful login prints the database banner and a SQL prompt. A simple query confirms the session works.

```sql
SELECT tablespace_name, file_name FROM dba_data_files;
```

## Connect From Outside the Container

Tools on the Mac connect through the published port with the same service name. In DBeaver, SQL Developer, or any JDBC-based client, use the following settings.

| Setting | Value |
|---|---|
| Host | localhost |
| Port | 1521 |
| Service name | FREEPDB1 |
| Username | system, or the application user if one was created |
| Password | The password set at container creation |

Select the service name option rather than SID in the client configuration, because FREEPDB1 is a service. JDBC applications use the equivalent connect string.

```text
jdbc:oracle:thin:@localhost:1521/FREEPDB1
```

Oracle SQLcl provides a command-line alternative from the Mac terminal.

```bash
sql system/YourStrongPassword123@localhost:1521/freepdb1
```

If the connection fails, verify the container is running, confirm the readiness banner appeared in the logs, and check that no other process on the Mac already occupies port 1521. A port conflict prevents the container from publishing the port, and the container log or Docker error output names that cause directly.

## Operating the Container

Day-to-day operation uses a small set of commands. Stop the database container without deleting data, start it again later, or remove the container while keeping the volume.

```bash
docker stop oracle-free
docker start oracle-free
docker rm oracle-free
```

Removing the container does not remove the named volume, so a recreated container with the same volume mount finds the existing database. Deleting the volume is the destructive operation, and it should happen only when the data is disposable or backed up.

```bash
docker volume rm oracle-data
```

## Related Reading

- [Top Docker Interview Questions](/blog/docker-interview-questions/) — Top Docker interview questions and answers — containers vs images, Dockerfile, volumes, networking, Docker Compose, multi-stage builds,…
- [What is Containerization?](/blog/learn-containerization/) — An introduction to containerization — how containers differ from virtual machines, why teams adopt them, the applications they run, and the major…
- [Hadoop YARN and Its Commands](/blog/hadoop-yarn-commands/) — YARN — Yet Another Resource Negotiator — manages cluster resources and job scheduling in Hadoop, and its CLI commands list applications, nodes,…
- [Installing Apache Hive on Ubuntu](/blog/apache-hive-ubuntu/) — A step-by-step guide to installing Apache Hive on Ubuntu, from the Java and Hadoop prerequisites through HIVE_HOME setup and Derby metastore…
- [Most Useful Database Queries](/blog/learn-database-queries/) — A handy collection of commonly used SQL database queries — listing databases and tables, filtering with WHERE, IN, BETWEEN, and LIKE, joins and…

## Key Takeaways

- Oracle Database Free container images now run natively on Intel and Apple Silicon Macs, with ARM support starting from the 23.5 Free release.
- Use the official container-registry.oracle.com/database/free image or the gvenzl/oracle-free image, and match the password variable name to the image you choose.
- Publish port 1521, mount a named volume for data persistence, and wait for the DATABASE IS READY TO USE banner in the logs before connecting.
- Connect to the FREEPDB1 service name from SQL*Plus inside the container and from SQL clients or JDBC applications on the Mac.
- Treat the volume as the data and the container as disposable, and keep passwords out of committed configuration.

## Resources

- Oracle Database Free — https://www.oracle.com/database/free/
- Oracle Container Registry — https://container-registry.oracle.com/
- Announcing Oracle Database 23ai Free Container Images for ARM-Based Apple MacBook Computers — https://blogs.oracle.com/database/announcing-oracle-database-23ai-free-container-images-for-armbased-apple-macbook-computers
- gvenzl/oracle-free on Docker Hub — https://hub.docker.com/r/gvenzl/oracle-free
- Docker Desktop Documentation — https://docs.docker.com/desktop/
