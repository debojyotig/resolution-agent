# Checkpoint: Resolution Agent Design Documentation

**Date**: 2025-10-19
**Task**: Resolution Agent Design & Planning
**Status**: ✅ Complete
**Phase**: Design Phase

---

## Summary

Created comprehensive design documentation for the **Resolution Agent** - a configurable AI agent framework for IT/DevOps incident response. The agent will use supply-chain-api-mcp as its tool layer, integrate with multiple LLM providers, and provide a browser-based chat interface for incident investigation and resolution.

---

## What Was Completed

### 1. Technology Research

Conducted web research on latest 2025 AI frameworks and libraries:

**Agent Frameworks**:
- ✅ LangGraph v0.3+ (chosen) - Production-ready, best state management
- ❌ CrewAI - Easier but less production-ready
- ❌ AutoGen - Conversation-based, not suitable for graph workflows

**LLM Integration**:
- ✅ Vercel AI SDK v5 (chosen) - Multi-provider, native tool calling

**MCP Client**:
- ✅ @modelcontextprotocol/sdk (chosen) - Official TypeScript SDK

**UI Framework**:
- ✅ assistant-ui (chosen) - Purpose-built for AI agents

### 2. Documentation Created

Created 6 comprehensive documents in `docs/resolution-agent/`:

| Document | Lines | Purpose |
|----------|-------|---------|
| **DESIGN.md** | 1,000+ | Architecture, technology choices, design rationale |
| **IMPLEMENTATION_PLAN.md** | 1,200+ | Detailed 3-phase roadmap with tasks, timelines, code |
| **ARCHITECTURE.md** | 1,100+ | Technical deep-dive, API specs, data models |
| **WORKFLOWS.md** | 900+ | IT/DevOps workflow definitions (YAML) |
| **DEVELOPMENT_GUIDE.md** | 700+ | Setup, running, testing, debugging |
| **SESSION_RESUME_GUIDE.md** | 600+ | Context for AI agents resuming work |

**Total**: ~5,500 lines of comprehensive documentation

### 3. Key Design Decisions

1. **LangGraph for Agent Orchestration**
   - Rationale: Production-ready (Replit, Uber, Klarna), best state management
   - Alternative considered: CrewAI (easier but less mature)

2. **Vercel AI SDK for LLM Integration**
   - Rationale: Multi-provider abstraction, native tool calling, streaming
   - Alternative considered: Direct LLM APIs (requires separate integration per provider)

3. **assistant-ui for Chat Interface**
   - Rationale: Purpose-built for AI agents, saves development time
   - Alternative considered: Custom React UI (would take weeks)

4. **stdio Transport for MCP**
   - Rationale: Perfect for local dev, low latency
   - Alternative considered: HTTP transport (overkill for MVP)

5. **Level 2 Autonomy (Suggest & Approve)**
   - Rationale: Safety first, build trust
   - Future: Level 4 autonomy for trusted workflows

6. **Hybrid Workflows (YAML + Code)**
   - Rationale: Declarative structure, flexible logic
   - Format: YAML for workflow definition, TypeScript for complex logic

---

## Architecture Overview

### System Components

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

1. **LangGraph Agent Orchestrator**: Manages stateful workflows
2. **Vercel AI SDK Integration**: Multi-provider LLM calls
3. **MCP Client Manager**: Connects to supply-chain-api-mcp
4. **Workflow Engine**: Parses YAML, compiles to graphs
5. **assistant-ui**: Browser chat interface

---

## IT/DevOps Workflows Designed

### 1. Service Down Investigation

**Steps**: Classify incident → Check health → Analyze response → Search patterns → Suggest actions → Await approval → Execute → Verify → Save pattern

**YAML**: 300+ lines in `workflows/service-down.yaml`

### 2. API Performance Degradation

**Steps**: Classify performance → Measure current → Analyze vs baseline → Search patterns → Suggest diagnostics → Execute → Analyze bottleneck → Suggest resolution → Await approval → Execute → Verify improvement → Save pattern

**YAML**: 250+ lines in `workflows/api-performance.yaml`

### 3. Auth Failure Diagnosis

**Steps**: Classify auth issue (401 vs 403) → Extract auth info → Test with credentials → Analyze response → Check token expiration → Test endpoints → Search patterns → Suggest resolution → Save pattern

