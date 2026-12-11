---
title: "Inter-Agent Connectivity Explained: How AI Agents Talk to Each Other (MCP, A2A, and Handoffs)"
description: "How AI agents connect to tools and to each other using MCP, Google's A2A protocol, and framework handoffs, and what it means for data platform governance."
pubDate: 2028-02-23
category: "AI & ML Platforms"
author: "nitendratech"
tags: ["data-engineering", "machine-learning", "distributed-systems", "system-design"]
draft: false
---

A single AI agent can answer questions. Real work needs the agent to query a database, call an API, and sometimes hand the task to another agent that knows a different domain. The hard part is not the model. The hard part is connectivity, and the cost of getting it wrong is paid in security risk, runaway compute bills, and systems nobody can debug. This post explains the three ways agents connect today, and where each one fits.

I am learning this area as a data engineer, so the focus below is practical: what connects to what, and what breaks in production.

## The problem connectivity solves

An agent without connections is a text generator. It cannot check today's partition count in the lakehouse. It cannot open a ticket. It cannot ask a finance agent whether a number is correct.

Before standards, every team wrote custom code for every tool. Ten agents and ten tools meant up to one hundred connectors, each with its own authentication and logging. It is the same integration mess we saw before standard table formats. The fix is also the same: agree on a protocol, write the connector once.

There are three connection patterns to understand. They solve different problems, and confusing them is common.

## Pattern 1: MCP connects agents to tools and data

Model Context Protocol (MCP) is an open protocol from Anthropic. It standardizes how an AI application connects to external tools and data sources. Think of it as a standard plug between the agent and the systems around it.

MCP follows a client-server architecture with three participants. The host is the AI application, for example a coding assistant or a chat application. The host creates one client for each server it connects to. The server is a small program that exposes capabilities to the client.

A server can offer three kinds of primitives. Tools are functions the model can call, such as running a SQL query or listing files in a bucket. Resources are data the model can read, such as a table schema or a document. Prompts are reusable interaction templates. The client side can also offer capabilities back to the server, such as sampling, where the server asks the host model to generate text.

Communication uses JSON-RPC 2.0 messages. Two transports are common. Stdio runs the server as a local subprocess and exchanges messages over standard input and output. Streamable HTTP runs the server as a remote service, which is what an enterprise deployment needs, with OAuth-based authorization in the specification.

For a data engineer, the value is direct. One MCP server in front of the lakehouse can expose governed tools like "describe table" and "run read-only query" to every agent in the company. The agent does not get raw database credentials. It gets a narrow, logged, permission-checked interface. That is the same principle as a semantic layer or a data API, applied to agents.

A typical local configuration looks like the following. The host starts the server process and talks to it over stdio.

```json
{
  "mcpServers": {
    "lakehouse": {
      "command": "python",
      "args": ["-m", "lakehouse_mcp_server"],
      "env": {
        "WAREHOUSE": "analytics",
        "READ_ONLY": "true"
      }
    }
  }
}
```

I have separate posts coming on what MCP is, how it compares with function calling, and how to build an MCP server. This post only covers where MCP sits in the bigger connectivity picture.

## Pattern 2: A2A connects agents to other agents

Agent2Agent (A2A) is an open protocol started by Google and now developed as an open standard. It solves a different problem. MCP connects an agent to tools. A2A connects an agent to another agent, where the other agent is an independent system with its own logic, memory, and owner.

The key design choice in A2A is opacity. The calling agent does not see how the remote agent works inside. It sees a published Agent Card, which is a JSON document describing the agent's identity, endpoint, skills, and authentication requirements. Discovery is simple. The client fetches the card from a well-known URL on the agent's domain, reads what the agent can do, and then sends tasks to the endpoint listed in the card.

Work in A2A is organized as tasks. The client sends a message, the remote agent works on the task, and it can stream status updates back using Server-Sent Events (SSE). The transport is HTTP, and the payload format is JSON-RPC 2.0 in the core binding, with gRPC and HTTP+JSON bindings also defined in newer specification versions. Authentication is declared in the Agent Card, and the server must authenticate every incoming request.

A simplified Agent Card looks like the following.

```json
{
  "protocolVersion": "0.3.0",
  "name": "Data Quality Agent",
  "description": "Checks pipeline freshness and row-count anomalies.",
  "url": "https://agents.example.com/data-quality",
  "capabilities": { "streaming": true },
  "skills": [
    {
      "id": "check-freshness",
      "name": "Check table freshness",
      "description": "Reports whether a table landed on schedule."
    }
  ],
  "authentication": { "schemes": ["bearer"] }
}
```

The data platform example is easy to see. A reporting agent owned by the finance team needs to know if yesterday's revenue table is trustworthy. Instead of reaching into the data platform directly, it delegates to the data quality agent owned by the platform team. Each team keeps ownership of its agent, its data access, and its audit trail. This is domain ownership, the same idea behind data mesh, applied to agents.

## Pattern 3: Framework handoffs connect agents inside one application

The third pattern lives inside a single application. Frameworks such as the OpenAI Agents SDK, LangGraph, CrewAI, and AutoGen let one agent pass work to another agent in the same codebase and process.

