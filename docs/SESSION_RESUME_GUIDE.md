# Resolution Agent - Session Resume Guide

**Version:** 1.0
**Last Updated:** 2025-10-19
**Purpose:** Help AI agents resume work on the Resolution Agent project

---

## Quick Context

**Project**: Resolution Agent - Configurable AI agent for IT/DevOps incident response

**Status**: Design phase complete, ready for implementation

**Current Task**: Phase 1 MVP implementation (see [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md))

---

## Project Overview

### What is Resolution Agent?

A **self-contained, browser-based AI agent** that:
- Autonomously investigates and resolves IT/DevOps incidents
- Uses **LangGraph** for stateful workflow orchestration
- Integrates with **multiple LLM providers** (OpenAI, Claude, Azure OpenAI) via Vercel AI SDK
- Connects to **supply-chain-api-mcp** via MCP protocol for API interactions
- Runs completely on local dev machine with single command (`./scripts/start.sh`)
- Provides **assistant-ui** (React) browser-based chat interface
- Implements **Level 2 autonomy** (suggests actions, waits for human approval)
- **Learns from successful resolutions** via pattern learning integration

### Why This Project?

The user wanted to build a **configurable agent framework** on top of supply-chain-api-mcp that could:
1. Use MCP tools as a foundation
2. Integrate with LLM APIs for reasoning and decision-making
3. Handle IT/DevOps incident response initially
4. Learn and improve from past resolutions
5. Be easily extended to other use cases

---

## Technology Stack

### Latest 2025 Frameworks (Research-Backed)

Based on web research conducted on 2025-10-19:

| Component | Technology | Why Chosen |
|-----------|-----------|------------|
| **Agent Framework** | LangGraph v0.3+ | Most production-ready (Replit, Uber, Klarna use it), best state management |
| **LLM Integration** | Vercel AI SDK v5 | Multi-provider abstraction, native tool calling, streaming |
| **MCP Client** | @modelcontextprotocol/sdk | Official TypeScript SDK |
| **UI Framework** | assistant-ui | Purpose-built for AI agents, LangGraph integration |
| **Web Framework** | Next.js 15 | Server-side rendering, React 19 support |
| **Runtime** | Node.js 20+ | Modern JavaScript runtime |

### Why NOT Other Frameworks?

- **CrewAI**: Easier to start but less production-ready, built on LangChain (extra dependency), logging issues
- **AutoGen**: Conversation-based (not graph-based), steeper learning curve for our use case
- **Custom React UI**: assistant-ui saves weeks of development time

---

## Architecture Summary

```
Browser (localhost:3000)
  └─ assistant-ui + Next.js
      ↓ HTTP/WebSocket
Agent Backend (localhost:4000)
  └─ Express API
      ├─ LangGraph workflows
      ├─ Vercel AI SDK (OpenAI/Claude/Azure)
      └─ MCP Client
          ↓ stdio transport
supply-chain-api-mcp Server
  └─ 8 MCP tools + Pattern Learning
```

### Key Components

1. **LangGraph Agent Orchestrator**: Manages stateful workflows, coordinates LLM + tools
2. **Vercel AI SDK Integration**: Multi-provider LLM calls with function calling
3. **MCP Client Manager**: Connects to supply-chain-api-mcp via stdio, invokes tools
4. **Workflow Engine**: Parses YAML workflow definitions, compiles to LangGraph graphs
5. **assistant-ui**: Browser-based chat interface with streaming, tool visualization

---

## Documentation Structure

All documentation is in `docs/resolution-agent/`:

| Document | Purpose |
|----------|---------|
| **DESIGN.md** | High-level architecture, technology choices, design rationale |
| **IMPLEMENTATION_PLAN.md** | Detailed phased roadmap with tasks, timelines, code examples |
| **ARCHITECTURE.md** | Technical deep-dive: component design, API specs, data models |
| **WORKFLOWS.md** | IT/DevOps workflow definitions (service down, performance, auth, data errors) |
| **DEVELOPMENT_GUIDE.md** | Setup instructions, running locally, testing, debugging |
| **SESSION_RESUME_GUIDE.md** | This file - for session resumption |

---

## Current Status

### Completed

