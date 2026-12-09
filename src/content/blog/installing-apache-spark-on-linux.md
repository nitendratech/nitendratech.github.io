---
title: "Installing Apache Spark on Linux"
description: "Step-by-step guide to installing Apache Spark 2.1.1 as a standalone cluster on Linux (Ubuntu) — SSH, Java, Scala, SBT, and Maven prerequisites, Spark configuration, passwordless SSH, and connecting Spark with Hive."
pubDate: 2017-06-18
author: "nitendratech"
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "linux", "distributed-systems", "batch-processing", "operating-systems"]
image: "/images/featured/installing-apache-spark-on-linux.jpg"
imageAlt: "Installing Apache Spark on Linux"
---

[Apache Spark](/blog/apache-spark/) is an open-source cluster-computing framework. This post explains how to install the prebuilt version of Apache Spark 2.1.1 as a standalone cluster on Ubuntu Linux.

This guide was written for Spark 2.1.1 on Ubuntu, and the commands below follow that version. Some of the third-party sources it originally used — the webupd8 Java PPA and the Bintray SBT repository — have since shut down, so the steps below include the modern equivalent for each one. The concepts have not changed: install Java and Scala, set up passwordless SSH, download and configure Spark, start the master and workers, and verify the shell works.

A standalone cluster is the simplest Spark deployment: the master and workers are plain Spark processes, with no YARN or Kubernetes underneath. It suits learning, small team clusters, and single-machine development.

## Install OpenSSH server and client and other prerequisites

```bash
sudo apt-get install rsync
sudo apt-get install openssh-client openssh-server
sudo apt-get install telnetd
```

Spark needs SSH because the master starts workers over SSH, even on a single machine. The original version of this guide also installed `telnetd`, but Spark does not need it, and telnet is unencrypted, so leave it out.

## Add a dedicated user for Spark

Running Spark under its own user keeps file ownership clean.

```bash
#Adding hduser
sudo adduser hduser

#Adding the hduser in the sudoers list
sudo visudo -f /etc/sudoers

#Paste this in the sudoers file
root    ALL=(ALL:ALL) ALL
hduser  ALL=(ALL:ALL) ALL
```

Run the remaining steps as `hduser`, so that all Spark files belong to the Spark user from the start.

## Install Java on Ubuntu

Spark runs on the JVM, so a JDK is the first prerequisite. The original version of this guide used the webupd8team PPA to install Oracle Java 8, but that PPA has been discontinued. On a current Ubuntu system, install OpenJDK 8 with apt:

```bash
sudo apt-get install software-properties-common
sudo apt-get update
sudo apt-get install openjdk-8-jdk

#Add JAVA_HOME in bashrc file
nano ~/.bashrc

#Add the Java environment to the last line of the bashrc file
export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64
export PATH=$JAVA_HOME/bin:$PATH

#Reload the bashrc file
source ~/.bashrc
```

Java 8 is the version Spark 2.x was built and tested against. If you install a current Spark 3.x release instead, use Java 8, 11, or 17 — check the release notes for the version you download. Verify the installation with `java -version` before going further; a wrong `JAVA_HOME` is the most common reason the Spark shell fails to start.

## Install Scala

Spark 2.1.1 was built against Scala 2.11, so install that version to match:

```bash
#Remove any older version of scala
sudo apt-get remove scala-library scala
sudo wget http://www.scala-lang.org/files/archive/scala-2.11.8.deb
sudo dpkg -i scala-2.11.8.deb
sudo apt-get update
```

If you are installing a current Spark release, skip the standalone Scala installation — modern Spark distributions bundle what they need, and you only need Scala installed separately if you plan to compile Scala applications yourself.

## Install SBT (Scala Build Tool)

SBT is the build tool for Scala projects, and it is needed to build Spark applications from source. The original guide used a Bintray `.deb` package, but Bintray was shut down in 2021. On a current system, install SBT from its official repository:

```bash
#Installation of sbt from the official repository
echo "deb https://repo.scala-sbt.org/scalasbt/debian all main" | sudo tee /etc/apt/sources.list.d/sbt.list
curl -sL "https://keyserver.ubuntu.com/pks/lookup?op=get&search=0x2EE0EA64E40A89B84B2DF73499E82A75642BA" | sudo apt-key add
sudo apt-get update
sudo apt-get install sbt
```

