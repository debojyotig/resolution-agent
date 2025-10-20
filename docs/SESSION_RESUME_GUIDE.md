# Resolution Agent - Session Resume Guide

**Version:** 1.0
**Last Updated:** 2025-10-19
**Purpose:** Help AI agents resume work on the Resolution Agent project

---

## Quick Context

**Project**: Resolution Agent - General-purpose AI agent for API exploration and data correlation

**Status**: Design phase complete with **hybrid architecture approach**, ready for implementation

**Current Task**: Phase 1 Simplified MVP (1 week) - Vercel AI SDK only, no LangGraph yet (see [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md))

---

## Project Overview

### What is Resolution Agent?

A **browser-based general-purpose AI agent** that:
- **Free-flow conversation** for API exploration and data correlation
- Uses **Vercel AI SDK** for multi-step tool calling (MVP Phase 1)
- Adds **LangGraph** later for stateful workflows requiring approval (Phase 2)
- Integrates with **multiple LLM providers** (OpenAI, Claude, Azure) via Vercel AI SDK
- Connects to **supply-chain-api-mcp** via MCP protocol for API interactions
- Runs on local dev machine with single command (`npm run dev`)
- Provides **shadcn/ui** (React) browser-based chat interface
- **Dynamic API onboarding** via MCP (add APIs without code changes)
- **Pattern learning** via supply-chain-api-mcp tools

### Why This Project?

The user wanted to build a **general-purpose agent** on top of supply-chain-api-mcp that could:
1. Use MCP tools for API exploration and data correlation
2. Support any use case (not just IT/DevOps)
3. Allow free-flow conversation
4. Query multiple supply-chain APIs and correlate data
5. Dynamically onboard new APIs via MCP
6. Search GitHub private repos (with PAT) for code examples
7. Configure LLM provider via settings

### Hybrid Architecture Approach

**Research-Driven Decision**: After analyzing Anthropic's [customer-support-agent](https://github.com/anthropics/claude-quickstarts/tree/main/customer-support-agent) production implementation, we adopted a **two-phase hybrid strategy**:

**Phase 1 (Week 1)**: Simplified MVP with Vercel AI SDK only
- Use customer-support-agent as template
- Direct tool calling via `streamText` with `maxSteps: 10`
- Custom shadcn/ui components (NOT assistant-ui)
- Next.js 15 API routes (NO Express server)
- **NO LangGraph** - keep it simple!

**Phase 2 (Future)**: Add LangGraph only when needed
- Complex stateful workflows requiring human approval
- Level 2 autonomy patterns
- Multi-step workflows with state persistence

---

## Technology Stack

### MVP Phase 1 (Week 1)

Based on research of Anthropic's customer-support-agent (2025-10-20):

| Component | Technology | Why Chosen |
|-----------|-----------|------------|
| **LLM Integration** | Vercel AI SDK v5 (`ai` package) | Multi-provider abstraction, native tool calling, streaming, `maxSteps` for multi-step usage |
| **MCP Client** | @modelcontextprotocol/sdk | Official TypeScript SDK for stdio transport |
| **UI Components** | shadcn/ui | Customizable, accessible (same as customer-support-agent) |
| **Web Framework** | Next.js 15 | App router, API routes, React 19, SSR |
| **Schema Validation** | Zod | Runtime type checking for tool parameters (JSON Schema → Zod converter) |
| **Runtime** | Node.js 20+ | Modern JavaScript runtime |

### Phase 2 (Future)

| Component | Technology | When to Add |
|-----------|-----------|-------------|
| **Agent Framework** | LangGraph v0.3+ | When complex stateful workflows needed |
| **UI Framework** | assistant-ui (optional) | When LangGraph workflow visualization needed |

### Why Simplified MVP First?

