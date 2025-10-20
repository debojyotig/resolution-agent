# Resolution Agent - Technical Architecture

**Version:** 2.0
**Last Updated:** 2025-10-20
**Status:** Design Phase - Hybrid Architecture

## Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Self-Contained Local Deployment](#self-contained-local-deployment)
4. [Custom LLM Endpoint Configuration (Azure OpenAI with OAuth2)](#custom-llm-endpoint-configuration)
5. [Component Deep-Dive](#component-deep-dive)
6. [Data Models](#data-models)
7. [API Specifications](#api-specifications)
8. [Integration Patterns](#integration-patterns)
9. [State Management](#state-management)
10. [MCP Conversion Process](#section-10-mcp-conversion-process)
11. [Simplified MVP Architecture](#section-11-simplified-mvp-architecture)
12. [Error Handling](#error-handling)
13. [Performance Considerations](#performance-considerations)

---

## Overview

This document provides a **technical deep-dive** into the Resolution Agent architecture, covering implementation details, API contracts, data models, and integration patterns.

### Hybrid Architecture Approach

**Resolution Agent** follows a **two-phase hybrid strategy**:

**Phase 1 (MVP - Week 1)**: Simplified architecture with Vercel AI SDK only
- Based on Anthropic's [customer-support-agent](https://github.com/anthropics/claude-quickstarts/tree/main/customer-support-agent) template
- Direct tool calling via `streamText` with `maxSteps: 10`
- Next.js 15 API routes (NO Express server)
- Custom shadcn/ui components (NO assistant-ui)
- MCP integration via three-layer conversion process
- **NO LangGraph** in Phase 1

**Phase 2 (Future)**: Add LangGraph for complex stateful workflows
- Only when human approval gates are needed
- Only when stateful workflow orchestration is required
- Adds workflow visualization and YAML workflow definitions

This document covers **both phases**, with sections clearly marked.

### Key Architectural Principles

1. **Start Simple, Add Complexity When Needed**: Begin with Vercel AI SDK, add LangGraph only when required
2. **Self-Contained Deployment**: Entire stack runs on local machine with single command
3. **Separation of Concerns**: Clear boundaries between agent logic, LLM integration, and MCP tools
4. **Type Safety**: Full TypeScript with runtime validation (Zod)
5. **Testability**: Dependency injection for easy mocking
6. **Extensibility**: Plugin-based architecture for workflows and tools (Phase 2)
7. **Observability**: Structured logging and tracing throughout
8. **Enterprise Integration**: Support for custom OAuth2-protected LLM endpoints

---

## System Architecture

### Phase 1: Simplified Two-Tier Architecture (MVP)

```
┌──────────────────────────────────────────────────────────────────┐
│                     PRESENTATION & APPLICATION TIER               │
│                     (Single Next.js 15 Application)               │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Browser (localhost:3000)                                  │  │
│  │  ├── app/page.tsx         # Main chat interface           │  │
│  │  ├── components/          # shadcn/ui components           │  │
│  │  │   ├── ChatInterface    # Main chat UI                   │  │
│  │  │   ├── MessageList      # Message rendering              │  │
│  │  │   └── ToolCallCard     # Tool call visualization        │  │
│  │  └── lib/                 # Client utilities               │  │
│  └────────────────────────────────────────────────────────────┘  │
│                         │ HTTP (fetch)                            │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Next.js API Routes (Server-Side)                         │  │
│  │  └── app/api/chat/route.ts                                │  │
│  │      │                                                      │  │
│  │      ├─► Vercel AI SDK streamText                          │  │
│  │      │   ├── Model: Claude/GPT-4/Custom Azure OpenAI       │  │
│  │      │   ├── OAuth2 token injection (if custom endpoint)   │  │
│  │      │   ├── Tools: MCP tools (converted to Vercel format) │  │
│  │      │   └── maxSteps: 10 (multi-step tool calling)        │  │
│  │      │                                                      │  │
│  │      └─► MCP Conversion Layer                              │  │
│  │          ├── lib/mcp-client.ts       (Singleton)           │  │
│  │          ├── lib/schema-converter.ts (JSON Schema → Zod)   │  │
│  │          └── lib/mcp-to-vercel.ts    (Tool Wrapper)        │  │
│  └────────────────────────────────────────────────────────────┘  │
└────────────────────────┬─────────────────────────────────────────┘
                         │ stdio (child_process)
┌────────────────────────▼─────────────────────────────────────────┐
│                     TOOL TIER (MCP Server)                        │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  supply-chain-api-mcp Server                               │  │
│  │  ├── MCP Tools (8)                                         │  │
│  │  │   ├── call_rest_api                                     │  │
│  │  │   ├── call_graphql                                      │  │
│  │  │   ├── introspect_graphql_schema                         │  │
│  │  │   ├── explore_rest_patterns                             │  │
│  │  │   ├── analyze_rest_response                             │  │
│  │  │   ├── save_api_pattern                                  │  │
│  │  │   ├── search_learned_patterns                           │  │
│  │  │   └── get_service_stats                                 │  │
│  │  ├── Pattern Learning Engine                               │  │
│  │  └── API Client Manager                                    │  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

**Key Simplifications from Original Design**:
- ✅ **NO Express server** - Next.js API routes only
- ✅ **NO LangGraph** - Direct Vercel AI SDK streamText
- ✅ **NO assistant-ui** - Custom shadcn/ui components
- ✅ Single Next.js application for both UI and API
- ✅ MCP server spawned automatically via stdio transport
- ✅ **Single command**: `npm run dev` starts everything

### Phase 2: Enhanced Architecture with LangGraph (Future)

When complex stateful workflows are needed, add:

```
┌─────────────────────────────────────────┐
│  Next.js 15 Application                 │
│  ├── app/api/chat/route.ts              │
│  │   ├─► LangGraph Orchestrator (NEW)   │
│  │   │   ├── StateGraph                  │
│  │   │   ├── Workflow Nodes              │
│  │   │   ├── Approval Gates               │
│  │   │   └── State Persistence            │
│  │   └─► Vercel AI SDK (existing)        │
│  │                                        │
│  ├── workflows/ (NEW)                    │
│  │   └── *.yaml workflow definitions     │
│  │                                        │
│  └── components/                         │
│      └── WorkflowVisualization (NEW)     │
└─────────────────────────────────────────┘
```

**Phase 2 Additions**:
- ✅ LangGraph for stateful workflow orchestration
- ✅ YAML workflow definitions
- ✅ Human approval gates
- ✅ Workflow visualization UI
- ✅ State persistence

**Decision Point**: Only add Phase 2 if you need:
- Human approval before dangerous operations
- Complex multi-step workflows with branching logic
- Workflow debugging and visualization

---

## Self-Contained Local Deployment

### Overview

The Resolution Agent is designed to run **completely on a local machine** as a self-contained package with **zero external dependencies** (except LLM API endpoints). Both the agent and supply-chain-api-mcp can be distributed together and run with a single command.

### Deployment Architecture

```
Local Machine (Developer Workstation / VM)
├── resolution-agent/
│   ├── package.json
│   ├── app/                    # Next.js application
│   ├── components/
│   ├── lib/                    # MCP conversion layer
│   ├── .env.local              # Local configuration
│   └── node_modules/
│
├── supply-chain-api-mcp/
│   ├── package.json
│   ├── dist/index.js           # Built MCP server
│   ├── learned-patterns/       # Pattern storage (local filesystem)
│   └── node_modules/
│
└── Runtime:
    └── Node.js 20+ (only external requirement)
```

### Single-Command Startup

**Option 1: Simple npm run dev** (Phase 1 MVP)

```bash
# From resolution-agent directory
npm run dev
```

This command:
1. Starts Next.js dev server on port 3000
2. Next.js API route (`app/api/chat/route.ts`) automatically spawns MCP server via stdio transport
3. MCP server runs as child process
4. User opens browser to http://localhost:3000

**Option 2: Monorepo with Workspace** (Future Improvement)

```bash
# Project structure
resolution-agent-mono/
├── package.json                 # Workspace root
├── packages/
│   ├── agent/                   # resolution-agent
│   └── mcp-server/              # supply-chain-api-mcp
└── scripts/
    └── start.sh

# Single command
npm run dev
# or
./scripts/start.sh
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

### Distribution as Self-Contained Package

**Option A: Tarball Distribution**

```bash
# Build MCP server
cd supply-chain-api-mcp
npm run build

# Package everything
cd ..
tar -czf resolution-agent-v1.0.0.tar.gz \
  resolution-agent/ \
  supply-chain-api-mcp/dist/ \
  supply-chain-api-mcp/package.json \
  supply-chain-api-mcp/node_modules/ \
  README.md \
  SETUP.md

# Users extract and run
tar -xzf resolution-agent-v1.0.0.tar.gz
cd resolution-agent
npm install
npm run dev
```

**Option B: npm Package (Future)**

```bash
# Publish to private npm registry
npm publish --registry=https://your-company-registry.com

# Users install
npm install @yourorg/resolution-agent
npx resolution-agent
```

**Option C: Executable Binary (Future - with Docker alternative)**

```bash
# Use pkg to create standalone executable
npm install -g @vercel/pkg
pkg . --out-path dist/

# Distribute
./dist/resolution-agent-macos
./dist/resolution-agent-linux
./dist/resolution-agent-win.exe
```

### Docker Support (Optional - Good to Have)

While not required for MVP, Docker provides easy distribution:

**Dockerfile**:
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy supply-chain-api-mcp
COPY supply-chain-api-mcp ./supply-chain-api-mcp
WORKDIR /app/supply-chain-api-mcp
RUN npm ci && npm run build

# Copy resolution-agent
WORKDIR /app
COPY resolution-agent ./resolution-agent
WORKDIR /app/resolution-agent
RUN npm ci

# Expose Next.js port
EXPOSE 3000

# Start application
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

### Data Persistence (Local Filesystem)

**Pattern Learning Storage**:
```
supply-chain-api-mcp/
└── learned-patterns/
    ├── patterns.json           # Learned API patterns
    └── service-stats.json      # Service statistics
```

**No Database Required**: All data stored as JSON files on local filesystem.

### Network Requirements

**Outbound Only** (no inbound ports needed except for local browser):
- LLM API endpoint (OpenAI, Claude, or custom Azure OpenAI)
- Target supply-chain APIs (configured in MCP server)
- Optional: GitHub API (if using GitHub service)

**Inbound**:
- Port 3000 for local browser access only (localhost)

### Security Considerations for Local Deployment

1. **API Keys**: Stored in `.env.local` (gitignored)
2. **OAuth2 Tokens**: Retrieved dynamically, cached in memory only
3. **Local-Only Access**: Next.js dev server binds to localhost by default
4. **No Telemetry**: All processing happens locally

### Distribution Checklist

Before distributing to users:

- [ ] Build supply-chain-api-mcp (`npm run build`)
- [ ] Test that `npm run dev` starts everything
- [ ] Verify MCP server spawns automatically
- [ ] Test with minimal .env.local configuration
- [ ] Create README with setup instructions
- [ ] Package learned-patterns directory (can be empty initially)
- [ ] Test on clean machine (no prior node_modules)
- [ ] Verify Node.js 20+ requirement documented

---

## Custom LLM Endpoint Configuration

### Overview

Enterprise organizations often expose LLMs via **custom endpoints protected by OAuth2 authentication** that follow the Azure OpenAI API format. Resolution Agent supports this via custom provider configuration.

### Configuration Architecture

```typescript
// config/llm-provider.ts

export interface CustomLLMEndpoint {
  type: 'azure-openai-compatible';
  baseURL: string;
  oauth2: {
    tokenEndpoint: string;
    clientId: string;
    clientSecret: string;
    scope?: string;
  };
  modelDeploymentName: string;
  apiVersion: string;
}

export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'custom';
  customEndpoint?: CustomLLMEndpoint;
}
```

### Implementation

**File**: `lib/llm-client.ts`

```typescript
import { createAzure } from '@ai-sdk/azure';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';

interface OAuth2TokenCache {
  accessToken: string;
  expiresAt: number;
}

let tokenCache: OAuth2TokenCache | null = null;

async function getOAuth2Token(config: CustomLLMEndpoint['oauth2']): Promise<string> {
  // Check cache
  if (tokenCache && tokenCache.expiresAt > Date.now()) {
    return tokenCache.accessToken;
  }

  // Fetch new token
  const response = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      scope: config.scope || '',
    }),
  });

  if (!response.ok) {
    throw new Error(`OAuth2 token fetch failed: ${response.statusText}`);
  }

  const data = await response.json();

  // Cache token (with 5 minute buffer before expiry)
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return tokenCache.accessToken;
}

export async function getLLMModel(config: LLMConfig) {
  switch (config.provider) {
    case 'openai':
      return createOpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      })(process.env.OPENAI_MODEL || 'gpt-4-turbo');

    case 'anthropic':
      return createAnthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      })(process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022');

    case 'custom':
      if (!config.customEndpoint) {
        throw new Error('Custom endpoint configuration required');
      }

      const accessToken = await getOAuth2Token(config.customEndpoint.oauth2);

      // Create Azure-compatible client with custom endpoint
      return createAzure({
        baseURL: config.customEndpoint.baseURL,
        apiKey: accessToken, // Use OAuth2 token as bearer token
        apiVersion: config.customEndpoint.apiVersion,
      })(config.customEndpoint.modelDeploymentName);

    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}
```

### Environment Variables

```bash
# Standard Providers
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo

ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Custom OAuth2-Protected Azure OpenAI Endpoint
LLM_PROVIDER=custom
CUSTOM_LLM_BASE_URL=https://your-org-llm-gateway.com/openai
CUSTOM_LLM_MODEL_DEPLOYMENT=gpt-4-turbo-deployment
CUSTOM_LLM_API_VERSION=2024-02-15-preview

# OAuth2 Configuration
OAUTH2_TOKEN_ENDPOINT=https://your-org-auth.com/oauth2/token
OAUTH2_CLIENT_ID=resolution-agent-client
OAUTH2_CLIENT_SECRET=secret-value
OAUTH2_SCOPE=https://your-org.com/.default
```

### Usage in API Route

**File**: `app/api/chat/route.ts`

```typescript
import { streamText } from 'ai';
import { getLLMModel } from '@/lib/llm-client';
import { getAllVercelTools } from '@/lib/mcp-to-vercel';

export async function POST(req: Request) {
  const { messages } = await req.json();

  // Get LLM model (handles OAuth2 automatically)
  const llmConfig = {
    provider: (process.env.LLM_PROVIDER || 'anthropic') as any,
    customEndpoint: process.env.LLM_PROVIDER === 'custom' ? {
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
    } : undefined,
  };

  const model = await getLLMModel(llmConfig);

  // Get MCP tools
  const tools = await getAllVercelTools();

  // Stream response
  const result = await streamText({
    model,
    messages,
    tools,
    maxSteps: 10,
  });

  return result.toDataStreamResponse();
}
```

### Token Caching Strategy

1. **In-Memory Cache**: Tokens cached in memory (Node.js process)
2. **Automatic Refresh**: Tokens refreshed 5 minutes before expiry
3. **Thread-Safe**: Single token cache shared across all requests
4. **No Persistence**: Tokens not written to disk for security

### Supported OAuth2 Flows

**Current Support**:
- ✅ Client Credentials Grant (machine-to-machine)

**Future Support**:
- ⏸️ Authorization Code Flow (user-delegated)
- ⏸️ Device Code Flow (for CLI tools)

### Testing Custom Endpoints

**Test Script**: `scripts/test-custom-llm.ts`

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

**Run**:
```bash
tsx scripts/test-custom-llm.ts
```

### Error Handling

```typescript
try {
  const model = await getLLMModel(config);
} catch (error) {
  if (error.message.includes('OAuth2 token fetch failed')) {
    console.error('❌ Authentication failed. Check credentials.');
  } else if (error.message.includes('Custom endpoint configuration required')) {
    console.error('❌ Missing custom endpoint configuration.');
  } else {
    console.error('❌ LLM initialization failed:', error);
  }
  throw error;
}
```

### Security Best Practices

1. **Never Log Tokens**: Ensure tokens not logged or exposed in errors
2. **Environment Variables**: Store credentials in `.env.local` (gitignored)
3. **Rotate Credentials**: Support credential rotation without code changes
4. **Scope Restrictions**: Use minimum required OAuth2 scopes
5. **Token Expiry**: Always honor token expiry times

### Compatibility Matrix

| Provider | API Format | Auth Method | Supported |
|----------|-----------|-------------|-----------|
| OpenAI | OpenAI native | API Key | ✅ |
| Anthropic | Anthropic native | API Key | ✅ |
| Azure OpenAI | Azure OpenAI | API Key or AAD | ✅ |
| Custom (Azure-compatible) | Azure OpenAI | OAuth2 Client Credentials | ✅ |
| AWS Bedrock | Bedrock native | AWS SigV4 | ⏸️ Future |
| Google Vertex AI | Vertex AI native | GCP Service Account | ⏸️ Future |

---

## Component Deep-Dive

### 1. LangGraph Agent Orchestrator

**File**: `src/agent/orchestrator.ts`

**Responsibilities**:
- Instantiate and manage LangGraph workflows
- Coordinate between LLM, MCP tools, and reasoning nodes
- Handle state persistence across workflow steps
- Manage human-in-the-loop approvals

**Class Diagram**:
```typescript
class AgentOrchestrator {
  private graphs: Map<string, CompiledStateGraph>
  private stateManager: StateManager
  private llmClient: LLMClient
  private mcpClient: MCPClientManager

  constructor(config: OrchestratorConfig)

  // Workflow management
  async loadWorkflow(name: string, definition: WorkflowDefinition): Promise<void>
  async executeWorkflow(name: string, initialState: any): Promise<WorkflowResult>
  async resumeWorkflow(workflowId: string, approval: ApprovalDecision): Promise<WorkflowResult>

  // State management
  async getWorkflowState(workflowId: string): Promise<AgentStateType>
  async updateWorkflowState(workflowId: string, updates: Partial<AgentStateType>): Promise<void>

  // Event handling
  on(event: 'step_completed' | 'approval_required' | 'workflow_completed', handler: Function): void
}
```

**Implementation Example**:
```typescript
import { StateGraph } from '@langchain/langgraph';
import { AgentState } from './state';
import { LLMClient } from '../llm/client';
import { MCPClientManager } from '../mcp/client';

export class AgentOrchestrator {
  private graphs: Map<string, any> = new Map();
  private activeWorkflows: Map<string, WorkflowExecution> = new Map();

  constructor(
    private llmClient: LLMClient,
    private mcpClient: MCPClientManager,
    private config: OrchestratorConfig
  ) {}

  async loadWorkflow(name: string, definition: WorkflowDefinition) {
    // Parse workflow definition
    const graph = new StateGraph(AgentState);

    // Add nodes from definition
    for (const step of definition.steps) {
      const node = this.createNode(step);
      graph.addNode(step.name, node);
    }

    // Add edges based on step transitions
    for (let i = 0; i < definition.steps.length - 1; i++) {
      graph.addEdge(
        definition.steps[i].name,
        definition.steps[i + 1].name
      );
    }

    // Compile and store
    this.graphs.set(name, graph.compile());
  }

  async executeWorkflow(
    name: string,
    initialState: Partial<AgentStateType>
  ): Promise<WorkflowResult> {
    const graph = this.graphs.get(name);
    if (!graph) throw new Error(`Workflow "${name}" not found`);

    // Generate unique workflow ID
    const workflowId = `${name}-${Date.now()}`;

    // Initialize state
    const state: AgentStateType = {
      messages: initialState.messages || [],
      incident: initialState.incident || {},
      investigation: { apiCalls: [], findings: [] },
      actions: { suggested: [], approved: [], executed: [] },
      status: 'investigating'
    };

    // Store active workflow
    this.activeWorkflows.set(workflowId, {
      id: workflowId,
      name,
      state,
      startedAt: new Date(),
      status: 'running'
    });

    try {
      // Execute graph
      const result = await graph.invoke(state, {
        configurable: {
          llm: this.llmClient,
          mcp: this.mcpClient,
          workflowId
        }
      });

      return {
        success: true,
        workflowId,
        finalState: result
      };
    } catch (error: any) {
      return {
        success: false,
        workflowId,
        error: error.message
      };
    }
  }

  private createNode(step: WorkflowStep) {
    switch (step.type) {
      case 'reasoning':
        return async (state: AgentStateType, config: any) => {
          return await this.reasoningNode(state, step, config);
        };

      case 'tool_call':
        return async (state: AgentStateType, config: any) => {
          return await this.toolCallNode(state, step, config);
        };

      case 'approval':
        return async (state: AgentStateType, config: any) => {
          return await this.approvalNode(state, step, config);
        };

      default:
        throw new Error(`Unknown step type: ${step.type}`);
    }
  }

  private async reasoningNode(
    state: AgentStateType,
    step: WorkflowStep,
    config: any
  ): Promise<Partial<AgentStateType>> {
    // Call LLM with prompt from step definition
    const result = await config.llm.generate([
      { role: 'system', content: step.llm_prompt || '' },
      ...state.messages
    ]);

    return {
      messages: [
        ...state.messages,
        { role: 'assistant', content: result.text }
      ]
    };
  }

  private async toolCallNode(
    state: AgentStateType,
    step: WorkflowStep,
    config: any
  ): Promise<Partial<AgentStateType>> {
    if (step.approval_required) {
      // Add to suggested actions, wait for approval
      return {
        actions: {
          ...state.actions,
          suggested: [
            ...state.actions.suggested,
            { tool: step.tool, parameters: step.parameters }
          ]
        },
        status: 'awaiting_approval'
      };
    }

    // Execute tool immediately
    const result = await config.mcp.callTool(step.tool, step.parameters);

    return {
      investigation: {
        ...state.investigation,
        apiCalls: [
          ...state.investigation.apiCalls,
          { tool: step.tool, result }
        ]
      }
    };
  }

  private async approvalNode(
    state: AgentStateType,
    step: WorkflowStep,
    config: any
  ): Promise<Partial<AgentStateType>> {
    // Wait for external approval (handled via resumeWorkflow)
    return {
      status: 'awaiting_approval'
    };
  }

  async resumeWorkflow(
    workflowId: string,
    approval: ApprovalDecision
  ): Promise<WorkflowResult> {
    const workflow = this.activeWorkflows.get(workflowId);
    if (!workflow) throw new Error(`Workflow "${workflowId}" not found`);

    if (approval.approved) {
      // Mark actions as approved
      workflow.state.actions.approved = [
        ...workflow.state.actions.approved,
        ...approval.actions
      ];
      workflow.state.status = 'executing';
    } else {
      // Rejected, end workflow
      workflow.state.status = 'completed';
    }

    // Continue execution...
    // (Implementation continues from approval node)
  }
}
```

---

### 2. Vercel AI SDK Integration

**File**: `src/llm/client.ts`

**Tool Calling Integration**:
```typescript
import { generateText, tool } from 'ai';
import { z } from 'zod';

export class LLMClient {
  // Convert MCP tools to Vercel AI SDK tool format
  async generateWithTools(
    messages: CoreMessage[],
    mcpTools: MCPTool[]
  ) {
    // Convert MCP tools to AI SDK format
    const tools: Record<string, any> = {};

    for (const mcpTool of mcpTools) {
      tools[mcpTool.name] = tool({
        description: mcpTool.description,
        parameters: z.object(mcpTool.inputSchema.properties),
        execute: async (params) => {
          // This will be handled by agent orchestrator
          return { _mcp_tool_call: mcpTool.name, params };
        }
      });
    }

    const result = await generateText({
      model: this.getModel(),
      messages,
      tools,
      maxSteps: this.config.maxSteps || 5
    });

    return result;
  }

  // Stream responses with tool calls
  async streamWithTools(
    messages: CoreMessage[],
    mcpTools: MCPTool[],
    onToolCall: (toolName: string, params: any) => Promise<any>
  ) {
    const tools = this.convertMCPTools(mcpTools, onToolCall);

    return await streamText({
      model: this.getModel(),
      messages,
      tools,
      maxSteps: 5,
      onStepFinish: (step) => {
        console.log('Step finished:', step.toolCalls);
      }
    });
  }

  private convertMCPTools(
    mcpTools: MCPTool[],
    executor: (name: string, params: any) => Promise<any>
  ) {
    const tools: Record<string, any> = {};

    for (const mcpTool of mcpTools) {
      tools[mcpTool.name] = tool({
        description: mcpTool.description,
        parameters: this.convertSchemaToZod(mcpTool.inputSchema),
        execute: async (params) => {
          return await executor(mcpTool.name, params);
        }
      });
    }

    return tools;
  }

  private convertSchemaToZod(schema: any): z.ZodObject<any> {
    // Convert JSON schema to Zod schema
    const shape: Record<string, any> = {};

    for (const [key, value] of Object.entries(schema.properties)) {
      const prop = value as any;

      if (prop.type === 'string') {
        shape[key] = z.string();
      } else if (prop.type === 'number') {
        shape[key] = z.number();
      } else if (prop.type === 'boolean') {
        shape[key] = z.boolean();
      } else if (prop.type === 'object') {
        shape[key] = z.object({});
      }

      // Handle optional fields
      if (!schema.required?.includes(key)) {
        shape[key] = shape[key].optional();
      }
    }

    return z.object(shape);
  }
}
```

---

### 3. MCP Client Manager

**File**: `src/mcp/client.ts`

**Advanced Features**:
```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';

export class MCPClientManager {
  private client: Client;
  private tools: Map<string, MCPTool> = new Map();
  private serverProcess: any;

  async connect(serverPath: string) {
    // Spawn MCP server as child process
    this.serverProcess = spawn('node', [serverPath], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    // Create stdio transport
    const transport = new StdioClientTransport({
      command: 'node',
      args: [serverPath]
    });

    // Initialize client
    this.client = new Client(
      {
        name: 'resolution-agent',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );

    await this.client.connect(transport);

    // Discover tools
    await this.discoverTools();
  }

  private async discoverTools() {
    const { tools } = await this.client.listTools();

    console.log(`Discovered ${tools.length} MCP tools:`);

    for (const tool of tools) {
      this.tools.set(tool.name, tool);
      console.log(`  - ${tool.name}: ${tool.description}`);
    }
  }

  async callTool(
    name: string,
    args: Record<string, any>
  ): Promise<any> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool "${name}" not found`);
    }

    console.log(`Calling MCP tool: ${name}`, args);

    const result = await this.client.callTool({
      name,
      arguments: args
    });

    // Parse result
    if (result.content && result.content.length > 0) {
      const content = result.content[0];

      if (content.type === 'text') {
        try {
          return JSON.parse(content.text);
        } catch {
          return { text: content.text };
        }
      }
    }

    return result;
  }

  getToolsForLLM(): MCPTool[] {
    return Array.from(this.tools.values());
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
    }

    if (this.serverProcess) {
      this.serverProcess.kill();
    }
  }
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}
```

---

### 4. Workflow Engine

**File**: `src/workflows/engine.ts`

**YAML Workflow Loader**:
```typescript
import * as yaml from 'yaml';
import { readFileSync } from 'fs';
import { z } from 'zod';

const WorkflowStepSchema = z.object({
  name: z.string(),
  type: z.enum(['reasoning', 'tool_call', 'approval', 'condition']),
  tool: z.string().optional(),
  llm_prompt: z.string().optional(),
  approval_required: z.boolean().optional(),
  parameters: z.record(z.any()).optional(),
  condition: z.string().optional(),
  next_step: z.union([z.string(), z.record(z.string())]).optional()
});

const WorkflowDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  version: z.string(),
  initial_state: z.record(z.any()).optional(),
  steps: z.array(WorkflowStepSchema)
});

export type WorkflowDefinition = z.infer<typeof WorkflowDefinitionSchema>;
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;

export class WorkflowEngine {
  async loadFromYAML(filePath: string): Promise<WorkflowDefinition> {
    const content = readFileSync(filePath, 'utf-8');
    const parsed = yaml.parse(content);

    // Validate with Zod
    const workflow = WorkflowDefinitionSchema.parse(parsed);

    return workflow;
  }

  async loadAllWorkflows(directory: string): Promise<Map<string, WorkflowDefinition>> {
    const workflows = new Map<string, WorkflowDefinition>();

    // Read all .yaml files from directory
    const files = readdirSync(directory).filter(f => f.endsWith('.yaml'));

    for (const file of files) {
      const workflow = await this.loadFromYAML(path.join(directory, file));
      workflows.set(workflow.name, workflow);
    }

    return workflows;
  }

  compileWorkflow(
    definition: WorkflowDefinition,
    orchestrator: AgentOrchestrator
  ): CompiledStateGraph {
    return orchestrator.loadWorkflow(definition.name, definition);
  }
}
```

---

## Data Models

### Agent State Schema

```typescript
import { Annotation } from '@langchain/langgraph';

export const AgentState = Annotation.Root({
  // Conversation messages
  messages: Annotation<Message[]>({
    reducer: (x, y) => x.concat(y),
    default: () => []
  }),

  // Incident information
  incident: Annotation<Incident>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({})
  }),

  // Investigation data
  investigation: Annotation<Investigation>({
    reducer: (x, y) => ({
      apiCalls: [...(x?.apiCalls || []), ...(y?.apiCalls || [])],
      findings: [...(x?.findings || []), ...(y?.findings || [])],
      hypotheses: [...(x?.hypotheses || []), ...(y?.hypotheses || [])]
    }),
    default: () => ({
      apiCalls: [],
      findings: [],
      hypotheses: []
    })
  }),

  // Suggested and executed actions
  actions: Annotation<Actions>({
    reducer: (x, y) => ({
      suggested: [...(x?.suggested || []), ...(y?.suggested || [])],
      approved: [...(x?.approved || []), ...(y?.approved || [])],
      executed: [...(x?.executed || []), ...(y?.executed || [])]
    }),
    default: () => ({
      suggested: [],
      approved: [],
      executed: []
    })
  }),

  // Workflow status
  status: Annotation<WorkflowStatus>({
    reducer: (x, y) => y,
    default: () => 'investigating'
  }),

  // Metadata
  metadata: Annotation<Record<string, any>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({})
  })
});

