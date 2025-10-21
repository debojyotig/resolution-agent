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

This document outlines the **detailed implementation roadmap** for building the Resolution Agent MVP. The implementation follows a **hybrid approach** with Phase 1 (MVP) delivering a **simplified, general-purpose agent** using Vercel AI SDK only, and later phases adding LangGraph for complex stateful workflows.

### Hybrid Strategy

**Phase 1 (Week 1)**: Simplified MVP with Vercel AI SDK only
- **Template**: Use [customer-support-agent](https://github.com/anthropics/claude-quickstarts/tree/main/customer-support-agent) as starter
- **Goal**: General-purpose agent for free-flow conversation, API exploration, data correlation
- **No LangGraph**: Direct tool calling via Vercel AI SDK's `maxSteps` parameter

**Phase 2 (Future)**: Enhanced workflows with LangGraph
- Add LangGraph for complex stateful workflows requiring human approval
- Implement Level 2 autonomy patterns
- Multi-step workflows with state persistence

### Implementation Principles

1. **Start Simple**: Begin with direct tool calling, add complexity only when needed
2. **Research-Driven**: Use Anthropic's production patterns as proven blueprints
3. **Incremental Delivery**: Each phase delivers working software
4. **Test-First**: Write tests alongside implementation
5. **Document as You Go**: Update docs when adding features

### Prerequisites

- Node.js 20+ installed
- TypeScript 5+ knowledge
- Familiarity with React and Next.js 15
- Access to OpenAI or Claude API keys
- supply-chain-api-mcp built and ready
- GitHub PAT (optional, for private repo search)

---

## Project Setup

### Step 1: Clone customer-support-agent Template

```bash
# Clone Anthropic's customer-support-agent as template
git clone https://github.com/anthropics/claude-quickstarts.git temp-quickstarts
cp -r temp-quickstarts/customer-support-agent resolution-agent
rm -rf temp-quickstarts

cd resolution-agent

# Reinitialize Git
rm -rf .git
git init
git add .
git commit -m "Initial commit: Resolution Agent from customer-support-agent template"
```

### Step 2: Install Core Dependencies

**Note**: customer-support-agent template already includes most dependencies. Install additional ones:

```bash
# Already included in template:
# - next@15, react@19, react-dom@19
# - ai, @ai-sdk/anthropic, @ai-sdk/openai
# - zod, dotenv, tailwindcss

# Additional dependencies for Resolution Agent:
# MCP client
npm install @modelcontextprotocol/sdk

# Utilities
npm install winston

# Development dependencies (if not in template)
npm install -D typescript @types/node @types/react
npm install -D tsx concurrently
npm install -D vitest @testing-library/react @testing-library/jest-dom

# Phase 2 dependencies (NOT needed for MVP):
# npm install @langchain/langgraph @langchain/core
# npm install @assistant-ui/react
```

### Step 3: Simplified Project Structure (MVP Phase 1)

**Based on customer-support-agent template** with MCP integration:

```
resolution-agent/
├── app/                    # Next.js 15 app directory
│   ├── api/                # API routes (no Express needed!)
│   │   └── chat/
│   │       └── route.ts    # Vercel AI SDK streamText endpoint
│   ├── page.tsx            # Main chat interface
│   ├── layout.tsx          # Root layout
│   └── globals.css         # Global styles
│
├── components/             # React components (shadcn/ui)
│   ├── ChatInterface.tsx   # Main chat UI
│   ├── ToolCallCard.tsx    # Display tool calls
│   ├── MessageList.tsx     # Message rendering
│   └── ui/                 # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       └── ...
│
├── lib/                    # Core logic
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
│   ├── unit/               # Unit tests
│   │   ├── mcp-client.test.ts
│   │   ├── schema-converter.test.ts
│   │   └── mcp-to-vercel.test.ts
│   └── integration/        # Integration tests
│       └── chat-flow.test.ts
│
├── .env.example            # Example environment variables
├── .env.local              # Local environment variables
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── vitest.config.ts
└── README.md

# Phase 2 additions (NOT in MVP):
# ├── src/agent/          # LangGraph workflows
# ├── workflows/          # YAML workflow definitions
```

**Key Differences from Original Plan**:
- ✅ No Express server (Next.js API routes only)
- ✅ No assistant-ui (custom shadcn/ui components)
- ✅ No LangGraph (Vercel AI SDK `maxSteps` for multi-step)
- ✅ Flat structure matching customer-support-agent
- ✅ MCP integration via three conversion layers

### Step 4: Configuration Files

**package.json scripts** (adapted from customer-support-agent):
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest",
    "test:watch": "vitest --watch",
    "test:integration": "vitest run tests/integration",
    "lint": "eslint app components lib --ext .ts,.tsx",
    "format": "prettier --write \"**/*.{ts,tsx,json,md}\"",
    "type-check": "tsc --noEmit"
  }
}
```

**tsconfig.json** (Next.js 15 config):
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**.env.example**:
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

### Step 5: Simplified Start

**No separate start script needed!** Just run:
```bash
# Development mode
npm run dev

# Production build
npm run build && npm start
```

**Note**: MCP server is spawned automatically by the Next.js API route via stdio transport.

---

## Phase 1: Simplified MVP (Vercel AI SDK Only)

**Duration**: 5-7 days (1 week)
**Goal**: General-purpose agent with free-flow conversation, API exploration, and data correlation

**What We Build**:
- ✅ Free-flow conversation with Claude/GPT-4
- ✅ MCP tool integration (8 supply-chain-api tools)
- ✅ Multi-API querying and data correlation
- ✅ Dynamic API onboarding via MCP
- ✅ Configurable LLM provider (OpenAI, Claude, Azure)
- ✅ Real-time streaming responses
- ✅ Tool call visualization

**What We DON'T Build** (deferred to Phase 2):
- ❌ LangGraph workflows
- ❌ Level 2 autonomy with approval gates
- ❌ YAML workflow definitions
- ❌ Stateful workflow orchestration

---

### Task 1.1: Project Scaffolding (Day 1 - Morning)

**Subtasks**:
1. **Clone customer-support-agent template** (as per Step 1 above)
2. **Install additional dependencies** (MCP SDK, winston)
3. **Configure environment variables** (.env.local)
4. **Update README.md** with Resolution Agent description
5. **Test that Next.js starts** (`npm run dev`)

**Acceptance Criteria**:
- customer-support-agent template cloned successfully
- `npm install` succeeds without errors
- Next.js dev server starts on port 3000
- No console errors

**Estimated Time**: 2 hours

---

### Task 1.2: MCP Client Singleton (Day 1 - Afternoon)

**Objective**: Create MCP client singleton that connects via stdio transport.

**File**: `lib/mcp-client.ts` (see [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for full code)

**Implementation Summary**:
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
    { name: 'resolution-agent', version: '1.0.0' },
    { capabilities: { tools: {} } }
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

**Tests** (`tests/unit/mcp-client.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { getMCPClient, getMCPTools } from '@/lib/mcp-client';

describe('MCP Client', () => {
  it('should connect to MCP server', async () => {
    const client = await getMCPClient();
    expect(client).toBeDefined();
  });

  it('should list all MCP tools', async () => {
    const tools = await getMCPTools();
    expect(tools.length).toBeGreaterThan(0);

    const toolNames = tools.map(t => t.name);
    expect(toolNames).toContain('call_rest_api');
    expect(toolNames).toContain('call_graphql');
  });
});
```

**Acceptance Criteria**:
- MCP client connects successfully to supply-chain-api-mcp
- Singleton pattern ensures one connection
- Tools can be listed dynamically
- Unit tests pass

**Estimated Time**: 3 hours

---

### Task 1.3: JSON Schema → Zod Converter (Day 2 - Morning)

**Objective**: Convert MCP tool schemas (JSON Schema) to Zod schemas for Vercel AI SDK.

**File**: `lib/schema-converter.ts` (see [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for full code)

**Implementation Summary**:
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
        break;
      case 'number':
      case 'integer':
        zodType = z.number();
        if (prop.type === 'integer') zodType = zodType.int();
        break;
      case 'boolean':
        zodType = z.boolean();
        break;
      case 'object':
        zodType = prop.properties
          ? jsonSchemaToZod(prop)
          : z.record(z.any());
        break;
      case 'array':
        zodType = z.array(convertSingleType(prop.items || {}));
        break;
      default:
        zodType = z.any();
    }

    if (prop.description) zodType = zodType.describe(prop.description);
    if (!jsonSchema.required?.includes(key)) zodType = zodType.optional();

    shape[key] = zodType;
  }

  return z.object(shape).strict();
}
```

