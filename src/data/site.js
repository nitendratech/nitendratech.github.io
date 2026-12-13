// ── Single source of truth for site facts ─────────────────────────────
// Edit facts here (jobs, skills, stats, contact) and every page updates.

export const profile = {
  name: 'Nitendra Gautam',
  headline:
    'Lead Data Engineer | Scalable Data & AI/ML Platforms (AWS, Spark, Databricks | Cloud Data Lakes)',
  summary:
    'Nitendra Gautam (@nitendratech) is a Lead Data/Software Engineering Leader in Little Elm, Texas, with 14+ years building scalable cloud and private-cloud data platforms across banking, telecom, and healthcare — including AI/ML implementation, cloud migration, and mentoring 15+ engineers.\n\nHis work includes automated regulatory reporting pipelines saving $5M+ annually, cutting batch processing time, and a petabyte-scale Databricks-on-AWS lakehouse with 3x price-performance. Earlier, he built data lake platforms at AT&T processing billions of records daily and a 360-degree customer analytics platform at Verizon.\n\nHe holds a Master\'s in Computer Science and a Graduate Certificate in Statistics from North Dakota State University, and an AI strategy certificate from MIT Sloan.',
  motto: 'Sharing knowledge with the world.',
  email: 'nitendratech@gmail.com',
  linkedin: 'https://www.linkedin.com/in/nitendragautam',
  linkedinLabel: 'linkedin.com/in/nitendragautam',
  facebook: 'https://www.facebook.com/nitendratech',
  instagram: 'https://www.instagram.com/nitendratech/',
  phone: '214.843.0317',
  location: 'Little Elm, TX',
};

export const stats = [
  { end: 14, suffix: '+', label: 'Years of Experience' },
  { end: 8, prefix: '$', suffix: 'M+', label: 'Cost Savings Delivered' },
  { end: 500, suffix: 'M+', label: 'Records Processed Daily' },
  { end: 15, suffix: '+', label: 'Engineers Mentored' },
];

// NOTE: percentages are indicative, carried over from the earlier
// portfolio site — review and adjust here in one place.
export const skills = [
  { name: 'Apache Spark' },
  { name: 'Databricks' },
  { name: 'AWS' },
  { name: 'Delta Lake / Lakehouse' },
  { name: 'Python' },
  { name: 'SQL' },
  { name: 'Big Data Analytics' },
  { name: 'Apache Airflow' },
  { name: 'Trino' },
  { name: 'Kubernetes' },
  { name: 'Docker' },
  { name: 'Terraform' },
  { name: 'RDBMS' },
  { name: 'NoSQL' },
  { name: 'Machine Learning' },
];
export const timeline = [
  {
    dates: 'May 2020 – Present',
    title: 'Lead Data Engineer',
    org: 'JPMorgan Chase · Texas',
    points: [
      'Automated regulatory reporting pipelines over TB/PB-scale data, saving $5M+/yr',
      'Cut batch processing 88% (~4 hours to under 30 minutes) via Spark and SQL optimisation',
      'Architected a petabyte-scale Databricks-on-AWS lakehouse with 3x price-performance gain',
      'Mentored 15+ engineers; mentees delivered projects and earned promotions',
      'Data Tech Stars Q2 2024 — Software Engineering Innovation Award (Data Platform team)',
    ],
    tags: ['Spark', 'Databricks', 'AWS', 'Kubernetes', 'Kafka'],
  },
  {
    dates: 'Jan 2018 – Mar 2020',
    title: 'Data Lake Platform Architect / Developer',
    org: 'AT&T · Texas',
    points: [
      'Built pipelines processing billions of records daily (TV viewership, CDR, IoT, roaming)',
      'Migrated 400 TB across data lake clusters with minimal downtime',
      'Improved analytics and reporting performance by 20%',
    ],
    tags: ['Spark', 'Hadoop', 'Hive', 'SQL'],
  },
  {
    dates: 'Oct 2015 – Dec 2017',
    title: 'Big Data Developer',
    org: 'Verizon · Texas',
    points: [
      'Built a 360-degree customer platform from 2M+ device logs, saving $3M/yr',
      'Prototyped real-time KPI monitoring with Kafka and Spark Streaming',
      'Cut SDLC time by 50% with automated CI/CD pipelines',
    ],
    tags: ['Spark', 'Kafka', 'Hadoop', 'ETL'],
  },
  {
    dates: 'May 2015 – Oct 2015',
    title: 'Hadoop / Big Data Developer',
    org: 'United Healthcare · Texas',
    points: [
      'Built a fraud detection platform on a 50-node Hadoop cluster',
      'Spark ETL ingesting 500M+ healthcare records daily for BI reporting',
    ],
    tags: ['Spark', 'Hadoop'],
  },
  {
    dates: 'Sep 2014 – May 2015',
    title: 'Big Data Developer',
    org: 'Cox Communications · Georgia',
    points: [
      'Real-time log analytics engine processing 2 TB of logs per day',
      'Benchmarked an 11-node Cassandra cluster under production-like load',
    ],
    tags: ['Cassandra', 'Spark', 'Hadoop'],
  },
  {
    dates: 'Aug 2011 – Sep 2014',
    title: 'Big Data / Graduate Research Assistant',
    org: 'North Dakota State University · Fargo, ND',
    points: [
      'Predictive rainfall models from satellite imagery for NSF-funded agriculture research',
      'Machine learning on NDVI vegetation data across three departments',
    ],
    tags: ['Python', 'R', 'Machine Learning'],
  },
  {
    dates: 'Jan 2010 – Apr 2010',
    title: 'Process & Data Quality Analyst',
    org: 'DPO Thailand · Thailand',
    points: [
      'Statistical process and root-cause analysis for production quality',
      'Lean Six Sigma KPI tracking and data quality improvement',
    ],
    tags: ['Statistics', 'Six Sigma'],
  },
];

export const education = [
  {
    year: '2018',
    title: 'Master of Science in Computer Science',
    org: 'North Dakota State University · Fargo, ND',
  },
  {
    year: '2014',
    title: 'Graduate Certificate in Statistics',
    org: 'North Dakota State University · Fargo, ND',
  },
  {
    year: '2026',
    title: 'Artificial Intelligence: Implications for Business Strategy',
    org: 'MIT Sloan School of Management, Cambridge, MA',
    link: '/docs/mit-certificate.pdf',
    linkLabel: 'View certificate (PDF)',
  },
];

// The six stable top-level categories. Slugs are used in URLs.
export const categories = [
  { name: 'Data Engineering', slug: 'data-engineering', sub: 'Spark, Lakehouse, Pipelines, Streaming, Observability' },
  { name: 'AI & ML Platforms', slug: 'ai-ml-platforms', sub: 'GenAI & Agents, RAG & Vector Search, ML-Ready Data' },
  { name: 'Cloud & Architecture', slug: 'cloud-architecture', sub: 'AWS, Databricks, Kubernetes, Cost & Scale' },
  { name: 'Core Tech & Programming', slug: 'core-tech-programming', sub: 'Linux, SQL & Databases, Hadoop, CS Fundamentals' },
  { name: 'Engineering Leadership', slug: 'engineering-leadership', sub: 'Mentoring, Migrations, Career, Interviews' },
  { name: 'General Technology', slug: 'general-technology', sub: 'General technology topics that do not fit the other categories' },
  { name: 'Non-Technical', slug: 'non-technical', sub: 'Non-technical posts — life, observations, and everything outside technology' },
];
