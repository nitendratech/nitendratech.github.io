---
title: "Running Spring Boot Application from a Command Line"
description: "How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly with the Spring Boot Maven plugin."
pubDate: 2021-05-03
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Spring Boot"
draft: false
tags: ["java", "software-engineering", "web-development"]
image: "/images/featured/spring-boot-app-command-line.jpg"
imageAlt: "Running Spring Boot Application from a Command Line"
---

So, you have started learning the Spring Boot application. But you are still trying to figure out how to run Spring Boot from the command line. There are many ways to do this. Since I am using Apache Maven as the build tool, I would be using this as a sample. If you are using any other build tool like Gradle, these steps would be different.

Running from the command line matters because servers, containers, and CI pipelines have no IDE. A jar that starts with one command is the unit you deploy, and the command line is where you verify it works.

## Maven Plugin in POM.XML

Your project pom.xml needs the Spring Boot [Maven](/blog/apache-maven/) plugin in order to run a Spring Boot application as a jar file. If your project does not have this plugin, add it to the pom.xml below the list of project dependencies.

```xml
<build>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
        </plugin>
    </plugins>
</build>
```

This plugin does two jobs. It repackages the compiled classes into an executable jar with an embedded server, and it provides the `spring-boot:run` goal that launches the application directly from Maven. Without it, `mvn package` produces a plain jar that cannot start on its own.

You can create a sample Spring project by yourself or clone the one I have on GitHub in a folder of your choice. This project already has this build plugin in the pom.xml file.

```bash
git clone https://github.com/nitendragautam/SpringProjects.git
Cloning into 'SpringProjects'...
remote: Enumerating objects: 9, done.
remote: Counting objects: 100% (9/9), done.
remote: Compressing objects: 100% (8/8), done.
remote: Total 136 (delta 1), reused 3 (delta 1), pack-reused 127
Receiving objects: 100% (136/136), 93.63 KiB | 1.70 MiB/s, done.
Resolving deltas: 100% (27/27), done.
```

Now go to the spring-boot-rest folder location and download all the dependencies using the Maven command `mvn install` or `mvn package`.

```bash
cd SpringProjects/spring-boot-rest
mvn install
```

Once the project is built, you will see a jar file named `spring-boot-rest-0.0.1.jar` generated at the target folder.

## Option 1: Using the java -jar Command

We can use the `java -jar <jar_path>` command to run the Spring Boot app from the command line. Run this command from the root location of the project.

```bash
spring-boot-rest % pwd
/../SpringProjects/spring-boot-rest

java -jar target/spring-boot-rest-0.0.1.jar
```

This will run the app on port 8199 as defined in the `src/main/resources/application.properties` file. You have to change this file if you want to run the Spring application on any other port. Spring Boot uses 8080 as the default port.

```bash
java -jar target/spring-boot-rest-0.0.1.jar

  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::        (v1.5.4.RELEASE)

2020-05-01 18:45:25.865  INFO 97701 --- [           main] com.nitendragautam.Boot                 : Starting Boot v0.0.1 on Nitendras-MacBook-Pro.local with PID 97701
2020-05-01 18:45:26.896  INFO 97701 --- [           main] s.b.c.e.t.TomcatEmbeddedServletContainer : Tomcat initialized with port(s): 8199 (http)
```

The banner and the startup log confirm the application is up. The log line that names the port is the one to check first when a service does not respond: if the port in the log does not match the port your client calls, the request never arrives.

Command-[line arguments](/blog/command-line-arguments-bash-script/) override the packaged configuration without editing any file. `java -jar target/spring-boot-rest-0.0.1.jar --server.port=9000` starts the same jar on port 9000, and `--spring.profiles.active=prod` selects the production profile. This is how the same artifact runs in development, staging, and production with different settings.

## Option 2: Using Maven

One can use the `mvn spring-boot:run` command to run your Spring Boot application. Make sure that you are in the project root folder before executing this command.

```bash
mvn spring-boot:run
```

