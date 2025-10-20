# Resolution Agent

**Status**: Design Phase Complete (Hybrid Architecture v2.0)
**Version**: 0.1.0 (Pre-release)
**Architecture**: Simplified MVP First → Add Complexity When Needed

---

## Overview

The **Resolution Agent** is a **general-purpose AI assistant** built on the Model Context Protocol (MCP) for API exploration, data correlation, and pattern discovery. It uses supply-chain-api-mcp to interact with external APIs and learn from successful interactions.

### 🎯 Design Philosophy

**Start Simple, Add Complexity When Needed**

After researching Anthropic's production customer-support-agent implementation, we adopted a **hybrid approach**:
- **Phase 1 (Week 1)**: Vercel AI SDK only for multi-step reasoning (NO LangGraph)
- **Phase 2 (Future)**: Add LangGraph only when stateful workflows with approval gates are needed

### Key Features

- 🚀 **Self-Contained Local Setup**: Single command (`npm run dev`) to start everything
- 🤖 **Simplified AI Stack**: Vercel AI SDK for multi-step tool calling (Phase 1), LangGraph later (Phase 2)
- 🔌 **Multi-LLM Support**: OpenAI, Anthropic Claude, Azure OpenAI (configurable)
- 💬 **Browser-Based UI**: Custom shadcn/ui chat interface with real-time streaming
- 🔧 **General-Purpose**: API exploration and data correlation, not just IT/DevOps
- 🧠 **Pattern Learning**: Learns from successful patterns to improve over time
- 🎨 **Based on Production Template**: Cloned from Anthropic's customer-support-agent

---

## Current Status

### ✅ Design Phase Complete (v2.0 - Hybrid Architecture)

**Latest Update**: October 20, 2025 - Architectural pivot to hybrid approach

Comprehensive design documentation has been created and updated:

- [DESIGN.md](./docs/DESIGN.md) - Architecture, hybrid approach, technology choices
- [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) - Detailed 3-phase roadmap (Phase 1: 1 week)
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Technical deep-dive with MCP conversion process
- [WORKFLOWS.md](./docs/WORKFLOWS.md) - IT/DevOps workflows (Phase 2, not Phase 1)
- [DEVELOPMENT_GUIDE.md](./docs/DEVELOPMENT_GUIDE.md) - Setup instructions (single command)
- [SESSION_RESUME_GUIDE.md](./docs/SESSION_RESUME_GUIDE.md) - Context for AI agents

**Checkpoints**:
- [RESOLUTION-AGENT-DESIGN.md](./checkpoints/RESOLUTION-AGENT-DESIGN.md) - Original LangGraph-first design (Oct 19)
- [HYBRID-ARCHITECTURE-v2.0.md](./checkpoints/HYBRID-ARCHITECTURE-v2.0.md) - Current hybrid approach (Oct 20)

**Progress Tracking**: [IMPLEMENTATION_PROGRESS.json](./IMPLEMENTATION_PROGRESS.json)

**Total**: ~233,000 characters of comprehensive documentation

### 🔄 Implementation Phase: Not Started

The codebase has not been created yet. **Next step**: Clone customer-support-agent template and begin Phase 1 (1 week MVP).

