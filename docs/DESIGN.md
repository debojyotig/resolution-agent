# Resolution Agent - Design Document

**Version:** 1.0
**Last Updated:** 2025-10-19
**Status:** Design Phase

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Vision & Goals](#vision--goals)
3. [Architecture Overview](#architecture-overview)
4. [Technology Stack](#technology-stack)
5. [Design Decisions](#design-decisions)
6. [System Components](#system-components)
7. [Data Flow](#data-flow)
8. [Configuration](#configuration)
9. [Security Considerations](#security-considerations)
10. [Future Enhancements](#future-enhancements)

---

## Executive Summary

The **Resolution Agent** is a configurable AI-powered assistant designed to autonomously investigate and resolve IT/DevOps incidents. Built on top of the Model Context Protocol (MCP), it leverages the supply-chain-api-mcp server to interact with external APIs, learn from successful resolutions, and continuously improve its problem-solving capabilities.

### Key Highlights

- **Self-Contained Local Setup**: Single command to start MCP server + agent backend + web UI
- **Modern AI Stack**: LangGraph for workflows, Vercel AI SDK for LLM integration
- **Multi-LLM Support**: OpenAI, Anthropic Claude, Azure OpenAI (configurable)
- **Browser-Based UI**: React chat interface with real-time streaming
- **Level 2 Autonomy**: Suggests actions, waits for human approval
- **Pattern Learning**: Learns from successful resolutions to improve over time

---

## Vision & Goals

### Vision

Create a **general-purpose resolution agent framework** that can be configured for any domain (IT/DevOps, customer support, data analysis, etc.) through workflow definitions and MCP tool integration, while maintaining human oversight and learning from every interaction.

### Primary Goals

1. **Rapid Local Development**: Developer can run entire system on laptop with one command
2. **Intelligent Incident Response**: Autonomously investigate IT/DevOps issues using API calls
3. **Human-in-the-Loop**: Level 2 autonomy - suggests actions, waits for approval
4. **Multi-LLM Flexibility**: Support OpenAI, Claude, Azure OpenAI with simple config changes
5. **Continuous Learning**: Learn from successful resolutions via pattern learning integration
6. **Extensible Architecture**: Easy to add new workflows, tools, and capabilities

### Non-Goals (for MVP)

- ❌ Production deployment infrastructure (focus on local dev)
- ❌ Multi-user support / authentication (single developer use case)
- ❌ Slack/Discord integration (will be added in Phase 2)
- ❌ Level 4 autonomy / full automation (starts with Level 2)

---

## Architecture Overview

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     Browser (localhost:3000)                  │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  assistant-ui (React Chat Interface)                   │  │
│  │  - Streaming messages                                  │  │
│  │  - Tool call visualization                            │  │
│  │  - Approval buttons (Level 2 autonomy)                │  │
│  └────────────────────┬───────────────────────────────────┘  │
└───────────────────────┼──────────────────────────────────────┘
                        │ HTTP/WebSocket
┌───────────────────────▼──────────────────────────────────────┐
│              Agent Backend (localhost:4000)                   │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  LangGraph Agent Orchestrator                        │    │
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────┐ │    │
│  │  │ Reasoning  │  │ Workflow     │  │ Tool        │ │    │
│  │  │ Engine     │→│ Executor     │→│ Coordinator │ │    │
│  │  └────────────┘  └──────────────┘  └─────────────┘ │    │
│  └──────────────────┬────────────────────┬─────────────┘    │
│                     │                    │                   │
│  ┌──────────────────▼──────────┐  ┌─────▼───────────────┐   │
│  │  Vercel AI SDK              │  │  MCP Client         │   │
│  │  - OpenAI API               │  │  (@modelcontext     │   │
│  │  - Claude API               │  │   protocol/sdk)     │   │
│  │  - Azure OpenAI             │  │                     │   │
│  └─────────────────────────────┘  └─────┬───────────────┘   │
└───────────────────────────────────────────┼──────────────────┘
                                            │ stdio transport
┌───────────────────────────────────────────▼──────────────────┐
│            supply-chain-api-mcp Server                        │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  MCP Tools (8 total)                                   │  │
│  │  • call_rest_api          • analyze_rest_response     │  │
│  │  • call_graphql           • save_api_pattern          │  │
│  │  • introspect_graphql     • search_learned_patterns   │  │
│  │  • explore_rest_patterns  • get_service_stats         │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Pattern Learning Engine (SQLite)                      │  │
│  └────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

### System Layers

1. **Presentation Layer** (Browser)
   - assistant-ui React components
   - Real-time streaming chat
   - Tool call visualization
   - Approval UI for Level 2 autonomy

2. **Agent Layer** (Node.js Backend)
   - LangGraph workflow orchestration
   - Vercel AI SDK for LLM calls
   - MCP client for tool invocation
   - State management and memory

3. **Tool Layer** (MCP Server)
   - supply-chain-api-mcp server
   - 8 MCP tools for API interaction
   - Pattern learning and storage

---

## Hybrid Architecture Approach

### Research-Driven Decision

After analyzing Anthropic's [claude-quickstarts/customer-support-agent](https://github.com/anthropics/claude-quickstarts/tree/main/customer-support-agent), we discovered a **simpler, faster path** to MVP:

**Customer Support Agent Architecture:**
- ✅ Next.js 15 + Vercel AI SDK only
- ✅ No LangGraph, no Express backend
- ✅ Custom shadcn/ui components (not assistant-ui)
- ✅ Simple Next.js API routes
- ✅ Direct `streamText` calls with native tool calling
- ✅ 1-week implementation time

**Why This Matters:**
The customer-support-agent is **production-ready** but **significantly simpler** than our original LangGraph-first design, yet still provides:
- Real-time streaming chat
- Tool calling via Vercel AI SDK
- Multi-model support (Claude, GPT-4)
- Clean, maintainable codebase

### Two-Phase Hybrid Strategy

We'll adopt a **hybrid approach** that starts simple but prepares for complexity:

#### **Phase 1: Simplified MVP (Week 1)**

**Use customer-support-agent as template**, but adapt for general-purpose use:

```
Next.js 15 App
├── app/api/chat/route.ts       # Vercel AI SDK streamText
├── app/page.tsx                # Chat interface
├── components/                 # Custom shadcn/ui (no assistant-ui)
├── lib/
│   ├── mcp-client.ts          # MCP stdio client
│   ├── mcp-to-vercel.ts       # Convert MCP tools → Vercel format
│   └── schema-converter.ts    # JSON Schema → Zod
└── config.ts                   # LLM provider, layout config
```

**What we build:**
- ✅ Free-flow conversation with Claude/GPT-4
- ✅ MCP tool integration (8 supply-chain-api tools)
- ✅ Multi-API querying and data correlation
- ✅ Dynamic API onboarding via MCP
- ✅ GitHub private repo search (with PAT)
- ✅ Configurable LLM provider (OpenAI, Claude, Azure)
- ✅ Real-time streaming responses
- ✅ Tool call visualization

**What we DON'T build yet:**
- ❌ LangGraph workflows
- ❌ Level 2 autonomy (approval dialogs)
- ❌ Stateful multi-step workflows
- ❌ Workflow pause/resume
- ❌ Express backend

**Timeline**: 5-7 days

#### **Phase 2: Enhanced Workflows (When Needed)**

Add LangGraph **only when** we need:
- Human approval workflows (Level 2 autonomy)
- Multi-step investigations with state persistence
- Workflow branching based on intermediate results
- Agent memory across conversations
- Complex orchestration patterns

**Integration approach:**
```typescript
// app/api/chat/route.ts - Phase 2
import { createLangGraphWorkflow } from '@/lib/langgraph';

export async function POST(req: Request) {
  const { messages, workflowType } = await req.json();

  // Simple conversations use Vercel AI SDK directly
  if (workflowType === 'simple') {
    return streamText({ model, messages, tools });
  }

  // Complex workflows use LangGraph
  if (workflowType === 'investigation') {
    const workflow = createLangGraphWorkflow('service-down');
    return workflow.stream(messages);
  }
}
```

### Decision Matrix: When to Use What

| Use Case | Phase 1 (Vercel AI SDK) | Phase 2 (LangGraph) |
|----------|------------------------|---------------------|
| **Free-flow Q&A** | ✅ Perfect fit | ❌ Overkill |
| **API exploration** | ✅ Direct tool calls | ❌ Unnecessary |
| **Data correlation** | ✅ Multi-tool usage | ❌ Over-engineered |
| **Pattern search** | ✅ Single tool call | ❌ Too complex |
| **Service investigation with approval** | ⚠️ Limited | ✅ Required |
| **Multi-step workflow with state** | ⚠️ Challenging | ✅ Ideal |
| **Resume after pause** | ❌ Not possible | ✅ Built-in |

### Benefits of Hybrid Approach

1. **Faster MVP**: 1 week instead of 2 weeks
2. **Simpler Codebase**: ~70% less code for MVP
3. **Lower Barrier**: Easier for contributors to understand
4. **Flexible Future**: Can add LangGraph incrementally
5. **Proven Pattern**: Customer-support-agent validates architecture

### What Changes from Original Design

| Aspect | Original Design | Hybrid MVP | Phase 2 (Future) |
|--------|----------------|-----------|------------------|
| **Framework** | LangGraph from day 1 | Vercel AI SDK only | Add LangGraph when needed |
| **Backend** | Express server | Next.js API routes | Keep Next.js or add Express |
| **UI** | assistant-ui | Custom shadcn/ui | Keep custom or switch |
| **Workflows** | YAML + LangGraph | Direct streamText | LangGraph for complex flows |
| **Timeline** | 2 weeks | 1 week | +1 week per workflow |
| **Complexity** | High | Low | Medium |

---

## Technology Stack

### Why We Chose These Technologies

Our technology choices are based on **production-readiness**, **developer experience**, **ecosystem maturity**, and **research into Anthropic's quickstart patterns**.

### Core Stack (MVP Phase 1)

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| **LLM Integration** | Vercel AI SDK v5 | `ai` ^3.2.38 | Multi-provider abstraction, native tool calling, streaming |
| **MCP Client** | @modelcontextprotocol/sdk | latest | Official TypeScript SDK for MCP |
| **UI Components** | shadcn/ui | latest | Customizable, accessible components (like customer-support-agent) |
| **Web Framework** | Next.js | 15 | App router, API routes, React 19, SSR |
| **Runtime** | Node.js | 20+ | Modern JavaScript runtime |
| **Language** | TypeScript | 5.x | Type safety, better DX |
| **Styling** | Tailwind CSS | 3.x | Utility-first CSS framework |
| **Schema Validation** | Zod | latest | Runtime type checking for tool parameters |

### Additional Stack (Phase 2 - Future)

| Component | Technology | When To Add | Rationale |
|-----------|-----------|-------------|-----------|
| **Agent Framework** | LangGraph v0.3+ | Complex workflows needed | Best-in-class stateful workflows, Level 2 autonomy |
| **Backend** | Express 4.x (optional) | API needs grow | Separate from Next.js if needed |
| **UI Library** | assistant-ui (optional) | Better agent UX desired | Purpose-built for AI agents |

### Development Tools

| Tool | Purpose |
|------|---------|
| **tsx** | TypeScript execution without build step |
| **Vite** | Fast frontend bundling |
| **Concurrently** | Run multiple processes (MCP + backend + UI) |
| **Zod** | Runtime schema validation |
| **Winston** | Structured logging |

### Why NOT Other Frameworks?

| Framework | Why We Didn't Choose It |
|-----------|------------------------|
| **CrewAI** | Built on LangChain (extra dependency), logging issues, less production-ready |
| **AutoGen** | Conversation-based (not graph-based), steeper learning curve for our use case |
| **LangChain** | LangGraph (built on LangChain) is more suitable for stateful workflows |
| **Custom React UI** | assistant-ui is purpose-built for agents, saves development time |

---

## Design Decisions

### 1. LangGraph for Agent Orchestration

**Decision**: Use LangGraph as the core agent framework.

**Rationale**:
- **Stateful workflows**: Best-in-class state management for multi-step processes
- **Graph-based**: Visual representation of agent decision flow (debuggable with LangGraph Studio)
- **Production-ready**: Used by major companies (Replit, Uber, Klarna)
- **Human-in-the-loop**: Native support for approval workflows (Level 2 autonomy)
- **Cyclical graphs**: Can handle retry logic, error recovery, iterative refinement

**Alternatives Considered**:
- CrewAI: Easier to start but less production-ready, logging issues
- AutoGen: Conversation-based model doesn't fit our graph-based workflow needs
- Custom solution: Would take months to build equivalent state management

### 2. Vercel AI SDK for LLM Integration

**Decision**: Use Vercel AI SDK v5 for all LLM interactions.

**Rationale**:
- **Multi-provider**: One API for OpenAI, Claude, Azure OpenAI (switch via config)
- **Tool calling**: Native function calling with automatic tool execution
- **Streaming**: Built-in streaming support for real-time responses
- **Type safety**: Full TypeScript support with Zod schemas
- **MCP integration**: Direct support for MCP tools (as of SDK v5)

**Alternatives Considered**:
- Direct LLM APIs: Requires separate integration for each provider
- LangChain LLM wrappers: Extra abstraction layer, not needed with Vercel AI SDK

### 3. stdio Transport for MCP

**Decision**: Use stdio (standard input/output) for MCP communication.

**Rationale**:
- **Local dev**: Perfect for single-machine setup (no network overhead)
- **Simple**: No HTTP server configuration needed
- **Fast**: Low latency communication
- **Process management**: Easy to start/stop with Node.js child_process

**Alternatives Considered**:
- HTTP transport: Overkill for local dev, adds latency
- WebSocket: More complex, unnecessary for stdio-capable setup

**Future**: Will add HTTP/SSE transport option for distributed deployments in Phase 4.

### 4. assistant-ui for Chat Interface

**Decision**: Use assistant-ui (open-source React library) for chat UI.

**Rationale**:
- **Purpose-built**: Designed specifically for AI agent chat interfaces
- **LangGraph integration**: First-class support for LangGraph workflows
- **Rich features**: Streaming, tool visualization, citations, memory
- **Open source**: No vendor lock-in, MIT license
- **React ecosystem**: Works seamlessly with Next.js

**Alternatives Considered**:
- Custom React UI: Would take weeks to build equivalent functionality
- Gradio/Streamlit: Python-based, not suitable for TypeScript stack
- Langflow: Low-code UI builder, not suitable for programmatic agent

### 5. Level 2 Autonomy (Suggest & Approve)

**Decision**: Start with Level 2 autonomy - agent suggests actions, waits for human approval.

**Rationale**:
- **Safety**: Prevents unintended API calls or destructive actions
- **Trust building**: Users see what agent is doing before it executes
- **Learning**: Human feedback improves agent over time
- **Compliance**: Many organizations require human oversight for production changes

**Autonomy Levels**:
- Level 1: Read-only (no actions)
- **Level 2: Suggest actions, wait for approval** ← MVP starts here
- Level 3: Act autonomously with post-hoc notification
- Level 4: Full autonomy (future enhancement)

### 6. Hybrid Workflow Definition (YAML + Code)

**Decision**: Use YAML for workflow structure, TypeScript for complex logic.

**Rationale**:
- **Declarative**: YAML makes workflow structure clear and readable
- **Flexible**: TypeScript code handles complex conditions, API interactions
- **Version control**: YAML workflows are easy to diff and review
- **Hot reload**: Can reload workflows without restarting agent

**Example**:
```yaml
# workflows/service-down.yaml
name: Service Down Investigation
description: Investigate why a service is down
steps:
  - name: check_service_health
    type: tool_call
    tool: call_rest_api
    approval_required: false

  - name: analyze_response
    type: reasoning
    llm_prompt: "Analyze the health check response..."
    approval_required: false

  - name: restart_service
    type: tool_call
    tool: call_rest_api
    approval_required: true  # Requires approval
```

### 7. Single Shell Script for Local Dev

**Decision**: Provide `start.sh` script that starts all components with one command.

**Rationale**:
- **Developer experience**: Zero-friction local development
- **Process orchestration**: Uses `concurrently` to run MCP + backend + UI
- **Port management**: Automatically assigns ports (3000, 4000, 5000)
- **Browser launch**: Opens browser automatically to http://localhost:3000

**Implementation**:
```bash
#!/bin/bash
# scripts/start.sh

# Start MCP server (stdio), agent backend (port 4000), UI (port 3000)
npx concurrently \
  "npm run mcp:dev" \
  "npm run agent:dev" \
  "npm run ui:dev"
```

---

## System Components

### 1. LangGraph Agent Orchestrator

**Responsibilities**:
- Execute workflow graphs (defined in YAML + TypeScript)
- Manage agent state across steps
- Handle human-in-the-loop approvals
- Coordinate between LLM, MCP tools, and reasoning logic

**Key Classes**:
- `AgentGraph`: Defines the workflow graph structure
- `StateManager`: Manages agent state and memory
- `ApprovalHandler`: Handles Level 2 autonomy approvals

**Example Workflow Graph**:
```typescript
// src/agent/graphs/service-down.ts
import { StateGraph } from "@langchain/langgraph";

const workflow = new StateGraph({
  channels: {
    messages: [],
    incident: {},
    actions: [],
    approvals: []
  }
});

workflow
  .addNode("classify_incident", classifyIncidentNode)
  .addNode("investigate_api", investigateApiNode)
  .addNode("wait_for_approval", approvalNode)
  .addNode("execute_fix", executeFixNode)
  .addEdge("classify_incident", "investigate_api")
  .addConditionalEdges("investigate_api", shouldWaitForApproval, {
    approve: "wait_for_approval",
    execute: "execute_fix"
  });
```

### 2. Vercel AI SDK Integration

**Responsibilities**:
- Abstract LLM provider differences (OpenAI, Claude, Azure)
- Handle tool calling (function calling)
- Stream LLM responses to UI
- Manage conversation context and memory

**Key Functions**:
```typescript
// src/llm/client.ts
import { generateText, streamText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';

export async function callLLM(
  provider: 'openai' | 'claude' | 'azure',
  prompt: string,
  tools: Tool[]
) {
  const model = getModel(provider);

  return await generateText({
    model,
    messages: [{ role: 'user', content: prompt }],
    tools,
    maxSteps: 5  // Multi-step tool calling
  });
}

function getModel(provider: string) {
  switch (provider) {
    case 'openai': return openai('gpt-4-turbo');
    case 'claude': return anthropic('claude-3-5-sonnet-20241022');
    case 'azure': return azure('gpt-4');
  }
}
```

### 3. MCP Client Manager

**Responsibilities**:
- Connect to supply-chain-api-mcp server via stdio
- Discover available MCP tools
- Invoke tools with proper parameter mapping
- Handle tool results and errors

**Key Classes**:
```typescript
// src/mcp/client.ts
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export class MCPClientManager {
  private client: Client;

  async connect(serverCommand: string, args: string[]) {
    const transport = new StdioClientTransport({
      command: serverCommand,
      args
    });

    this.client = new Client({ name: 'resolution-agent', version: '1.0.0' });
    await this.client.connect(transport);

    // Discover tools
    const { tools } = await this.client.listTools();
    console.log(`Connected to MCP server with ${tools.length} tools`);
  }

  async callTool(name: string, args: any) {
    return await this.client.callTool({ name, arguments: args });
  }
}
```

### 4. Workflow Engine

**Responsibilities**:
- Parse YAML workflow definitions
- Compile workflows to LangGraph graphs
- Execute workflow steps (tool calls, reasoning, approvals)
- Handle errors and retry logic

**Workflow Schema**:
```yaml
name: string
description: string
initial_state: object
steps:
  - name: string
    type: tool_call | reasoning | approval | condition
    tool?: string
    llm_prompt?: string
    approval_required?: boolean
    next_step?: string | condition
```

### 5. Reasoning Engine

**Responsibilities**:
- Classify incident types (service down, performance issue, auth failure)
- Analyze API responses and errors
- Generate resolution suggestions
- Learn from successful resolutions

**Key Functions**:
```typescript
// src/reasoning/analyzer.ts
export async function classifyIncident(description: string): Promise<IncidentType> {
  const result = await callLLM('openai', `
    Classify this incident: "${description}"

    Categories:
    - service_down: Service is completely unreachable
    - performance: Service is slow or timing out
    - auth_failure: Authentication or authorization errors
    - data_error: Incorrect or missing data

    Return JSON: { type: string, confidence: number, reasoning: string }
  `);

  return JSON.parse(result.text);
}
```

### 6. assistant-ui Chat Interface

**Responsibilities**:
- Render streaming chat messages
- Display tool calls with parameters
- Show approval buttons for Level 2 actions
- Visualize agent reasoning steps

**Key Components**:
```typescript
// ui/components/AgentChat.tsx
import { Thread, AssistantRuntimeProvider } from "@assistant-ui/react";

export function AgentChat() {
  const runtime = useAgentRuntime(); // Connects to backend

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread />
    </AssistantRuntimeProvider>
  );
}
```

---

## Data Flow

### 1. User Message Flow

```
User types message in browser
  → assistant-ui sends HTTP POST to /api/chat
    → Express backend receives message
      → LangGraph agent starts workflow execution
        → Vercel AI SDK calls LLM (OpenAI/Claude)
          → LLM returns tool calls
            → MCP client invokes supply-chain-api-mcp tools
              → Tool result returned to LangGraph
                → LLM analyzes result, generates response
                  → Response streamed back to browser
                    → assistant-ui displays message
```

### 2. Tool Call Flow with Approval

```
LLM decides to call tool (e.g., restart service)
  → LangGraph checks if approval_required: true
    → If yes:
      → Agent state set to AWAITING_APPROVAL
      → Browser displays approval UI with tool details
      → User clicks "Approve" or "Reject"
      → Backend updates state to APPROVED/REJECTED
      → If APPROVED:
        → MCP client calls tool
        → Result returned to LLGraph
        → Workflow continues
    → If no:
      → Tool called immediately
```

### 3. Pattern Learning Flow

```
Workflow completes successfully
  → Agent extracts successful API call patterns
  → Calls save_api_pattern MCP tool
    → supply-chain-api-mcp stores pattern in SQLite
      → Future workflows can search_learned_patterns
        → Agent suggests similar solutions faster
```

---

## Configuration

### Environment Variables

```bash
# .env
# LLM Provider (openai | claude | azure)
LLM_PROVIDER=openai

# OpenAI Configuration
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo

# Claude Configuration
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_DEPLOYMENT=gpt-4

# Agent Configuration
AGENT_AUTONOMY_LEVEL=2  # 1=read-only, 2=approve, 3=notify, 4=full
AGENT_MAX_STEPS=10
AGENT_TIMEOUT_SECONDS=300

# MCP Server Configuration
MCP_SERVER_COMMAND=node
MCP_SERVER_ARGS=dist/index.js

# Logging
LOG_LEVEL=info  # debug | info | warn | error
```

### Agent Configuration

```yaml
# config/agent.yaml
name: DevOps Resolution Agent
version: 1.0.0
description: Autonomous IT/DevOps incident resolution assistant

llm:
  provider: ${LLM_PROVIDER}  # from env
  model: ${OPENAI_MODEL}
  temperature: 0.7
  max_tokens: 4000

autonomy:
  level: 2  # Level 2: Suggest & Approve
  require_approval_for:
    - write_operations
    - destructive_actions
    - cost_incurring_actions

workflows:
  enabled:
    - service-down-investigation
    - api-performance-analysis
    - auth-failure-diagnosis

mcp:
  servers:
    - name: supply-chain-api
      command: node
      args: [dist/index.js]
      transport: stdio

learning:
  enabled: true
  min_confidence_to_suggest: 0.7
  pattern_storage: sqlite
```

---

## Security Considerations

### 1. API Key Management

- **Environment Variables**: All API keys stored in `.env` (never committed)
- **Secrets Manager**: Production will use AWS Secrets Manager / Azure Key Vault
- **Rotation**: Keys should be rotated every 90 days

### 2. MCP Tool Permissions

- **Read-only by default**: Most tools are read-only (introspection, search)
- **Approval required**: Write operations require explicit approval
- **Audit log**: All tool calls logged with timestamps, parameters, results

### 3. Level 2 Autonomy Safety

- **No auto-execution**: Agent never executes write operations without approval
- **Timeout**: Approval requests expire after 5 minutes
- **Abort**: User can abort workflow at any time

### 4. Data Privacy

- **Local storage**: All data stays on developer's machine
- **No telemetry**: No data sent to external services (except LLM APIs)
- **Pattern anonymization**: Learned patterns do not store sensitive data

---

## Skills Integration

### Overview

The Resolution Agent leverages **Anthropic Skills** to maintain implementation quality and provide dynamic, context-aware guidance during development. Skills are folders of instructions, scripts, and resources that Claude loads dynamically to improve performance on specialized tasks.

### What are Skills?

Skills extend Claude's capabilities through:
- **Dynamic instruction sets** loaded on demand via `/skill` command in Claude Code
- **YAML frontmatter + Markdown** format for structured guidance
- **Self-contained packages** with instructions, examples, and best practices
- **WebFetch integration** to pull latest documentation and specs

### Key Skills for Development

#### 1. **mcp-builder** - MCP Integration Guide

**Purpose**: Guide developers through creating high-quality MCP client integrations

**When to use**:
- Before implementing MCP client (Phase 1, Days 1-2)
- During tool conversion (JSON Schema → Zod)
- When testing MCP integration effectiveness

**What it provides**:
- **Agent-centric design principles**: Build for workflows, not just API endpoints
- **4-phase development workflow**: Research → Implementation → Review → Evaluation
- **Best practices** for:
  - Tool design (high-impact workflows over simple API wrappers)
  - Response formats (concise vs detailed, JSON vs Markdown)
  - Error handling (actionable, LLM-friendly messages)
  - Pagination and character limits (optimize for limited context)
  - Schema conversion (JSON Schema → Zod)
- **Quality checklists**: Ensure implementation meets standards
- **Evaluation frameworks**: Test tool effectiveness with realistic scenarios

**Example invocation**:
```bash
/skill mcp-builder
```
Then ask: "Guide me through implementing MCP client integration for supply-chain-api-mcp using stdio transport"

#### 2. **skill-creator** - Custom Workflow Development

**Purpose**: Help developers create custom Resolution Agent skills for domain-specific workflows

**When to use**:
- Creating api-investigator skill (Phase 2)
- Creating incident-responder skill (Phase 2)
- Creating pattern-learner skill (Phase 2)

**What it provides**:
- Skill structure specification (folder layout, SKILL.md format)
- YAML frontmatter requirements
- Instruction writing guidelines
- Example patterns and templates

### Custom Skills Roadmap

As the project matures, we'll create these custom skills:

#### Phase 2 Custom Skills

1. **api-investigator** - API Exploration & Correlation
   ```yaml
   name: api-investigator
   description: Guide for exploring APIs, correlating data across services, and analyzing response patterns
   ```
   **Capabilities**:
   - Query multiple supply-chain APIs in sequence
   - Correlate data across services (e.g., member accumulator discrepancies)
   - Analyze API response structures
   - Suggest data relationship patterns

2. **incident-responder** - IT/DevOps Incident Workflows
   ```yaml
   name: incident-responder
   description: Structured workflows for IT/DevOps incident investigation and resolution
   ```
   **Capabilities**:
   - Service down investigation workflows
   - Performance degradation analysis
   - Auth failure diagnosis
   - Data error investigation

3. **pattern-learner** - Resolution Pattern Management
   ```yaml
   name: pattern-learner
   description: Guide for discovering, analyzing, and applying learned resolution patterns
   ```
   **Capabilities**:
   - Search learned patterns effectively
   - Analyze pattern relevance and confidence
   - Save successful resolutions
   - Suggest pattern-based solutions

### Benefits of Skills-Driven Development

1. **Higher Quality**: mcp-builder ensures MCP integration follows best practices
2. **Faster Development**: Pre-built guidance reduces trial-and-error
3. **Better Documentation**: Skills document workflows as executable code
4. **Easier Onboarding**: New developers install skills and get instant guidance
5. **Consistency**: All implementations follow same patterns
6. **Dynamic Updates**: Skills fetch latest specs via WebFetch

### Skills vs. Traditional Documentation

| Aspect | Traditional Docs | Anthropic Skills |
|--------|------------------|------------------|
| **Format** | Static markdown files | Dynamic, executable instructions |
| **Updates** | Manual, may become stale | Can fetch latest specs via WebFetch |
| **Usage** | Passive reference | Active guidance during development |
| **Integration** | Separate from workflow | Integrated into Claude Code |
| **Context** | Generic examples | Project-specific, context-aware |
| **Discovery** | Search documentation | Invoke when needed via `/skill` |

### Installation

Developers should install the Anthropic Skills plugin before starting:

```bash
# Add skills marketplace
/plugin marketplace add anthropics/skills

# Install example skills (includes mcp-builder)
/plugin install example-skills@anthropic-agent-skills
```

### Integration with GitHub Service

Skills can leverage the supply-chain-api-mcp GitHub service to fetch latest documentation:

**Example**:
```bash
/skill mcp-builder
```
Then ask: "Use the GitHub service to fetch the latest MCP TypeScript SDK documentation from modelcontextprotocol/typescript-sdk and guide me through stdio transport setup"

This ensures developers always work with up-to-date information from official sources.

### Design Rationale

**Why use skills instead of traditional documentation?**

1. **Active vs Passive**: Skills actively guide during implementation, not just reference material
2. **Context-Aware**: Skills understand the specific task and provide relevant guidance
3. **Always Current**: Skills can fetch latest specs, reducing documentation drift
4. **Executable**: Skills are code that runs, not just text to read
5. **Discoverable**: Skills surface best practices when you need them
6. **Composable**: Skills can build on each other (e.g., skill-creator creates new skills)

---

## Future Enhancements

### Phase 2 (Weeks 3-4)

- **Slack/Discord Integration**: Bot interface for team collaboration
- **Multi-agent Workflows**: Investigator agent + Resolver agent coordination
- **Advanced Pattern Learning**: Suggest workflow improvements based on history
- **Workflow Visualization**: Real-time graph visualization of agent decisions

### Phase 3 (Month 2)

- **Level 3 Autonomy**: Act autonomously with post-hoc notifications
- **Distributed MCP**: Connect to multiple MCP servers (HTTP transport)
- **Claude Code Integration**: Use as MCP tool within Claude Code
- **Resolution Playbooks**: Template workflows for common incidents

### Phase 4 (Month 3+)

- **Level 4 Autonomy**: Full autonomous operation for trusted workflows
- **Multi-tenant Support**: Support for team accounts and role-based access
- **Production Deployment**: Kubernetes deployment, monitoring, alerting
- **Custom Tool Development**: SDK for building custom MCP tools

---

## Conclusion

The Resolution Agent represents a **modern, production-ready approach** to building AI-powered automation assistants. By leveraging the latest 2025 frameworks (LangGraph, Vercel AI SDK, MCP) and maintaining a strong focus on **developer experience** (single-command setup) and **safety** (Level 2 autonomy), we create a system that is both powerful and trustworthy.

The self-contained architecture ensures rapid iteration during development, while the extensible design allows for easy expansion to production use cases. Pattern learning integration ensures the agent continuously improves, learning from every successful resolution.

---

**Next Steps**: See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for detailed phased roadmap.