To run Spark without building Scala projects, skip SBT entirely: it is not required for the Spark shell or `spark-submit`.

## Install git and Apache Maven

```bash
#Install git as Spark depends upon Git
sudo apt-get install git

#Install Maven for Linux
sudo apt-get install maven
```

Git checks out Spark examples and application code. Maven is an alternative build tool to SBT; installing it covers projects that use a `pom.xml` instead of an SBT build file.

## Download Apache Spark

Download the prebuilt Spark package, move it into place, and set the ownership so the `hduser` account can work with it:

```bash
#Downloading Spark with prebuilt Hadoop
sudo wget http://d3kbcqa49mib13.cloudfront.net/spark-2.1.1-bin-hadoop2.7.tgz
sudo mv spark-2.1.1-bin-hadoop2.7.tgz /usr/local/
cd /usr/local
sudo tar -xzf spark-2.1.1-bin-hadoop2.7.tgz
sudo mv /usr/local/spark-2.1.1-bin-hadoop2.7 /usr/local/spark

#Changing ownership and permissions on that directory
sudo chown -R hduser /usr/local/spark
sudo chmod 755 /usr/local/spark

cd /usr/local/spark

#Add SPARK_HOME in the end of the bashrc file as a user hduser
nano ~/.bashrc
#Add the following two lines at the end of bash
export SPARK_HOME=/usr/local/spark/
export PATH=$SPARK_HOME/bin:$PATH
source ~/.bashrc
```

For a current release, download from the Apache archive instead — for example, `https://archive.apache.org/dist/spark/spark-3.5.0/spark-3.5.0-bin-hadoop3.tgz` — and adjust the directory names in the commands above to match. Always check the checksum file published next to the download before extracting it.

## Edit the Spark Config files

```bash
#Navigate to $SPARK_HOME/conf and copy slaves.template as slaves
cd /usr/local/spark/conf
cp slaves.template ./slaves

#create spark-env.sh file using the provided template:
cp $SPARK_HOME/conf/spark-env.sh.template $SPARK_HOME/conf/spark-env.sh

#append a configuration parameter to the end of the spark-env.sh file with the IP address of your machine
#export SPARK_MASTER_IP=XXX.XXX.XXX
```

The `slaves` file lists the worker hostnames, one per line — for a single-machine cluster it contains just `localhost`. In Spark 3.x this file was renamed to `workers`, and the start scripts changed names to match, so use `workers` and `start-workers.sh` on a current release. The `spark-env.sh` file is where you set environment variables such as `SPARK_MASTER_IP` and `JAVA_HOME`.

## Passwordless Cluster

The Spark master requires passwordless SSH to connect to its workers. For a standalone cluster on one machine, that means a passwordless connection to localhost.

```bash
#generate ssh key and make cluster passwordless for hduser and hostname localhost
ssh-keygen -t rsa -P ''

#Press Enter

#Copy the RSA public key to the authorized keys file
cp .ssh/id_rsa.pub .ssh/authorized_keys

#Test the passwordless key in cluster
ssh localhost
```

The `ssh localhost` test should log you in without asking for a password. If it still asks, check the permissions: `.ssh` must be `700` and `authorized_keys` must be `600`, and the home directory must not be group-writable — SSH refuses keys when the permissions are too open.

## Start the Spark Shell to use Spark from the command line

```bash
$SPARK_HOME/bin/spark-shell
```

If the shell starts, you will see the Spark banner, the Spark context created as `sc`, and a `scala>` prompt. Run the following sanity check at the prompt:

```scala
sc.parallelize(1 to 100).sum()
```

It should print `5050.0`. If it does, the installation works end to end. Type `:quit` to exit.

## Deploying the Spark Batch Application or deploying the Spark Streaming jar file

Start the Spark master and worker daemons before running a batch or streaming application.

```bash
#start the Spark master on your localhost:
$SPARK_HOME/sbin/start-master.sh

#Start the Spark workers
$SPARK_HOME/sbin/start-slaves.sh
```