```bash
 % mvn spring-boot:run
[INFO] Scanning for projects...
[INFO]
[INFO] ----------------< com.nitendragautam:spring-boot-rest >-----------------
[INFO] Building spring-boot-rest 0.0.1
[INFO] --------------------------------[ jar ]---------------------------------
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::        (v1.5.4.RELEASE)

2020-05-01 18:55:50.135  INFO 97749 --- [  restartedMain] com.nitendragautam.Boot                  : Starting Boot on Nitendras-MacBook-Pro.local with PID 97749
```

The `run` goal compiles the project and starts it in the same step, which makes it the fastest way to test a change during development. The `[ restartedMain]` thread in the log shows that Spring Boot DevTools is active, so the application restarts automatically when a class changes. That convenience belongs in development only. A production deployment should always use the packaged jar from Option 1, because the jar is a fixed artifact that you can test, version, and roll back.

## When to Use Each Option

Use `mvn spring-boot:run` while you are writing code. It skips the packaging step, so the feedback loop is short. Use `java -jar` for everything else: local integration testing, CI verification, Docker images, and production. A Docker image copies the jar and starts it with `java -jar`, and a CI pipeline builds the jar once and promotes the same artifact through each environment. Building a different artifact per environment is a common source of "works on my machine" failures.

A jar started with `java -jar` stops when the terminal closes, so a long-running service needs a process manager. Run it in the background with `nohup java -jar app.jar &` for a quick test, and register it as a systemd service for anything permanent. A service definition restarts the application after a crash and after a reboot, which a background shell job never does.

## Common Failure Modes

Three failures appear most often. First, a port already in use: the log reports that the embedded Tomcat failed to start because another process holds the port. Find the process or pass `--server.port` with a free port. Second, a missing dependency at runtime: the application starts and then fails with a `ClassNotFoundException`, which usually means the jar was built without the Spring Boot Maven plugin repackaging step. Third, a profile mismatch: the application starts on the wrong database because the active profile points at development settings. Print the active profile in the startup log and verify it before trusting the service.

Note that the example output in this post shows Spring Boot 1.5.4, an older release. The commands are the same in current versions, but the embedded container class names in the log and the default Java version requirements have changed. Check the version in your own `pom.xml` when a log line does not match what you see here.

## Related Reading

- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [How to Send Email from Linux Command Line on Linux?](/blog/email-linux-command-line/) — How to send email from the Linux command line with the mail command — adding a subject and body, sending file contents, and using the -c and -b…
- [Options in Scala](/blog/options-scala/) — What the Option data type is in Scala — Some and None — and how to use it with flatMap, pattern matching, and Map lookups to avoid…
- [Installing Apache Spark on Linux](/blog/installing-apache-spark-linux/) — Step-by-step guide to installing Apache Spark 2.1.1 as a standalone cluster on Linux (Ubuntu) — SSH, Java, Scala, SBT, and Maven prerequisites,…

## Key Takeaways

- The Spring Boot Maven plugin repackages the project into an executable jar and provides the `spring-boot:run` goal.
- `java -jar target/<name>.jar` runs the packaged artifact and is the right choice for testing, containers, and production.
- `mvn spring-boot:run` compiles and launches in one step and is the fastest option during development.
- Command-line arguments such as `--server.port` and `--spring.profiles.active` override packaged configuration without editing files.
- Build the jar once and promote the same artifact through every environment.

## Resources

- Spring Boot Documentation — https://docs.spring.io/spring-boot/docs/current/reference/html/
- Spring Boot Maven Plugin Documentation — https://docs.spring.io/spring-boot/docs/current/maven-plugin/reference/htmlsingle/
- Spring Boot Application Properties Reference — https://docs.spring.io/spring-boot/docs/current/reference/html/application-properties.html
- Apache Maven Documentation — https://maven.apache.org/guides/index.html

---

*Originally published on nitendratech.com on 2021-05-03, updated 2022-06-06.*
