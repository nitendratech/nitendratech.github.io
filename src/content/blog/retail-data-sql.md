---
title: "Analyze retail DB using Structured Query Language(SQL)"
description: "Load the Cloudera retail database into MySQL and analyze it with SQL — creating the database and user, granting privileges, loading the data, and running analysis queries on orders and customers."
pubDate: 2019-01-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-analytics", "data-engineering"]
image: "/images/featured/retail-data-sql.jpg"
imageAlt: "Analyze retail DB using Structured Query Language(SQL)"
---

In this blog post, we will load the retail data into MySQL instances and analyze it using Structured Query Language (SQL). SQL is one of the most popular languages among developers, data engineers, data scientists, and DBAs.

Working with a real dataset teaches more than reading syntax. The retail database has orders, customers, products, and categories, which is the same shape as the data a data engineer sees in production. The queries below answer business questions, and each one introduces a SQL pattern you will reuse.

## The Data Model for the Retail Database

This retail database is obtained from the tutorial the Cloudera team provided as part of their Big Data Developer training. It has mainly 6 tables.

- Departments
- Categories
- Products
- Order Items
- Orders
- Customers

The tables form a star-like structure. Departments contain categories, categories contain products, and products appear in order items. Orders link to customers, and order items link orders to products. Every analysis query in this post walks that chain with joins.

![Retail Data Model](/images/retail_data_model.png)

## Download the Retail_db Database