export type AgentStateType = typeof AgentState.State;

// Supporting types
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export interface Incident {
  type?: 'service_down' | 'performance_degradation' | 'auth_failure' | 'data_error';
  description?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  affectedServices?: string[];
  startTime?: Date;
}

export interface Investigation {
  apiCalls: APICall[];
  findings: Finding[];
  hypotheses: Hypothesis[];
}

export interface APICall {
  tool: string;
  parameters: Record<string, any>;
  result: any;
  timestamp: Date;
  duration?: number;
}

export interface Finding {
  type: 'observation' | 'error' | 'anomaly';
  description: string;
  confidence: number;
  source: string;
}

export interface Hypothesis {
  description: string;
  likelihood: number;
  supportingEvidence: string[];
}

export interface Actions {
  suggested: Action[];
  approved: Action[];
  executed: ActionResult[];
}

export interface Action {
  type: 'restart' | 'scale' | 'rollback' | 'investigate';
  description: string;
  tool: string;
  parameters: Record<string, any>;
  risk: 'low' | 'medium' | 'high';
}

export interface ActionResult extends Action {
  success: boolean;
  result: any;
  executedAt: Date;
}

export type WorkflowStatus =
  | 'investigating'
  | 'awaiting_approval'
  | 'executing'
  | 'completed'
  | 'failed';