✅ **Research Phase**:
- Researched latest AI agent frameworks (LangGraph, CrewAI, AutoGen)
- Researched MCP client libraries (@modelcontextprotocol/sdk)
- Researched browser-based AI agent UI frameworks (assistant-ui)
- Researched Vercel AI SDK v5 for LLM integration

✅ **Design Phase**:
- Created comprehensive DESIGN.md (technology choices, architecture)
- Created detailed IMPLEMENTATION_PLAN.md (3-phase roadmap with all tasks)
- Created technical ARCHITECTURE.md (code examples, API specs, data models)
- Created WORKFLOWS.md (4 IT/DevOps workflows with YAML definitions)
- Created DEVELOPMENT_GUIDE.md (setup, running, testing, debugging)
- Created SESSION_RESUME_GUIDE.md (this document)

### In Progress

🔄 **Documentation Finalization**:
- Need to create checkpoint document
- Need to update IMPLEMENTATION_PROGRESS.json
- Need to commit all documentation changes

### Not Started

❌ **Implementation Phase**:
- Project has NOT been created yet (will be separate from supply-chain-api-mcp)
- No code written yet (only design docs)
- Next step: Begin Phase 1 MVP implementation (see IMPLEMENTATION_PLAN.md)

---

## Implementation Roadmap

### Phase 1: MVP Foundation (2 weeks)

1. **Project Scaffolding** (Day 1) - 4 hours
   - Create project structure
   - Set up package.json with dependencies
   - Configure TypeScript, ESLint, Prettier

2. **MCP Client Integration** (Days 1-2) - 6 hours
   - Connect to supply-chain-api-mcp via stdio
   - Discover 8 MCP tools
   - Unit tests

3. **Vercel AI SDK Setup** (Day 2) - 4 hours
   - Multi-provider LLM integration (OpenAI, Claude)
   - Streaming and tool calling

4. **LangGraph Agent Setup** (Days 3-4) - 12 hours
   - Create AgentState schema
   - Implement workflow nodes (classify, investigate, approve, execute)
   - Compile workflows to graphs

5. **Express API Server** (Day 4) - 6 hours
   - HTTP API for chat interface
   - Health check endpoint
   - Graceful shutdown

6. **Next.js + assistant-ui** (Days 5-6) - 8 hours
   - Browser-based chat interface
   - Streaming responses
   - Tool call visualization

7. **Service Down Workflow** (Days 6-7) - 12 hours
   - Complete YAML workflow definition
   - Implement all workflow nodes
   - End-to-end testing

8. **Integration Testing** (Day 8) - 8 hours
   - End-to-end tests
   - Edge case coverage

9. **Documentation & Polish** (Days 9-10) - 12 hours
   - README.md, setup instructions
   - Error handling, logging

**Total**: ~72 hours of development

### Phase 2: Enhanced Workflows (1 week)

- API Performance Degradation workflow
- Auth Failure Diagnosis workflow
- Pattern learning integration
- Workflow visualization in UI

### Phase 3: Advanced Features (2 weeks)

- Multi-agent collaboration
- Slack bot integration
- Resolution history & analytics
- Workflow configuration UI

---

## Key Design Decisions

1. **LangGraph over CrewAI/AutoGen**: Production-ready, best state management, used by major companies
2. **Vercel AI SDK over direct APIs**: Multi-provider abstraction, native tool calling, streaming
3. **assistant-ui over custom UI**: Purpose-built, saves development time, LangGraph integration
4. **stdio transport for MCP**: Perfect for local dev, low latency
5. **Level 2 autonomy**: Agent suggests actions, waits for approval (safety first)
6. **Hybrid workflows (YAML + code)**: Declarative structure, flexible logic
7. **Single shell script setup**: Zero-friction local development

---

## IT/DevOps Workflows

### 1. Service Down Investigation

**Use Case**: Service is completely unreachable or returning 5xx errors

**Steps**:
1. Classify incident (service_down, performance, auth, data)
2. Extract service info (name, URL, endpoints)
3. Check service health (`call_rest_api` → `/health`)
4. Analyze health response (reachable? healthy?)
5. Route based on reachability (network issue vs. service error)
6. Search similar incidents (`search_learned_patterns`)
7. Analyze patterns (common resolutions)
8. Suggest actions (restart, scale, rollback)
9. Await approval ⏸
10. Execute approved actions
11. Verify resolution
12. Save pattern (`save_api_pattern`)
13. Generate incident report