**Research findings** from customer-support-agent:
- ✅ Production Anthropic agent uses **Vercel AI SDK only** (no LangGraph)
- ✅ Uses **Next.js API routes** (no Express backend)
- ✅ Uses **custom shadcn/ui** (no assistant-ui)
- ✅ Simple `streamText` calls with native tool calling
- ✅ `maxSteps` parameter handles multi-step tool usage

**Decision**: Start simple, add complexity only when needed

---

## Architecture Summary

### Phase 1 Simplified Architecture

```
Browser (localhost:3000)
  └─ Next.js 15 App + shadcn/ui
      ↓ HTTP (fetch)
Next.js API Route (/api/chat)
  └─ Vercel AI SDK streamText
      ├─ Model: Claude/GPT-4
      ├─ Tools: MCP tools converted to Vercel format
      └─ MCP Client (stdio)
          ↓ stdio transport (child process)
supply-chain-api-mcp Server
  └─ 8 MCP tools + Pattern Learning
```

### MCP Conversion Process (Core Innovation)

**Problem**: MCP tools use JSON Schema, Vercel AI SDK expects Zod schemas.

**Solution**: Three-layer conversion architecture:

1. **MCP Client Singleton** (`lib/mcp-client.ts`)
   - Connects via stdio transport
   - Discovers tools dynamically
   - Manages single connection

2. **Schema Converter** (`lib/schema-converter.ts`)
   - Converts JSON Schema → Zod
   - Handles all types (string, number, boolean, object, array, enum)
   - Marks optional vs required properties

3. **Tool Wrapper** (`lib/mcp-to-vercel.ts`)
   - Wraps MCP tools as Vercel AI SDK tools
   - Executes via MCP client
   - Parses JSON responses