**Tests** (`tests/unit/schema-converter.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { jsonSchemaToZod } from '@/lib/schema-converter';

describe('JSON Schema to Zod Converter', () => {
  it('should convert simple string property', () => {
    const jsonSchema = {
      type: 'object',
      properties: {
        name: { type: 'string' }
      },
      required: ['name']
    };

    const zodSchema = jsonSchemaToZod(jsonSchema);
    const result = zodSchema.safeParse({ name: 'test' });
    expect(result.success).toBe(true);
  });

  it('should convert enum property', () => {
    const jsonSchema = {
      type: 'object',
      properties: {
        method: { type: 'string', enum: ['GET', 'POST'] }
      },
      required: ['method']
    };

    const zodSchema = jsonSchemaToZod(jsonSchema);
    const result = zodSchema.safeParse({ method: 'GET' });
    expect(result.success).toBe(true);
  });

  it('should handle optional properties', () => {
    const jsonSchema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        age: { type: 'number' }
      },
      required: ['name']
    };

    const zodSchema = jsonSchemaToZod(jsonSchema);
    const result = zodSchema.safeParse({ name: 'test' });
    expect(result.success).toBe(true);
  });
});
```

**Acceptance Criteria**:
- Converts string, number, boolean, object, array types
- Handles enums correctly
- Marks optional vs required properties
- Unit tests pass

**Estimated Time**: 3 hours

---

### Task 1.4: MCP → Vercel Tool Converter (Day 2 - Afternoon)

**Objective**: Bridge MCP tools to Vercel AI SDK format with automatic execution.

**File**: `lib/mcp-to-vercel.ts` (see [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for full code)

**Implementation Summary**:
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

**Tests** (`tests/unit/mcp-to-vercel.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { getAllVercelTools, convertMCPToolToVercelTool } from '@/lib/mcp-to-vercel';

describe('MCP to Vercel Tool Converter', () => {
  it('should convert all MCP tools to Vercel format', async () => {
    const tools = await getAllVercelTools();
    expect(Object.keys(tools).length).toBeGreaterThan(0);
  });

  it('should convert call_rest_api tool', async () => {
    const tool = await convertMCPToolToVercelTool('call_rest_api');
    expect(tool).toBeDefined();
    expect(tool.description).toBeDefined();
    expect(tool.parameters).toBeDefined();
  });
});
```

**Acceptance Criteria**:
- All MCP tools converted to Vercel AI SDK format
- Tool execution works correctly
- JSON parsing handles text responses
- Unit tests pass

**Estimated Time**: 3 hours

---

### Task 1.5: Chat API Route with System Prompt (Day 3 - Morning)

**Objective**: Create Next.js API route with Vercel AI SDK streamText and general-purpose system prompt.

**File**: `app/api/chat/route.ts` (see [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for full code)

**Implementation Summary**:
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

**File**: `lib/prompts.ts` (system prompts):
```typescript
export const GENERAL_PURPOSE_SYSTEM_PROMPT = `You are a helpful AI assistant with access to supply-chain APIs and other tools.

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
```

**Acceptance Criteria**:
- API route handles POST requests
- Streaming responses work correctly
- Multi-step tool usage with `maxSteps: 10`
- Tool calls logged via `onStepFinish`
- Provider selection (OpenAI/Claude) works

**Estimated Time**: 4 hours

---

### Task 1.6: Chat UI with shadcn/ui (Day 3 - Afternoon & Day 4 - Morning)

**Objective**: Adapt customer-support-agent UI for general-purpose conversations.

**File**: `app/page.tsx`:
```typescript
'use client';

import { ChatInterface } from '@/components/ChatInterface';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl font-bold mb-2 text-center">
          Resolution Agent
        </h1>
        <p className="text-gray-600 text-center mb-6">
          General-purpose AI agent for API exploration and data correlation
        </p>
        <ChatInterface />
      </div>
    </main>
  );
}
```

**File**: `components/ChatInterface.tsx` (based on customer-support-agent pattern):
```typescript
'use client';

import { useChat } from 'ai/react';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { ToolCallCard } from './ToolCallCard';

export function ChatInterface() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/chat',
    body: {
      provider: process.env.NEXT_PUBLIC_LLM_PROVIDER || 'anthropic',
      modelId: process.env.NEXT_PUBLIC_MODEL_ID,
    },
  });

  return (
    <div className="flex flex-col h-[700px] border rounded-lg shadow-lg bg-white">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <MessageList messages={messages} />
      </div>

      <div className="border-t p-4">
        <ChatInput
          input={input}
          handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
```

**File**: `components/ToolCallCard.tsx`:
```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export function ToolCallCard({ toolCall }: { toolCall: any }) {
  return (
    <Card className="bg-blue-50 border-blue-200">
      <CardHeader>
        <CardTitle className="text-sm font-mono text-blue-700">
          🔧 {toolCall.toolName}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <pre className="text-xs overflow-x-auto">
          {JSON.stringify(toolCall.args, null, 2)}
        </pre>
        {toolCall.result && (
          <div className="mt-2 text-xs text-gray-600">
            <strong>Result:</strong>
            <pre>{JSON.stringify(toolCall.result, null, 2)}</pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

**Acceptance Criteria**:
- Chat interface adapted from customer-support-agent
- Uses shadcn/ui components (NOT assistant-ui)
- Real-time streaming with Vercel AI SDK `useChat`
- Tool calls displayed with ToolCallCard
- Responsive design

**Estimated Time**: 6 hours

---

### Task 1.7: Settings & Configuration UI (Day 4 - Afternoon)

**Objective**: Add configurable LLM provider and settings.

**File**: `config/settings.ts`:
```typescript
export interface AppSettings {
  llmProvider: 'openai' | 'anthropic';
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

**File**: `components/SettingsPanel.tsx` (optional UI):
```typescript
'use client';

import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function SettingsPanel() {
  const [provider, setProvider] = useState('anthropic');

  return (
    <div className="p-4 border rounded-lg bg-gray-50">
      <h3 className="font-semibold mb-2">Settings</h3>
      <Select value={provider} onValueChange={setProvider}>
        <SelectTrigger>
          <SelectValue placeholder="Select provider" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="anthropic">Claude (Anthropic)</SelectItem>
          <SelectItem value="openai">GPT-4 (OpenAI)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
```

**Acceptance Criteria**:
- Provider can be configured via environment variables
- Settings accessible from UI (optional)
- Model selection works correctly

**Estimated Time**: 3 hours

---

### Task 1.11: Custom LLM Endpoint Configuration (Day 4 - Evening)

**Objective**: Add support for OAuth2-protected Azure OpenAI-compatible custom endpoints for enterprise deployments.

**Background**: Many enterprises expose LLMs via custom gateways protected by OAuth2 authentication. This task implements support for these endpoints following the Azure OpenAI API format.

**File**: `lib/llm-client.ts` (OAuth2 client wrapper):
```typescript
import { createAzure } from '@ai-sdk/azure';

export interface OAuth2Config {
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scope?: string;
}

export interface CustomLLMEndpoint {
  baseURL: string;
  apiVersion: string;
  modelDeploymentName: string;
  oauth2: OAuth2Config;
}

export async function getOAuth2Token(config: OAuth2Config): Promise<string> {
  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope: config.scope || '',
  });

  const response = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`OAuth2 token fetch failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

export async function createCustomLLMClient(config: CustomLLMEndpoint) {
  const accessToken = await getOAuth2Token(config.oauth2);

  return createAzure({
    baseURL: config.baseURL,
    apiKey: accessToken,
    apiVersion: config.apiVersion,
  })(config.modelDeploymentName);
}
```

**File**: `config/settings.ts` (update to include custom endpoint):
```typescript
export interface CustomEndpointConfig {
  baseURL: string;
  apiVersion: string;
  modelDeploymentName: string;
  oauth2TokenUrl: string;
  oauth2ClientId: string;
  oauth2ClientSecret: string;
  oauth2Scope?: string;
}

export interface AppSettings {
  llmProvider: 'openai' | 'anthropic' | 'custom';
  // ... existing fields
  customEndpoint?: CustomEndpointConfig;
}

export function getSettings(): AppSettings {
  const settings: AppSettings = {
    llmProvider: (process.env.LLM_PROVIDER as any) || 'anthropic',
    // ... existing settings
  };

  if (settings.llmProvider === 'custom') {
    settings.customEndpoint = {
      baseURL: process.env.CUSTOM_LLM_BASE_URL || '',
      apiVersion: process.env.CUSTOM_LLM_API_VERSION || '2024-02-01',
      modelDeploymentName: process.env.CUSTOM_LLM_MODEL_DEPLOYMENT || '',
      oauth2TokenUrl: process.env.OAUTH2_TOKEN_URL || '',
      oauth2ClientId: process.env.OAUTH2_CLIENT_ID || '',
      oauth2ClientSecret: process.env.OAUTH2_CLIENT_SECRET || '',
      oauth2Scope: process.env.OAUTH2_SCOPE,
    };
  }

  return settings;
}
```

**File**: `app/api/chat/route.ts` (update to support custom provider):
```typescript
import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { getAllVercelTools } from '@/lib/mcp-to-vercel';
import { createCustomLLMClient } from '@/lib/llm-client';
import { getSettings } from '@/config/settings';

export async function POST(req: Request) {
  const { messages, provider = 'anthropic', modelId } = await req.json();
  const tools = await getAllVercelTools();
  const settings = getSettings();

  let model;

  if (provider === 'custom') {
    if (!settings.customEndpoint) {
      throw new Error('Custom endpoint configuration required');
    }
    model = await createCustomLLMClient(settings.customEndpoint);
  } else if (provider === 'openai') {
    model = openai(modelId || settings.openaiModel);
  } else {
    model = anthropic(modelId || settings.anthropicModel);
  }

  const result = await streamText({
    model,
    system: systemPrompt,
    messages,
    tools,
    maxSteps: settings.maxSteps,
  });

  return result.toDataStreamResponse();
}
```

**Tests** (`tests/unit/llm-client.test.ts`):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { getOAuth2Token, createCustomLLMClient } from '@/lib/llm-client';

describe('LLM Client - OAuth2', () => {
  it('should fetch OAuth2 token', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'mock-token-123' }),
    });

    const token = await getOAuth2Token({
      tokenUrl: 'https://auth.example.com/token',
      clientId: 'test-client',
      clientSecret: 'test-secret',
      scope: 'api.read',
    });

    expect(token).toBe('mock-token-123');
  });

  it('should throw error on failed token fetch', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      statusText: 'Unauthorized',
    });

    await expect(
      getOAuth2Token({
        tokenUrl: 'https://auth.example.com/token',
        clientId: 'bad-client',
        clientSecret: 'bad-secret',
      })
    ).rejects.toThrow('OAuth2 token fetch failed');
  });
});
```

**Environment Variables** (`.env.example` update):
```bash
# Custom OAuth2-Protected LLM Endpoint (optional)
LLM_PROVIDER=custom
CUSTOM_LLM_BASE_URL=https://your-org.openai.azure.com
CUSTOM_LLM_API_VERSION=2024-02-01
CUSTOM_LLM_MODEL_DEPLOYMENT=gpt-4-deployment