```

---

## API Specifications

### Chat API

**POST /api/chat**

Request:
```json
{
  "message": "API server at api.example.com is not responding",
  "workflow": "service-down-investigation",
  "context": {
    "user_id": "user-123",
    "session_id": "session-456"
  }
}
```

Response (streaming):
```json
{
  "type": "message",
  "content": "I'll investigate the API server issue...",
  "timestamp": "2025-10-19T10:30:00Z"
}

{
  "type": "tool_call",
  "tool": "call_rest_api",
  "parameters": { "method": "GET", "path": "/health" },
  "status": "executing"
}

{
  "type": "tool_result",
  "tool": "call_rest_api",
  "result": { "error": "ECONNREFUSED" }
}

{
  "type": "approval_required",
  "actions": [
    {
      "type": "restart",
      "description": "Restart API server",
      "risk": "medium"
    }
  ],
  "approval_id": "approval-789"
}
```

### Approval API

**POST /api/approvals/:id**

Request:
```json
{
  "approved": true,
  "selected_actions": ["action-1", "action-2"],
  "comment": "Approved for restart"
}
```

Response:
```json
{
  "success": true,
  "workflow_id": "workflow-123",
  "status": "executing"
}
```

---

## Integration Patterns

### Pattern 1: LLM → MCP Tool Calling

```
1. User sends message
2. LangGraph classifies incident
3. LLM generates tool calls
4. Agent orchestrator receives tool calls
5. MCP client executes tools
6. Results returned to LLM
7. LLM analyzes results
8. Response sent to user
```

**Code Flow**:
```typescript
// 1. User message arrives
const userMessage = { role: 'user', content: 'Check API health' };

