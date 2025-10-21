# Resolution Agent

**Status**: Phase 1 Implementation In Progress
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
- 🤖 **Simplified AI Stack**: Vercel AI SDK for multi-step tool calling (Phase 1)
- 🔌 **Multi-LLM Support**: OpenAI, Anthropic Claude (configurable)
- 💬 **Browser-Based UI**: Custom shadcn/ui chat interface with real-time streaming
- 🔧 **General-Purpose**: API exploration and data correlation
- 🧠 **Pattern Learning**: Learns from successful patterns
- 🎨 **Based on Production Template**: Cloned from Anthropic's customer-support-agent

---

## Quick Start

```bash
# 1. Clone this repository (if not already done)
git clone <repository-url>
cd resolution-agent

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your API keys

# 4. Start development server
npm run dev:chat

# 5. Open browser to http://localhost:3000
```

**Note**: Use `npm run dev:chat` for the simple chat interface without sidebars.

---

## Configuration

Edit `.env.local` with your API keys:

```bash
# Required: Choose your LLM provider
LLM_PROVIDER=anthropic  # or "openai"

# Anthropic API Key (get from https://console.anthropic.com/)
ANTHROPIC_API_KEY=your-key-here
# Available: claude-haiku-4-5-20251001 (recommended), claude-sonnet-4-5-20250929
ANTHROPIC_MODEL=claude-haiku-4-5-20251001

# MCP Server Path (path to supply-chain-api-mcp)
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Agent Configuration
AGENT_MAX_STEPS=10
```

---

## Project Structure

```
resolution-agent/
├── app/                    # Next.js 15 app directory
│   ├── api/chat/          # Chat API route (Vercel AI SDK)
│   └── page.tsx           # Main chat interface
├── components/            # React components (shadcn/ui)
├── lib/                   # Core logic (MCP conversion - TO BE IMPLEMENTED)
│   ├── mcp-client.ts      # MCP Client Singleton
│   ├── schema-converter.ts # JSON Schema → Zod converter
│   └── mcp-to-vercel.ts   # MCP → Vercel AI SDK converter
├── docs/                  # Design documentation
├── checkpoints/           # Development checkpoints
└── .env.local            # Your API keys (not in git)
```

---

## Implementation Status

### ✅ Completed (82% Complete)
- ✅ Design phase with hybrid architecture
- ✅ Project scaffolding (cloned customer-support-agent template)
- ✅ MCP Client Singleton (stdio transport)
- ✅ JSON Schema → Zod converter (17 tests passing)
- ✅ MCP → Vercel tool converter (12 tests passing)
- ✅ Chat API route with Vercel AI SDK (maxSteps: 10)
- ✅ Chat UI adaptation (removed Anthropic branding)
- ✅ UI components (ToolCallCard, CodeBlock, TypingIndicator)
- ✅ Settings & Configuration (multi-provider support)
- ✅ **Task 1.11: Rich UI Enhancements**
  - 8 vibrant color schemes for tool cards
  - Smart table formatting with date conversion
  - Rich markdown rendering
  - AI formatting rules in system prompt

### 🔄 In Progress
- **Next**: Integration Testing & Validation

### ⏳ Upcoming
- Integration testing (Day 5)
- Documentation & Polish (Days 6-7)
- User feedback collection

See [IMPLEMENTATION_PROGRESS.json](./IMPLEMENTATION_PROGRESS.json) for detailed tracking.

---

## Documentation

Comprehensive design documentation is in the [`docs/`](./docs) directory:

- [DESIGN.md](./docs/DESIGN.md) - Architecture, hybrid approach, technology choices
- [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) - Detailed 3-phase roadmap
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Technical deep-dive with MCP conversion
- [SESSION_RESUME_GUIDE.md](./docs/SESSION_RESUME_GUIDE.md) - For AI agents resuming work

**Checkpoints**:
- [HYBRID-ARCHITECTURE-v2.0.md](./checkpoints/HYBRID-ARCHITECTURE-v2.0.md) - Current architecture
- [TASK-1.11-UI-ENHANCEMENTS.md](./checkpoints/TASK-1.11-UI-ENHANCEMENTS.md) - Latest UI enhancements

---

## Use Cases (Phase 1)

- **API Exploration**: "Show me all available services in the supply-chain API"
- **Data Correlation**: "Compare member data across services X and Y"
- **Pattern Discovery**: "Search for patterns related to authentication"
- **Multi-step Investigation**: Agent automatically chains tool calls (maxSteps: 10)

---

## Development

```bash
# Development with simple chat interface (no sidebars)
npm run dev:chat

# Development with full interface (includes sidebars from template)
npm run dev

# Build for production
npm run build

# Run tests (when implemented)
npm run test
```

---

## Technology Stack (Phase 1)

| Component | Technology | Version |
|-----------|-----------|---------|
| **LLM Integration** | Vercel AI SDK (`ai`) | ^3.2.38 |
| **MCP Client** | @modelcontextprotocol/sdk | latest |
| **UI Components** | shadcn/ui | latest |
| **Web Framework** | Next.js | 14.2.5 |
| **Schema Validation** | Zod | latest |
| **Logging** | Winston | latest |

---

## Contributing

This project is in active development (Phase 1 implementation). See [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for the roadmap.

---

## License

[To be determined]

---

**Last Updated**: 2025-10-20 22:30 UTC
**Phase**: Phase 1 Implementation - Day 4 Complete
**Status**: 82% Complete - UI Enhanced, Integration Testing Next
**Progress**: 9/11 tasks complete (Tasks 1.1-1.8, 1.11 done)
