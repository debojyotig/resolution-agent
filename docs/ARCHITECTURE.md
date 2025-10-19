# Resolution Agent - Technical Architecture

**Version:** 1.0
**Last Updated:** 2025-10-19
**Status:** Design Phase

## Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Component Deep-Dive](#component-deep-dive)
4. [Data Models](#data-models)
5. [API Specifications](#api-specifications)
6. [Integration Patterns](#integration-patterns)
7. [State Management](#state-management)
8. [Error Handling](#error-handling)
9. [Performance Considerations](#performance-considerations)

---

## Overview

This document provides a **technical deep-dive** into the Resolution Agent architecture, covering implementation details, API contracts, data models, and integration patterns.

### Key Architectural Principles

1. **Separation of Concerns**: Clear boundaries between agent logic, LLM integration, and MCP tools
2. **Type Safety**: Full TypeScript with runtime validation (Zod)
3. **Testability**: Dependency injection for easy mocking
4. **Extensibility**: Plugin-based architecture for workflows and tools
5. **Observability**: Structured logging and tracing throughout

---

## System Architecture

### Three-Tier Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     PRESENTATION TIER                             │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Next.js 15 (UI Framework)                                 │  │
│  │  ├── app/                  # App router                    │  │
│  │  ├── components/           # React components              │  │
│  │  └── lib/                  # Client utilities              │  │
│  │                                                             │  │
│  │  assistant-ui (Chat Interface)                             │  │
│  │  ├── Thread                # Message thread                │  │
│  │  ├── Composer             # Message input                  │  │
│  │  └── AssistantMessage     # Agent responses                │  │
│  └────────────────────────────────────────────────────────────┘  │
└────────────────────────┬─────────────────────────────────────────┘
                         │ HTTP/WebSocket
┌────────────────────────▼─────────────────────────────────────────┐
│                     APPLICATION TIER                              │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Express Server (API Gateway)                              │  │
│  │  ├── /api/chat            # Chat endpoint                  │  │
│  │  ├── /api/workflows       # Workflow management            │  │
│  │  ├── /api/approvals       # Approval handling              │  │
│  │  └── /api/health          # Health checks                  │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  LangGraph Agent Orchestrator                              │  │
│  │  ├── StateGraph           # Workflow graph                 │  │
│  │  ├── Nodes                # Processing steps               │  │
│  │  ├── Edges                # Transitions                    │  │
│  │  └── StateManager         # State persistence              │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │  LLM Client      │  │  MCP Client      │  │  Workflow     │  │
│  │  (Vercel AI SDK) │  │  Manager         │  │  Engine       │  │
│  │                  │  │                  │  │               │  │
│  │  • OpenAI        │  │  • Tool calling  │  │  • YAML parse │  │
│  │  • Claude        │  │  • Discovery     │  │  • Executor   │  │
│  │  • Azure         │  │  • stdio transp. │  │  • Validator  │  │
│  └──────────────────┘  └──────────────────┘  └───────────────┘  │
└────────────────────────┬─────────────────────────────────────────┘
                         │ stdio (child_process)
┌────────────────────────▼─────────────────────────────────────────┐
│                     TOOL TIER                                     │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  supply-chain-api-mcp Server                               │  │
│  │  ├── MCP Tools (8)                                         │  │
│  │  ├── Pattern Learning Engine                               │  │
│  │  └── API Client Manager                                    │  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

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

## Conclusion

This architecture provides a **scalable, maintainable, and extensible** foundation for the Resolution Agent. Key strengths include:

- **Clear separation of concerns** between agent logic, LLM, and tools
- **Type safety** with TypeScript and Zod validation
- **Testability** through dependency injection
- **Observability** with structured logging
- **Performance** through streaming and parallel execution

---

**Next Steps**: See [WORKFLOWS.md](./WORKFLOWS.md) for IT/DevOps workflow definitions and [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) for setup instructions.