On Spark 3.x the second script is `start-workers.sh`. Once both are running, open the master web UI at `http://localhost:8080` to confirm the worker registered. Submit an application with `spark-submit`, for example:

```bash
$SPARK_HOME/bin/spark-submit \
  --class com.nitendragautam.sparkbatchapp.main.Boot \
  --master spark://localhost:7077 \
  --deploy-mode cluster \
  /home/hduser/sparkbatchapp.jar \
  /home/hduser/NDSBatchApp/input \
  /home/hduser/NDSBatchApp/output/
```

## Connecting Apache Spark with Apache Hive

To use [Apache Hive](/blog/apache-hive-ubuntu/) from the Spark shell or Spark applications, Spark needs access to `hive-site.xml` and the MySQL connector library jar.

- Make a symbolic link of `hive-site.xml` at the Spark path using `ln -s /usr/local/hive/conf/hive-site.xml /usr/local/spark/conf/hive-site.xml`
- Copy the MySQL jar to the Spark path with the command below

```bash
cp mysql-connector-java-5.1.44.jar $SPARK_HOME/spark/jars/
```

Note that the destination changed in later Spark versions: the jars directory is `$SPARK_HOME/jars`, not `$SPARK_HOME/spark/jars`. Copy the connector there on a current release, and use a connector version that matches your MySQL server.

- Add this property to `hive-site.xml`

```xml
<property>
    <name>hive.metastore.schema.verification</name>
    <value>false</value>
</property>
```

Setting schema verification to `false` lets Spark work with a [Hive](/blog/hive-hdp3-apache-spark/) metastore whose schema version does not exactly match what Spark expects.

## Stopping a Spark Cluster

```bash
$SPARK_HOME/sbin/stop-all.sh
```

This stops the master and all workers started from this machine. On Spark 3.x, use `stop-workers.sh` followed by `stop-master.sh`.

## Troubleshooting

If `start-master.sh` fails immediately, the usual cause is `JAVA_HOME` pointing at the wrong directory or a Java version Spark does not support — run `java -version` and check the release notes for your Spark version. If the worker does not appear in the master UI, the usual causes are passwordless SSH not working (test `ssh localhost`) or the worker failing to reach the master on port 7077, which is often a firewall rule. If `spark-shell` starts but jobs hang, check that the worker registered with free cores and memory in the UI.

## Related Reading

- [Installing Apache Spark on Linux](/blog/installing-apache-spark-linux/) — Step-by-step guide to installing Apache Spark 2.1.1 as a standalone cluster on Linux (Ubuntu) — SSH, Java, Scala, SBT, and Maven prerequisites,…
- [SparkSession in Apache Spark](/blog/sparksession-apache-spark/) — What SparkSession is in Apache Spark, how to create it in Scala and Java using the builder pattern, and its important commonly used methods.
- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…

## Key Takeaways

- A standalone Spark cluster needs Java, Scala (for Spark 2.x), passwordless SSH, and the Spark distribution itself.
- Install OpenJDK 8 for Spark 2.x; for Spark 3.x use Java 8, 11, or 17 as the release notes allow.
- The webupd8 PPA and Bintray are no longer available — use apt OpenJDK and the official SBT repository instead.
- In Spark 3.x, `slaves` became `workers`, `start-slaves.sh` became `start-workers.sh`, and the jars directory is `$SPARK_HOME/jars`.
- Verify with `spark-shell` and a small job, and check the master UI at port 8080 to confirm workers registered.
- The Hive connection needs `hive-site.xml` on Spark's classpath and the MySQL connector jar in the jars directory.

## References

[Spark Standalone](http://spark.apache.org/docs/2.1.0/spark-standalone.html)

## Resources

- Apache Spark Documentation — Getting Started — https://spark.apache.org/docs/latest/
- Apache Spark Downloads and Archive — https://spark.apache.org/downloads.html and https://archive.apache.org/dist/spark/
- Apache Spark Documentation — Spark Standalone Mode — https://spark.apache.org/docs/latest/spark-standalone.html
- Apache Spark Documentation — Submitting Applications — https://spark.apache.org/docs/latest/submitting-applications.html
- OpenJDK Downloads — https://openjdk.org/install/

---

*Originally published on nitendratech.com on 2017-06-18, updated 2022-06-06.*