# OAuth2 Configuration
OAUTH2_TOKEN_URL=https://your-org.auth.com/oauth2/token
OAUTH2_CLIENT_ID=your-client-id
OAUTH2_CLIENT_SECRET=your-client-secret
OAUTH2_SCOPE=https://cognitiveservices.azure.com/.default
```

**UI Integration** (`components/SettingsPanel.tsx` update):
- Add "Custom Endpoint" section showing:
  - Base URL
  - API Version
  - Model Deployment Name
  - OAuth2 Token URL
  - OAuth2 configured status (✅/❌)

**Acceptance Criteria**:
- OAuth2 token fetching works correctly
- Custom endpoint clients created successfully
- Chat API supports 'custom' provider
- Settings panel displays custom endpoint config
- Unit tests pass
- Documentation updated with enterprise setup guide

**Estimated Time**: 4 hours

---

### Task 1.12: Intelligent Tool Selection with Embeddings (Day 4 - Evening)

**Objective**: Implement semantic tool selection to reduce token usage from ~10K to ~4K per request by sending only relevant tools to Claude.

**Background**: Currently all 8 MCP tools (~10,000 tokens) are sent on every request, causing rate limit issues. The solution is to use embeddings (already available in supply-chain-api-mcp) to semantically select only the 2-3 most relevant tools for each query.

**Benefits**:
- **63% token reduction**: ~10K tokens → ~4K tokens per request
- **Restore multi-step reasoning**: Increase maxSteps from 1 back to 5-8
- **Better chat experience**: Agent can complete complex queries
- **Zero API costs**: Uses local @xenova/transformers (already in MCP)

**File**: `lib/embedding-generator.ts` (copy from MCP):
```typescript
/**
 * EmbeddingGenerator - Generate text embeddings using @xenova/transformers
 * Copied from supply-chain-api-mcp with minimal modifications
 * Uses Xenova/all-MiniLM-L6-v2 model (384-dimensional embeddings)
 * Runs locally, no API calls, privacy-first
 */

import { pipeline, type FeatureExtractionPipeline, env } from '@xenova/transformers';
import path from 'path';

// Configure cache directory
const CACHE_DIR = path.resolve(process.cwd(), 'cache', 'models');
env.cacheDir = CACHE_DIR;

export interface EmbeddingConfig {
  model: string;
  pooling?: 'mean' | 'cls';
  normalize?: boolean;
}

const DEFAULT_CONFIG: EmbeddingConfig = {
  model: 'Xenova/all-MiniLM-L6-v2',
  pooling: 'mean',
  normalize: true,
};

export class EmbeddingGenerator {
  private pipeline: FeatureExtractionPipeline | null = null;
  private config: EmbeddingConfig;
  private initializationPromise: Promise<void> | null = null;