[Retail Database SQL File](https://raw.githubusercontent.com/nitendragautam/samp_data_sets/master/retail_data/retail_db.sql)

```bash
cd /tmp
wget https://raw.githubusercontent.com/nitendragautam/samp_data_sets/master/retail_data/retail_db.sql
```

## Create Database retail_db and User retail_dba for This Database

```bash
mysql -u root -padmin
mysql>CREATE database retail_db;
mysql>CREATE user retail_dba identified by 'hadoop';
```

The `CREATE DATABASE` statement creates an empty schema, and the `CREATE USER` statement creates a dedicated account for it. A dedicated account matters: the pipeline connects as `retail_dba`, and that account can only touch the retail database. A pipeline that connects as `root` can drop any database on the server, so never give a pipeline more privilege than it needs.

## Grant the Required Permission to the retail_dba User

```sql
mysql> GRANT ALL ON retail_db.* to retail_dba;
```

## Flush All the Privileges

```sql
mysql> flush privileges;
```

The `FLUSH PRIVILEGES` statement tells MySQL to reload the grant tables, so the new permission takes effect immediately.

## Login into MySQL Using the retail_dba User and Load the retail_db Data

Previously, we had set up the `retail_dba` user using the password `hadoop`. Now we will log in to MySQL using this `retail_dba` user.

```sql
$ mysql -u retail_dba -phadoop

mysql> USE retail_db;
```

## Load the retail_db

Use the directory location where we downloaded the Retail Database `/tmp/retail_db.sql` to load the file in MySQL databases.

```sql
mysql>source /tmp/retail_db.sql;
```

It will load the data into the MySQL instance as a `retail_dba` user.

## Display All the Tables Within the Database

```sql
mysql> show tables;
+---------------------+
| Tables_in_retail_db |
+---------------------+
| categories          |
| customers           |
| departments         |
| order_items         |
| orders              |
| products            |
+---------------------+
6 rows in set (0.00 sec)
```

## Verify the Load Before Analyzing

A load that finishes without an error is not necessarily a complete load. Count the rows in each table and compare the counts against the source before running any analysis.

```sql
mysql> SELECT 'orders' AS table_name, COUNT(*) AS row_count FROM orders
UNION ALL
SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL
SELECT 'customers', COUNT(*) FROM customers;
```

A count of zero in any table means the load failed silently, and every query after it produces a wrong answer. A count that is far below the expected number means the file was truncated during download. This check costs one query and catches the most common load failure.

## Give Me the Unique Order Date in Which Order Status Is Pending Payment State

```sql
 SELECT DISTINCT(Year(order_date)) FROM orders WHERE order_status='PENDING_PAYMENT';
```

The `DISTINCT` keyword removes duplicate years, so the result lists each year that holds at least one pending payment order. This query answers "since when has this problem existed?" and the answer tells you whether pending payments are a recent issue or a long-running one.

## Number of Customers Whose Order Status Is Pending Payment

```sql
mysql> SELECT COUNT(*) as count FROM customers c JOIN orders o ON(c.customer_id=o.order_customer_id) WHERE o.order_status='PENDING_PAYMENT';
+-------+
| count |
+-------+
| 15030 |
+-------+
1 row in set (0.06 sec)
```

The join connects each order to its customer, and the `WHERE` clause keeps only pending payment orders. The count of 15,030 is the number of distinct customers affected, which is the number a business team needs before deciding how to follow up.

## Number of Customers Whose Order Status Is Closed

```sql
mysql> SELECT COUNT(*) as count FROM customers c JOIN orders o ON(c.customer_id=o.order_customer_id) WHERE o.order_status='CLOSED';
+-------+
| count |
+-------+
|  7556 |
+-------+
1 row in set (0.03 sec)
```

Comparing the two counts gives the first business insight: pending payment customers outnumber closed customers two to one. A ratio like that points at a checkout or payment problem, not at normal customer behavior.

## Get Customer Details, and Order Status, Who Live in the State of Texas

```sql
SELECT c.customer_fname,c.customer_lname,o.order_date,o.order_status FROM customers c JOIN orders o ON(c.customer_id=o.order_customer_id) WHERE c.customer_state='TX' LIMIT 20;
```

![Customer Details](/images/customer_details.jpg)

The `LIMIT 20` clause keeps the result readable while you explore. Remove it only when you need the full result, and add an `ORDER BY` clause first, because without one the database returns rows in an arbitrary order.

## Revenue by Department

The next analysis aggregates revenue by department, which is the query a business team asks most often. It joins four tables and sums the order item subtotals.

```sql
SELECT d.department_name, ROUND(SUM(oi.order_item_subtotal), 2) AS revenue
FROM departments d
JOIN categories c ON d.department_id = c.category_department_id
JOIN products p ON c.category_id = p.product_category_id
JOIN order_items oi ON p.product_id = oi.order_item_product_id
GROUP BY d.department_name
ORDER BY revenue DESC;
```

The `GROUP BY` clause collapses the joined rows into one row per department, and `ORDER BY revenue DESC` puts the highest-earning department first. This pattern, join then aggregate then sort, is the core of almost every reporting query.

A revenue table that does not reconcile with the orders table is a red flag. Sum the order item subtotals and compare the result against the sum of the order totals, and investigate any difference before the report goes out. A mismatch usually means an order item points at a product that no longer exists, or a join dropped rows because a foreign key was null.

## Completed Version of the Script

You can find the complete version of the script at the location below.

[load_retail_data_mysql.sh](https://github.com/nitendragautam/blog_tutorials/blob/master/database/load_retail_data_mysql.sh)

To run this script, you can follow the steps below.

- Get the script in your local environment

```bash
cd ~
wget https://gitlab.com/nitendragautam/blog_tutorials/raw/master/database/load_retail_data_mysql.sh
```

- Make the script executable using Change Mode `chmod` command

```bash
cd ~
chmod a+x load_retail_data_mysql.sh
```

- Run the script by passing your MySQL username and password

Syntax: `./load_retail_data_mysql.sh -u <User_Name> -p<Password>`

```bash
cd ~
./load_retail_data_mysql.sh -u root -padmin
```

## Related Reading

- [What are SQL Unions?](/blog/sql-unions/) — SQL UNION explained — how it combines the results of two or more queries into a single result set, UNION vs UNION ALL, and how UNION differs from…
- [SQL Coding Interview Questions for Data Engineers (With Solutions)](/blog/sql-coding-interview-questions/) — SQL coding interview problems for data engineers, with explained solutions for ranking, duplicates, running totals, comparisons, and set logic.
- [Most Useful Database Queries](/blog/learn-database-queries/) — A handy collection of commonly used SQL database queries — listing databases and tables, filtering with WHERE, IN, BETWEEN, and LIKE, joins and…
- [What are Database Indexes?](/blog/database-indexes/) — What a database index is in SQL, how indexes are stored, how to create indexes in MySQL with a worked example, and the types of indexes — unique,…
- [SQL CREATE Table Statement](/blog/sql-create-table-statement/) — CREATE TABLE statement is used to create a new table in a database.
- [What is SQL Alias?](/blog/sql-alias/) — SQL aliases give a temporary name to a column or a table in a query — what they are, how they work, and the syntax for creating column and table…

## Key Takeaways

- Load the retail database into MySQL with a dedicated user that has privileges only on that database.
- Verify the load with row counts before analyzing, because a silent failure produces wrong answers.
- Joins connect orders to customers and products, and aggregation turns those joins into business answers.
- Pending payment customers outnumber closed customers two to one, which points at a payment problem.
- The join, aggregate, and sort pattern covers most reporting queries.

## Resources

- MySQL Tutorial — https://dev.mysql.com/doc/mysql-tutorial-excerpt/8.0/en/
- MySQL CREATE USER Documentation — https://dev.mysql.com/doc/refman/8.0/en/create-user.html
- MySQL GRANT Documentation — https://dev.mysql.com/doc/refman/8.0/en/grant.html
- Cloudera Retail Database — https://github.com/nitendragautam/samp_data_sets

---

*Originally published on nitendratech.com on 2019-01-05, updated 2024-01-23.*