**YAML**: 200+ lines in `workflows/auth-failure.yaml`

### 4. Data Error Investigation

**Steps**: Classify data error → Reproduce error → Analyze structure → Compare schema → Search correct usage → Test corrected → Verify → Save pattern

**YAML**: 180+ lines in `workflows/data-error.yaml`

---

## Implementation Roadmap

### Phase 1: MVP Foundation (2 weeks / ~72 hours)

1. Project scaffolding (4h)
2. MCP client integration (6h)
3. Vercel AI SDK setup (4h)
4. LangGraph agent setup (12h)
5. Express API server (6h)
6. Next.js + assistant-ui (8h)
7. Service Down workflow (12h)
8. Integration testing (8h)
9. Documentation & polish (12h)

**Deliverable**: Demo-able MVP with one working workflow

### Phase 2: Enhanced Workflows (1 week)

- 3 additional workflows
- Pattern learning integration
- Workflow visualization
- UI enhancements

### Phase 3: Advanced Features (2 weeks)

- Multi-agent collaboration
- Slack bot integration
- Resolution analytics
- Workflow configuration UI

---

## Technology Stack

### Core Dependencies

```json
{
  "@langchain/langgraph": "latest",
  "@langchain/openai": "latest",
  "@langchain/anthropic": "latest",
  "ai": "latest",
  "@ai-sdk/openai": "latest",
  "@ai-sdk/anthropic": "latest",
  "@modelcontextprotocol/sdk": "latest",
  "express": "^4.18.0",
  "next": "15",
  "react": "19",
  "@assistant-ui/react": "latest",
  "zod": "latest",
  "winston": "latest",
  "yaml": "latest"
}
```

### Development Setup

- Single command to start: `./scripts/start.sh`
- Runs MCP server + agent backend + UI concurrently
- Hot reload for all components
- Opens browser automatically

---

## Configuration

### Environment Variables

```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

AGENT_AUTONOMY_LEVEL=2
AGENT_MAX_STEPS=10
AGENT_TIMEOUT_SECONDS=300

MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

AGENT_PORT=4000
UI_PORT=3000

LOG_LEVEL=info
```

### Agent Configuration (YAML)

```yaml
name: DevOps Resolution Agent
llm:
  provider: ${LLM_PROVIDER}
  temperature: 0.7
  max_tokens: 4000
autonomy:
  level: 2
  require_approval_for:
    - write_operations
    - destructive_actions
workflows:
  enabled:
    - service-down-investigation
    - api-performance-analysis
    - auth-failure-diagnosis
    - data-error-investigation
mcp:
  servers:
    - name: supply-chain-api
      transport: stdio
learning:
  enabled: true
  auto_save: false
```

---

## Key Features

### 1. Self-Contained Local Setup

- Single command starts everything: `./scripts/start.sh`
- No external dependencies beyond MCP server
- Perfect for development and testing

### 2. Multi-LLM Support

- OpenAI (GPT-4, GPT-3.5-turbo)
- Anthropic Claude (Sonnet, Opus)
- Azure OpenAI
- Switch via environment variable

### 3. Level 2 Autonomy

- Agent suggests actions
- Waits for human approval
- Never executes destructive actions without consent
- Can upgrade to Level 4 (full autonomy) later

### 4. Pattern Learning Integration

- Learns from successful resolutions
- Saves patterns via `save_api_pattern` MCP tool
- Searches patterns via `search_learned_patterns`
- Suggests similar solutions for future incidents

### 5. Browser-Based Chat UI

- assistant-ui (React) components
- Real-time streaming responses
- Tool call visualization
- Approval buttons for Level 2 actions

---

## Example Workflow Execution

### User Message

> "API server at api.example.com is not responding"

### Agent Workflow

1. **Classify Incident**: LLM classifies as "service_down", severity "critical"
2. **Extract Service Info**: service_name="api.example.com", path="/health"
3. **Check Service Health**: MCP tool `call_rest_api` → GET /health
4. **Analyze Response**: LLM analyzes error (ECONNREFUSED)
5. **Search Patterns**: MCP tool `search_learned_patterns` → finds 3 similar incidents
6. **Suggest Actions**: LLM suggests "Restart service" (risk: medium)
7. **Await Approval**: UI shows approval card with action details
8. **User Approves**: User clicks "Approve" button
9. **Execute Action**: MCP tool `call_rest_api` → POST /admin/restart
10. **Verify Resolution**: MCP tool `call_rest_api` → GET /health (200 OK)
11. **Save Pattern**: MCP tool `save_api_pattern` → saves successful resolution
12. **Generate Report**: LLM creates incident summary