// 2. LangGraph node calls LLM
const llmResult = await llmClient.generateWithTools(
  [userMessage],
  mcpClient.getToolsForLLM()
);

// 3. LLM returns tool calls
const toolCalls = llmResult.toolCalls; // [{ name: 'call_rest_api', args: {...} }]

// 4. Execute tool calls via MCP
for (const toolCall of toolCalls) {
  const result = await mcpClient.callTool(toolCall.name, toolCall.args);

  // 5. Add result to conversation
  messages.push({
    role: 'tool',
    content: JSON.stringify(result)
  });
}

// 6. LLM analyzes results
const analysisResult = await llmClient.generate(messages);

// 7. Return response
return analysisResult.text;
```

### Pattern 2: Multi-Step Approval Flow

```
1. Agent suggests action
2. State set to 'awaiting_approval'
3. UI displays approval card
4. User clicks "Approve" or "Reject"
5. Backend receives approval decision
6. Workflow resumes from approval node
7. If approved: execute action
8. If rejected: end workflow or suggest alternatives
```

---

## State Management

### State Persistence

**In-Memory (MVP)**:
```typescript
class InMemoryStateManager {
  private states: Map<string, AgentStateType> = new Map();

  async save(workflowId: string, state: AgentStateType) {
    this.states.set(workflowId, state);
  }

