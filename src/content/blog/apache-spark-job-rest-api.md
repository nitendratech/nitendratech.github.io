---
title: "Submit Apache Spark Job with REST API"
description: "How to submit an Apache Spark job from outside the cluster using the Spark REST API — a curl-based shell script, the submission response, and checking job status by submission ID."
pubDate: 2018-04-29
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "rest-api", "distributed-systems", "batch-processing", "software-engineering"]
image: "/images/featured/apache-spark-job-rest-api.jpg"
imageAlt: "Submit Apache Spark Job with REST API"
---

Trigger a Spark job on demand from outside the cluster through one of two submission paths.

The usual way is `spark-submit` from a machine that has Spark installed and can reach the cluster. But that does not work when the machine triggering the job is a scheduler, a web service, or a CI/CD runner that has no Spark installation and no access to the cluster's filesystem. That is the situation the REST API solves: it lets any program that can make an HTTP request submit a job, using only `curl` and a JSON payload.

Scope: this API belongs to Spark's Standalone cluster manager, on port 6066 by default. It does not apply to YARN or Kubernetes clusters, which have their own submission mechanisms. If you run Spark on YARN, use `spark-submit` with `--master yarn`, or a service such as Apache Livy that exposes a REST interface on top of it.

- **Spark Submit from within the Spark cluster**

Submit from inside the cluster with `spark-submit`:

```bash
#!/bin/bash

$SPARK_HOME/bin/spark-submit \
 --class com.nitendragautam.sparkbatchapp.main.Boot \
--master spark://192.168.133.128:7077 \
--deploy-mode cluster \
--supervise \
--executor-memory 4G \
--driver-memory 4G \
--total-executor-cores 2 \
/home/hduser/sparkbatchapp.jar \
/home/hduser/NDSBatchApp/input \
/home/hduser/NDSBatchApp/output/
```

- **REST API from outside the Spark cluster**

The REST API triggers a job from outside the cluster. Confirm the Spark master is running before submitting.

![Spark Master](/images/spark-master.png)

Figure: Apache Spark Master

## Prerequisites

Before submitting through the REST API, confirm three things. First, the Spark master must be running and reachable at its REST port — by default, the master listens for submissions on port 6066 and for the web UI on port 8080. Second, the application jar must already exist on a path visible to the cluster, because the REST request references the jar by path rather than uploading it. Third, the machine making the request must be able to reach the master host over the network, including through any firewall rules between them.

## Trigger Spark batch job by using Shell Script

Create `submit_spark_job.sh` with these contents and make it executable:

```bash
#!/bin/bash

curl -X POST http://192.168.133.128:6066/v1/submissions/create --header "Content-Type:application/json;charset=UTF-8" --data '{
  "appResource": "/home/hduser/sparkbatchapp.jar",
  "sparkProperties": {
    "spark.executor.memory": "4g",
    "spark.master": "spark://192.168.133.128:7077",
    "spark.driver.memory": "4g",
    "spark.driver.cores": "2",
    "spark.eventLog.enabled": "false",
    "spark.app.name": "Spark REST API201804291717022",
    "spark.submit.deployMode": "cluster",
    "spark.jars": "/home/hduser/sparkbatchapp.jar",
    "spark.driver.supervise": "true"
  },
  "clientSparkVersion": "2.0.1",
  "mainClass": "com.nitendragautam.sparkbatchapp.main.Boot",
  "environmentVariables": {
    "SPARK_ENV_LOADED": "1"
  },
  "action": "CreateSubmissionRequest",
  "appArgs": [
    "/home/hduser/NDSBatchApp/input",
    "/home/hduser/NDSBatchApp/output/"
  ]
}'
```

### What each field means

- `appResource` is the path to the application jar on the cluster filesystem.
- `sparkProperties` carries the same settings you would pass to `spark-submit` as `--conf` flags: memory, cores, master URL, deploy mode, and the application name.
- `spark.submit.deployMode` is `cluster`, which means the driver runs on a worker node instead of the machine that submitted the job. That is what makes this a true fire-and-forget submission — the caller's machine can disconnect after the request.
- `spark.driver.supervise` set to `true` tells the cluster to restart the driver automatically if it fails.
- `mainClass` is the fully qualified name of the class containing the `main` method.
- `appArgs` are the arguments passed to your application's `main` method — here, the input and output paths.
- `clientSparkVersion` must match the Spark version running on the cluster, or the master rejects the request.

A successful submission returns:

```bash
nitendragautam@Nemo: sh submit_spark_job.sh
{
  "action" : "CreateSubmissionResponse",
  "message" : "Driver successfully submitted as driver-20180429125849-0001",
  "serverSparkVersion" : "2.0.1",
  "submissionId" : "driver-20180429125849-0001",
  "success" : true
}
```

The `submissionId` is the handle for everything that follows. Save it, because it is required to check the status and to kill the job if something goes wrong. A robust automation script captures it from the response, for example with `jq`:

```bash
SUBMISSION_ID=$(sh submit_spark_job.sh | jq -r '.submissionId')
echo "Submitted as $SUBMISSION_ID"
```

## Check Status of Spark Job using REST API

Check a job's status with its submission ID:

```bash
curl http://192.168.133.128:6066/v1/submissions/status/driver-20180429125849-0001
{
  "action" : "SubmissionStatusResponse",
  "driverState" : "FINISHED",
  "serverSparkVersion" : "2.0.1",
  "submissionId" : "driver-20180429125849-0001",
  "success" : true,
  "workerHostPort" : "192.168.133.128:38451",
  "workerId" : "worker-20180429124356-192.168.133.128-38451"
}
```

The `driverState` field tells you where the job stands. The states you will see in practice are `SUBMITTED`, `RUNNING`, `FINISHED`, `FAILED`, `KILLED`, and `ERROR`. A polling loop that checks the status every 30 seconds and stops when the state is `FINISHED`, `FAILED`, `KILLED`, or `ERROR` is the standard way to wait for a job from a scheduler or a CI/CD pipeline.

## Killing a Submitted Job

Stop a stuck or mistakenly submitted job with the kill endpoint and the same submission ID:

```bash
curl -X POST http://192.168.133.128:6066/v1/submissions/kill/driver-20180429125849-0001
```

The response reports whether the kill request succeeded. Note that killing the driver stops the application, but it does not clean up output files a job may already have written — a pipeline that can be re-run should write to a fresh output path or clean up partial output before retrying.

## When to Use the REST API — and When Not To

The REST API is most useful when the trigger lives outside the Spark world: an Airflow DAG that starts a batch job, a CI/CD pipeline that runs a nightly ETL, or a small web service that launches jobs on demand. The caller needs no Spark installation, no [Hadoop](/blog/edge-node/) configuration, and no jar on its own disk — only network access to the master and the jar path on the cluster.

It is the wrong tool when you need fine control over the submission, when the job must stream logs back to the caller, or when you run on YARN or Kubernetes, where this endpoint does not exist. It is also unauthenticated by default: anyone who can reach port 6066 can submit jobs, so in a shared network the REST port should sit behind a firewall or a reverse proxy with authentication, and never be exposed to the internet.

## Troubleshooting

If `curl` reports a connection refused error, the master is either not running or not listening on port 6066 — check the master logs and confirm the port with the web UI on port 8080. If the response says the submission failed with a class-not-found error, the jar path in `appResource` is wrong or the jar is not visible from the worker nodes. If the job is accepted but immediately moves to `ERROR`, the driver logs on the worker that ran it usually hold the answer; the `workerHostPort` in the status response tells you which worker to check.

## Related Reading

- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…
- [Starting Apache Spark Application](/blog/starting-apache-spark-application/) — How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data.
- [What is Job Tracker in Apache Hadoop?](/blog/job-tracker-hadoop/) — What the JobTracker daemon does in Hadoop MapReduce v1 — accepting jobs from clients, scheduling and monitoring tasks, tracking TaskTrackers…

## Key Takeaways

- The Spark Standalone REST API on port 6066 lets any HTTP client submit a job without a local Spark installation.
- Submit with `POST /v1/submissions/create`, keep the returned `submissionId`, and poll `GET /v1/submissions/status/<id>` until the driver reaches a terminal state.
- Use `POST /v1/submissions/kill/<id>` to stop a running job.
- This API is specific to the Standalone cluster manager — YARN and Kubernetes need other tools such as Livy or the platform's job API.
- The endpoint is unauthenticated by default, so keep port 6066 behind a firewall.
- The jar must already exist on a path visible to the cluster; the request references it, it does not upload it.

## Resources

- Apache Spark Documentation — Submitting Applications — https://spark.apache.org/docs/latest/submitting-applications.html
- Apache Spark Documentation — Spark Standalone Mode — https://spark.apache.org/docs/latest/spark-standalone.html
- Apache Spark Documentation — Monitoring and Instrumentation (REST API) — https://spark.apache.org/docs/latest/monitoring.html
- Apache Livy — REST API — https://livy.apache.org/docs/latest/rest-api.html

---

*Originally published on nitendratech.com on 2018-04-29, updated 2022-06-06.*