In the OpenAI Agents SDK, this is called a handoff. A triage agent decides that a billing question belongs to a billing specialist agent, and control of the conversation moves to that specialist. The alternative pattern in the same SDK is agents as tools, where a manager agent stays in control and calls specialist agents as bounded helpers. LangGraph models the same idea as a graph, where nodes are agents or functions and edges decide the next step, with shared state passed along. CrewAI organizes agents into crews with roles and tasks. AutoGen focuses on conversational agents that message each other.

Handoffs are the simplest option and the right starting point. There is no network protocol to implement, no discovery problem, and debugging stays inside one process with one trace. The limitation is also clear. Handoffs only work when one team owns all the agents. The moment an agent must call another team's system, or a vendor's agent, an in-process handoff is not enough. That is where A2A earns its place.

## Comparison table

| Question | MCP | A2A | Framework handoffs |
|---|---|---|---|
| Connects | Agent to tools and data | Agent to agent | Agent to agent, same app |
| Discovery | Server configured in host | Agent Card at well-known URL | Defined in code |
| Transport | Stdio or streamable HTTP | HTTP with JSON-RPC 2.0, SSE streaming | In-process function calls |
| Authentication | OAuth for remote servers | Declared in Agent Card, per request | Application's own auth |
| State | Session between client and server | Task lifecycle with status updates | Shared state in the framework |
| Best for | Governed tool and data access | Cross-team or cross-vendor delegation | One team, one application |

The three patterns compose. A realistic enterprise setup uses all of them. Inside one application, a supervisor agent hands off to specialists. Each specialist uses MCP servers to reach tools and data under governance. When a task crosses a team boundary, the application delegates through A2A to the other team's agent.

## Production Trade-offs & Pitfalls

**Authentication and trust boundaries.** An agent with a tool is an identity with permissions. Treat it that way. Give MCP servers narrow scopes, read-only by default for data access, and authenticate every A2A request. The failure mode is an agent quietly holding broad warehouse credentials because it was convenient during development.

**Prompt injection through tools.** Tool output is untrusted input. A document or table comment that contains instructions can steer the model. Validate tool results, and never let tool output directly trigger writes or payments without a check.

**Cost loops.** Agents calling agents can loop. Two agents delegating back and forth burn tokens and time with no progress. Set maximum turns, maximum delegation depth, and a budget per task. In data terms, this is the same discipline as a query timeout and a cost cap on a warehouse.

**Observability.** A multi-agent run without tracing is undebuggable. Log every tool call, handoff, and A2A task with a shared trace ID, the inputs, and the outputs. When a number in a report is wrong, we need to answer which agent produced it, from which table, at what time. That is lineage, and it matters as much here as it does in a pipeline.

**Latency budgets.** Each hop adds model calls. A chain of five agents can take minutes. Decide the latency budget first, then decide how many agents the design can afford. Often the correct answer is one agent with good tools, not five agents with a protocol between them.

**When not to adopt.** Do not add A2A because it is new. If one team owns the whole workflow, framework handoffs are simpler and cheaper to operate. Do not build an MCP server for a tool only one script uses. Standards pay off when many consumers connect to the same capability. Below that scale, they are overhead.

## Why this matters for data engineers

Agents are becoming consumers of data platforms, next to dashboards, notebooks, and applications. The connectivity layer decides whether that consumption is governed or chaotic. MCP gives us a standard place to enforce read-only access, row-level security, query limits, and audit logging for agent traffic. A2A gives domain teams a way to publish agent capabilities without giving away direct data access.

We have seen this movie before. Self-service BI without governance produced dashboard sprawl. Agents without governed connectivity will produce the same sprawl, faster, and with write access. The platform team's job is to build the paved road early: standard servers, standard cards, standard tracing.

## Related Reading

- [What Is Retrieval-Augmented Generation (RAG)?](/blog/what-is-retrieval-augmented-generation/)
- [What Are Large Language Models (LLM)?](/blog/what-is-large-language-modelsllm/)
- [Learn Microservices](/blog/learn-microservices/)
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/)
- [Metadata Governance in Big Data](/blog/metadata-governance-bigdata/)
- [Data Observability in the Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/)
- [Security in Big Data](/blog/security-bigdata/)

## Key Takeaways

- MCP connects agents to tools and data, A2A connects agents to other agents across team boundaries, and framework handoffs connect agents inside one application.
- Discovery differs by pattern: configured servers for MCP, published Agent Cards for A2A, and code for handoffs.
- The three patterns compose in one architecture, and the right choice depends on ownership boundaries, not on which protocol is newest.
- Treat every agent as an identity with permissions, cap turns and cost, and trace every hop with lineage-grade logging.
- For data platforms, governed agent connectivity is the new data API layer, and building it early prevents agent sprawl.

## Resources

- Model Context Protocol documentation — https://modelcontextprotocol.io/docs/2025-03-26/learn/architecture
- Agent2Agent (A2A) Protocol specification — https://a2a-protocol.org/v0.3.0/specification/
- OpenAI Agents SDK: Orchestration and handoffs — https://developers.openai.com/api/docs/guides/agents/orchestration
- LangGraph documentation — https://langchain-ai.github.io/langgraph/
