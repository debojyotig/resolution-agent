# Resolution Agent - Implementation Plan

**Version:** 1.0
**Last Updated:** 2025-10-19
**Status:** Ready for Implementation

## Table of Contents

1. [Overview](#overview)
2. [Project Setup](#project-setup)
3. [Phase 1: MVP Foundation](#phase-1-mvp-foundation)
4. [Phase 2: Enhanced Workflows](#phase-2-enhanced-workflows)
5. [Phase 3: Advanced Features](#phase-3-advanced-features)
6. [Testing Strategy](#testing-strategy)
7. [Timeline & Milestones](#timeline--milestones)
8. [Success Metrics](#success-metrics)

---

## Overview

This document outlines the **detailed implementation roadmap** for building the Resolution Agent MVP. The implementation is divided into 3 phases, with Phase 1 (MVP) delivering a fully functional local development environment with one IT/DevOps workflow.

### Implementation Principles

1. **Incremental Delivery**: Each phase delivers working software
2. **Test-First**: Write tests alongside implementation
3. **Document as You Go**: Update docs when adding features
4. **User Feedback**: Validate UX after each phase

### Prerequisites

- Node.js 20+ installed
- TypeScript 5+ knowledge
- Familiarity with React and Next.js
- Access to OpenAI or Claude API keys
- supply-chain-api-mcp built and ready

---

## Project Setup

### Step 1: Create New Project Repository

```bash
# Create new directory (separate from supply-chain-api-mcp)
mkdir resolution-agent
cd resolution-agent

# Initialize Node.js project
npm init -y

# Initialize Git
git init
git add .
git commit -m "Initial commit"
```

### Step 2: Install Core Dependencies

```bash
# Agent framework dependencies
npm install @langchain/langgraph @langchain/core @langchain/openai @langchain/anthropic

# Vercel AI SDK
npm install ai @ai-sdk/openai @ai-sdk/anthropic

# MCP client
npm install @modelcontextprotocol/sdk

# Backend framework
npm install express cors

# UI framework (Next.js + assistant-ui)
npm install next@15 react@19 react-dom@19
npm install @assistant-ui/react

# Utilities
npm install zod dotenv winston yaml

# Development dependencies
npm install -D typescript @types/node @types/react @types/express
npm install -D tsx concurrently nodemon
npm install -D vitest @testing-library/react @testing-library/jest-dom
npm install -D tailwindcss postcss autoprefixer
npm install -D eslint prettier
```

### Step 3: Project Structure

```
resolution-agent/
├── src/
│   ├── agent/              # LangGraph workflows
│   │   ├── graphs/         # Workflow graph definitions
│   │   │   └── service-down.ts
│   │   ├── nodes/          # Graph node implementations
│   │   │   ├── classify.ts
│   │   │   ├── investigate.ts
│   │   │   └── approval.ts
│   │   ├── state.ts        # Agent state schema
│   │   └── orchestrator.ts # Main agent orchestrator
│   │
│   ├── llm/                # Vercel AI SDK integration
│   │   ├── client.ts       # LLM client wrapper
│   │   ├── prompts.ts      # System prompts
│   │   └── tools.ts        # Tool definitions for LLM
│   │
│   ├── mcp/                # MCP client
│   │   ├── client.ts       # MCP client manager
│   │   └── tools.ts        # MCP tool wrappers
│   │
│   ├── workflows/          # Workflow definitions
│   │   ├── loader.ts       # YAML workflow loader
│   │   ├── executor.ts     # Workflow executor
│   │   └── types.ts        # Workflow type definitions
│   │
│   ├── reasoning/          # Analysis and decision logic
│   │   ├── classifier.ts   # Incident classification
│   │   ├── analyzer.ts     # Response analysis
│   │   └── suggester.ts    # Resolution suggestions
│   │
│   ├── server/             # Express API server
│   │   ├── index.ts        # Server entry point
│   │   ├── routes/         # API routes
│   │   │   ├── chat.ts
│   │   │   └── workflows.ts
│   │   └── middleware/     # Express middleware
│   │       ├── auth.ts
│   │       └── error.ts
│   │
│   └── utils/              # Utilities
│       ├── logger.ts       # Winston logger
│       └── config.ts       # Configuration loader
│
├── ui/                     # Next.js + assistant-ui
│   ├── app/                # Next.js 15 app directory
│   │   ├── page.tsx        # Home page
│   │   ├── layout.tsx      # Root layout
│   │   └── api/            # API routes (proxies to Express)
│   │       └── chat/route.ts
│   ├── components/         # React components
│   │   ├── AgentChat.tsx   # Main chat interface
│   │   ├── ApprovalCard.tsx # Approval UI
│   │   └── ToolCall.tsx    # Tool call visualization
│   └── lib/                # UI utilities
│       └── runtime.ts      # assistant-ui runtime
│
├── workflows/              # YAML workflow definitions
│   ├── service-down.yaml
│   ├── api-performance.yaml
│   └── auth-failure.yaml
│
├── config/                 # Configuration files
│   ├── agent.yaml          # Agent configuration
│   └── llm.yaml            # LLM provider configs
│
├── scripts/                # Utility scripts
│   ├── start.sh            # Start all services
│   ├── setup.sh            # Initial setup script
│   └── test.sh             # Run all tests
│
├── tests/                  # Test files
│   ├── unit/               # Unit tests
│   ├── integration/        # Integration tests
│   └── e2e/                # End-to-end tests
│
├── .env.example            # Example environment variables
├── .gitignore
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

### Step 4: Configuration Files

**package.json scripts**:
```json
{
  "scripts": {
    "dev": "./scripts/start.sh",
    "mcp:dev": "cd ../supply-chain-api-mcp && npm run dev",
    "agent:dev": "tsx watch src/server/index.ts",
    "ui:dev": "cd ui && next dev",
    "build": "tsc && cd ui && next build",
    "test": "vitest",
    "test:integration": "vitest run tests/integration",
    "lint": "eslint src ui --ext .ts,.tsx",
    "format": "prettier --write \"src/**/*.ts\" \"ui/**/*.tsx\""
  }
}
```

**tsconfig.json**:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "ui"]
}
```

**.env.example**:
```bash
# LLM Provider Configuration
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Agent Configuration
AGENT_AUTONOMY_LEVEL=2
AGENT_MAX_STEPS=10
AGENT_TIMEOUT_SECONDS=300

# MCP Server Configuration
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Server Configuration
AGENT_PORT=4000
UI_PORT=3000

# Logging
LOG_LEVEL=info
```

### Step 5: Start Script

**scripts/start.sh**:
```bash
#!/bin/bash
set -e

echo "🚀 Starting Resolution Agent..."

# Check if .env exists
if [ ! -f .env ]; then
  echo "❌ .env file not found. Copy .env.example to .env and configure."
  exit 1
fi

# Check if MCP server is built
if [ ! -f ../supply-chain-api-mcp/dist/index.js ]; then
  echo "🔨 Building supply-chain-api-mcp..."
  cd ../supply-chain-api-mcp && npm run build && cd ../resolution-agent
fi

# Install dependencies if needed
if [ ! -d node_modules ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Start all services concurrently
echo "✅ Starting MCP server, agent backend, and UI..."
npx concurrently \
  --names "MCP,AGENT,UI" \
  --prefix-colors "blue,green,magenta" \
  "npm run mcp:dev" \
  "npm run agent:dev" \
  "npm run ui:dev"
```

---

## Phase 1: MVP Foundation

**Duration**: 2 weeks
**Goal**: Deliver fully functional local development environment with one IT/DevOps workflow

### Task 1.1: Project Scaffolding (Day 1)

**Subtasks**:
1. Create project structure (as per Step 3 above)
2. Set up package.json with all dependencies
3. Configure TypeScript, ESLint, Prettier
4. Create .env.example and README.md
5. Initialize Git repository

**Acceptance Criteria**:
- `npm install` succeeds without errors
- TypeScript compiles without errors
- All config files in place

**Estimated Time**: 4 hours

---

### Task 1.2: MCP Client Integration (Days 1-2)

**Objective**: Connect to supply-chain-api-mcp via stdio transport.

**Implementation**:

**src/mcp/client.ts**:
```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { z } from 'zod';

export class MCPClientManager {
  private client: Client;
  private tools: Map<string, any> = new Map();

  constructor(private config: { serverPath: string }) {}

  async connect() {
    console.log('Connecting to MCP server...');

    const transport = new StdioClientTransport({
      command: 'node',
      args: [this.config.serverPath]
    });

    this.client = new Client({
      name: 'resolution-agent',
      version: '1.0.0'
    }, {
      capabilities: {}
    });

    await this.client.connect(transport);

    // Discover available tools
    const { tools } = await this.client.listTools();
    console.log(`✅ Connected to MCP server with ${tools.length} tools`);

    tools.forEach(tool => {
      this.tools.set(tool.name, tool);
    });
  }

  async callTool(name: string, args: Record<string, any>) {
    if (!this.tools.has(name)) {
      throw new Error(`Tool "${name}" not found`);
    }

    console.log(`Calling MCP tool: ${name}`, args);

    const result = await this.client.callTool({
      name,
      arguments: args
    });

    return result.content;
  }

  getAvailableTools() {
    return Array.from(this.tools.values());
  }

  async disconnect() {
    await this.client.close();
  }
}
```

**Tests** (tests/unit/mcp/client.test.ts):
```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MCPClientManager } from '../../../src/mcp/client';

describe('MCPClientManager', () => {
  let client: MCPClientManager;

  beforeAll(async () => {
    client = new MCPClientManager({
      serverPath: '../supply-chain-api-mcp/dist/index.js'
    });
    await client.connect();
  });

  afterAll(async () => {
    await client.disconnect();
  });

  it('should connect to MCP server', () => {
    const tools = client.getAvailableTools();
    expect(tools.length).toBeGreaterThan(0);
  });

  it('should list all 8 expected tools', () => {
    const tools = client.getAvailableTools();
    const toolNames = tools.map(t => t.name);

    expect(toolNames).toContain('call_rest_api');
    expect(toolNames).toContain('call_graphql');
    expect(toolNames).toContain('introspect_graphql_schema');
    expect(toolNames).toContain('save_api_pattern');
    expect(toolNames).toContain('search_learned_patterns');
    expect(toolNames).toContain('get_service_stats');
  });

  it('should call a simple tool', async () => {
    const result = await client.callTool('get_service_stats', {});
    expect(result).toBeDefined();
  });
});
```

**Acceptance Criteria**:
- MCP client connects successfully to supply-chain-api-mcp
- All 8 tools discovered and available
- Unit tests pass

**Estimated Time**: 6 hours

---

### Task 1.3: Vercel AI SDK Setup (Day 2)

**Objective**: Configure multi-provider LLM integration.

**Implementation**:

**src/llm/client.ts**:
```typescript
import { generateText, streamText, CoreMessage } from 'ai';
import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';

export interface LLMConfig {
  provider: 'openai' | 'claude' | 'azure';
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export class LLMClient {
  constructor(private config: LLMConfig) {}

  private getModel() {
    switch (this.config.provider) {
      case 'openai':
        return openai(this.config.model || 'gpt-4-turbo');
      case 'claude':
        return anthropic(this.config.model || 'claude-3-5-sonnet-20241022');
      case 'azure':
        throw new Error('Azure OpenAI not yet implemented');
      default:
        throw new Error(`Unknown provider: ${this.config.provider}`);
    }
  }

  async generate(
    messages: CoreMessage[],
    tools?: Record<string, any>
  ) {
    return await generateText({
      model: this.getModel(),
      messages,
      tools,
      temperature: this.config.temperature ?? 0.7,
      maxTokens: this.config.maxTokens ?? 4000,
      maxSteps: 5  // Allow multi-step tool calling
    });
  }

  async stream(
    messages: CoreMessage[],
    tools?: Record<string, any>
  ) {
    return await streamText({
      model: this.getModel(),
      messages,
      tools,
      temperature: this.config.temperature ?? 0.7,
      maxTokens: this.config.maxTokens ?? 4000,
      maxSteps: 5
    });
  }
}
```

**Tests** (tests/unit/llm/client.test.ts):
```typescript
import { describe, it, expect } from 'vitest';
import { LLMClient } from '../../../src/llm/client';

describe('LLMClient', () => {
  it('should create OpenAI client', () => {
    const client = new LLMClient({
      provider: 'openai',
      model: 'gpt-4-turbo'
    });
    expect(client).toBeDefined();
  });

  it('should create Claude client', () => {
    const client = new LLMClient({
      provider: 'claude',
      model: 'claude-3-5-sonnet-20241022'
    });
    expect(client).toBeDefined();
  });

  it('should generate text response', async () => {
    const client = new LLMClient({
      provider: 'openai',
      model: 'gpt-4-turbo'
    });

    const result = await client.generate([
      { role: 'user', content: 'Say "Hello"' }
    ]);

    expect(result.text).toContain('Hello');
  }, 30000);
});
```

**Acceptance Criteria**:
- LLM client supports OpenAI and Claude providers
- Can generate text responses
- Can stream responses
- Unit tests pass

**Estimated Time**: 4 hours

---

### Task 1.4: LangGraph Agent Setup (Days 3-4)

**Objective**: Create basic LangGraph workflow with state management.

**Implementation**:

**src/agent/state.ts**:
```typescript
import { Annotation } from '@langchain/langgraph';

export const AgentState = Annotation.Root({
  messages: Annotation<any[]>({
    reducer: (x, y) => x.concat(y),
    default: () => []
  }),
  incident: Annotation<{
    type?: string;
    description?: string;
    severity?: string;
  }>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({})
  }),
  investigation: Annotation<{
    apiCalls: any[];
    findings: string[];
  }>({
    reducer: (x, y) => ({
      apiCalls: [...(x?.apiCalls || []), ...(y?.apiCalls || [])],
      findings: [...(x?.findings || []), ...(y?.findings || [])]
    }),
    default: () => ({ apiCalls: [], findings: [] })
  }),
  actions: Annotation<{
    suggested: any[];
    approved: any[];
    executed: any[];
  }>({
    reducer: (x, y) => ({
      suggested: [...(x?.suggested || []), ...(y?.suggested || [])],
      approved: [...(x?.approved || []), ...(y?.approved || [])],
      executed: [...(x?.executed || []), ...(y?.executed || [])]
    }),
    default: () => ({ suggested: [], approved: [], executed: [] })
  }),
  status: Annotation<'investigating' | 'awaiting_approval' | 'executing' | 'completed' | 'failed'>({
    reducer: (x, y) => y,
    default: () => 'investigating'
  })
});

export type AgentStateType = typeof AgentState.State;
```

**src/agent/nodes/classify.ts**:
```typescript
import { AgentStateType } from '../state';
import { LLMClient } from '../../llm/client';

export async function classifyIncidentNode(
  state: AgentStateType,
  config: { llm: LLMClient }
): Promise<Partial<AgentStateType>> {
  const lastMessage = state.messages[state.messages.length - 1];
  const description = lastMessage.content;

  const result = await config.llm.generate([
    {
      role: 'system',
      content: `You are an incident classification expert. Analyze the incident and classify it.

Categories:
- service_down: Service is completely unreachable
- performance_degradation: Service is slow or timing out
- auth_failure: Authentication or authorization errors
- data_error: Incorrect or missing data

Return JSON only: { "type": string, "severity": "low"|"medium"|"high"|"critical", "confidence": number }`
    },
    {
      role: 'user',
      content: `Classify this incident: "${description}"`
    }
  ]);

  const classification = JSON.parse(result.text);

  return {
    incident: {
      type: classification.type,
      description,
      severity: classification.severity
    },
    messages: [
      {
        role: 'assistant',
        content: `Incident classified as **${classification.type}** with **${classification.severity}** severity (${Math.round(classification.confidence * 100)}% confidence)`
      }
    ]
  };
}
```

**src/agent/graphs/service-down.ts**:
```typescript
import { StateGraph, END } from '@langchain/langgraph';
import { AgentState } from '../state';
import { classifyIncidentNode } from '../nodes/classify';

export function createServiceDownGraph(config: any) {
  const workflow = new StateGraph(AgentState)
    .addNode('classify', (state) => classifyIncidentNode(state, config))
    .addNode('investigate', (state) => investigateNode(state, config))
    .addNode('suggest_actions', (state) => suggestActionsNode(state, config))
    .addNode('await_approval', (state) => awaitApprovalNode(state, config))
    .addNode('execute_actions', (state) => executeActionsNode(state, config))
    .addEdge('__start__', 'classify')
    .addEdge('classify', 'investigate')
    .addEdge('investigate', 'suggest_actions')
    .addEdge('suggest_actions', 'await_approval')
    .addConditionalEdges('await_approval', shouldExecute, {
      execute: 'execute_actions',
      end: END
    })
    .addEdge('execute_actions', END);

  return workflow.compile();
}

function shouldExecute(state: any) {
  return state.actions.approved.length > 0 ? 'execute' : 'end';
}
```

**Acceptance Criteria**:
- LangGraph workflow compiles successfully
- State management works correctly
- Nodes can be executed sequentially
- Unit tests pass

**Estimated Time**: 12 hours

---

### Task 1.5: Express API Server (Day 4)

**Objective**: Create HTTP API for chat interface.

**Implementation**:

**src/server/index.ts**:
```typescript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { chatRouter } from './routes/chat';
import { workflowRouter } from './routes/workflows';
import { MCPClientManager } from '../mcp/client';
import { LLMClient } from '../llm/client';

dotenv.config();

const app = express();
const port = process.env.AGENT_PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize MCP client
const mcpClient = new MCPClientManager({
  serverPath: process.env.MCP_SERVER_PATH!
});

// Initialize LLM client
const llmClient = new LLMClient({
  provider: process.env.LLM_PROVIDER as any,
  model: process.env.OPENAI_MODEL || process.env.ANTHROPIC_MODEL || ''
});

// Routes
app.use('/api/chat', chatRouter({ mcpClient, llmClient }));
app.use('/api/workflows', workflowRouter());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
async function start() {
  await mcpClient.connect();
  console.log('✅ MCP client connected');

  app.listen(port, () => {
    console.log(`🚀 Agent backend running on http://localhost:${port}`);
  });
}

start().catch(console.error);

// Graceful shutdown
process.on('SIGINT', async () => {
  await mcpClient.disconnect();
  process.exit(0);
});
```

**src/server/routes/chat.ts**:
```typescript
import { Router } from 'express';
import { createServiceDownGraph } from '../../agent/graphs/service-down';

export function chatRouter(deps: { mcpClient: any; llmClient: any }) {
  const router = Router();

  router.post('/', async (req, res) => {
    try {
      const { message } = req.body;

      // Create workflow
      const graph = createServiceDownGraph({
        llm: deps.llmClient,
        mcp: deps.mcpClient
      });

      // Execute workflow
      const result = await graph.invoke({
        messages: [{ role: 'user', content: message }]
      });

      res.json({ success: true, result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return router;
}
```

**Acceptance Criteria**:
- Express server starts successfully
- `/api/chat` endpoint accepts POST requests
- `/health` endpoint returns status
- Can invoke LangGraph workflows

**Estimated Time**: 6 hours

---

### Task 1.6: Next.js + assistant-ui (Days 5-6)

**Objective**: Create browser-based chat interface.

**Implementation**:

**ui/app/page.tsx**:
```typescript
'use client';

import { AgentChat } from '../components/AgentChat';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl font-bold mb-6 text-center">
          Resolution Agent
        </h1>
        <AgentChat />
      </div>
    </main>
  );
}
```

**ui/components/AgentChat.tsx**:
```typescript
'use client';

import { useChat } from '@assistant-ui/react';
import { Thread } from '@assistant-ui/react';

export function AgentChat() {
  return (
    <div className="border rounded-lg shadow-lg h-[600px] bg-white">
      <Thread />
    </div>
  );
}
```

**ui/lib/runtime.ts**:
```typescript
import { useExternalStoreRuntime } from '@assistant-ui/react';

export function useAgentRuntime() {
  return useExternalStoreRuntime({
    baseURL: 'http://localhost:4000/api/chat',
    onError: (error) => {
      console.error('Agent error:', error);
    }
  });
}
```

**Acceptance Criteria**:
- Next.js app runs on port 3000
- Chat interface renders correctly
- Can send messages to backend
- Receives and displays responses

**Estimated Time**: 8 hours

---

### Task 1.7: Service Down Workflow (Days 6-7)

**Objective**: Implement complete "Service Down Investigation" workflow.

**Implementation**:

**workflows/service-down.yaml**:
```yaml
name: Service Down Investigation
description: Investigate why a service is unreachable and suggest fixes
version: 1.0.0

initial_state:
  status: investigating

steps:
  - name: classify_incident
    type: reasoning
    llm_prompt: |
      Classify this incident into one of:
      - service_down, performance_degradation, auth_failure, data_error

  - name: check_service_health
    type: tool_call
    tool: call_rest_api
    description: Check if service responds to health check endpoint
    approval_required: false
    parameters:
      method: GET
      path: /health

  - name: analyze_response
    type: reasoning
    llm_prompt: |
      Analyze the health check response. If service is down:
      1. Check status code (2xx = healthy, 5xx = server error, timeout = unreachable)
      2. Check response time
      3. Suggest next investigation steps

  - name: search_similar_incidents
    type: tool_call
    tool: search_learned_patterns
    description: Search for similar incidents that were resolved successfully
    approval_required: false
    parameters:
      query: ${incident.type}
      limit: 5

  - name: suggest_fix
    type: reasoning
    llm_prompt: |
      Based on the investigation and similar incidents, suggest:
      1. Root cause hypothesis
      2. Recommended actions (with approval)
      3. Expected outcome

  - name: await_approval
    type: approval
    description: Wait for user to approve suggested actions

  - name: execute_fix
    type: tool_call
    tool: call_rest_api
    description: Execute the approved fix (e.g., restart service)
    approval_required: true
    condition: actions.approved.length > 0

  - name: verify_fix
    type: tool_call
    tool: call_rest_api
    description: Verify service is now healthy
    approval_required: false

  - name: save_resolution
    type: tool_call
    tool: save_api_pattern
    description: Save successful resolution as a pattern
    approval_required: false
    condition: status == 'completed'
```

**Implement all workflow nodes** in `src/agent/nodes/`:
- investigate.ts
- suggest_actions.ts
- await_approval.ts
- execute_actions.ts

**Acceptance Criteria**:
- Complete workflow executes end-to-end
- All steps execute in correct order
- Approval step blocks execution
- Pattern saved on successful resolution

**Estimated Time**: 12 hours

---

### Task 1.8: Integration Testing (Day 8)

**Objective**: Create end-to-end tests for MVP.

**Implementation**:

**tests/integration/service-down.test.ts**:
```typescript
import { describe, it, expect, beforeAll } from 'vitest';
import { createServiceDownGraph } from '../../src/agent/graphs/service-down';

describe('Service Down Workflow', () => {
  let graph: any;

  beforeAll(() => {
    // Set up test environment
  });

  it('should classify service down incident correctly', async () => {
    const result = await graph.invoke({
      messages: [
        { role: 'user', content: 'API server at api.example.com is not responding' }
      ]
    });

    expect(result.incident.type).toBe('service_down');
  });

  it('should suggest actions after investigation', async () => {
    // Test implementation
  });

  it('should wait for approval before executing actions', async () => {
    // Test implementation
  });
});
```

**Acceptance Criteria**:
- All integration tests pass
- End-to-end workflow tested
- Edge cases covered

**Estimated Time**: 8 hours

---

### Task 1.9: Documentation & Polish (Days 9-10)

**Subtasks**:
1. Write comprehensive README.md
2. Document all environment variables
3. Create video demo (optional)
4. Polish UI styling
5. Add error handling and logging

**Acceptance Criteria**:
- README.md has setup instructions
- All code commented
- No console errors

**Estimated Time**: 12 hours

---

## Phase 2: Enhanced Workflows

**Duration**: 1 week
**Goal**: Add more IT/DevOps workflows and improve UI

### Task 2.1: API Performance Degradation Workflow

Implement workflow for investigating slow API responses.

**Estimated Time**: 8 hours

### Task 2.2: Auth Failure Diagnosis Workflow

Implement workflow for diagnosing authentication issues.

**Estimated Time**: 8 hours

### Task 2.3: Pattern Learning Integration

Enhance pattern learning to suggest similar resolutions proactively.

**Estimated Time**: 6 hours

### Task 2.4: Workflow Visualization

Add visual representation of workflow execution in UI.

**Estimated Time**: 10 hours

### Task 2.5: Approval UI Enhancement

Improve approval interface with more context and options.

**Estimated Time**: 6 hours

---

## Phase 3: Advanced Features

**Duration**: 2 weeks
**Goal**: Multi-agent collaboration, Slack integration, advanced learning

### Task 3.1: Multi-Agent Collaboration

Implement investigator + resolver agent collaboration.

**Estimated Time**: 16 hours

### Task 3.2: Slack Bot Integration

Add Slack bot interface for team use.

**Estimated Time**: 12 hours

### Task 3.3: Resolution History & Analytics

Track and visualize resolution history over time.

**Estimated Time**: 10 hours

### Task 3.4: Workflow Configuration UI

Allow users to create/edit workflows via UI.

**Estimated Time**: 16 hours

---

## Testing Strategy

### Unit Tests

- All individual functions and classes
- 80%+ code coverage
- Run on every commit

### Integration Tests

- Workflow execution end-to-end
- MCP tool calls
- LLM interactions (mocked)

### End-to-End Tests

- Full user flows in browser
- Use Playwright for UI testing
- Run before releases

### Manual Testing Checklist

- [ ] Chat interface loads correctly
- [ ] Can send message and receive response
- [ ] Approval buttons work correctly
- [ ] Tool calls displayed properly
- [ ] Workflow completes successfully
- [ ] Pattern learning works
- [ ] Error handling works

---

## Timeline & Milestones

### Week 1-2: Phase 1 MVP
- **Day 1-2**: Project setup, MCP + LLM integration
- **Day 3-4**: LangGraph agent + Express server
- **Day 5-6**: Next.js UI + service down workflow
- **Day 7-8**: Integration testing
- **Day 9-10**: Documentation & polish

**Milestone**: Demo-able MVP with one working workflow

### Week 3: Phase 2
- **Day 11-13**: Additional workflows (API performance, auth failure)
- **Day 14-15**: Pattern learning + workflow visualization
- **Day 16-17**: UI enhancements + testing

**Milestone**: Production-ready with 3 workflows

### Week 4-5: Phase 3
- **Day 18-21**: Multi-agent collaboration
- **Day 22-24**: Slack integration
- **Day 25-28**: Analytics + workflow configuration UI

**Milestone**: Team-ready platform with advanced features

---

## Success Metrics

### Phase 1 Success Criteria

- ✅ Single command starts entire system
- ✅ Service down workflow completes end-to-end
- ✅ Level 2 autonomy works (approval required)
- ✅ Pattern learning saves successful resolutions
- ✅ All tests pass
- ✅ Documentation complete

### Phase 2 Success Criteria

- ✅ 3 workflows implemented and tested
- ✅ Pattern suggestions work proactively
- ✅ Workflow visualization shows agent reasoning
- ✅ UI polished and user-friendly

### Phase 3 Success Criteria

- ✅ Multi-agent collaboration works
- ✅ Slack bot responds to incidents
- ✅ Analytics dashboard shows trends
- ✅ Users can create custom workflows via UI

---

## Next Steps

1. **Review this plan** with team and stakeholders
2. **Set up project repository** (Task 1.1)
3. **Start Phase 1 implementation** following task order
4. **Daily standups** to track progress
5. **Weekly demos** to validate UX

---

**Questions or Feedback?** See [DESIGN.md](./DESIGN.md) for architecture details or [ARCHITECTURE.md](./ARCHITECTURE.md) for technical deep-dive.
