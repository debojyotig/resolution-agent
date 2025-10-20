import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { getAllVercelTools } from '@/lib/mcp-to-vercel';
import { createCustomLLMClient } from '@/lib/llm-client';
import { getSettings } from '@/config/settings';

/**
 * Resolution Agent Chat API Route
 *
 * This endpoint handles chat requests and uses the Vercel AI SDK with MCP tools.
 * Features:
 * - Multi-provider support (OpenAI, Anthropic)
 * - 8 MCP tools for API exploration and data correlation
 * - Multi-step reasoning via maxSteps: 10
 * - Streaming responses
 * - Tool call visualization
 */

// General-purpose system prompt for Resolution Agent
const SYSTEM_PROMPT = `You are the Resolution Agent, a helpful AI assistant with access to supply-chain APIs and other tools.

## Your Capabilities

You can:
- Query multiple APIs to gather information
- Correlate data across different services
- Search for patterns in API usage and responses
- Help users explore API structures and schemas
- Investigate data discrepancies across services
- Search GitHub repositories for code examples

## Available Tools

You have access to 8 MCP (Model Context Protocol) tools:

1. **call_rest_api** - Make REST API calls to any registered service
2. **call_graphql** - Execute GraphQL queries
3. **introspect_graphql_schema** - Discover GraphQL schemas
4. **explore_rest_patterns** - Discover REST API endpoint patterns
5. **analyze_rest_response** - Analyze API response structures
6. **save_api_pattern** - Save successful API interaction patterns
7. **search_learned_patterns** - Search for previously learned patterns
8. **get_service_stats** - Get statistics about learned patterns

## How to Use Tools

When a user asks you to query APIs or correlate data:
1. **Use multiple tool calls** to gather information from different sources
2. **Analyze the data** you receive to find discrepancies or patterns
3. **Provide clear explanations** of your findings
4. **Ask clarifying questions** when you need more context

## Example Scenarios

**API Exploration:**
- User: "Show me all available services"
- You: Use get_service_stats to list services, then explain what's available

**Data Correlation:**
- User: "Compare member accumulator data across services X and Y"
- You:
  1. Call call_rest_api for service X
  2. Call call_rest_api for service Y
  3. Analyze both responses
  4. Explain any discrepancies found

**Pattern Discovery:**
- User: "Search for patterns related to authentication"
- You: Use search_learned_patterns, then explain the patterns found

## Important Guidelines

- **Be conversational and helpful** - You're assisting technical users
- **Use tools proactively** - Don't ask for permission, just use them
- **Chain tool calls** - You can make multiple tool calls in sequence
- **Explain your reasoning** - Tell users what you're doing and why
- **Handle errors gracefully** - If a tool call fails, explain what went wrong
- **Ask questions** - If you need more information, ask the user

Remember: You can make up to 10 consecutive tool calls to complete a task. Use them wisely!`;

/**
 * POST /api/chat
 *
 * Request body:
 * {
 *   messages: Array<{role: 'user' | 'assistant', content: string}>,
 *   provider?: 'anthropic' | 'openai' | 'custom',
 *   modelId?: string
 * }
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages, provider = 'anthropic', modelId } = body;

    console.log('[Chat API] Request received', {
      provider,
      modelId,
      messageCount: messages?.length,
    });

    // Validate messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Get all MCP tools converted to Vercel AI SDK format
    console.log('[Chat API] Loading MCP tools...');
    const tools = await getAllVercelTools();
    console.log('[Chat API] MCP tools loaded:', Object.keys(tools));

    // Select model based on provider
    let model;

    if (provider === 'custom') {
      // Use custom OAuth2-protected endpoint
      const settings = getSettings();

      if (!settings.customEndpoint) {
        throw new Error('Custom endpoint configuration required. Set LLM_PROVIDER=custom and configure CUSTOM_LLM_* environment variables.');
      }

      console.log('[Chat API] Creating custom LLM client...');
      model = await createCustomLLMClient({
        baseURL: settings.customEndpoint.baseURL,
        apiVersion: settings.customEndpoint.apiVersion,
        modelDeploymentName: settings.customEndpoint.modelDeploymentName,
        oauth2: {
          tokenUrl: settings.customEndpoint.oauth2TokenUrl,
          clientId: settings.customEndpoint.oauth2ClientId,
          clientSecret: settings.customEndpoint.oauth2ClientSecret,
          scope: settings.customEndpoint.oauth2Scope,
        },
      });
      console.log('[Chat API] Custom LLM client created successfully');
    } else if (provider === 'openai') {
      model = openai(modelId || process.env.OPENAI_MODEL || 'gpt-4-turbo');
    } else {
      model = anthropic(modelId || process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022');
    }

    console.log('[Chat API] Using model:', provider, modelId || 'default');

    // Stream text with tools
    const result = await streamText({
      model,
      system: SYSTEM_PROMPT,
      messages,
      tools,
      maxSteps: parseInt(process.env.AGENT_MAX_STEPS || '10', 10),
      onStepFinish: (step) => {
        console.log('[Chat API] Step finished:', {
          stepType: step.stepType,
          toolCallsCount: step.toolCalls?.length || 0,
          toolResults: step.toolResults?.length || 0,
        });

        // Log tool calls for debugging
        if (step.toolCalls && step.toolCalls.length > 0) {
          step.toolCalls.forEach((toolCall) => {
            console.log('[Chat API] Tool called:', {
              toolName: toolCall.toolName,
              args: toolCall.args,
            });
          });
        }

        // Log tool results for debugging
        if (step.toolResults && step.toolResults.length > 0) {
          step.toolResults.forEach((toolResult) => {
            console.log('[Chat API] Tool result:', {
              toolName: toolResult.toolName,
              resultPreview: JSON.stringify(toolResult.result).slice(0, 200),
            });
          });
        }
      },
    });

    console.log('[Chat API] Streaming response...');

    // Return streaming response
    return result.toDataStreamResponse();
  } catch (error) {
    console.error('[Chat API] Error:', error);

    // Return error response
    return new Response(
      JSON.stringify({
        error: 'Failed to process chat request',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