---

## Files Created

### Documentation Files

```
docs/resolution-agent/
├── DESIGN.md                    (1,000+ lines)
├── IMPLEMENTATION_PLAN.md       (1,200+ lines)
├── ARCHITECTURE.md              (1,100+ lines)
├── WORKFLOWS.md                 (900+ lines)
├── DEVELOPMENT_GUIDE.md         (700+ lines)
└── SESSION_RESUME_GUIDE.md      (600+ lines)
```

### Checkpoint

```
checkpoints/
└── RESOLUTION-AGENT-DESIGN.md   (this file)
```

---

## Design Highlights

### Separation of Concerns

- **Presentation**: assistant-ui + Next.js
- **Application**: LangGraph + Express + Vercel AI SDK
- **Tool**: supply-chain-api-mcp (MCP server)

### Type Safety

- Full TypeScript
- Zod runtime validation
- JSON schema conversion

### Testability

- Dependency injection
- Mocked LLM/MCP for unit tests
- Integration tests for workflows
- E2E tests for full system

### Observability

- Structured logging (Winston)
- LangGraph step tracing
- Tool call logging
- Performance metrics

### Extensibility

- Plugin-based workflows
- YAML workflow definitions
- Custom node types
- New MCP tools

---

## User Feedback & Iterations

### Initial Requirements

1. **Configurable agent** on top of supply-chain-api-mcp
2. **LLM integration** (OpenAI, Claude, Azure)
3. **IT/DevOps incident response** use case
4. **Level 2 autonomy** (suggest actions, wait for approval)
5. **Pattern learning** integration
6. **Browser-based UI**

### Research & Validation

- Researched latest AI frameworks (LangGraph, CrewAI, AutoGen)
- Validated technology choices based on production-readiness
- Confirmed self-contained local setup requirement
- Designed 4 IT/DevOps workflows

### Final Design

- ✅ All requirements addressed
- ✅ Technology stack validated
- ✅ Implementation roadmap ready
- ✅ Comprehensive documentation

---

## Next Steps

### Immediate (Before Implementation)

1. ✅ Create checkpoint document (this file)
2. ⏳ Update IMPLEMENTATION_PROGRESS.json
3. ⏳ Commit all documentation changes

### Phase 1 Implementation (When User Approves)

1. Create new repository `resolution-agent`
2. Project scaffolding (Task 1.1)
3. MCP client integration (Task 1.2)
4. Vercel AI SDK setup (Task 1.3)
5. LangGraph agent setup (Task 1.4)
6. Express API server (Task 1.5)
7. Next.js + assistant-ui (Task 1.6)
8. Service Down workflow (Task 1.7)
9. Integration testing (Task 1.8)
10. Documentation & polish (Task 1.9)

---

## Success Metrics

### Design Phase ✅

- ✅ Comprehensive architecture documented
- ✅ Technology choices validated
- ✅ Implementation roadmap created
- ✅ Workflows defined
- ✅ Setup instructions ready

### Phase 1 MVP (Future)

- ⏳ Single command starts entire system
- ⏳ Service down workflow completes end-to-end
- ⏳ Level 2 autonomy works (approval required)
- ⏳ Pattern learning saves successful resolutions
- ⏳ All tests pass
- ⏳ Documentation complete

---

## Conclusion

The **Resolution Agent design phase is complete**. All architecture decisions are documented, technology choices are validated based on 2025 research, and a detailed implementation roadmap is ready.

The design emphasizes:
- **Production-readiness** (LangGraph, Vercel AI SDK)
- **Developer experience** (single-command setup)
- **Safety** (Level 2 autonomy)
- **Learning** (pattern integration)
- **Extensibility** (plugin-based workflows)

Ready to begin Phase 1 implementation when user approves.

---

**Checkpoint Date**: 2025-10-19
**Status**: Design Complete ✅
**Next Milestone**: Phase 1 MVP (2 weeks)