  constructor(config: Partial<EmbeddingConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  private async initialize(): Promise<void> {
    if (this.pipeline) return;
    if (this.initializationPromise) return this.initializationPromise;

    this.initializationPromise = (async () => {
      try {
        this.pipeline = await pipeline('feature-extraction', this.config.model, {});
        console.log(`✅ Embedding model loaded: ${this.config.model}`);
      } catch (error) {
        this.initializationPromise = null;
        throw new Error(`Failed to initialize embedding model: ${error}`);
      }
    })();

    return this.initializationPromise;
  }

  async generate(text: string): Promise<Float32Array> {
    await this.initialize();
    if (!this.pipeline) throw new Error('Embedding pipeline not initialized');

    try {
      const output = await this.pipeline(text, {
        pooling: this.config.pooling,
        normalize: this.config.normalize,
      });
      return output.data as Float32Array;
    } catch (error) {
      throw new Error(`Failed to generate embedding: ${error}`);
    }
  }

  static cosineSimilarity(a: Float32Array, b: Float32Array): number {
    if (a.length !== b.length) {
      throw new Error('Embeddings must have the same dimensions');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (normA * normB);
  }

  getDimension(): number {
    return 384; // all-MiniLM-L6-v2 produces 384-dimensional embeddings
  }
}
```

**File**: `lib/tool-selector.ts` (new file):
```typescript
/**
 * Intelligent Tool Selection using Embeddings
 *
 * Problem: Sending all 8 tools = ~10K tokens per request → rate limits
 * Solution: Embed tools + query, select top 2-3 relevant tools via cosine similarity
 *
 * Token savings: 10K → 4K per request (60% reduction)
 */

import { EmbeddingGenerator } from './embedding-generator';
import { getMCPTools } from './mcp-client';

interface ToolEmbedding {
  name: string;
  description: string;
  embedding: Float32Array;
}

export class ToolSelector {
  private embeddingGenerator: EmbeddingGenerator;
  private toolEmbeddings: ToolEmbedding[] = [];
  private initialized: boolean = false;

  constructor() {
    this.embeddingGenerator = new EmbeddingGenerator();
  }

  /**
   * Pre-embed all tool descriptions on server startup
   * Call this once during app initialization
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    console.log('[Tool Selector] Pre-embedding tool descriptions...');
    const mcpTools = await getMCPTools();

    for (const tool of mcpTools) {
      const description = `${tool.name}: ${tool.description || ''}`;
      const embedding = await this.embeddingGenerator.generate(description);

      this.toolEmbeddings.push({
        name: tool.name,
        description: tool.description || '',
        embedding,
      });
    }

    this.initialized = true;
    console.log(`✅ Pre-embedded ${this.toolEmbeddings.length} tools`);
  }

  /**
   * Select top N most relevant tools for a query
   * @param query - User query
   * @param topN - Number of tools to select (default: 3)
   * @returns Array of tool names to include
   */
  async selectRelevantTools(query: string, topN: number = 3): Promise<string[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Generate embedding for user query
    const queryEmbedding = await this.embeddingGenerator.generate(query);

    // Calculate cosine similarity with each tool
    const similarities = this.toolEmbeddings.map((tool) => ({
      name: tool.name,
      similarity: EmbeddingGenerator.cosineSimilarity(queryEmbedding, tool.embedding),
    }));

    // Sort by similarity (descending) and take top N
    similarities.sort((a, b) => b.similarity - a.similarity);
    const selected = similarities.slice(0, topN);

    console.log(`[Tool Selector] Query: "${query}"`);
    console.log('[Tool Selector] Selected tools:', selected.map(s => `${s.name} (${s.similarity.toFixed(3)})`));

    return selected.map(s => s.name);
  }
}

// Singleton instance
let toolSelectorInstance: ToolSelector | null = null;

export async function getToolSelector(): Promise<ToolSelector> {
  if (!toolSelectorInstance) {
    toolSelectorInstance = new ToolSelector();
    await toolSelectorInstance.initialize();
  }
  return toolSelectorInstance;
}
```

**File**: `lib/mcp-to-vercel.ts` (update with filtering):
```typescript
// Add new function to get only selected tools
export async function getSelectedVercelTools(toolNames: string[]) {
  const allTools = await getAllVercelTools();
  const selectedTools: Record<string, any> = {};

  for (const toolName of toolNames) {
    if (allTools[toolName]) {
      selectedTools[toolName] = allTools[toolName];
    }
  }

  console.log(`[MCP Tool Converter] Selected ${Object.keys(selectedTools).length}/${Object.keys(allTools).length} tools`);
  return selectedTools;
}
```

**File**: `app/api/chat/route.ts` (integration):
```typescript
import { getAllVercelTools, getSelectedVercelTools } from '@/lib/mcp-to-vercel';
import { getToolSelector } from '@/lib/tool-selector';

export async function POST(req: Request) {
  const { messages, provider = 'anthropic', modelId } = await req.json();

  // Get user's latest message
  const userMessage = messages[messages.length - 1]?.content || '';

  // Select only relevant tools using embeddings (60% token savings!)
  const toolSelector = await getToolSelector();
  const relevantToolNames = await toolSelector.selectRelevantTools(userMessage, 3);
  const tools = await getSelectedVercelTools(relevantToolNames);

  console.log('[Chat API] Using tools:', Object.keys(tools));
  console.log('[Chat API] Token savings: ~6K tokens (60% reduction)');

  // ... rest of implementation
  const result = await withRateLimit(provider, async () => {
    return streamText({
      model,
      system: SYSTEM_PROMPT,
      messages,
      tools, // Only 3 tools instead of 8!
      maxSteps: parseInt(process.env.AGENT_MAX_STEPS || '5', 10), // Restored from 1!
      maxTokens: 1000,
      temperature: 0.7,
      maxRetries: 0,
      // ... rest
    });
  });

  return result.toDataStreamResponse();
}
```

**Dependencies** (`package.json` update):
```bash
npm install @xenova/transformers
```

**Environment Variables** (`.env.local` update):
```bash
# Agent Configuration
AGENT_MAX_STEPS=5  # Restored from 1 thanks to token savings
```

**Acceptance Criteria**:
- Embedding generator copied from MCP and working
- Tool selector pre-embeds all 8 tools on startup
- Query embedding + cosine similarity selects top 3 tools
- Chat API uses only selected tools (not all 8)
- Token usage reduced from ~10K to ~4K per request
- maxSteps increased from 1 to 5 without rate limits
- Multi-step reasoning restored
- Unit tests for tool selection

**Expected Results**:
- Before: 8 tools × ~1.25K = ~10K tokens → maxSteps=1 forced
- After: 3 tools × ~1.25K = ~4K tokens → maxSteps=5 possible
- Token savings: 60% (10K → 4K)
- Chat experience: Dramatically improved

**Estimated Time**: 3 hours

---

### Task 1.13: Intelligent Tool Response Filtering with Embeddings (Day 5 - Afternoon)

**Objective**: Implement semantic filtering of tool responses to reduce token usage by an additional 50-80% on tool results.

**Background**:
- Task 1.12 reduced tool definition tokens by 40% (10K → 6.5K)
- However, tool responses can still be massive (8,000+ tokens for large JSON arrays)
- Use semantic filtering to send only relevant parts of responses to Claude
- Combined with Task 1.12, achieves ~55% total token savings

**Benefits**:
- **50-80% reduction** on tool response tokens
- **Combined savings**: 10K tools + 8K response = 18K → 6.5K tools + 1.5K response = 8K (55% total)
- **Stay under rate limits** with multi-step reasoning
- **Faster responses** (less to process)
- **Toggleable filters** for safety and control

**Implementation**:

**File 1: lib/response-filter.ts (NEW - ~350 lines)**
```typescript
import { EmbeddingGenerator } from './embedding-generator';

export interface FilterConfig {
  // Toggle each filter type independently
  enableFieldFiltering: boolean;        // Filter low-relevance JSON fields
  enableArrayFiltering: boolean;        // Filter array elements by relevance
  enableMetadataStripping: boolean;     // Remove low-value metadata
  enableNestedFiltering: boolean;       // Filter nested objects
  enableDuplicateRemoval: boolean;      // Remove duplicate array items
  enablePaginationAwareFiltering: boolean; // Preserve pagination metadata
  enableErrorPreservation: boolean;     // Always preserve error info

  // Thresholds
  fieldSimilarityThreshold: number;     // 0.3 = keep fields >30% similar
  arraySimilarityThreshold: number;     // 0.4 = keep items >40% similar
  minArrayItems: number;                // Always keep at least N items
  maxArrayItems: number;                // Keep at most N items
}

export class ResponseFilter {
  private embeddingGenerator: EmbeddingGenerator;
  private config: FilterConfig;

  constructor(config: Partial<FilterConfig> = {}) {
    this.embeddingGenerator = new EmbeddingGenerator();
    this.config = {
      enableFieldFiltering: config.enableFieldFiltering ?? true,
      enableArrayFiltering: config.enableArrayFiltering ?? true,
      enableMetadataStripping: config.enableMetadataStripping ?? true,
      enableNestedFiltering: config.enableNestedFiltering ?? false,
      enableDuplicateRemoval: config.enableDuplicateRemoval ?? true,
      enablePaginationAwareFiltering: config.enablePaginationAwareFiltering ?? true,
      enableErrorPreservation: config.enableErrorPreservation ?? true,
      fieldSimilarityThreshold: config.fieldSimilarityThreshold ?? 0.3,
      arraySimilarityThreshold: config.arraySimilarityThreshold ?? 0.4,
      minArrayItems: config.minArrayItems ?? 2,
      maxArrayItems: config.maxArrayItems ?? 10,
    };
  }

  async filterResponse(
    toolName: string,
    response: any,
    query: string
  ): Promise<{ filtered: any; stats: FilterStats }> {
    const stats: FilterStats = {
      originalSize: JSON.stringify(response).length,
      filteredSize: 0,
      fieldsRemoved: 0,
      arrayItemsRemoved: 0,
      savingsPercent: 0,
    };

    // Safety: Always preserve errors
    if (this.config.enableErrorPreservation && this.isErrorResponse(response)) {
      return { filtered: response, stats };
    }

    let filtered = response;

    // Filter based on enabled toggles
    if (this.config.enableFieldFiltering) {
      filtered = await this.filterFields(filtered, query, stats);
    }

    if (this.config.enableArrayFiltering) {
      filtered = await this.filterArrays(filtered, query, stats);
    }

    if (this.config.enableMetadataStripping) {
      filtered = this.stripLowValueMetadata(filtered, stats);
    }

    // Calculate savings
    stats.filteredSize = JSON.stringify(filtered).length;
    stats.savingsPercent = Math.round(
      ((stats.originalSize - stats.filteredSize) / stats.originalSize) * 100
    );

    return { filtered, stats };
  }

  private async filterFields(
    obj: any,
    query: string,
    stats: FilterStats
  ): Promise<any> {
    if (typeof obj !== 'object' || obj === null) return obj;

    // Whitelist: Always keep critical fields
    const criticalFields = ['id', 'name', 'error', 'message', 'status',
                           'total', 'count', 'page', 'limit', 'next', 'prev'];

    const queryEmbedding = await this.embeddingGenerator.generate(query);
    const filtered: any = {};

    for (const [key, value] of Object.entries(obj)) {
      // Always keep critical fields
      if (criticalFields.includes(key.toLowerCase())) {
        filtered[key] = value;
        continue;
      }

      // Calculate similarity of field name + preview of value
      const fieldText = `${key}: ${JSON.stringify(value).substring(0, 100)}`;
      const fieldEmbedding = await this.embeddingGenerator.generate(fieldText);
      const similarity = EmbeddingGenerator.cosineSimilarity(
        queryEmbedding,
        fieldEmbedding
      );

      if (similarity >= this.config.fieldSimilarityThreshold) {
        filtered[key] = value;
      } else {
        stats.fieldsRemoved++;
      }
    }

    return filtered;
  }

  private async filterArrays(
    obj: any,
    query: string,
    stats: FilterStats
  ): Promise<any> {
    if (Array.isArray(obj)) {
      return await this.filterArray(obj, query, stats);
    }

    if (typeof obj === 'object' && obj !== null) {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = await this.filterArrays(value, query, stats);
      }
      return result;
    }

    return obj;
  }

  private async filterArray(
    arr: any[],
    query: string,
    stats: FilterStats
  ): Promise<any[]> {
    // Keep small arrays as-is
    if (arr.length <= this.config.minArrayItems) {
      return arr;
    }

    const queryEmbedding = await this.embeddingGenerator.generate(query);
    const similarities: Array<{ item: any; similarity: number; index: number }> = [];

    for (let i = 0; i < arr.length; i++) {
      const itemText = JSON.stringify(arr[i]).substring(0, 200);
      const itemEmbedding = await this.embeddingGenerator.generate(itemText);
      const similarity = EmbeddingGenerator.cosineSimilarity(
        queryEmbedding,
        itemEmbedding
      );
      similarities.push({ item: arr[i], similarity, index: i });
    }

    // Sort by similarity and take top N
    similarities.sort((a, b) => b.similarity - a.similarity);
    const topItems = similarities
      .slice(0, this.config.maxArrayItems)
      .filter(x => x.similarity >= this.config.arraySimilarityThreshold);

    stats.arrayItemsRemoved += arr.length - topItems.length;

    return topItems.map(x => x.item);
  }

  private stripLowValueMetadata(obj: any, stats: FilterStats): any {
    if (typeof obj !== 'object' || obj === null) return obj;

    const lowValueKeys = ['_links', '_metadata', 'debug', 'trace',
                         'timestamp', 'requestId', 'correlationId'];

    if (Array.isArray(obj)) {
      return obj.map(item => this.stripLowValueMetadata(item, stats));
    }

    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (lowValueKeys.some(lvk => key.toLowerCase().includes(lvk))) {
        // Preserve pagination metadata
        if (this.config.enablePaginationAwareFiltering &&
            ['page', 'limit', 'total', 'next', 'prev'].some(p => key.includes(p))) {
          result[key] = value;
        } else {
          stats.fieldsRemoved++;
        }
      } else {
        result[key] = this.stripLowValueMetadata(value, stats);
      }
    }
    return result;
  }