  async load(workflowId: string): Promise<AgentStateType | null> {
    return this.states.get(workflowId) || null;
  }
}
```

**Future: SQLite/PostgreSQL**:
```typescript
class DatabaseStateManager {
  async save(workflowId: string, state: AgentStateType) {
    await db.query(
      'INSERT INTO workflow_states (id, state, updated_at) VALUES (?, ?, ?)',
      [workflowId, JSON.stringify(state), new Date()]
    );
  }

  async load(workflowId: string): Promise<AgentStateType | null> {
    const row = await db.query(
      'SELECT state FROM workflow_states WHERE id = ?',
      [workflowId]
    );
    return row ? JSON.parse(row.state) : null;
  }
}
```

---

## Error Handling

### Error Hierarchy

```typescript
export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AgentError';
  }
}

export class LLMError extends AgentError {
  constructor(message: string, details?: any) {
    super(message, 'LLM_ERROR', details);
    this.name = 'LLMError';
  }
}

export class MCPError extends AgentError {
  constructor(message: string, details?: any) {
    super(message, 'MCP_ERROR', details);
    this.name = 'MCPError';
  }
}

export class WorkflowError extends AgentError {
  constructor(message: string, details?: any) {
    super(message, 'WORKFLOW_ERROR', details);
    this.name = 'WorkflowError';
  }
}
```

### Error Recovery

```typescript
async function executeWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      console.warn(`Attempt ${i + 1} failed:`, error.message);

      // Exponential backoff
      await sleep(Math.pow(2, i) * 1000);
    }
  }

  throw lastError!;
}
```

---

## Performance Considerations

### 1. Concurrent Tool Calls

```typescript
// Instead of sequential:
for (const tool of tools) {
  await callTool(tool);
}

// Use parallel:
await Promise.all(tools.map(tool => callTool(tool)));
```

### 2. Streaming Responses

```typescript
// Stream LLM responses immediately to UI
const stream = await llmClient.stream(messages, tools);

for await (const chunk of stream.textStream) {
  res.write(chunk);
}
```

### 3. Caching

```typescript
class MCPClientManager {
  private toolCache: Map<string, MCPTool[]> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes

