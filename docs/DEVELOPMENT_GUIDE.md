# Resolution Agent - Development Guide

**Version:** 1.0
**Last Updated:** 2025-10-19
**Status:** Ready for Development

## Table of Contents

1. [Getting Started](#getting-started)
2. [Prerequisites](#prerequisites)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Running Locally](#running-locally)
6. [Development Workflow](#development-workflow)
7. [Testing](#testing)
8. [Debugging](#debugging)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

This guide will help you set up and run the Resolution Agent on your local development machine. The entire system (MCP server + agent backend + web UI) runs with a single command.

### What You'll Build

```
┌─────────────────────────────────────────┐
│  Browser (localhost:3000)               │  ← Chat with the agent
│  - Chat interface                       │
│  - Approval UI                          │
└─────────────────────────────────────────┘
              ↕
┌─────────────────────────────────────────┐
│  Agent Backend (localhost:4000)         │  ← LangGraph workflows
│  - LLM integration                      │
│  - Workflow orchestration               │
└─────────────────────────────────────────┘
              ↕
┌─────────────────────────────────────────┐
│  MCP Server (stdio)                     │  ← supply-chain-api-mcp
│  - API tools                            │
│  - Pattern learning                     │
└─────────────────────────────────────────┘
```

---

## Prerequisites

### Required Software

- **Node.js 20+** - [Download](https://nodejs.org/)
- **npm 10+** - Comes with Node.js
- **Git** - [Download](https://git-scm.com/)

### Required API Keys

You'll need at least ONE of these:

- **OpenAI API Key** - [Get it here](https://platform.openai.com/api-keys)
- **Anthropic API Key** - [Get it here](https://console.anthropic.com/)
- **Azure OpenAI** - [Get access](https://azure.microsoft.com/en-us/products/ai-services/openai-service)

### System Requirements

- **OS**: macOS, Linux, or Windows (WSL recommended)
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 2GB free space

---

## Installation

### Step 1: Clone supply-chain-api-mcp (Dependency)

The Resolution Agent uses supply-chain-api-mcp as its tool layer.

```bash
# If you don't already have it
git clone https://github.com/your-org/supply-chain-api-mcp.git
cd supply-chain-api-mcp

# Install dependencies
npm install

# Build the project
npm run build

# Verify it works
npm test
```

### Step 2: Create Resolution Agent Project

```bash
# Create new project directory
mkdir resolution-agent
cd resolution-agent

# Initialize Node.js project
npm init -y

# Install dependencies (this may take a few minutes)
npm install
```

### Step 3: Project Structure Setup

```bash
# Create directory structure
mkdir -p src/{agent,llm,mcp,workflows,reasoning,server,utils}
mkdir -p src/agent/{graphs,nodes}
mkdir -p src/server/routes
mkdir -p ui/{app,components,lib}
mkdir -p workflows
mkdir -p config
mkdir -p scripts
mkdir -p tests/{unit,integration,e2e}

# Create start script
cat > scripts/start.sh << 'EOF'
#!/bin/bash
set -e

echo "🚀 Starting Resolution Agent..."

# Check .env
if [ ! -f .env ]; then
  echo "❌ .env file not found. Copy .env.example to .env"
  exit 1
fi

# Check MCP server
if [ ! -f ../supply-chain-api-mcp/dist/index.js ]; then
  echo "🔨 Building MCP server..."
  cd ../supply-chain-api-mcp && npm run build && cd ../resolution-agent
fi

# Start all services
npx concurrently \
  --names "MCP,AGENT,UI" \
  --prefix-colors "blue,green,magenta" \
  "npm run mcp:dev" \
  "npm run agent:dev" \
  "npm run ui:dev"
EOF

chmod +x scripts/start.sh
```

---

## Configuration

### Step 1: Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit with your favorite editor
nano .env  # or vim, code, etc.
```

**.env** (configure with your values):
```bash
# ============================================
# LLM Provider Configuration
# ============================================
# Choose one: openai, claude, azure
LLM_PROVIDER=openai

# OpenAI Configuration
OPENAI_API_KEY=sk-proj-your-key-here
OPENAI_MODEL=gpt-4-turbo

# Anthropic Claude Configuration
# ANTHROPIC_API_KEY=sk-ant-your-key-here
# ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Azure OpenAI Configuration
# AZURE_OPENAI_API_KEY=your-azure-key
# AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
# AZURE_OPENAI_DEPLOYMENT=gpt-4

# ============================================
# Agent Configuration
# ============================================
AGENT_AUTONOMY_LEVEL=2        # 1=read-only, 2=approve, 3=notify, 4=full
AGENT_MAX_STEPS=10            # Max tool calling steps
AGENT_TIMEOUT_SECONDS=300     # 5 minutes

# ============================================
# MCP Server Configuration
# ============================================
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# ============================================
# Server Configuration
# ============================================
AGENT_PORT=4000
UI_PORT=3000

# ============================================
# Logging
# ============================================
LOG_LEVEL=info                # debug, info, warn, error
```

### Step 2: Agent Configuration

**config/agent.yaml**:
```yaml
name: DevOps Resolution Agent
version: 1.0.0
description: Autonomous IT/DevOps incident resolution assistant

llm:
  provider: ${LLM_PROVIDER}
  temperature: 0.7
  max_tokens: 4000
  streaming: true

autonomy:
  level: 2
  require_approval_for:
    - write_operations
    - destructive_actions
    - cost_incurring_actions

workflows:
  enabled:
    - service-down-investigation
    - api-performance-analysis
    - auth-failure-diagnosis
    - data-error-investigation

mcp:
  servers:
    - name: supply-chain-api
      command: node
      args: [../supply-chain-api-mcp/dist/index.js]
      transport: stdio
      timeout: 30000

learning:
  enabled: true
  min_confidence_to_suggest: 0.7
  pattern_storage: sqlite
  auto_save: false  # Manual save via tool
```

---

## Running Locally

### Quick Start (Single Command)

```bash
# Start everything
./scripts/start.sh
```

This will:
1. Start the MCP server (supply-chain-api-mcp)
2. Start the agent backend (Express on port 4000)
3. Start the UI (Next.js on port 3000)
4. Open your browser to http://localhost:3000

### Manual Start (Step by Step)

If you prefer to start each component separately:

**Terminal 1 - MCP Server**:
```bash
cd supply-chain-api-mcp
npm run dev
```

**Terminal 2 - Agent Backend**:
```bash
cd resolution-agent
npm run agent:dev
```

**Terminal 3 - UI**:
```bash
cd resolution-agent/ui
npm run dev
```

### Verify Everything Works

1. **Check MCP Server**: Should see "MCP server running on stdio"
2. **Check Agent Backend**: Open http://localhost:4000/health (should return `{"status":"ok"}`)
3. **Check UI**: Open http://localhost:3000 (should see chat interface)

### First Interaction

Try asking the agent:

> "Check the health of the CoinGecko API at api.coingecko.com"

The agent should:
1. Classify this as a service health check
2. Use the `call_rest_api` tool
3. Analyze the response
4. Report back the status

---

## Development Workflow

### Adding a New Workflow

1. **Create YAML definition**:
```bash
# Create new workflow file
cat > workflows/my-custom-workflow.yaml << 'EOF'
name: My Custom Workflow
description: Description of what this workflow does
version: 1.0.0

steps:
  - name: step_1
    type: reasoning
    llm_prompt: "Analyze the input..."

  - name: step_2
    type: tool_call
    tool: call_rest_api
    parameters:
      service: my_service
      method: GET
      path: /endpoint
EOF
```

2. **Load workflow in agent**:
```typescript
// src/agent/orchestrator.ts
const workflowEngine = new WorkflowEngine();
const workflow = await workflowEngine.loadFromYAML(
  './workflows/my-custom-workflow.yaml'
);
await orchestrator.loadWorkflow('my-custom-workflow', workflow);
```

3. **Test the workflow**:
```bash
npm run test:integration -- my-custom-workflow.test.ts
```

### Adding a New Agent Node

1. **Create node file**:
```typescript
// src/agent/nodes/my-node.ts
import { AgentStateType } from '../state';

export async function myCustomNode(
  state: AgentStateType,
  config: { llm: any; mcp: any }
): Promise<Partial<AgentStateType>> {
  // Your node logic here

  return {
    messages: [
      { role: 'assistant', content: 'Result of my node' }
    ]
  };
}
```

2. **Register in graph**:
```typescript
// src/agent/graphs/my-graph.ts
import { myCustomNode } from '../nodes/my-node';

workflow.addNode('my_custom', (state) => myCustomNode(state, config));
```

### Hot Reload

The development setup supports hot reload:

- **Backend**: Changes to `src/` automatically restart the server
- **UI**: Changes to `ui/` automatically refresh the browser
- **Workflows**: Workflow YAML files are reloaded on change

### Code Formatting

```bash
# Format all code
npm run format

# Lint code
npm run lint

# Fix lint issues
npm run lint:fix
```

---

## Testing

### Unit Tests

```bash
# Run all unit tests
npm test

# Run specific test file
npm test src/mcp/client.test.ts

# Run with coverage
npm test -- --coverage

# Watch mode (re-run on file changes)
npm test -- --watch
```

### Integration Tests

```bash
# Run all integration tests
npm run test:integration

# Run specific integration test
npm run test:integration -- service-down.test.ts
```

### End-to-End Tests

```bash
# Run E2E tests (requires running app)
npm run test:e2e
```

### Test Structure

```
tests/
├── unit/                  # Unit tests (fast, isolated)
│   ├── agent/
│   ├── llm/
│   ├── mcp/
│   └── workflows/
├── integration/           # Integration tests (slower, multiple components)
│   ├── service-down.test.ts
│   ├── api-performance.test.ts
│   └── auth-failure.test.ts
└── e2e/                   # End-to-end tests (slowest, full system)
    └── chat-flow.test.ts
```

---

## Debugging

### Debug Agent Backend

**VS Code launch.json**:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Agent Backend",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "agent:dev"],
      "console": "integratedTerminal",
      "env": {
        "LOG_LEVEL": "debug"
      }
    }
  ]
}
```

### Debug LangGraph Workflow

Enable debug logging:
```typescript
// src/agent/orchestrator.ts
import { LangGraphDebugger } from '@langchain/langgraph';

const debugger = new LangGraphDebugger();
const graph = workflow.compile({ debug: debugger });

// Now you can see step-by-step execution
```

### Debug MCP Tool Calls

```bash
# Set debug logging for MCP client
LOG_LEVEL=debug npm run agent:dev

# You'll see detailed logs like:
# [MCP] Calling tool: call_rest_api
# [MCP] Parameters: {"service":"coingecko","method":"GET",...}
# [MCP] Result: {...}
```

### Debug LLM Calls

```typescript
// src/llm/client.ts
const result = await generateText({
  model,
  messages,
  tools,
  onStepFinish: (step) => {
    console.log('[LLM] Step:', step);
    console.log('[LLM] Tool calls:', step.toolCalls);
  }
});
```

### Browser DevTools

- Open http://localhost:3000
- Press F12 to open DevTools
- Check Console for errors
- Check Network tab for API calls

---

## Troubleshooting

### Issue: "Cannot find module '@modelcontextprotocol/sdk'"

**Solution**:
```bash
npm install @modelcontextprotocol/sdk
```

### Issue: "MCP server connection failed"

**Cause**: supply-chain-api-mcp not built or path incorrect

**Solution**:
```bash
# Verify MCP server path
ls -la ../supply-chain-api-mcp/dist/index.js

# If missing, build it
cd ../supply-chain-api-mcp
npm run build
cd ../resolution-agent
```

### Issue: "OpenAI API key invalid"

**Cause**: API key not set or incorrect

**Solution**:
```bash
# Verify .env file
cat .env | grep OPENAI_API_KEY

# Test API key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### Issue: "Port 3000 already in use"

**Solution**:
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use different port
UI_PORT=3001 ./scripts/start.sh
```

### Issue: "Assistant UI not rendering"

**Cause**: React 19 compatibility issue

**Solution**:
```bash
# Ensure using correct versions
npm install next@15 react@19 react-dom@19 @assistant-ui/react@latest
```

### Issue: "Workflow not loading"

**Cause**: YAML syntax error

**Solution**:
```bash
# Validate YAML
npm install -g js-yaml
js-yaml workflows/my-workflow.yaml

# Check for errors in logs
LOG_LEVEL=debug npm run agent:dev
```

### Issue: "LLM not calling tools"

**Cause**: Tool schema mismatch

**Solution**:
```typescript
// Verify tool schema conversion
console.log('MCP Tools:', mcpClient.getToolsForLLM());
console.log('Converted to Zod:', convertedTools);
```

### Getting Help

1. **Check logs**: Set `LOG_LEVEL=debug` for verbose output
2. **Read error messages**: They usually point to the issue
3. **Check documentation**: Refer to [DESIGN.md](./DESIGN.md) and [ARCHITECTURE.md](./ARCHITECTURE.md)
4. **Search issues**: Check GitHub issues for similar problems
5. **Ask for help**: Create a new issue with:
   - Error message
   - Steps to reproduce
   - Environment info (`node --version`, `npm --version`)
   - Relevant logs

---

## Development Tips

### Performance

- Use `npm run build` before deploying (production build is faster)
- Enable caching for frequently called tools
- Use streaming for LLM responses

### Security

- Never commit `.env` file (add to `.gitignore`)
- Rotate API keys regularly
- Use Level 2 autonomy for production (require approval)

### Best Practices

- Write tests for new workflows
- Document complex logic with comments
- Use TypeScript for type safety
- Follow existing code patterns
- Keep workflows simple and focused

---

## Next Steps

Now that you have the development environment set up:

1. **Try the example workflows** in [WORKFLOWS.md](./WORKFLOWS.md)
2. **Create your first custom workflow**
3. **Add new MCP tools** to supply-chain-api-mcp
4. **Build advanced features** from [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)

Happy coding! 🚀