  private isErrorResponse(response: any): boolean {
    if (typeof response !== 'object' || response === null) return false;
    return 'error' in response || 'message' in response || 'statusCode' in response;
  }
}

interface FilterStats {
  originalSize: number;
  filteredSize: number;
  fieldsRemoved: number;
  arrayItemsRemoved: number;
  savingsPercent: number;
}
```

**File 2: app/api/chat/route.ts (MODIFY)**

Add response filtering in onStepFinish:

```typescript
import { getResponseFilter } from '@/lib/response-filter';

// In POST handler:
const responseFilter = await getResponseFilter();

const result = streamText({
  // ... existing config
  onStepFinish: async (event) => {
    console.log('[Chat API] Step finished:', event);

    // Filter tool results if enabled
    if (process.env.ENABLE_RESPONSE_FILTERING === 'true' && event.toolResults) {
      const userMessage = messages[messages.length - 1]?.content || '';

      for (const toolResult of event.toolResults) {
        const { filtered, stats } = await responseFilter.filterResponse(
          toolResult.toolName,
          toolResult.result,
          userMessage
        );

        console.log(`[Response Filter] ${toolResult.toolName}: ${stats.savingsPercent}% saved`);
        console.log(`  - Original: ${stats.originalSize} chars`);
        console.log(`  - Filtered: ${stats.filteredSize} chars`);
        console.log(`  - Fields removed: ${stats.fieldsRemoved}`);
        console.log(`  - Array items removed: ${stats.arrayItemsRemoved}`);

        // Replace result with filtered version
        toolResult.result = filtered;
      }
    }
  },
});
```

**File 3: .env.example (UPDATE)**

Add response filtering configuration:

```bash
# ======================
# Response Filtering Configuration (Optional - Task 1.13)
# ======================
# Intelligent semantic filtering of tool responses to reduce token usage
# Achieves 50-80% reduction on large JSON responses

# Master toggle for response filtering
ENABLE_RESPONSE_FILTERING=false

# Individual filter toggles (only active if ENABLE_RESPONSE_FILTERING=true)
FILTER_ENABLE_FIELD_FILTERING=true          # Filter low-relevance JSON fields
FILTER_ENABLE_ARRAY_FILTERING=true          # Filter array elements by relevance
FILTER_ENABLE_METADATA_STRIPPING=true       # Remove low-value metadata
FILTER_ENABLE_NESTED_FILTERING=false        # Filter nested objects (more aggressive)
FILTER_ENABLE_DUPLICATE_REMOVAL=true        # Remove duplicate array items
FILTER_ENABLE_PAGINATION_AWARE=true         # Preserve pagination metadata
FILTER_ENABLE_ERROR_PRESERVATION=true       # Always preserve error info

# Similarity thresholds (0.0 - 1.0, higher = more strict)
FILTER_FIELD_SIMILARITY_THRESHOLD=0.3       # Keep fields >30% similar to query
FILTER_ARRAY_SIMILARITY_THRESHOLD=0.4       # Keep array items >40% similar

# Array filtering limits
FILTER_MIN_ARRAY_ITEMS=2                    # Always keep at least N items
FILTER_MAX_ARRAY_ITEMS=10                   # Keep at most N items
```

**Safeguards Built-In**:
1. **Whitelisted Critical Fields**: `id`, `name`, `error`, `message`, `status`, `total`, `count`, pagination
2. **Error Preservation**: Always return full response if error detected
3. **Minimum Array Items**: Always keep at least 2 items, even if low similarity
4. **Toggleable Filters**: Each filter type can be disabled independently
5. **Logging**: Log savings stats for monitoring
6. **Fallback**: If filtering fails, return original response

**Testing Strategy**:
1. Test with large tool responses (8,000+ tokens)
2. Verify critical fields preserved (errors, pagination, IDs)
3. Measure actual token savings (target: 50-80%)
4. Ensure multi-step reasoning still works
5. Test with all filters disabled (should pass through unmodified)

**Expected Results**:
- Before: 10K tools + 8K response = 18K tokens
- After Task 1.12: 6.5K tools + 8K response = 14.5K tokens (19% total savings)
- After Task 1.13: 6.5K tools + 1.5K response = 8K tokens (55% total savings)
- Rate limit capacity: 50K/min → ~6 requests/min → ~2 requests/min with 3-step reasoning

**Estimated Time**: 2-3 hours

---

### Task 1.15: Adapted Debug Sidebars for Token Optimization Visibility (Day 5 - Evening)

**Objective**: Adapt the existing LeftSidebar and RightSidebar components to visualize token optimization decisions in real-time, providing debugging insights and demo-ready UI for Tasks 1.12-1.14.

**Background**:
- Sidebars exist from customer-support-agent template but are disabled (`NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=false`)
- Original purpose: Show RAG sources and assistant thinking for customer support
- Can be repurposed to show tool selection reasoning and API call history
- Provides professional debugging UI for token optimization strategies

**Benefits**:
- **Visual Debugging**: See tool selection decisions, filter stats, and history truncation in real-time
- **Demo-Ready**: Impressive visualization for showcasing 55% token savings
- **Educational**: Understand how semantic embeddings work in practice
- **Transparency**: Track which tools were selected and why
- **API Timeline**: Chronological view of API calls during investigation

**Implementation**:

**Component 1: Adapt LeftSidebar → "Optimization Panel"**

**File: components/LeftSidebar.tsx (MODIFIED - ~200 lines)**

Purpose: Show tool selection, response filtering, and history management decisions

```typescript
interface OptimizationEvent {
  id: string;
  timestamp: string;
  type: 'tool_selection' | 'response_filter' | 'history_truncation';
  content: string;
  stats?: {
    toolsSelected?: number;
    toolsTotal?: number;
    tokensSaved?: number;
    savingsPercent?: number;
    topTools?: Array<{ name: string; similarity: number }>;
  };
}

