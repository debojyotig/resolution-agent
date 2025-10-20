# Resolution Agent - Development Guide

**Version:** 2.0
**Last Updated:** 2025-10-20
**Status:** Ready for Development - Hybrid Architecture

## Table of Contents

1. [Getting Started](#getting-started)
2. [Prerequisites](#prerequisites)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Running Locally](#running-locally)
6. [Self-Contained Deployment](#self-contained-deployment)
7. [Custom LLM Configuration (OAuth2)](#custom-llm-configuration-oauth2)
8. [Development Workflow](#development-workflow)
9. [Testing](#testing)
10. [Debugging](#debugging)
11. [Troubleshooting](#troubleshooting)

---

## Getting Started

This guide will help you set up and run the Resolution Agent on your local development machine. The **entire system runs with a single command** (`npm run dev`) as a **self-contained package**.

### Hybrid Architecture

Resolution Agent follows a **two-phase approach**:

**Phase 1 (MVP - Current)**: Simplified architecture
- Single Next.js 15 application (no Express server)
- Vercel AI SDK for LLM integration (no LangGraph)
- Custom shadcn/ui components (no assistant-ui)
- MCP server spawned automatically via stdio

**Phase 2 (Future)**: Enhanced with LangGraph
- Add LangGraph only when complex stateful workflows needed
- Human approval gates for dangerous operations
- Workflow visualization

### What You'll Build (Phase 1)

```
┌─────────────────────────────────────────┐
│  Browser (localhost:3000)               │  ← Chat with the agent
│  - Next.js 15 App                       │
│  - shadcn/ui components                 │
│  - Real-time streaming                  │
└─────────────────────────────────────────┘
              ↕ HTTP
┌─────────────────────────────────────────┐
│  Next.js API Route                      │  ← app/api/chat/route.ts
│  - Vercel AI SDK streamText            │
│  - MCP tool conversion                  │
│  - OAuth2 token management (optional)   │
└─────────────────────────────────────────┘
              ↕ stdio (child_process)
┌─────────────────────────────────────────┐
│  MCP Server                             │  ← supply-chain-api-mcp
│  - 8 API tools                          │
│  - Pattern learning                     │
└─────────────────────────────────────────┘
```

**Key Difference**: Everything runs in a **single Next.js process** with MCP server as child process.

---

## Using Anthropic Skills for Development

This project leverages **Anthropic Skills** to guide implementation and ensure best practices. Skills are dynamic instruction sets that Claude loads to improve performance on specialized tasks.

### Installing Required Skills

Before starting development, install the Anthropic Skills plugin in Claude Code:

```bash
# Add the skills marketplace
/plugin marketplace add anthropics/skills

# Install example skills (includes mcp-builder and other useful skills)
/plugin install example-skills@anthropic-agent-skills
```

### Key Skills for This Project

#### 1. **mcp-builder** - MCP Integration Guide

Use this skill when implementing MCP client integration (Phase 1, Days 1-2):

```bash
/skill mcp-builder
```

**What it provides**:
- Agent-centric design principles for building tools
- Complete MCP development workflow (Research → Implementation → Review → Evaluation)
- TypeScript/Node.js specific guidance for MCP SDK
- Best practices for schema conversion (JSON Schema → Zod)
- Error handling patterns and response formatting
- Quality checklists and evaluation frameworks

**Example usage**:
```bash
/skill mcp-builder
```
Then ask: "Guide me through implementing MCP client integration for supply-chain-api-mcp using stdio transport with TypeScript"

#### 2. **skill-creator** - Custom Workflow Development

Use this skill when creating custom Resolution Agent workflows (Phase 2):

```bash
/skill skill-creator
```

**What it provides**:
- Skill structure and folder layout (SKILL.md format)
- YAML frontmatter specification
- Instruction writing guidelines
- Example patterns for agent skills

**Example usage**:
```bash
/skill skill-creator
```
Then ask: "Help me create an api-investigator skill for API exploration and data correlation workflows"

### When to Use Skills During Development

| Development Phase | Skill to Use | Purpose |
|-------------------|--------------|---------|
| **Setup** (Day 1) | `mcp-builder` | Understand MCP integration architecture |
| **MCP Integration** (Days 1-2) | `mcp-builder` | Follow best practices for stdio transport, tool discovery, schema conversion |
| **Tool Conversion** (Day 2) | `mcp-builder` | Learn JSON Schema → Zod conversion patterns |
| **Testing** (Day 8) | `mcp-builder` | Use evaluation framework to test tool effectiveness |
| **Custom Workflows** (Phase 2) | `skill-creator` | Package workflows as reusable skills |
| **Debugging** (Anytime) | Relevant skill | Get context-specific guidance |

### Benefits of Using Skills

1. **Higher Quality**: Skills enforce best practices and design patterns
2. **Faster Development**: Pre-built guidance reduces trial-and-error
3. **Consistent Implementation**: All developers follow same patterns
4. **Dynamic Documentation**: Skills fetch latest protocol specs via WebFetch
5. **Context-Aware Help**: Skills provide project-specific guidance

### Skills Integration with GitHub Service

Skills can use the supply-chain-api-mcp GitHub service to fetch latest documentation:

**Example**:
```bash
/skill mcp-builder
```
Then ask: "Use the GitHub service to fetch the latest MCP TypeScript SDK README from modelcontextprotocol/typescript-sdk and show me the stdio transport setup"

This ensures you're always working with the most up-to-date information.

---

## Prerequisites

### Required Software

- **Node.js 20+** - [Download](https://nodejs.org/)
  - This is the ONLY external requirement
  - Verify: `node --version` (should show v20.x.x or higher)
- **npm 10+** - Comes with Node.js
  - Verify: `npm --version`
- **Git** - [Download](https://git-scm.com/)

### Required API Keys

You'll need **at least ONE** of these:

- **OpenAI API Key** - [Get it here](https://platform.openai.com/api-keys)
- **Anthropic API Key** - [Get it here](https://console.anthropic.com/)
- **Azure OpenAI** - [Get access](https://azure.microsoft.com/en-us/products/ai-services/openai-service)
- **Custom OAuth2-protected LLM Endpoint** - See [Custom LLM Configuration](#custom-llm-configuration-oauth2)

### System Requirements

- **OS**: macOS, Linux, or Windows (WSL recommended)
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 2GB free space for dependencies
- **Network**: Outbound access to LLM API endpoint only (no inbound ports except localhost:3000)

### Optional Tools

- **Docker** (optional) - For containerized deployment
- **VS Code** (recommended) - For debugging with launch configurations

---

## Installation

### Step 1: Clone supply-chain-api-mcp (Dependency)

The Resolution Agent uses supply-chain-api-mcp as its tool layer.

```bash
# Clone the MCP server repository
git clone https://github.com/your-org/supply-chain-api-mcp.git
cd supply-chain-api-mcp

# Install dependencies
npm install

# Build the project
npm run build

# Verify it works
npm test

# Go back to parent directory
cd ..
```

### Step 2: Clone customer-support-agent Template

We use Anthropic's production-ready customer-support-agent as our starting template.

```bash
# Clone Anthropic's quickstarts repository
git clone https://github.com/anthropics/claude-quickstarts.git temp-quickstarts

# Copy customer-support-agent to resolution-agent
cp -r temp-quickstarts/customer-support-agent resolution-agent

# Clean up
rm -rf temp-quickstarts

# Enter the project
cd resolution-agent

# Reinitialize Git (remove template's git history)
rm -rf .git
git init
git add .
git commit -m "Initial commit: Resolution Agent from customer-support-agent template"
```

### Step 3: Install Additional Dependencies

The template already includes most dependencies. Add MCP-specific ones:

```bash
# Install MCP SDK
npm install @modelcontextprotocol/sdk

# Install Winston for logging
npm install winston

# Install development dependencies (if not in template)
npm install -D tsx vitest @testing-library/react
```

### Step 4: Verify Project Structure

You should now have this structure:

```
resolution-agent/
├── app/                    # Next.js 15 app directory
│   ├── api/
│   │   └── chat/
│   │       └── route.ts    # We'll modify this
│   ├── page.tsx            # Main page
│   ├── layout.tsx
│   └── globals.css
├── components/             # shadcn/ui components
│   ├── ui/                 # Base UI components
│   └── ...                 # Custom components (from template)
├── lib/                    # Utilities (we'll add MCP here)
├── package.json
├── tsconfig.json
├── next.config.js
└── tailwind.config.ts
```

We'll add these directories during implementation:
```
├── lib/
│   ├── mcp-client.ts       # To be created
│   ├── schema-converter.ts # To be created
│   └── mcp-to-vercel.ts    # To be created
├── config/
│   └── settings.ts         # To be created
└── tests/
    ├── unit/
    └── integration/
```

---

## Configuration

### Step 1: Environment Variables

Create a `.env.local` file in the project root:

```bash
# Create from template (if template has .env.example)
cp .env.example .env.local

# Or create manually
touch .env.local
```

**Option A: Standard LLM Providers** (OpenAI, Anthropic)

`.env.local`:
```bash
# ============================================
# LLM Provider Configuration
# ============================================
# Choose one: openai, anthropic, custom
LLM_PROVIDER=anthropic

# OpenAI Configuration
# OPENAI_API_KEY=sk-proj-your-key-here
# OPENAI_MODEL=gpt-4-turbo

# Anthropic Claude Configuration
ANTHROPIC_API_KEY=sk-ant-your-key-here
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# ============================================
# MCP Server Configuration
# ============================================
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# ============================================
# Agent Configuration
# ============================================
AGENT_MAX_STEPS=10            # Max tool calling steps

# ============================================
# Optional: GitHub Service
# ============================================
# GITHUB_PAT=ghp_your-github-pat-here

# ============================================
# UI Configuration (Optional)
# ============================================
NEXT_PUBLIC_APP_NAME="Resolution Agent"
NEXT_PUBLIC_APP_DESCRIPTION="General-purpose AI agent for API exploration"

# ============================================
# Logging
# ============================================
LOG_LEVEL=info                # debug, info, warn, error
```

**Option B: Custom OAuth2-Protected LLM Endpoint**

If your organization uses a custom OAuth2-protected LLM endpoint (Azure OpenAI compatible):

`.env.local`:
```bash
# ============================================
# Custom LLM Endpoint Configuration
# ============================================
LLM_PROVIDER=custom

# Custom Endpoint Details
CUSTOM_LLM_BASE_URL=https://your-org-llm-gateway.com/openai
CUSTOM_LLM_MODEL_DEPLOYMENT=gpt-4-turbo-deployment
CUSTOM_LLM_API_VERSION=2024-02-15-preview

# OAuth2 Configuration
OAUTH2_TOKEN_ENDPOINT=https://your-org-auth.com/oauth2/token
OAUTH2_CLIENT_ID=resolution-agent-client
OAUTH2_CLIENT_SECRET=your-client-secret-here
OAUTH2_SCOPE=https://your-org.com/.default

# ============================================
# MCP Server Configuration
# ============================================
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# ============================================
# Agent Configuration
# ============================================
AGENT_MAX_STEPS=10

# ============================================
# Logging
# ============================================
LOG_LEVEL=info
```

**Environment Variables Removed from Original Design**:
- ❌ `AGENT_AUTONOMY_LEVEL` - No approval gates in Phase 1
- ❌ `AGENT_TIMEOUT_SECONDS` - Handled by Vercel AI SDK
- ❌ `AGENT_PORT` - No Express server
- ❌ `UI_PORT` - Next.js uses port 3000 by default

### Step 2: Settings Configuration (Optional)

For more advanced configuration, create `config/settings.ts`:

```typescript
export interface AppSettings {
  llmProvider: 'openai' | 'anthropic' | 'custom';
  modelId?: string;
  maxSteps: number;
  mcpServerPath: string;
}

export function getSettings(): AppSettings {
  return {
    llmProvider: (process.env.LLM_PROVIDER as any) || 'anthropic',
    modelId: process.env.OPENAI_MODEL || process.env.ANTHROPIC_MODEL,
    maxSteps: parseInt(process.env.AGENT_MAX_STEPS || '10', 10),
    mcpServerPath: process.env.MCP_SERVER_PATH || '../supply-chain-api-mcp/dist/index.js',
  };
}
```

---

## Running Locally

### Quick Start (Single Command)

**That's it! Just one command:**

```bash
# From resolution-agent directory
npm run dev
```

This automatically:
1. Starts Next.js dev server on port 3000
2. Next.js API route (`app/api/chat/route.ts`) spawns MCP server as child process
3. MCP server runs via stdio transport
4. Opens browser to http://localhost:3000

**Console output**:
```
✓ Ready in 2.5s
○ Compiling /api/chat ...
✓ Compiled /api/chat in 1.2s
✅ Connected to MCP server
▲ Next.js 15.0.0
- Local: http://localhost:3000
```

### Verify Everything Works

1. **Open browser**: Navigate to http://localhost:3000
2. **Check console**: Should see "✅ Connected to MCP server"
3. **UI should load**: You'll see the chat interface with "Resolution Agent" title

### First Interaction

Try these example queries:

**Example 1: API Exploration**
> "Show me all available services in the supply-chain API"

**Example 2: Service Health Check**
> "Check the health of the CoinGecko API at api.coingecko.com"

**Example 3: Pattern Discovery**
> "Search for learned patterns related to authentication"

The agent should:
1. Use appropriate MCP tools automatically
2. Show tool calls in the UI
3. Stream responses in real-time
4. Provide clear explanations

### Stopping the Server

Press `Ctrl+C` in the terminal to stop Next.js (this also stops the MCP server child process).

### Troubleshooting Startup

**Issue: Port 3000 already in use**
```bash
# Find and kill process on port 3000
lsof -i :3000
kill -9 <PID>

# Or use a different port
PORT=3001 npm run dev
```

**Issue: MCP server path not found**
```bash
# Verify MCP server is built
ls -la ../supply-chain-api-mcp/dist/index.js

# If missing, build it
cd ../supply-chain-api-mcp
npm run build
cd ../resolution-agent
```

**Issue: API key not set**
```bash
# Check .env.local exists
cat .env.local | grep API_KEY

# If missing, add it
echo "ANTHROPIC_API_KEY=sk-ant-your-key" >> .env.local
```

---

## Self-Contained Deployment

### Overview

Resolution Agent is designed to run as a **self-contained package** that can be distributed and deployed on any local machine with only Node.js 20+ as a requirement.

### Packaging for Distribution

#### Option 1: Tarball Distribution (Recommended for MVP)

```bash
# Step 1: Build MCP server
cd ../supply-chain-api-mcp
npm run build

# Step 2: Package everything
cd ..
tar -czf resolution-agent-v1.0.0.tar.gz \
  resolution-agent/ \
  supply-chain-api-mcp/dist/ \
  supply-chain-api-mcp/package.json \
  supply-chain-api-mcp/node_modules/ \
  README.md

# Step 3: Distribute tarball
# Users can extract and run
```

**User Installation**:
```bash
# Extract
tar -xzf resolution-agent-v1.0.0.tar.gz
cd resolution-agent

# Install (if node_modules not included)
npm install

# Configure
cp .env.example .env.local
# Edit .env.local with API keys

# Run
npm run dev
```

#### Option 2: Monorepo Distribution (Future)

Create a monorepo structure:

```bash
resolution-agent-mono/
├── package.json                 # Workspace root
├── packages/
│   ├── agent/                   # resolution-agent
│   └── mcp-server/              # supply-chain-api-mcp
└── README.md
```

**package.json (workspace root)**:
```json
{
  "name": "resolution-agent-mono",
  "private": true,
  "workspaces": [
    "packages/*"
  ],
  "scripts": {
    "dev": "npm run dev --workspace=agent",
    "build": "npm run build --workspaces",
    "test": "npm run test --workspaces"
  }
}
```

Users run: `npm run dev` from root.

### Docker Deployment (Optional)

While not required for MVP, Docker provides easy distribution:

**Dockerfile**:
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy and build MCP server
COPY supply-chain-api-mcp ./supply-chain-api-mcp
WORKDIR /app/supply-chain-api-mcp
RUN npm ci && npm run build

# Copy and setup agent
WORKDIR /app
COPY resolution-agent ./resolution-agent
WORKDIR /app/resolution-agent
RUN npm ci

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  resolution-agent:
    build: .
    ports:
      - "3000:3000"
    environment:
      - LLM_PROVIDER=anthropic
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - MCP_SERVER_PATH=/app/supply-chain-api-mcp/dist/index.js
    volumes:
      - ./resolution-agent/.env.local:/app/resolution-agent/.env.local:ro
      - learned-patterns:/app/supply-chain-api-mcp/learned-patterns

volumes:
  learned-patterns:
```

**Usage**:
```bash
# Build and run
docker-compose up

# Access at http://localhost:3000
```

### Data Persistence

All data is stored on **local filesystem** (no database required):

```
supply-chain-api-mcp/
└── learned-patterns/
    ├── patterns.json           # Learned API patterns
    └── service-stats.json      # Service statistics
```

To preserve learned patterns when distributing:
```bash
# Include learned-patterns in tarball
tar -czf resolution-agent-v1.0.0.tar.gz \
  resolution-agent/ \
  supply-chain-api-mcp/dist/ \
  supply-chain-api-mcp/learned-patterns/ \
  ...
```

### Distribution Checklist

Before distributing to users:

- [ ] Build MCP server: `cd supply-chain-api-mcp && npm run build`
- [ ] Test startup: `cd resolution-agent && npm run dev`
- [ ] Verify MCP server spawns automatically
- [ ] Test with minimal .env.local configuration
- [ ] Create README with setup instructions
- [ ] Package learned-patterns directory (can be empty)
- [ ] Test on clean machine (no prior node_modules)
- [ ] Document Node.js 20+ requirement

---

## Custom LLM Configuration (OAuth2)

### Overview

If your organization uses a **custom OAuth2-protected LLM endpoint** that follows the Azure OpenAI API format, Resolution Agent can be configured to work with it.

### Configuration Steps

#### Step 1: Gather OAuth2 Credentials

You'll need these details from your IT/security team:

- **Token Endpoint**: OAuth2 token endpoint URL
- **Client ID**: Your application's client ID
- **Client Secret**: Your application's client secret
- **Scope**: OAuth2 scope (usually `https://your-org.com/.default`)
- **LLM Base URL**: Your custom LLM gateway URL
- **Model Deployment Name**: The model deployment identifier
- **API Version**: Azure OpenAI API version (e.g., `2024-02-15-preview`)

#### Step 2: Configure Environment Variables

Create/update `.env.local`:

```bash
# Custom LLM Configuration
LLM_PROVIDER=custom

# Endpoint Details
CUSTOM_LLM_BASE_URL=https://your-org-llm-gateway.com/openai
CUSTOM_LLM_MODEL_DEPLOYMENT=gpt-4-turbo-deployment
CUSTOM_LLM_API_VERSION=2024-02-15-preview

# OAuth2 Credentials
OAUTH2_TOKEN_ENDPOINT=https://your-org-auth.com/oauth2/token
OAUTH2_CLIENT_ID=resolution-agent-client
OAUTH2_CLIENT_SECRET=your-client-secret-here
OAUTH2_SCOPE=https://your-org.com/.default

# MCP Server
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Agent
AGENT_MAX_STEPS=10
```

#### Step 3: Implement LLM Client (if not already in template)

Create `lib/llm-client.ts` with OAuth2 support. See [ARCHITECTURE.md Section 4](./ARCHITECTURE.md#custom-llm-endpoint-configuration) for full implementation.

**Key features**:
- Automatic OAuth2 token fetching
- In-memory token caching
- Automatic token refresh (5 minutes before expiry)
- Azure OpenAI API compatibility

#### Step 4: Test Custom Endpoint

Create a test script `scripts/test-custom-llm.ts`:

```typescript
import { getLLMModel } from '../lib/llm-client';
import { generateText } from 'ai';

async function testCustomLLM() {
  const config = {
    provider: 'custom' as const,
    customEndpoint: {
      type: 'azure-openai-compatible' as const,
      baseURL: process.env.CUSTOM_LLM_BASE_URL!,
      oauth2: {
        tokenEndpoint: process.env.OAUTH2_TOKEN_ENDPOINT!,
        clientId: process.env.OAUTH2_CLIENT_ID!,
        clientSecret: process.env.OAUTH2_CLIENT_SECRET!,
        scope: process.env.OAUTH2_SCOPE,
      },
      modelDeploymentName: process.env.CUSTOM_LLM_MODEL_DEPLOYMENT!,
      apiVersion: process.env.CUSTOM_LLM_API_VERSION || '2024-02-15-preview',
    },
  };

  console.log('🔐 Fetching OAuth2 token...');
  const model = await getLLMModel(config);

  console.log('✅ Token acquired, testing LLM call...');
  const result = await generateText({
    model,
    prompt: 'Say "Hello from custom endpoint!"',
  });

  console.log('✅ Response:', result.text);
}

testCustomLLM().catch(console.error);
```

**Run test**:
```bash
tsx scripts/test-custom-llm.ts
```

**Expected output**:
```
🔐 Fetching OAuth2 token...
✅ Token acquired, testing LLM call...
✅ Response: Hello from custom endpoint!
```

### Troubleshooting OAuth2

**Issue: "OAuth2 token fetch failed"**

Possible causes:
1. **Invalid credentials**: Check CLIENT_ID and CLIENT_SECRET
2. **Wrong token endpoint**: Verify OAUTH2_TOKEN_ENDPOINT URL
3. **Missing scope**: Some endpoints require specific scopes
4. **Network issue**: Ensure outbound access to token endpoint

**Solution**:
```bash
# Test token endpoint manually
curl -X POST https://your-org-auth.com/oauth2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=your-client-id" \
  -d "client_secret=your-client-secret" \
  -d "scope=https://your-org.com/.default"

# Should return:
# {
#   "access_token": "eyJ0eXAiOiJKV1...",
#   "token_type": "Bearer",
#   "expires_in": 3600
# }
```

**Issue: "Token expired"**

The client automatically refreshes tokens 5 minutes before expiry. If you see this error, check:
- System clock is correct
- Token endpoint returns valid `expires_in` value

**Issue: "Custom endpoint not responding"**

Check:
- CUSTOM_LLM_BASE_URL is correct
- CUSTOM_LLM_MODEL_DEPLOYMENT exists
- API version is supported

### Security Best Practices

1. **Never commit credentials**: Always use `.env.local` (gitignored)
2. **Rotate secrets regularly**: Update CLIENT_SECRET periodically
3. **Use minimum scope**: Request only necessary OAuth2 scopes
4. **Monitor token usage**: Log token fetches (not token values)
5. **Secure .env.local**: Set file permissions to 600

```bash
chmod 600 .env.local
```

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