See [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for detailed day-by-day tasks.

---

## Technology Stack

### Phase 1 MVP (Week 1)

Based on Anthropic's customer-support-agent template:

| Component | Technology | Why |
|-----------|-----------|-----|
| **LLM Integration** | Vercel AI SDK v5 (`ai` package) | Multi-provider, native tool calling, streaming, `maxSteps` |
| **MCP Client** | @modelcontextprotocol/sdk | Official TypeScript SDK for stdio transport |
| **UI Components** | shadcn/ui | Customizable, accessible (same as customer-support-agent) |
| **Web Framework** | Next.js 15 | App router, API routes, React 19, SSR |
| **Schema Validation** | Zod | Runtime type checking for tool parameters |
| **Runtime** | Node.js 20+ | Modern JavaScript runtime |
| **Logging** | Winston | Structured logging for MCP client |

### Phase 2 (Future - When Needed)

| Component | Technology | When to Add |
|-----------|-----------|-------------|
| **Agent Framework** | LangGraph v0.3+ | When complex stateful workflows needed |
| **UI Framework** | assistant-ui (optional) | When LangGraph workflow visualization needed |

**Decision Criteria**: Only add LangGraph when you need stateful workflows with human approval gates.

---

## Architecture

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

**Key Innovation**: Three-layer MCP conversion process (JSON Schema → Zod → Vercel AI SDK)

### Phase 2 Architecture (Future)

When LangGraph is added, the architecture will include:
- Stateful workflow orchestration
- Human approval gates
- Workflow visualization UI

---

## Use Cases

### Phase 1: General-Purpose Conversations

Instead of predefined workflows, Phase 1 supports **free-flow conversation** for:

- **API Exploration**: "Show me all available services in the supply-chain API"
- **Data Correlation**: "Compare member accumulator data across services X and Y - are there discrepancies?"
- **Pattern Discovery**: "Search for learned patterns related to authentication issues"
- **Multi-step Investigation**: Agent automatically uses multiple tools via `maxSteps: 10`
- **GitHub Search**: "Search my private org's codebase for examples of calling the members API"

The agent uses multi-step reasoning to chain tool calls automatically without predefined workflows.

### Phase 2: IT/DevOps Workflows (Future)

When LangGraph is added in Phase 2, these stateful workflows will be available:

1. **Service Down Investigation** - Diagnose unreachable services with approval gates
2. **API Performance Degradation** - Investigate slow/timeout issues
3. **Authentication Failure Diagnosis** - Resolve 401/403 errors
4. **Data Error Investigation** - Fix incorrect/missing data

Each Phase 2 workflow will include:
- LLM-powered reasoning and analysis
- MCP tools for API interactions
- Pattern learning for continuous improvement
- Human-in-the-loop approval gates for safety

---

## Documentation

All design documentation is in the [`docs/`](./docs) directory:

- [DESIGN.md](./docs/DESIGN.md) - Start here for architecture overview
- [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) - Phased implementation roadmap
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Technical deep-dive
- [WORKFLOWS.md](./docs/WORKFLOWS.md) - IT/DevOps workflow definitions
- [DEVELOPMENT_GUIDE.md](./docs/DEVELOPMENT_GUIDE.md) - Setup and development
- [SESSION_RESUME_GUIDE.md](./docs/SESSION_RESUME_GUIDE.md) - For AI agents

---

## Quick Start

**Note**: Implementation has not started yet. The following will be available after Phase 1:

```bash
# Clone customer-support-agent template (Day 1, Task 1.1)
git clone https://github.com/anthropics/claude-quickstarts.git temp
cp -r temp/customer-support-agent resolution-agent
rm -rf temp
cd resolution-agent

# Install additional dependencies
npm install @modelcontextprotocol/sdk winston

# Copy environment variables
cp .env.example .env
# Edit .env with your API keys and MCP server path

# Start development server (single command!)
npm run dev

# Open browser to http://localhost:3000
```

**Key Difference from Original Plan**: No separate Express server, no `./scripts/start.sh` needed. Just `npm run dev`!

---

## Implementation Roadmap

### Phase 1: Simplified MVP (1 Week / ~46 Hours)

**Timeline**: 5-7 days

**What We Build**:
- ✅ Project scaffolding (clone customer-support-agent)
- ✅ MCP client integration (stdio transport)
- ✅ JSON Schema → Zod → Vercel AI SDK conversion
- ✅ Chat UI with shadcn/ui
- ✅ General-purpose conversations
- ✅ Multi-step tool usage (`maxSteps: 10`)
- ✅ Integration testing

**What We DON'T Build** (deferred to Phase 2):
- ❌ LangGraph workflows
- ❌ Express backend server
- ❌ assistant-ui framework
- ❌ Approval gates
- ❌ YAML workflow definitions

**Deliverable**: Demo-able general-purpose agent with free-flow conversation and MCP integration

### Phase 2: LangGraph Integration (1-2 Weeks - When Needed)

**Prerequisites**: Only start when you need stateful workflows with approval gates

- LangGraph setup and state management
- IT/DevOps workflows with human approval
- Workflow visualization UI
- Pattern learning enhancement

### Phase 3: Production Features (2-3 Weeks - Future)

**Prerequisites**: Phase 2 completed

- Multi-agent collaboration
- Slack/Teams bot integration
- Resolution history & analytics dashboard
- Dynamic workflow configuration UI
- Deployment & security (Vercel, auth, RBAC)

See [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for detailed day-by-day tasks.

---

## Dependencies

### supply-chain-api-mcp

This project uses [supply-chain-api-mcp](https://github.com/your-org/supply-chain-api-mcp) as its tool layer. The MCP server provides 8 tools:

1. `call_rest_api` - Make REST API calls
2. `call_graphql` - Execute GraphQL queries
3. `introspect_graphql_schema` - Discover GraphQL schemas
4. `explore_rest_patterns` - Discover REST API patterns
5. `analyze_rest_response` - Analyze API responses
6. `save_api_pattern` - Save successful patterns
7. `search_learned_patterns` - Search saved patterns
8. `get_service_stats` - Get pattern statistics

---

## Contributing

This project is in the design phase. Implementation will begin soon. Check back for contribution guidelines once Phase 1 is complete.

---

## License

[To be determined]

---

## Contact

[Your contact information]

---

**Last Updated**: 2025-10-20
**Architecture Version**: v2.0 (Hybrid)
**Status**: Design Phase Complete, Ready for Phase 1 Implementation