const LeftSidebar: React.FC = () => {
  const [optimizationEvents, setOptimizationEvents] = useState<OptimizationEvent[]>([]);

  useEffect(() => {
    const handleOptimizationEvent = (event: CustomEvent<OptimizationEvent>) => {
      setOptimizationEvents((prev) =>
        [event.detail, ...prev].slice(0, 15) // Keep last 15 events
      );
    };

    window.addEventListener('optimizationEvent', handleOptimizationEvent as EventListener);
    return () => window.removeEventListener('optimizationEvent', handleOptimizationEvent as EventListener);
  }, []);

  return (
    <aside className="w-[380px] pl-4 overflow-hidden pb-4">
      <Card className="h-full overflow-hidden">
        <CardHeader>
          <CardTitle className="text-sm font-medium leading-none">
            Token Optimization
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-y-auto h-[calc(100%-45px)]">
          {optimizationEvents.map((event) => (
            <Card key={event.id} className="mb-4 animate-fade-in-up">
              <CardContent className="py-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">
                    {event.type === 'tool_selection' && '🔧 Tool Selection'}
                    {event.type === 'response_filter' && '🔍 Response Filter'}
                    {event.type === 'history_truncation' && '📚 History Mgmt'}
                  </span>
                  {event.stats?.savingsPercent && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                      {event.stats.savingsPercent}% saved
                    </span>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  {event.content}
                </div>
                {event.stats?.topTools && (
                  <div className="mt-2 space-y-1">
                    {event.stats.topTools.map((tool) => (
                      <div key={tool.name} className="text-xs flex items-center justify-between">
                        <span>{tool.name}</span>
                        <span className="text-muted-foreground">
                          {(tool.similarity * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>
    </aside>
  );
};
```

**Component 2: Adapt RightSidebar → "API Call History"**

**File: components/RightSidebar.tsx (MODIFIED - ~220 lines)**

Purpose: Show chronological timeline of API calls with before/after filtering stats

```typescript
interface APICallEvent {
  id: string;
  timestamp: string;
  toolName: string;
  endpoint: string;
  originalSize: number;
  filteredSize: number;
  savingsPercent: number;
  query: string;
}

const RightSidebar: React.FC = () => {
  const [apiCalls, setApiCalls] = useState<APICallEvent[]>([]);

  useEffect(() => {
    const handleAPICall = (event: CustomEvent<APICallEvent>) => {
      setApiCalls((prev) =>
        [event.detail, ...prev].slice(0, 15) // Keep last 15 calls
      );
    };

    window.addEventListener('apiCallEvent', handleAPICall as EventListener);
    return () => window.removeEventListener('apiCallEvent', handleAPICall as EventListener);
  }, []);

  return (
    <aside className="w-[380px] pr-4 overflow-hidden pb-4">
      <Card className="h-full overflow-hidden">
        <CardHeader>
          <CardTitle className="text-sm font-medium leading-none">
            API Call History
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-y-auto h-[calc(100%-45px)]">
          {apiCalls.map((call) => (
            <Card key={call.id} className="mb-4 animate-fade-in-up">
              <CardContent className="py-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium">{call.toolName}</span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                    {call.savingsPercent}% filtered
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mb-2">
                  {call.endpoint}
                </div>
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Original:</span>
                    <span>{(call.originalSize / 1024).toFixed(1)}KB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Filtered:</span>
                    <span>{(call.filteredSize / 1024).toFixed(1)}KB</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>
    </aside>
  );
};
```

**Component 3: Event Emission from Optimizers**

**File 1: lib/tool-selector.ts (MODIFIED - add ~15 lines)**

```typescript
// After tool selection in selectRelevantTools():
if (typeof window !== 'undefined') {
  window.dispatchEvent(new CustomEvent('optimizationEvent', {
    detail: {
      id: `tool_selection_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'tool_selection',
      content: `Selected ${selectedToolNames.length}/${allToolNames.length} tools for: "${query.slice(0, 50)}..."`,
      stats: {
        toolsSelected: selectedToolNames.length,
        toolsTotal: allToolNames.length,
        tokensSaved: (allToolNames.length - selectedToolNames.length) * 1250,
        savingsPercent: Math.round(((allToolNames.length - selectedToolNames.length) / allToolNames.length) * 100),
        topTools: selectedToolNames.slice(0, 3).map(name => ({
          name,
          similarity: toolScores.find(s => s.toolName === name)?.similarity || 0
        }))
      }
    }
  }));
}
```

**File 2: lib/response-filter.ts (MODIFIED - add ~20 lines)**

```typescript
// After filtering in filterResponse():
if (typeof window !== 'undefined') {
  window.dispatchEvent(new CustomEvent('optimizationEvent', {
    detail: {
      id: `filter_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'response_filter',
      content: `Filtered ${toolName} response: ${stats.fieldsRemoved} fields, ${stats.arrayItemsRemoved} array items removed`,
      stats: {
        tokensSaved: Math.round((stats.originalSize - stats.filteredSize) / 4),
        savingsPercent: stats.savingsPercent
      }
    }
  }));

  // Also emit API call event for RightSidebar
  window.dispatchEvent(new CustomEvent('apiCallEvent', {
    detail: {
      id: `api_${Date.now()}`,
      timestamp: new Date().toISOString(),
      toolName,
      endpoint: toolName, // Could be enhanced with actual endpoint
      originalSize: stats.originalSize,
      filteredSize: stats.filteredSize,
      savingsPercent: stats.savingsPercent,
      query: query.slice(0, 100)
    }
  }));
}
```

**File 3: lib/history-manager.ts (MODIFIED - add ~15 lines)**

```typescript
// After truncation in truncateHistory():
if (typeof window !== 'undefined' && stats.savingsPercent > 0) {
  window.dispatchEvent(new CustomEvent('optimizationEvent', {
    detail: {
      id: `history_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'history_truncation',
      content: `Truncated history: ${stats.originalMessages} → ${stats.keptMessages} messages, ${stats.toolResultsPruned} tool results pruned`,
      stats: {
        tokensSaved: stats.estimatedOriginalTokens - stats.estimatedKeptTokens,
        savingsPercent: stats.savingsPercent
      }
    }
  }));
}
```

**Component 4: Enable Sidebars in App**

**File: app/page.tsx (MODIFIED - change 2 lines)**

```typescript
// Change from:
const includeLeftSidebar = process.env.NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR === 'true';
const includeRightSidebar = process.env.NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR === 'true';

// To: (or set in .env.local)
const includeLeftSidebar = true;  // Enable adapted left sidebar
const includeRightSidebar = true; // Enable adapted right sidebar
```

**Component 5: npm Scripts**

**File: package.json (MODIFIED - add 1 script)**

```json
{
  "scripts": {
    "dev:full": "NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true next dev"
  }
}
```

**Testing Strategy**:
1. Start with `npm run dev:full` to enable both sidebars
2. Send a query and verify left sidebar shows tool selection
3. Verify right sidebar shows API call history
4. Check that events appear in real-time
5. Test with long conversations to see history truncation events
6. Verify visual consistency with shadcn/ui theme

**Expected Results**:
- **Left Sidebar**: Shows 15 most recent optimization events (tool selection, filtering, history truncation)
- **Right Sidebar**: Shows 15 most recent API calls with before/after stats
- **Real-time Updates**: Events appear as optimizations happen
- **Professional UI**: Matches existing shadcn/ui design
- **No Performance Impact**: Events are fire-and-forget, non-blocking

**Configuration**:

Add to `.env.example` and `.env.local`:
```bash
# Sidebar Configuration (Optional)
NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true   # Show optimization events
NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true  # Show API call history
```

**Benefits for Resolution Agent**:
1. **Debugging**: Visual confirmation that optimizations are working
2. **Education**: See how semantic selection works in practice
3. **Demos**: Impressive visualization for showcasing to stakeholders
4. **Monitoring**: Track token savings in real-time
5. **Transparency**: Understand why certain tools were selected

**Trade-offs**:
- **Screen Real Estate**: Sidebars take 760px horizontal space (380px each)
- **Complexity**: Additional event emission logic in optimizers
- **Browser-Only**: Events only work in browser (not during SSR)

**When to Enable**:
- ✅ Debugging token optimization issues
- ✅ Demos and presentations
- ✅ Development and testing
- ❌ Production (unless needed for monitoring)
- ❌ Mobile devices (too narrow)

**Estimated Time**: 2-3 hours

---

### Task 1.16: Programmatic Exploration Guard (Day 5 - Evening)

**Objective**: Prevent blind API calls when pattern exploration fails by enforcing conditional logic programmatically instead of relying on model to follow instructions.

**Problem**:
Agent continued calling `call_rest_api` even when `explore_rest_patterns` returned `success: false` (no working endpoints found). System prompt instructions were ignored by the model.

**Root Cause**:
LLMs don't reliably follow conditional logic across multi-step reasoning, especially when:
- Instructions are in prose format (even with explicit CRITICAL warnings)
- Conditions depend on parsing tool results from previous steps
- Model is under token pressure and may skip careful analysis

**Solution**:
Programmatic enforcement in `onStepFinish` callback to:
1. Detect failed exploration attempts (REST patterns or GraphQL introspection)
2. Inject strong warning messages into failed results
3. Block/replace blind API call results if they occur after failed exploration

**Implementation**:

**Component 1: State Tracking (app/api/chat/route.ts lines 189-192)**
```typescript
// Track failed exploration attempts to prevent blind API calls (Task 1.16)
let explorationFailed = false;
let failedService = '';
let failedResource = '';
```

**Component 2: Failed Exploration Detection (lines 222-266)**
```typescript
// Programmatic enforcement: Detect failed exploration
if (step.toolResults && step.toolResults.length > 0) {
  for (const toolResult of step.toolResults) {
    // Check for failed REST pattern exploration
    if (toolResult.toolName === 'explore_rest_patterns') {
      const result = toolResult.result;
      if (result && (result.success === false || result.totalSuccessful === 0)) {
        explorationFailed = true;
        failedService = result.service || 'unknown';
        failedResource = result.resource || 'unknown';

        console.warn(`[Exploration Guard] ⚠️  REST pattern exploration FAILED for ${failedService}/${failedResource}`);

        // Inject strong warning message into result
        toolResult.result = {
          ...result,
          __CRITICAL_WARNING__: "⚠️ NO REST ENDPOINTS DISCOVERED - API CALL WILL FAIL",
          __INSTRUCTION__: "DO NOT call call_rest_api for this service/resource. Inform user that endpoint was not found.",
          __REASON__: `Tested ${result.totalAttempted || 12} common patterns, found 0 working endpoints`,
          __NEXT_STEP__: "Tell user: 'The REST endpoint for this resource could not be discovered. The API may not support this resource or requires authentication.'",
        };
      }
    }

    // Check for failed GraphQL introspection
    if (toolResult.toolName === 'introspect_graphql_schema') {
      const result = toolResult.result;
      if (result && (result.success === false || result.errors)) {
        explorationFailed = true;
        failedService = result.service || 'unknown';

        // Inject strong warning message into result
        toolResult.result = {
          ...result,
          __CRITICAL_WARNING__: "⚠️ GRAPHQL SCHEMA INTROSPECTION FAILED - API CALL WILL FAIL",
          __INSTRUCTION__: "DO NOT call call_graphql for this service. Inform user that schema introspection failed.",
          __REASON__: result.errors ? `Errors: ${JSON.stringify(result.errors)}` : "Schema unavailable",
          __NEXT_STEP__: "Tell user: 'GraphQL schema introspection failed. The service may have introspection disabled or requires authentication.'",
        };
      }
    }
  }
}
```

**Component 3: Blind API Call Blocking (lines 268-283)**
```typescript
// Detect blind API calls after failed exploration
if ((toolResult.toolName === 'call_rest_api' || toolResult.toolName === 'call_graphql') && explorationFailed) {
  console.error(`[Exploration Guard] 🚨 BLOCKED: ${toolResult.toolName} called after failed exploration!`);
  console.error(`[Exploration Guard] Service: ${failedService}, Resource: ${failedResource}`);

  // Replace result with error message
  toolResult.result = {
    __ENFORCEMENT_ERROR__: true,
    error: `API call blocked by exploration guard`,
    message: `Cannot call ${toolResult.toolName} because pattern exploration failed for ${failedService}/${failedResource}. No working endpoint was discovered.`,
    service: failedService,
    resource: failedResource,
    suggestion: "Inform user that the endpoint could not be found. Do not attempt further API calls for this resource.",
  };
}
```

**How It Works**:

1. **Stateful Tracking**: Variables outside `streamText` maintain state across steps within a single request
2. **Detection First**: When exploration fails, immediately inject warning fields into result
3. **Replacement Second**: If blind API call happens anyway, replace the result with an error
4. **Model Still Sees Results**: Model receives the modified results and can respond appropriately

**Benefits**:

✅ **Reliable**: Code enforcement beats prompt instructions
✅ **Visible**: Warning fields show in tool results, making issue clear
✅ **Logged**: Console warnings help debugging
✅ **Backward Compatible**: Only activates when exploration fails
✅ **Graceful**: Model can still explain the failure to user

**Limitations**:

- **Cannot Prevent Call**: `onStepFinish` runs AFTER tool execution, so we can't stop the call preemptively
- **Cost Still Incurred**: Blind API call still happens (consumes tokens/API quota) before we replace result
- **Single Request Scope**: State only tracked within one user request (doesn't persist across messages)

**Future Enhancement** (if needed):
If preventing the call entirely is critical, would need to:
- Use `onToolCall` callback (not available in current AI SDK version)
- Or implement custom tool routing layer
- Or add server-side state management across messages

**Expected Behavior**:

**Before (Broken)**:
```
User: "Get members from orders API"
→ explore_rest_patterns(orders, members) → success: false, totalSuccessful: 0
→ call_rest_api(orders, /api/members) → 404 Not Found (waste of API call)
→ Agent: "API returned 404 error"
```

**After (Fixed)**:
```
User: "Get members from orders API"
→ explore_rest_patterns(orders, members) → success: false, __CRITICAL_WARNING__: "NO ENDPOINTS DISCOVERED"
→ call_rest_api(orders, /api/members) → __ENFORCEMENT_ERROR__: "API call blocked by exploration guard"
→ Agent: "The members endpoint could not be discovered for the orders service. The API may not support this resource."
```

**Files Modified**:
- `app/api/chat/route.ts` - Added exploration guard logic (100 lines added)

**Testing Strategy**:
1. Query an endpoint that doesn't exist (e.g., "get members from spacex")
2. Verify `explore_rest_patterns` returns success: false
3. Confirm console shows `[Exploration Guard] ⚠️  REST pattern exploration FAILED`
4. Check that blind `call_rest_api` is detected and blocked
5. Verify agent explains failure to user instead of showing 404 error

**Estimated Time**: 1 hour

---

### Task 1.8: Integration Testing & General-Purpose Use Cases (Day 5)

**Objective**: Test end-to-end chat flow and validate general-purpose use cases.

**Implementation**:

**tests/integration/chat-flow.test.ts**:
```typescript
import { describe, it, expect } from 'vitest';
import { POST } from '@/app/api/chat/route';

describe('Chat API Integration', () => {
  it('should handle simple question', async () => {
    const req = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'What tools do you have access to?' }],
        provider: 'anthropic',
      }),
    });

    const response = await POST(req);
    expect(response.status).toBe(200);
  });

  it('should invoke MCP tools for API exploration', async () => {
    const req = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'Call the get_service_stats tool to see API usage patterns' },
        ],
        provider: 'anthropic',
      }),
    });

    const response = await POST(req);
    expect(response.status).toBe(200);
  });
});
```

**Manual Testing Checklist** (general-purpose use cases):
- [ ] **API Exploration**: "Show me all available services in the supply-chain API"
- [ ] **Data Correlation**: "Compare member accumulator data across services X and Y"
- [ ] **Pattern Discovery**: "Search for learned patterns related to authentication"
- [ ] **Multi-step Tool Usage**: "Investigate service A, then call service B to correlate data"
- [ ] **Free-flow Conversation**: "What can you help me with?"
- [ ] **Tool Call Visualization**: Tool calls display correctly in UI

**Acceptance Criteria**:
- Integration tests pass
- All general-purpose use cases validated
- Multi-step tool usage works (maxSteps: 10)

**Estimated Time**: 6 hours

---

### Task 1.9: Documentation & Polish (Days 6-7)

**Subtasks**:
1. **Write comprehensive README.md**
   - Setup instructions (clone template, install deps, configure .env)
   - Architecture overview (MCP conversion process)
   - General-purpose use cases
   - Deployment instructions

2. **Update environment variables documentation**
   - Document all .env variables
   - Add examples for different providers

3. **Polish UI styling**
   - Improve tool call card styling
   - Add loading states
   - Add error handling

4. **Add logging and error handling**
   - Winston logger for MCP client
   - Error boundaries in UI
   - Graceful MCP connection failures

5. **Code comments and inline documentation**

**Acceptance Criteria**:
- README.md has complete setup instructions
- All environment variables documented
- UI polished and user-friendly
- Error handling in place
- No console errors

**Estimated Time**: 10 hours

---

## Phase 2: LangGraph Integration (Future Enhancement)

**Duration**: 1-2 weeks
**Goal**: Add LangGraph for stateful workflows requiring Level 2 autonomy (human approval)

**When to Start Phase 2**: Only when you need one or more of:
- Multi-step workflows with persistent state
- Human approval gates for dangerous operations
- Complex branching logic based on investigation results
- Workflow visualization and debugging

### Task 2.1: LangGraph Agent Setup

**Objective**: Add LangGraph for stateful workflow orchestration.

**New Dependencies**:
```bash
npm install @langchain/langgraph @langchain/core
```

**Implementation**:
- Create `src/agent/state.ts` for agent state schema
- Create `src/agent/nodes/` for workflow nodes
- Create `src/agent/graphs/` for workflow graph definitions
- Integrate with existing Vercel AI SDK chat endpoint

**Estimated Time**: 12 hours

### Task 2.2: Service Investigation with Approval Workflow

**Objective**: Implement IT/DevOps workflow requiring approval before executing fixes.

**Features**:
- Classify incident (service_down, performance_degradation, auth_failure)
- Investigate using MCP tools
- Suggest fixes
- **Await approval** from user
- Execute approved fix
- Save resolution pattern

**Estimated Time**: 10 hours

### Task 2.3: Workflow Visualization UI

**Objective**: Add visual representation of LangGraph workflow execution.

**Features**:
- Display workflow graph
- Show current node status
- Highlight decision points
- Approval interface

**Estimated Time**: 10 hours

### Task 2.4: Pattern Learning Enhancement

**Objective**: Use saved patterns to suggest similar resolutions proactively.

**Features**:
- Search learned patterns during investigation
- Rank patterns by relevance
- Display similar past resolutions

**Estimated Time**: 6 hours

---

## Phase 3: Production-Ready Features (Future)

**Duration**: 2-3 weeks
**Goal**: Team collaboration, deployment, analytics, and advanced features

**Prerequisites**: Phase 2 (LangGraph integration) completed

### Task 3.1: Multi-Agent Collaboration

**Objective**: Implement investigator + resolver agent collaboration using LangGraph multi-agent patterns.

**Features**:
- Investigator agent: API exploration, pattern discovery
- Resolver agent: Fix execution, verification
- Agent handoff and communication

**Estimated Time**: 16 hours

### Task 3.2: Slack/Teams Bot Integration

**Objective**: Add Slack or Microsoft Teams bot interface for team use.

**Features**:
- Slack slash commands
- Incident notifications
- Approval requests via Slack
- Team collaboration

**Estimated Time**: 12 hours

### Task 3.3: Resolution History & Analytics Dashboard

**Objective**: Track and visualize resolution patterns over time.

**Features**:
- Resolution success rates
- Common incident types
- Tool usage statistics
- Pattern effectiveness

**Estimated Time**: 12 hours

### Task 3.4: Dynamic Workflow Configuration

**Objective**: Allow users to create/edit workflows via UI (for LangGraph workflows).

**Features**:
- Visual workflow editor
- YAML workflow import/export
- Custom node creation
- Workflow testing

**Estimated Time**: 16 hours

### Task 3.5: Deployment & Security

**Objective**: Production deployment with authentication and authorization.

**Features**:
- Vercel deployment
- API authentication (OAuth, API keys)
- Role-based access control
- Audit logging

**Estimated Time**: 12 hours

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

### Week 1: Phase 1 - Simplified MVP (5-7 days)

**Day 1**:
- Morning: Project scaffolding (clone customer-support-agent template)
- Afternoon: MCP Client Singleton implementation

**Day 2**:
- Morning: JSON Schema → Zod converter
- Afternoon: MCP → Vercel tool converter

**Day 3**:
- Morning: Chat API route with streamText
- Afternoon: Chat UI adaptation (shadcn/ui)

**Day 4**:
- Morning: Complete UI components (MessageList, ToolCallCard)
- Afternoon: Settings & configuration

**Day 5**:
- Integration testing & general-purpose use case validation

**Days 6-7**:
- Documentation, polish, error handling

**Milestone**: ✅ Demo-able general-purpose agent with free-flow conversation, API exploration, and data correlation

---

### Future Phases (When Needed)

**Week 2-3: Phase 2** - LangGraph Integration (when complex workflows needed)
- **Week 2**: LangGraph setup, stateful workflows, approval gates
- **Week 3**: Workflow visualization, pattern learning

**Milestone**: ✅ Level 2 autonomy with human approval for IT/DevOps workflows

**Week 4-6: Phase 3** - Production Features (team collaboration, deployment)
- **Week 4-5**: Multi-agent collaboration, Slack/Teams bot
- **Week 6**: Analytics, workflow configuration UI, deployment

**Milestone**: ✅ Production-ready team platform

---

## Success Metrics

### Phase 1 Success Criteria (Week 1)

- ✅ `npm run dev` starts Next.js app successfully
- ✅ MCP client connects to supply-chain-api-mcp
- ✅ All 8 MCP tools converted to Vercel AI SDK format
- ✅ Free-flow conversation works with streaming responses
- ✅ Multi-step tool usage works (maxSteps: 10)
- ✅ General-purpose use cases validated:
  - API exploration ("Show me available services")
  - Data correlation ("Compare data across services X and Y")
  - Pattern discovery ("Search learned patterns")
  - Tool call visualization
- ✅ Unit tests pass (mcp-client, schema-converter, mcp-to-vercel)
- ✅ Integration tests pass (chat flow)
- ✅ Documentation complete (README, .env, setup)
- ✅ No console errors, error handling in place

### Phase 2 Success Criteria (When Implemented)

- ✅ LangGraph workflows execute with state persistence
- ✅ Level 2 autonomy works (approval gates for dangerous operations)
- ✅ Pattern suggestions work proactively during investigations
- ✅ Workflow visualization shows agent reasoning
- ✅ IT/DevOps workflows complete end-to-end

### Phase 3 Success Criteria (When Implemented)

- ✅ Multi-agent collaboration works (investigator + resolver)
- ✅ Slack/Teams bot responds to incidents
- ✅ Analytics dashboard shows resolution trends
- ✅ Users can create custom workflows via UI
- ✅ Production deployment with authentication

---

## Next Steps

1. **Review hybrid implementation plan**
   - Understand the research-driven decision (customer-support-agent as template)
   - Verify Phase 1 (Simplified MVP) aligns with goals
   - Confirm Phase 2 (LangGraph) will be added only when needed

2. **Set up development environment**
   - Clone customer-support-agent template (Task 1.1)
   - Install dependencies
   - Configure .env.local with API keys and MCP server path

3. **Start Phase 1 implementation** (Week 1)
   - Follow task order: Day 1 → Day 2 → ... → Days 6-7
   - Use [ARCHITECTURE.md Section 10](./ARCHITECTURE.md#section-10-mcp-conversion-process) for MCP conversion code
   - Test general-purpose use cases throughout

4. **Validate MVP before Phase 2**
   - Ensure free-flow conversation works
   - Test multi-step tool usage (API exploration, data correlation)
   - Verify all success criteria met

5. **Only proceed to Phase 2 if needed**
   - Do you need human approval gates?
   - Do you need stateful workflow orchestration?
   - Do you need workflow visualization?
   - If NO to all → stick with Phase 1 MVP

---

**Questions or Feedback?**
- See [DESIGN.md](./DESIGN.md) for hybrid architecture rationale and decision matrix
- See [ARCHITECTURE.md](./ARCHITECTURE.md) for MCP conversion process and technical deep-dive
- See [SESSION_RESUME_GUIDE.md](./SESSION_RESUME_GUIDE.md) for guidance on using GitHub service for research