  async getTools(): Promise<MCPTool[]> {
    const cached = this.toolCache.get('tools');
    if (cached) return cached;

    const tools = await this.client.listTools();
    this.toolCache.set('tools', tools.tools);

    // Clear cache after expiry
    setTimeout(() => this.toolCache.delete('tools'), this.cacheExpiry);

    return tools.tools;
  }
}
```

---

## Section 10: MCP Conversion Process

### Overview

The Resolution Agent integrates MCP tools from `supply-chain-api-mcp` by converting them to Vercel AI SDK format. This conversion process transforms JSON Schema-based MCP tool definitions into Zod schemas compatible with the `ai` package.

### Architecture

```
MCP Server (supply-chain-api-mcp)
  ↓
[Tool Discovery via listTools()]
  ↓
JSON Schema Tool Definitions
  ↓
[Schema Converter: JSON Schema → Zod]
  ↓
Vercel AI SDK Tools
  ↓
[streamText with tools parameter]
  ↓
LLM with tool calling capability
```

### Implementation

#### 1. MCP Client Singleton

**File**: `lib/mcp-client.ts`

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

let mcpClient: Client | null = null;

export async function getMCPClient(): Promise<Client> {
  if (mcpClient) return mcpClient;

  const transport = new StdioClientTransport({
    command: 'node',
    args: [process.env.MCP_SERVER_PATH || '../supply-chain-api-mcp/dist/index.js'],
  });

  mcpClient = new Client(
    {
      name: 'resolution-agent',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  await mcpClient.connect(transport);
  console.log('✅ Connected to MCP server');

  return mcpClient;
}

export async function getMCPTools() {
  const client = await getMCPClient();
  const { tools } = await client.listTools();
  return tools;
}
```

#### 2. Schema Converter (JSON Schema → Zod)

**File**: `lib/schema-converter.ts`

```typescript
import { z } from 'zod';

export function jsonSchemaToZod(jsonSchema: any): z.ZodObject<any> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const [key, value] of Object.entries(jsonSchema.properties || {})) {
    const prop = value as any;
    let zodType: z.ZodTypeAny;

    switch (prop.type) {
      case 'string':
        zodType = prop.enum
          ? z.enum(prop.enum as [string, ...string[]])
          : z.string();
        if (prop.minLength) zodType = (zodType as z.ZodString).min(prop.minLength);
        if (prop.maxLength) zodType = (zodType as z.ZodString).max(prop.maxLength);
        if (prop.pattern) zodType = (zodType as z.ZodString).regex(new RegExp(prop.pattern));
        break;

      case 'number':
      case 'integer':
        zodType = z.number();
        if (prop.minimum !== undefined) zodType = (zodType as z.ZodNumber).min(prop.minimum);
        if (prop.maximum !== undefined) zodType = (zodType as z.ZodNumber).max(prop.maximum);
        if (prop.type === 'integer') zodType = (zodType as z.ZodNumber).int();
        break;

      case 'boolean':
        zodType = z.boolean();
        break;

      case 'object':
        zodType = prop.properties
          ? jsonSchemaToZod(prop)
          : prop.additionalProperties
          ? z.record(z.any())
          : z.object({});
        break;

      case 'array':
        const itemType = prop.items ? convertSingleType(prop.items) : z.any();
        zodType = z.array(itemType);
        if (prop.minItems) zodType = (zodType as z.ZodArray<any>).min(prop.minItems);
        if (prop.maxItems) zodType = (zodType as z.ZodArray<any>).max(prop.maxItems);
        break;

      default:
        zodType = z.any();
    }

    // Add description
    if (prop.description) {
      zodType = zodType.describe(prop.description);
    }

    // Mark as optional if not required
    if (!jsonSchema.required?.includes(key)) {
      zodType = zodType.optional();
    }

    shape[key] = zodType;
  }

  return z.object(shape).strict();
}

function convertSingleType(schema: any): z.ZodTypeAny {
  switch (schema.type) {
    case 'string':
      return z.string();
    case 'number':
    case 'integer':
      return z.number();
    case 'boolean':
      return z.boolean();
    case 'object':
      return schema.properties ? jsonSchemaToZod(schema) : z.record(z.any());
    case 'array':
      return z.array(z.any());
    default:
      return z.any();
  }
}
```

#### 3. MCP Tool to Vercel AI SDK Converter

**File**: `lib/mcp-to-vercel.ts`

```typescript
import { tool } from 'ai';
import { getMCPClient, getMCPTools } from './mcp-client';
import { jsonSchemaToZod } from './schema-converter';

export async function convertMCPToolToVercelTool(mcpToolName: string) {
  const tools = await getMCPTools();
  const mcpTool = tools.find((t) => t.name === mcpToolName);

  if (!mcpTool) {
    throw new Error(`MCP tool "${mcpToolName}" not found`);
  }

  return tool({
    description: mcpTool.description || `Execute ${mcpToolName}`,
    parameters: jsonSchemaToZod(mcpTool.inputSchema),
    execute: async (params) => {
      console.log(`[MCP Tool] ${mcpToolName}`, params);

      const mcpClient = await getMCPClient();
      const result = await mcpClient.callTool({
        name: mcpToolName,
        arguments: params,
      });

      // Parse text content if it's JSON
      if (result.content?.[0]?.type === 'text') {
        try {
          return JSON.parse(result.content[0].text);
        } catch {
          return { text: result.content[0].text };
        }
      }

      return result;
    },
  });
}

export async function getAllVercelTools() {
  const mcpTools = await getMCPTools();

  const vercelTools: Record<string, any> = {};

  for (const mcpTool of mcpTools) {
    const vercelTool = await convertMCPToolToVercelTool(mcpTool.name);
    vercelTools[mcpTool.name] = vercelTool;
  }

  return vercelTools;
}
```

#### 4. Usage in API Route

**File**: `app/api/chat/route.ts`

```typescript
import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { getAllVercelTools } from '@/lib/mcp-to-vercel';

export async function POST(req: Request) {
  const { messages, provider = 'anthropic', modelId } = await req.json();

  // Get all MCP tools converted to Vercel AI SDK format
  const tools = await getAllVercelTools();

  // Select model based on provider
  const model =
    provider === 'openai'
      ? openai(modelId || 'gpt-4-turbo')
      : anthropic(modelId || 'claude-3-5-sonnet-20241022');

  // System prompt for general-purpose agent
  const systemPrompt = `You are a helpful AI assistant with access to supply-chain APIs and other tools.

You can:
- Query multiple APIs to gather information
- Correlate data across different services
- Search for patterns in API usage
- Help users explore API structures
- Search GitHub repositories for code examples

When correlating data:
- Use multiple tool calls to gather information from different sources
- Analyze the data to find discrepancies or patterns
- Provide clear explanations of your findings

Be conversational and helpful. Ask clarifying questions when needed.`;

  const result = await streamText({
    model,
    system: systemPrompt,
    messages,
    tools,
    maxSteps: 10, // Allow multi-step tool usage
    onStepFinish: (step) => {
      console.log('Step finished:', {
        toolCalls: step.toolCalls,
        toolResults: step.toolResults,
      });
    },
  });

  return result.toDataStreamResponse();
}
```

### Key Conversion Examples

#### Example 1: call_rest_api