### 2. API Performance Degradation

**Use Case**: Service is reachable but slow/timing out

**Steps**:
1. Classify performance issue (slow, timeout, latency)
2. Measure current performance (response time)
3. Analyze vs. baseline (how far off?)
4. Search performance patterns
5. Suggest diagnostics (which endpoints to test)
6. Execute diagnostics
7. Analyze diagnostics (bottleneck identification)
8. Suggest resolution (caching, optimize query, scale)
9. Await approval ⏸
10. Execute resolution
11. Verify improvement
12. Save pattern

### 3. Auth Failure Diagnosis

**Use Case**: API returns 401/403 errors

**Steps**:
1. Classify auth issue (401 vs. 403)
2. Extract auth info (method, credentials location)
3. Test with credentials
4. Analyze auth response
5. Check token expiration (if JWT)
6. Test different endpoints (endpoint-specific?)
7. Search auth patterns
8. Suggest resolution (refresh token, check format, request permissions)
9. Present resolution steps
10. Save auth pattern

### 4. Data Error Investigation

**Use Case**: API returns incorrect/missing/malformed data

**Steps**:
1. Classify data error (missing, incorrect, malformed, stale)
2. Reproduce data error
3. Analyze response structure (`analyze_rest_response`)
4. Compare with expected schema
5. Search correct usage patterns
6. Analyze correct patterns (what's different?)
7. Test with corrected parameters
8. Verify data correctness
9. Save correct usage pattern

---

## Important Files & Paths

### Documentation

- `docs/resolution-agent/DESIGN.md` - Architecture & technology choices
- `docs/resolution-agent/IMPLEMENTATION_PLAN.md` - Detailed phased roadmap
- `docs/resolution-agent/ARCHITECTURE.md` - Technical deep-dive
- `docs/resolution-agent/WORKFLOWS.md` - IT/DevOps workflow definitions
- `docs/resolution-agent/DEVELOPMENT_GUIDE.md` - Setup & running instructions
- `docs/resolution-agent/SESSION_RESUME_GUIDE.md` - This file

### Future Implementation Files (Not Created Yet)

When implementation begins, the project structure will be:

```
resolution-agent/  (NEW REPOSITORY)
├── src/
│   ├── agent/              # LangGraph workflows
│   │   ├── graphs/         # Workflow graph definitions
│   │   ├── nodes/          # Graph node implementations
│   │   ├── state.ts        # Agent state schema
│   │   └── orchestrator.ts # Main agent orchestrator
│   ├── llm/                # Vercel AI SDK integration
│   │   ├── client.ts       # LLM client wrapper
│   │   ├── prompts.ts      # System prompts
│   │   └── tools.ts        # Tool definitions
│   ├── mcp/                # MCP client
│   │   ├── client.ts       # MCP client manager
│   │   └── tools.ts        # MCP tool wrappers
│   ├── workflows/          # Workflow definitions
│   │   ├── loader.ts       # YAML workflow loader
│   │   ├── executor.ts     # Workflow executor
│   │   └── types.ts        # Workflow types
│   ├── reasoning/          # Analysis and decision logic
│   │   ├── classifier.ts   # Incident classification
│   │   ├── analyzer.ts     # Response analysis
│   │   └── suggester.ts    # Resolution suggestions
│   ├── server/             # Express API server
│   │   ├── index.ts        # Server entry point
│   │   └── routes/         # API routes
│   └── utils/              # Utilities
│       ├── logger.ts       # Winston logger
│       └── config.ts       # Configuration loader
├── ui/                     # Next.js + assistant-ui
│   ├── app/                # Next.js 15 app directory
│   │   ├── page.tsx        # Home page
│   │   ├── layout.tsx      # Root layout
│   │   └── api/            # API routes
│   └── components/         # React components
│       ├── AgentChat.tsx   # Main chat interface
│       ├── ApprovalCard.tsx # Approval UI
│       └── ToolCall.tsx    # Tool call visualization
├── workflows/              # YAML workflow definitions
│   ├── service-down.yaml
│   ├── api-performance.yaml
│   ├── auth-failure.yaml
│   └── data-error.yaml
├── config/                 # Configuration files
│   └── agent.yaml          # Agent configuration
├── scripts/
│   └── start.sh            # Start all services
├── tests/                  # Test files
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Dependencies

### Core Dependencies

```json
{
  "dependencies": {
    "@langchain/langgraph": "latest",
    "@langchain/core": "latest",
    "@langchain/openai": "latest",
    "@langchain/anthropic": "latest",
    "ai": "latest",
    "@ai-sdk/openai": "latest",
    "@ai-sdk/anthropic": "latest",
    "@modelcontextprotocol/sdk": "latest",
    "express": "^4.18.0",
    "cors": "latest",
    "next": "15",
    "react": "19",
    "react-dom": "19",
    "@assistant-ui/react": "latest",
    "zod": "latest",
    "dotenv": "latest",
    "winston": "latest",
    "yaml": "latest"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "latest",
    "@types/react": "latest",
    "@types/express": "latest",
    "tsx": "latest",
    "concurrently": "latest",
    "vitest": "latest",
    "@testing-library/react": "latest",
    "tailwindcss": "latest",
    "eslint": "latest",
    "prettier": "latest"
  }
}
```

---

## Environment Variables

```bash
# LLM Provider
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Agent
AGENT_AUTONOMY_LEVEL=2
AGENT_MAX_STEPS=10
AGENT_TIMEOUT_SECONDS=300

# MCP Server
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Ports
AGENT_PORT=4000
UI_PORT=3000

# Logging
LOG_LEVEL=info
```

---

## Common Questions

### Q: Has implementation started?

**A**: No. Only design documentation has been created. Implementation begins with Phase 1 (see IMPLEMENTATION_PLAN.md).

### Q: Where will the code live?

**A**: In a **new repository** called `resolution-agent`, separate from `supply-chain-api-mcp`. The MCP server will be used as a dependency/library.

### Q: How does the agent use supply-chain-api-mcp?

**A**: The agent's MCP client connects to supply-chain-api-mcp via **stdio transport** (child process). The MCP server exposes 8 tools that the agent can call.

### Q: What's the MVP scope?

**A**:
- Single command to start everything
- LangGraph workflows + Vercel AI SDK + MCP integration
- Browser chat interface (assistant-ui)
- One IT/DevOps workflow (Service Down Investigation)
- Level 2 autonomy (approval required)
- Pattern learning integration

### Q: What's next after documentation?

**A**:
1. Finalize documentation (checkpoint, progress update, commit)
2. Begin Phase 1 implementation (project setup)
3. Follow IMPLEMENTATION_PLAN.md task by task

---

## How to Resume Work

### If You're an AI Agent Resuming This Session

1. **Read this guide first** to get context
2. **Check current status** (see "Current Status" section above)
3. **Review pending tasks**:
   - Create checkpoint document
   - Update IMPLEMENTATION_PROGRESS.json
   - Commit documentation changes
4. **Understand next steps**:
   - After documentation is finalized
   - User may ask to begin Phase 1 implementation
   - Follow IMPLEMENTATION_PLAN.md for task details
5. **Reference documents**:
   - DESIGN.md for architecture decisions
   - ARCHITECTURE.md for technical details
   - WORKFLOWS.md for workflow definitions
   - DEVELOPMENT_GUIDE.md for setup instructions

### If User Asks to Start Implementation

1. Confirm user wants to create new repository
2. Follow Phase 1, Task 1.1 from IMPLEMENTATION_PLAN.md
3. Create project structure
4. Install dependencies
5. Begin with MCP client integration (Task 1.2)

---

## Key Takeaways

✅ **Design is complete** - All architecture documented
✅ **Technology choices validated** - Based on 2025 research
✅ **Implementation roadmap ready** - 3 phases, detailed tasks
✅ **Workflows defined** - 4 IT/DevOps workflows in YAML
✅ **Setup instructions ready** - DEVELOPMENT_GUIDE.md

🔄 **Next: Finalize documentation** (checkpoint, progress, commit)

❌ **Not started: Implementation** - Awaiting user approval to begin Phase 1

---

**Last Updated**: 2025-10-19
**Session ID**: (to be filled by user)
**Agent**: Claude (Sonnet 4.5)