See [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for complete implementation code.

### Key Components (Phase 1)

1. **Vercel AI SDK streamText**: Multi-provider LLM with native tool calling, streaming
2. **MCP Conversion Layer**: Automatic JSON Schema → Zod → Vercel AI SDK format
3. **Next.js API Routes**: Simple POST endpoint, no Express needed
4. **shadcn/ui Components**: Custom chat UI, tool call visualization

---

## Using GitHub Service for Research

### Why Use GitHub Service?

The supply-chain-api-mcp project includes a **GitHub service** via MCP that allows coding agents to:
- Fetch latest documentation from Anthropic repositories
- Research implementation patterns from production codebases
- Stay current with MCP protocol updates
- Explore quickstart projects (like customer-support-agent)

**Key Benefit**: Always get the latest code and docs, avoiding outdated information.

### Example Research Patterns

#### 1. Researching customer-support-agent Implementation

**When**: Before starting Phase 1 implementation

**How**:
```typescript
// Use MCP GitHub tools to fetch repository information
const githubTools = {
  'get_repository': // Fetch anthropics/claude-quickstarts repo info
  'list_directory': // List customer-support-agent directory contents
  'get_file_contents': // Read package.json, README.md, app/api/chat/route.ts
};
```

**What to look for**:
- Dependencies in package.json (Vercel AI SDK version, React version)
- Project structure (app/, components/, lib/ organization)
- API route implementation (streamText usage patterns)
- UI component patterns (shadcn/ui usage)
- Environment variable configuration

**Example from this project**:
We used GitHub service to research customer-support-agent and discovered:
- Uses Vercel AI SDK v3.2.38 (NO LangGraph!)
- Uses Next.js 14.2.5 with app router
- Uses custom shadcn/ui components (NO assistant-ui)
- Simple streamText calls with maxSteps parameter

This research fundamentally changed our architecture from LangGraph-first to simplified Vercel AI SDK approach.

#### 2. Staying Current with MCP Protocol

**When**: During MCP client implementation (Task 1.2)

**How**:
```typescript
// Fetch latest MCP TypeScript SDK docs
const mcpDocs = await githubTools.get_file_contents({
  owner: 'modelcontextprotocol',
  repo: 'typescript-sdk',
  path: 'README.md'
});
```

**What to look for**:
- Latest API changes
- New features or deprecations
- Updated best practices
- Example code patterns

#### 3. Exploring Anthropic Quickstarts

**When**: Need inspiration for specific features

**Repositories to explore**:
- `anthropics/claude-quickstarts` - Production-ready examples
- `anthropics/anthropic-sdk-typescript` - Official SDK
- `anthropics/courses` - Educational resources

**Example queries**:
```bash
# List all quickstart projects
list_directory({owner: 'anthropics', repo: 'claude-quickstarts', path: '/'})

# Explore specific quickstart
get_file_contents({owner: 'anthropics', repo: 'claude-quickstarts', path: 'customer-support-agent/README.md'})
```

### Best Practices for GitHub Research

1. **Start with README files** - Get overview before diving into code
2. **Check package.json first** - Understand dependencies and versions
3. **Look for recent commits** - Ensure code is actively maintained
4. **Read actual implementation** - Don't just rely on documentation
5. **Compare multiple examples** - Look for common patterns

### Integrating Research into Development

**Before implementing a feature**:
1. Use GitHub service to fetch latest example code
2. Analyze the implementation patterns
3. Adapt patterns to your project
4. Document your learnings (update design docs)

**Example workflow**:
```typescript
// 1. Research
const customerSupportAgent = await fetchGitHubRepo('anthropics/claude-quickstarts', 'customer-support-agent');

// 2. Analyze
const patterns = analyzePatterns(customerSupportAgent);
// Found: Vercel AI SDK only, no LangGraph, shadcn/ui

// 3. Adapt
updateArchitecture(patterns);
// Decision: Use simplified MVP approach

// 4. Document
updateDesignDocs({
  approach: 'hybrid',
  phase1: 'Vercel AI SDK only',
  phase2: 'Add LangGraph when needed'
});
```

### When to Use GitHub Service

| Scenario | When to Research | What to Look For |
|----------|------------------|------------------|
| **Starting new feature** | Before implementation | Proven patterns from Anthropic repos |
| **Stuck on implementation** | When encountering issues | Similar implementations, workarounds |
| **Choosing technologies** | During design phase | Production usage examples |
| **Updating dependencies** | During maintenance | Latest versions, breaking changes |
| **Learning best practices** | Anytime | Official examples, recommended patterns |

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

### Phase 1: Simplified MVP (5-7 days)

**Day 1**:
- **Morning** (2 hours): Project Scaffolding
  - Clone customer-support-agent template
  - Install additional dependencies (MCP SDK, winston)
  - Configure .env.local
- **Afternoon** (3 hours): MCP Client Singleton
  - Implement `lib/mcp-client.ts`
  - Connect via stdio transport
  - Unit tests

**Day 2**:
- **Morning** (3 hours): JSON Schema → Zod Converter
  - Implement `lib/schema-converter.ts`
  - Handle all types (string, number, boolean, object, array, enum)
  - Unit tests
- **Afternoon** (3 hours): MCP → Vercel Tool Converter
  - Implement `lib/mcp-to-vercel.ts`
  - Wrap MCP tools as Vercel AI SDK tools
  - Unit tests

**Day 3**:
- **Morning** (4 hours): Chat API Route with System Prompt
  - Implement `app/api/chat/route.ts`
  - Use streamText with maxSteps: 10
  - Multi-provider selection (OpenAI, Claude)
- **Afternoon** (6 hours): Chat UI Adaptation
  - Adapt `app/page.tsx` for general-purpose use
  - Create `components/ChatInterface.tsx` using shadcn/ui
  - Start `components/ToolCallCard.tsx`

**Day 4**:
- **Morning** (6 hours): Complete UI Components
  - Finish `components/MessageList.tsx`
  - Complete `components/ToolCallCard.tsx`
  - Test streaming and tool visualization
- **Afternoon** (3 hours): Settings & Configuration
  - Implement `config/settings.ts`
  - Optional: `components/SettingsPanel.tsx`

**Day 5** (6 hours): Integration Testing & Validation
- Write integration tests (`tests/integration/chat-flow.test.ts`)
- Manual testing of general-purpose use cases:
  - API exploration
  - Data correlation
  - Pattern discovery
  - Multi-step tool usage
  - Tool call visualization

**Days 6-7** (10 hours): Documentation & Polish
- Write comprehensive README.md
- Document environment variables
- Polish UI styling (tool cards, loading states, errors)
- Add Winston logger for MCP client
- Error boundaries and graceful failures
- Code comments

**Total**: ~46 hours of development (1 week)

### Phase 2: LangGraph Integration (Future, 1-2 weeks)

**When to start**: Only when you need stateful workflows with approval gates

- LangGraph setup and state management
- IT/DevOps workflows with human approval
- Workflow visualization UI
- Pattern learning enhancement

### Phase 3: Production Features (Future, 2-3 weeks)

**Prerequisites**: Phase 2 completed

- Multi-agent collaboration
- Slack/Teams bot integration
- Resolution history & analytics dashboard
- Dynamic workflow configuration UI
- Deployment & security (Vercel, auth, RBAC)

---

## Key Design Decisions

1. **Hybrid Architecture (Simplified MVP first)**: Start with Vercel AI SDK only, add LangGraph later when needed
2. **customer-support-agent as template**: Use proven Anthropic production patterns instead of building from scratch
3. **Vercel AI SDK over direct APIs**: Multi-provider abstraction, native tool calling, streaming, `maxSteps` for multi-step
4. **shadcn/ui over assistant-ui**: Customizable components, same as customer-support-agent
5. **Next.js API routes over Express**: Simpler stack, fewer moving parts
6. **stdio transport for MCP**: Perfect for local dev, low latency, child process management
7. **MCP Conversion Process**: Three-layer architecture (Client Singleton → Schema Converter → Tool Wrapper) for automatic JSON Schema → Zod → Vercel format
8. **General-purpose agent**: Support any use case (API exploration, data correlation), not just IT/DevOps
9. **Research-driven development**: Use GitHub service to fetch latest examples before implementing
10. **Single command setup**: `npm run dev` - zero-friction local development

---

## IT/DevOps Workflows (Phase 2 - LangGraph)

**Note**: These workflows require LangGraph (Phase 2). Phase 1 MVP supports general-purpose use cases via free-flow conversation.

### Phase 1 General-Purpose Use Cases

Instead of predefined workflows, Phase 1 allows free-flow conversation for:
- **API Exploration**: "Show me all available services in the supply-chain API"
- **Data Correlation**: "Compare member accumulator data across services X and Y - are there discrepancies?"
- **Pattern Discovery**: "Search for learned patterns related to authentication issues"
- **Multi-step Investigation**: Agent automatically uses multiple tools via `maxSteps: 10`
- **GitHub Search**: "Search my private org's codebase for examples of calling the members API"

### Phase 2 Stateful Workflows (Future)

When LangGraph is added in Phase 2, these predefined workflows will be available:

### 1. Service Down Investigation (Phase 2)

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

### Phase 1 Implementation Files (To Be Created)

When implementation begins, the **simplified** project structure will be:

```
resolution-agent/  (NEW REPOSITORY, cloned from customer-support-agent template)
├── app/                    # Next.js 15 app directory
│   ├── api/
│   │   └── chat/
│   │       └── route.ts    # Vercel AI SDK streamText endpoint
│   ├── page.tsx            # Main chat interface
│   ├── layout.tsx          # Root layout
│   └── globals.css         # Global styles
│
├── components/             # React components (shadcn/ui)
│   ├── ChatInterface.tsx   # Main chat UI
│   ├── MessageList.tsx     # Message rendering
│   ├── ChatInput.tsx       # Input field
│   ├── ToolCallCard.tsx    # Display tool calls
│   └── ui/                 # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       └── ...
│
├── lib/                    # Core logic (MCP conversion)
│   ├── mcp-client.ts       # MCP Client Singleton
│   ├── schema-converter.ts # JSON Schema → Zod converter
│   ├── mcp-to-vercel.ts    # MCP tool → Vercel AI SDK converter
│   ├── prompts.ts          # System prompts
│   └── utils.ts            # Utilities
│
├── config/                 # Configuration
│   └── settings.ts         # LLM provider, layout configs
│
├── tests/                  # Test files
│   ├── unit/
│   │   ├── mcp-client.test.ts
│   │   ├── schema-converter.test.ts
│   │   └── mcp-to-vercel.test.ts
│   └── integration/
│       └── chat-flow.test.ts
│
├── .env.example
├── .env.local              # Local environment variables
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── vitest.config.ts
└── README.md

# Phase 2 additions (NOT in MVP):
# ├── src/agent/          # LangGraph workflows
# ├── workflows/          # YAML workflow definitions
# ├── src/reasoning/      # Analysis and decision logic
```

**Key Differences from Original Plan**:
- ✅ Flat structure matching customer-support-agent (no nested src/ directory)
- ✅ No Express server directory (Next.js API routes only)
- ✅ No assistant-ui (custom shadcn/ui components)
- ✅ No LangGraph agent/ directory (Phase 2 only)
- ✅ MCP conversion in lib/ (not src/mcp/)
- ✅ Single npm run dev command (no scripts/start.sh with concurrently)

---

## Dependencies

### Phase 1 MVP Dependencies

Based on customer-support-agent template with additional MCP integration:

```json
{
  "dependencies": {
    "ai": "^3.2.38",
    "@ai-sdk/openai": "^0.0.34",
    "@ai-sdk/anthropic": "^0.0.34",
    "@modelcontextprotocol/sdk": "latest",
    "next": "15",
    "react": "19",
    "react-dom": "19",
    "zod": "latest",
    "dotenv": "latest",
    "winston": "latest"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "latest",
    "@types/react": "latest",
    "tsx": "latest",
    "vitest": "latest",
    "@testing-library/react": "latest",
    "tailwindcss": "latest",
    "eslint": "latest",
    "prettier": "latest"
  }
}
```

### Phase 2 Additional Dependencies (Future)

```json
{
  "dependencies": {
    "@langchain/langgraph": "latest",
    "@langchain/core": "latest",
    "@assistant-ui/react": "latest",
    "yaml": "latest"
  }
}
```

**Note**: Do NOT install Phase 2 dependencies for MVP. Keep it simple!

---

## Environment Variables

### Phase 1 MVP

```bash
# LLM Provider Configuration
LLM_PROVIDER=anthropic
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# MCP Server Configuration
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Agent Configuration (for multi-step tool usage)
AGENT_MAX_STEPS=10

# Optional: GitHub PAT for private repo search (if using GitHub service)
GITHUB_PAT=ghp_...

# UI Configuration (optional)
NEXT_PUBLIC_APP_NAME="Resolution Agent"
NEXT_PUBLIC_APP_DESCRIPTION="General-purpose AI agent for API exploration and data correlation"

# Logging
LOG_LEVEL=info
```

**Removed from original plan**:
- ❌ AGENT_AUTONOMY_LEVEL (no approval gates in Phase 1)
- ❌ AGENT_TIMEOUT_SECONDS (handled by Vercel AI SDK)
- ❌ AGENT_PORT (no Express server, Next.js dev server only)
- ❌ UI_PORT (Next.js dev server uses 3000 by default)

---

## Common Questions

### Q: Has implementation started?

**A**: No. Only design documentation has been created (with hybrid architecture approach). Implementation begins with Phase 1 Simplified MVP (see IMPLEMENTATION_PLAN.md).

### Q: Where will the code live?

**A**: In a **new repository** called `resolution-agent`, **cloned from customer-support-agent template**, separate from `supply-chain-api-mcp`. The MCP server will be used as a dependency/library via stdio transport.

### Q: How does the agent use supply-chain-api-mcp?

**A**: The agent's MCP client singleton connects to supply-chain-api-mcp via **stdio transport** (child process). The MCP server exposes 8 tools that are automatically converted to Vercel AI SDK format via three-layer conversion process (Client → Schema Converter → Tool Wrapper).

### Q: What's the MVP scope (Phase 1)?

**A**:
- ✅ Single command to start: `npm run dev`
- ✅ **Vercel AI SDK only** (NO LangGraph in Phase 1!)
- ✅ MCP integration with automatic tool conversion
- ✅ Browser chat interface (shadcn/ui, NOT assistant-ui)
- ✅ **General-purpose use cases** (API exploration, data correlation, NOT just IT/DevOps)
- ✅ Free-flow conversation
- ✅ Multi-step tool usage via `maxSteps: 10`
- ✅ Configurable LLM provider (OpenAI, Claude)
- ✅ Dynamic API onboarding via MCP
- ✅ Pattern learning integration
- **Timeline**: 5-7 days (1 week)

### Q: Why the hybrid approach instead of LangGraph from day 1?

**A**: After researching Anthropic's customer-support-agent (production code), we discovered:
- Production agents use **Vercel AI SDK only** (no LangGraph)
- `maxSteps` parameter handles multi-step tool usage
- Simpler stack = faster MVP
- Add LangGraph later ONLY when stateful workflows with approval gates are needed

### Q: What's next after documentation?

**A**:
1. Begin Phase 1 implementation (clone customer-support-agent template)
2. Follow IMPLEMENTATION_PLAN.md task by task (Day 1 → Day 7)
3. Validate MVP with general-purpose use cases
4. Only proceed to Phase 2 (LangGraph) if needed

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

## Using Anthropic Skills During Development

### What are Skills?

**Anthropic Skills** are folders of instructions, scripts, and resources that Claude loads dynamically to improve performance on specialized tasks. Each skill contains a `SKILL.md` file with YAML frontmatter and markdown instructions that teach Claude how to complete specific tasks in a repeatable way.

### Installing Skills in Claude Code

Coding agents working on this project should install the Anthropic Skills plugin:

```bash
# Add the skills marketplace
/plugin marketplace add anthropics/skills

# Install example skills (includes mcp-builder and other useful skills)
/plugin install example-skills@anthropic-agent-skills
```

### Key Skills for Resolution Agent Development

#### 1. **mcp-builder** - MCP Server Integration Guide

**When to use**: During MCP client implementation (Phase 1, Days 1-2)

**How to invoke**:
```bash
/skill mcp-builder
```

**What it provides**:
- **Agent-centric design principles** for building tools
- **4-phase MCP development workflow**: Research → Implementation → Review → Evaluation
- **Language-specific guides** for TypeScript (MCP SDK) and Python (FastMCP)
- **Best practices** for:
  - Tool design (workflow-oriented, not just API wrappers)
  - Schema conversion (JSON Schema → Zod)
  - Error handling and response formats
  - Pagination and character limits
  - Quality checklists and evaluation frameworks

**Example usage**:
```bash
/skill mcp-builder
```
Then ask: "Guide me through implementing MCP client integration for supply-chain-api-mcp using stdio transport"

#### 2. **skill-creator** - Custom Skills Development

**When to use**: When creating custom Resolution Agent workflows (Phase 2)

**How to invoke**:
```bash
/skill skill-creator
```

**What it provides**:
- Skill structure and folder layout
- YAML frontmatter format specification
- Instruction writing guidelines
- Example patterns and templates

**Example usage**:
```bash
/skill skill-creator
```
Then ask: "Help me create an api-investigator skill for API exploration and correlation workflows"

### Using Skills with GitHub Service for Research

Skills can leverage the supply-chain-api-mcp GitHub service to fetch latest documentation:

**Example research pattern**:
```bash
/skill mcp-builder
```
Then ask: "Use the GitHub service to fetch the latest MCP TypeScript SDK documentation from modelcontextprotocol/typescript-sdk and guide me through integration"

**Benefits**:
- **Always up-to-date**: Skills fetch latest protocol specs via WebFetch
- **No manual documentation search**: Skills know where to find official docs
- **Integrated guidance**: Skills combine latest docs with best practices

### When to Use Skills During Implementation

| Phase | When | Which Skill | Purpose |
|-------|------|-------------|---------|
| **Phase 1, Day 1-2** | Before MCP integration | `mcp-builder` | Learn best practices for MCP client implementation |
| **Phase 1, Day 2** | During tool conversion | `mcp-builder` | Follow schema conversion patterns (JSON Schema → Zod) |
| **Phase 1, Day 8** | During testing | `mcp-builder` | Use evaluation framework for testing tool effectiveness |
| **Phase 2** | Creating workflows | `skill-creator` | Package custom workflows as reusable skills |
| **Any time** | Stuck on implementation | Relevant skill | Get guidance and examples |

### Custom Skills for Resolution Agent

As the project matures, consider creating these custom skills:

1. **api-investigator** - For API exploration and correlation tasks
   - Querying multiple supply-chain APIs
   - Correlating data across services (e.g., member accumulator discrepancies)
   - Analyzing API response patterns

2. **incident-responder** - For IT/DevOps incident workflows
   - Service down investigation
   - Performance degradation analysis
   - Auth failure diagnosis

3. **pattern-learner** - For pattern discovery and suggestions
   - Searching learned patterns
   - Saving successful resolutions
   - Analyzing pattern effectiveness

### Benefits of Skills-Driven Development

1. **Higher Quality**: mcp-builder ensures MCP integration follows best practices
2. **Faster Development**: Pre-built guidance reduces trial-and-error
3. **Better Documentation**: Skills document workflows as executable code
4. **Easier Onboarding**: New developers install skills and get instant guidance
5. **Consistency**: All implementations follow same patterns
6. **Dynamic Updates**: Skills can fetch latest specs and documentation

### Skills vs. Traditional Documentation

| Traditional Docs | Skills |
|------------------|--------|
| Static text files | Dynamic, executable instructions |
| May become outdated | Can fetch latest specs via WebFetch |
| Passive reference | Active guidance during implementation |
| Separate from code | Integrated into development workflow |
| Generic examples | Context-aware, project-specific guidance |

---

## Key Takeaways

✅ **Hybrid architecture complete** - Simplified MVP first, LangGraph later when needed
✅ **Research-driven decision** - Based on customer-support-agent production patterns (2025-10-20)
✅ **Technology choices validated** - Vercel AI SDK only for Phase 1, NO LangGraph, NO Express
✅ **Implementation roadmap ready** - Phase 1 (1 week simplified MVP), Phase 2 (LangGraph future), Phase 3 (production)
✅ **MCP conversion process designed** - Three-layer architecture (Client → Schema → Tool Wrapper)
✅ **General-purpose agent** - Support any use case (API exploration, data correlation, GitHub search)
✅ **GitHub research patterns documented** - Use GitHub service to fetch latest examples
✅ **Setup instructions ready** - Clone customer-support-agent template, add MCP integration

🔄 **Documentation complete** - All docs updated with hybrid approach

❌ **Not started: Implementation** - Ready to begin Phase 1 (5-7 days)

---

**Last Updated**: 2025-10-20
**Architecture Approach**: Hybrid (Simplified MVP → Add LangGraph when needed)
**Phase 1 Template**: customer-support-agent (anthropics/claude-quickstarts)
**Phase 1 Timeline**: 5-7 days (1 week)
**Agent**: Claude (Sonnet 4.5)