**MCP JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "service": { "type": "string", "description": "Service identifier" },
    "method": {
      "type": "string",
      "enum": ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]
    },
    "path": { "type": "string", "description": "API path" },
    "queryParams": { "type": "object", "additionalProperties": true },
    "body": { "type": "object" }
  },
  "required": ["service", "method", "path"]
}
```

**Converted Zod Schema:**
```typescript
const callRestApiSchema = z.object({
  service: z.string().describe('Service identifier (e.g., "orders", "catalog")'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']),
  path: z.string().describe('API path (e.g., "/api/v1/members/{id}")'),
  queryParams: z.record(z.any()).optional(),
  body: z.object({}).optional(),
}).strict();
```

#### Example 2: search_learned_patterns

**MCP JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "service": { "type": "string" },
    "query": { "type": "string" },
    "tags": { "type": "array", "items": { "type": "string" } },
    "apiType": { "type": "string", "enum": ["rest", "graphql"] },
    "limit": { "type": "number", "minimum": 1, "maximum": 100 }
  }
}
```

**Converted Zod Schema:**
```typescript
const searchLearnedPatternsSchema = z.object({
  service: z.string().optional(),
  query: z.string().optional(),
  tags: z.array(z.string()).optional(),
  apiType: z.enum(['rest', 'graphql']).optional(),
  limit: z.number().int().min(1).max(100).optional(),
}).strict();
```

### Benefits of This Approach

1. **Type Safety**: Zod provides runtime validation that matches TypeScript types
2. **Automatic Conversion**: MCP tools automatically work with Vercel AI SDK
3. **No Manual Wrapping**: Don't need to manually write tool definitions
4. **Dynamic Updates**: New MCP tools are automatically discovered and converted
5. **Error Messages**: Zod provides clear validation error messages for LLMs

### Limitations & Workarounds

**Limitation 1**: Complex nested objects may need manual refinement
**Workaround**: Add custom converters for specific MCP tools if needed

**Limitation 2**: Some JSON Schema features don't map to Zod directly
**Workaround**: Use `z.any()` for unsupported features, refine later

**Limitation 3**: MCP tool descriptions may not be detailed enough for LLMs
**Workaround**: Enhance descriptions in the converter with examples

---

## Section 11: Simplified MVP Architecture

### Overview

The MVP uses a **simplified architecture** based on Anthropic's customer-support-agent quickstart, **without LangGraph or Express**, relying entirely on Next.js 15 + Vercel AI SDK.

### Simplified Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│              Browser (localhost:3000)                        │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Custom Chat Interface (shadcn/ui)                    │  │
│  │  - Streaming messages                                 │  │
│  │  - Tool call visualization                            │  │
│  │  - Model selector (OpenAI, Claude, Azure)             │  │
│  │  - Settings panel (LLM provider config)               │  │
│  └─────────────────────┬─────────────────────────────────┘  │
└─────────────────────────┼────────────────────────────────────┘
                          │ HTTP POST
┌─────────────────────────▼────────────────────────────────────┐
│         Next.js 15 App (API Routes)                          │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  app/api/chat/route.ts                                │  │
│  │  ┌─────────────────────────────────────────────────┐ │  │
│  │  │  streamText() from Vercel AI SDK                │ │  │
│  │  │  - Direct LLM calls (no LangGraph)              │ │  │
│  │  │  - Native tool calling                          │ │  │
│  │  │  - Multi-step execution (maxSteps: 10)         │ │  │
│  │  └─────────────────┬────────────────┬──────────────┘ │  │
│  └───────────────────│────────────────│───────────────────┘ │
│                      │                │                     │
│  ┌──────────────────▼──────┐  ┌──────▼───────────────────┐ │
│  │  Vercel AI SDK          │  │  MCP Client              │ │
│  │  @ai-sdk/anthropic      │  │  (stdio transport)       │ │
│  │  @ai-sdk/openai         │  │  - Tool discovery        │ │
│  │  @ai-sdk/azure          │  │  - Tool invocation       │ │
│  └─────────────────────────┘  └──────┬───────────────────┘ │
└─────────────────────────────────────│──────────────────────┘
                                      │ stdio
┌──────────────────────────────────────▼──────────────────────┐
│           supply-chain-api-mcp Server                        │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  8 MCP Tools (auto-discovered, auto-converted)       │  │
│  │  • call_rest_api          • analyze_rest_response    │  │
│  │  • call_graphql           • save_api_pattern         │  │
│  │  • introspect_graphql     • search_learned_patterns  │  │
│  │  • explore_rest_patterns  • get_service_stats        │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### Key Simplifications

| Aspect | Original Design | Simplified MVP |
|--------|----------------|----------------|
| **Agent Framework** | LangGraph workflows | Direct `streamText` calls |
| **Backend** | Express API server | Next.js API routes |
| **UI Components** | assistant-ui library | Custom shadcn/ui components |
| **State Management** | LangGraph state graphs | Stateless (conversation history only) |
| **Workflow Definition** | YAML files + LangGraph | None (free-flow conversation) |
| **Tool Invocation** | Custom LangGraph nodes | Vercel AI SDK native tool calling |
| **Streaming** | Custom stream handling | Built-in `toDataStreamResponse()` |
| **Multi-step** | Explicit graph edges | Automatic via `maxSteps` parameter |

### Project Structure

```
resolution-agent/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts              # Main API endpoint
│   ├── page.tsx                      # Home page with chat interface
│   ├── layout.tsx                    # Root layout
│   └── globals.css                   # Global styles
├── components/
│   ├── ChatArea.tsx                  # Main chat UI component
│   ├── ModelSelector.tsx             # LLM provider selector
│   ├── SettingsPanel.tsx             # Configuration UI
│   └── ui/                           # shadcn/ui components
│       ├── button.tsx
│       ├── input.tsx
│       ├── card.tsx
│       └── ...
├── lib/
│   ├── mcp-client.ts                 # MCP client singleton
│   ├── mcp-to-vercel.ts              # Tool converter
│   ├── schema-converter.ts           # JSON Schema → Zod
│   └── utils.ts                      # Utility functions
├── config.ts                         # App configuration
├── .env.example                      # Environment variables template
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.mjs
```

### Environment Variables

```bash
# LLM Provider API Keys
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_ENDPOINT=...

# MCP Server
MCP_SERVER_PATH=../supply-chain-api-mcp/dist/index.js

# Default Configuration
DEFAULT_LLM_PROVIDER=anthropic  # anthropic | openai | azure
DEFAULT_MODEL=claude-3-5-sonnet-20241022

# Optional: GitHub PAT for private repo search
GITHUB_PAT=ghp_...
```

### General-Purpose Use Cases

The simplified MVP supports:

1. **API Exploration**
   ```
   User: "What services are available in the supply-chain APIs?"
   Agent: Uses introspect_graphql and explore_rest_patterns to discover services
   ```

2. **Data Correlation**
   ```
   User: "Check if there's a discrepancy in member accumulator data"
   Agent: Queries multiple APIs, compares results, identifies mismatches
   ```

3. **Pattern Discovery**
   ```
   User: "Show me examples of how to use the orders API"
   Agent: Uses search_learned_patterns to find successful usage patterns
   ```

4. **API Onboarding**
   ```
   User: "I want to add a new payment service to MCP"
   Agent: Guides through MCP server configuration, service registration
   ```

5. **GitHub Code Search**
   ```
   User: "How do I authenticate with the catalog service?"
   Agent: Searches private GitHub repos for auth code examples
   ```

### How Multi-Step Conversations Work

Unlike LangGraph's explicit state management, Vercel AI SDK handles multi-step through `maxSteps`:

```typescript
const result = await streamText({
  model,
  messages,
  tools,
  maxSteps: 10, // Agent can use up to 10 tool calls in sequence
});
```

**Example flow:**
1. User asks: "What's wrong with the orders service?"
2. Agent calls `call_rest_api` to check health
3. Agent analyzes response, calls `search_learned_patterns` for similar issues
4. Agent correlates data, provides answer

All within a single `streamText` call, no LangGraph needed!

### Limitations vs. Future LangGraph Integration

**What MVP CAN do:**
- ✅ Multi-step tool usage (via `maxSteps`)
- ✅ Streaming responses
- ✅ Tool call visualization
- ✅ Model switching
- ✅ Free-flow conversation

**What MVP CANNOT do (requires LangGraph in Phase 2):**
- ❌ Human approval mid-workflow (Level 2 autonomy)
- ❌ Workflow pause/resume
- ❌ Persistent state across conversations
- ❌ Conditional branching based on intermediate results
- ❌ Visual workflow debugging (LangGraph Studio)

---

## Skills Integration for MCP Development

### Using mcp-builder Skill

When implementing the MCP conversion process and client integration, developers should use the **mcp-builder skill** for guidance:

```bash
/skill mcp-builder
```

The mcp-builder skill provides comprehensive guidance for creating high-quality MCP client integrations that follow agent-centric design principles.

### Key Guidance from mcp-builder

#### 1. Agent-Centric Design Principles

**Build for Workflows, Not Just API Endpoints:**
- Don't simply wrap existing API endpoints
- Consolidate related operations (e.g., tool that checks availability AND creates event)
- Focus on tools that enable complete tasks, not just individual API calls
- Consider what workflows agents actually need to accomplish

**Optimize for Limited Context:**
- Agents have constrained context windows - make every token count
- Return high-signal information, not exhaustive data dumps
- Provide "concise" vs "detailed" response format options
- Default to human-readable identifiers over technical codes (names over IDs)

**Design Actionable Error Messages:**
- Error messages should guide agents toward correct usage patterns
- Suggest specific next steps: "Try using filter='active_only' to reduce results"
- Make errors educational, not just diagnostic
- Help agents learn proper tool usage through clear feedback

#### 2. Schema Conversion Best Practices

The mcp-builder skill provides patterns for converting MCP tool schemas (JSON Schema) to Vercel AI SDK format (Zod):

**Example from skill**:
```typescript
// MCP tool schema (JSON Schema)
{
  "type": "object",
  "properties": {
    "service": {"type": "string", "description": "Service identifier"},
    "method": {"type": "string", "enum": ["GET", "POST", "PUT", "DELETE"]},
    "queryParams": {"type": "object", "additionalProperties": true}
  },
  "required": ["service", "method"]
}

// Convert to Zod schema for Vercel AI SDK
import { z } from 'zod';
import { tool } from 'ai';

const callRestApiSchema = z.object({
  service: z.string().describe('Service identifier (e.g., "orders", "catalog")'),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE']).describe('HTTP method'),
  queryParams: z.record(z.any()).optional().describe('Query string parameters')
}).strict();

export const callRestApiTool = tool({
  description: 'Makes a REST API call to any registered service with automatic authentication',
  parameters: callRestApiSchema,
  execute: async ({ service, method, queryParams }) => {
    // Implementation using MCP client
    const mcpClient = await getMCPClient();
    const result = await mcpClient.callTool({
      name: 'call_rest_api',
      arguments: { service, method, queryParams }
    });
    return result;
  }
});
```

#### 3. Response Format Guidelines

**JSON vs Markdown:**
- Use JSON for structured data that agents need to parse
- Use Markdown for human-readable summaries and reports
- Provide both formats when beneficial:
  ```typescript
  return {
    summary: formatAsMarkdown(data),  // For display
    structured: data                    // For processing
  };
  ```

**Character Limits:**
- Implement truncation strategies (e.g., 25,000 tokens max)
- Provide summary + details pattern
- Allow agents to request more detailed information if needed

#### 4. Tool Annotations

The mcp-builder skill recommends using these annotations for tools:

```typescript
export const exampleTool = tool({
  description: 'Clear description of what this tool does',
  parameters: schema,
  execute: async (params) => { /* ... */ },

  // Annotations for agent optimization
  annotations: {
    readOnlyHint: true,          // For read-only operations
    destructiveHint: false,       // For non-destructive operations
    idempotentHint: true,        // If repeated calls have same effect
    openWorldHint: true          // If interacting with external systems
  }
});
```

#### 5. Error Handling Patterns

**Educational Error Messages:**
```typescript
try {
  const result = await mcpClient.callTool({ name, arguments });
  return result;
} catch (error) {
  if (error.code === 'TOOL_NOT_FOUND') {
    throw new Error(
      `Tool "${name}" not found. Available tools: ${availableTools.join(', ')}. ` +
      `Try using one of these tools instead.`
    );
  }

  if (error.code === 'INVALID_PARAMS') {
    throw new Error(
      `Invalid parameters for "${name}". ${error.message}. ` +
      `Example usage: ${exampleUsage[name]}`
    );
  }

  throw error;
}
```

### 4-Phase Development Workflow

The mcp-builder skill guides developers through a structured workflow:

**Phase 1: Deep Research and Planning**
- Understand agent-centric design principles
- Study MCP protocol documentation (skill fetches latest via WebFetch)
- Study framework documentation (TypeScript SDK)
- Exhaustively study API documentation
- Create comprehensive implementation plan

**Phase 2: Implementation**
- Set up project structure
- Implement core infrastructure first (shared utilities)
- Implement tools systematically with:
  - Clear input schemas (Zod with proper constraints)
  - Comprehensive documentation
  - Consistent response formats
  - Proper error handling

**Phase 3: Review and Refine**
- Code quality review (DRY, composability, consistency)
- Test and build
- Use quality checklist from skill

**Phase 4: Create Evaluations**
- Create 10 evaluation questions
- Test whether LLMs can effectively use the tools
- Verify tool effectiveness with realistic scenarios

### Integration in Resolution Agent

**During MCP Client Development (Phase 1, Days 1-2):**

1. **Before coding**: Invoke `/skill mcp-builder` and ask:
   ```
   "Guide me through implementing MCP client integration for supply-chain-api-mcp
   using stdio transport with TypeScript. The server provides 8 tools for REST/GraphQL
   API interactions and pattern learning."
   ```

2. **During schema conversion**: Ask the skill:
   ```
   "Show me the best practices for converting MCP tool schemas (JSON Schema) to
   Zod schemas for Vercel AI SDK, with examples for complex nested objects and enums."
   ```

3. **During testing**: Ask the skill:
   ```
   "How should I create effective evaluations for testing the MCP tool conversion?
   Provide examples of realistic test scenarios."
   ```

### Benefits

1. **Always Up-to-Date**: Skill fetches latest MCP protocol specs via WebFetch
2. **Best Practices Built-In**: Follows agent-centric design principles
3. **Quality Assurance**: Includes checklists and evaluation frameworks
4. **Faster Development**: Reduces trial-and-error with proven patterns
5. **Consistent Implementation**: All developers follow same guidance

---

## Conclusion

This architecture provides a **scalable, maintainable, and extensible** foundation for the Resolution Agent. Key strengths include:

- **Clear separation of concerns** between agent logic, LLM, and tools
- **Type safety** with TypeScript and Zod validation
- **Testability** through dependency injection
- **Observability** with structured logging
- **Performance** through streaming and parallel execution

---

**Next Steps**: See [WORKFLOWS.md](./WORKFLOWS.md) for IT/DevOps workflow definitions and [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) for setup instructions.
