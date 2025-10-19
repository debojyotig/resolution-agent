# Resolution Agent

**Status**: Design Phase Complete
**Version**: 0.1.0 (Pre-release)

---

## Overview

The **Resolution Agent** is a configurable AI-powered assistant designed to autonomously investigate and resolve IT/DevOps incidents. Built on top of the Model Context Protocol (MCP), it leverages the supply-chain-api-mcp server to interact with external APIs, learn from successful resolutions, and continuously improve its problem-solving capabilities.

### Key Features

- 🚀 **Self-Contained Local Setup**: Single command to start MCP server + agent backend + web UI
- 🤖 **Modern AI Stack**: LangGraph for workflows, Vercel AI SDK for LLM integration
- 🔌 **Multi-LLM Support**: OpenAI, Anthropic Claude, Azure OpenAI (configurable)
- 💬 **Browser-Based UI**: React chat interface with real-time streaming
- ✅ **Level 2 Autonomy**: Suggests actions, waits for human approval
- 🧠 **Pattern Learning**: Learns from successful resolutions to improve over time

---

## Current Status

### ✅ Design Phase Complete

Comprehensive design documentation has been created:

- **DESIGN.md** - Architecture, technology choices, design rationale
- **IMPLEMENTATION_PLAN.md** - Detailed 3-phase roadmap with tasks and timelines
- **ARCHITECTURE.md** - Technical deep-dive with code examples and API specs
- **WORKFLOWS.md** - IT/DevOps workflow definitions (4 workflows in YAML)
- **DEVELOPMENT_GUIDE.md** - Setup instructions, running locally, testing, debugging
- **SESSION_RESUME_GUIDE.md** - Context for AI agents resuming work

**Total**: ~5,500 lines of comprehensive documentation

### 🔄 Implementation Phase: Not Started

The codebase has not been created yet. See [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for the phased implementation roadmap.

---

## Technology Stack

Based on latest 2025 frameworks:

| Component | Technology | Why |
|-----------|-----------|-----|
| **Agent Framework** | LangGraph v0.3+ | Production-ready, best state management |
| **LLM Integration** | Vercel AI SDK v5 | Multi-provider, native tool calling |
| **MCP Client** | @modelcontextprotocol/sdk | Official TypeScript SDK |
| **UI Framework** | assistant-ui | Purpose-built for AI agents |
| **Web Framework** | Next.js 15 | SSR, React 19 support |
| **Backend** | Express | Simple HTTP API |
| **Runtime** | Node.js 20+ | Modern JavaScript |

---

## Architecture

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

---

## IT/DevOps Workflows

The agent includes 4 pre-built workflows:

1. **Service Down Investigation** - Diagnose unreachable services
2. **API Performance Degradation** - Investigate slow/timeout issues
3. **Authentication Failure Diagnosis** - Resolve 401/403 errors
4. **Data Error Investigation** - Fix incorrect/missing data

Each workflow uses:
- LLM-powered reasoning and analysis
- MCP tools for API interactions
- Pattern learning for continuous improvement
- Human-in-the-loop approvals for safety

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
# Clone the repository
git clone <repository-url>
cd resolution-agent

# Copy environment variables
cp .env.example .env
# Edit .env with your API keys

# Install dependencies
npm install

# Start everything (MCP server + agent + UI)
./scripts/start.sh

# Open browser to http://localhost:3000
```

---

## Implementation Roadmap

### Phase 1: MVP Foundation (2 weeks)

- Project scaffolding
- MCP client integration
- Vercel AI SDK setup
- LangGraph agent setup
- Express API server
- Next.js + assistant-ui
- Service Down workflow
- Integration testing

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

See [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for detailed tasks.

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

**Last Updated**: 2025-10-19
**Status**: Design Complete, Implementation Not Started
