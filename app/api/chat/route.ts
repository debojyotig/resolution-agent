import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai, createOpenAI } from '@ai-sdk/openai';
import { getAllVercelTools, getSpecificVercelTools } from '@/lib/mcp-to-vercel';
import { createCustomLLMClient } from '@/lib/llm-client';
import { getSettings } from '@/config/settings';
import {
  withRateLimit,
  getLimiterStatus
} from '@/lib/rate-limiter';
import {
  responseCache,
} from '@/lib/universal-token-optimizer';
import { getToolSelector } from '@/lib/tool-selector';
import { getResponseFilter } from '@/lib/response-filter';
import { getHistoryManager } from '@/lib/history-manager';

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

// Minimal system prompt to reduce token usage
const SYSTEM_PROMPT = `You are Resolution Agent - explore supply-chain APIs intelligently.

**Workflow:**
1. \`search_learned_patterns\` first (skip discovery if found)
2. If not found: \`get_service_stats\` → \`introspect_graphql_schema\` or \`explore_rest_patterns\`
3. Execute: \`call_rest_api\` or \`call_graphql\`
4. Save NEW patterns only: \`analyze_rest_response\` (REST) → \`save_api_pattern\`

**Response Format:**
Use markdown with **bold** for key values. Structure:
- Summary (1-2 sentences)
- ## Section headings, ### Item headings
- Bullet lists with **Field:** Value format
- Optional: > tips or next steps`;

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
    let { messages, provider = 'anthropic', modelId } = body;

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

    // Token-based history management (Task 1.14)
    const historyManager = await getHistoryManager();
    const { messages: truncatedMessages, stats } = historyManager.truncateHistory(messages);
    messages = truncatedMessages;

    if (stats.savingsPercent > 0) {
      console.log('[History Manager] Truncated conversation:', {
        originalMessages: stats.originalMessages,
        keptMessages: stats.keptMessages,
        estimatedOriginalTokens: stats.estimatedOriginalTokens,
        estimatedKeptTokens: stats.estimatedKeptTokens,
        savingsPercent: `${stats.savingsPercent}%`,
        toolResultsPruned: stats.toolResultsPruned,
      });
    }

    // Check response cache first (avoid duplicate API calls)
    const cachedResponse = responseCache.get({
      provider,
      model: modelId || process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
      messages,
    });

    if (cachedResponse) {
      console.log('[Chat API] Returning cached response (100% cost savings!)');
      return new Response(cachedResponse, {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      });
    }

    // Intelligent tool selection using embeddings (40% token savings!)
    // Get user's latest message for tool selection
    const userMessage = messages[messages.length - 1]?.content || '';

    console.log('[Chat API] Selecting relevant tools using embeddings...');
    const toolSelector = await getToolSelector();
    // Select top 5 tools (increased from 3 for multi-step reasoning support)
    const relevantToolNames = await toolSelector.selectRelevantTools(userMessage, 5);

    // Get only the selected tools (not all 8!)
    const tools = await getSpecificVercelTools(relevantToolNames);
    console.log(`[Chat API] Using ${Object.keys(tools).length} selected tools (saved ~4K tokens):`, Object.keys(tools));

    // Log rate limiter status
    const limiterStatus = getLimiterStatus(provider);
    console.log('[Chat API] Rate limiter status', limiterStatus);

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
      // Check if we should use OpenRouter instead of OpenAI directly
      const useOpenRouter = process.env.OPENAI_BASE_URL === 'https://openrouter.ai/api/v1';

      if (useOpenRouter) {
        // Create OpenRouter client with custom base URL
        const openrouter = createOpenAI({
          baseURL: 'https://openrouter.ai/api/v1',
          apiKey: process.env.OPENAI_API_KEY, // OpenRouter uses the same env var
        });
        model = openrouter(modelId || process.env.OPENAI_MODEL || 'openai/gpt-4-turbo');
        console.log('[Chat API] Using OpenRouter with model:', modelId || process.env.OPENAI_MODEL);
      } else {
        // Use standard OpenAI
        model = openai(modelId || process.env.OPENAI_MODEL || 'gpt-4-turbo');
      }
    } else {
      model = anthropic(modelId || process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022');
    }

    console.log('[Chat API] Using model:', provider, modelId || 'default');

    // Initialize response filter if enabled
    let responseFilter = null;
    if (process.env.ENABLE_RESPONSE_FILTERING === 'true') {
      console.log('[Chat API] Response filtering ENABLED - initializing...');
      responseFilter = await getResponseFilter();
    } else {
      console.log('[Chat API] Response filtering DISABLED');
    }

    // Stream text with tools (wrapped with rate limiter)
    const result = await withRateLimit(provider, async () => {
      return streamText({
        model,
        system: SYSTEM_PROMPT,
        messages,
        tools,
        maxSteps: parseInt(process.env.AGENT_MAX_STEPS || '5', 10), // Restored from 1 thanks to token savings!
        maxTokens: 1000, // Reduced from 2000 to conserve tokens
        temperature: 0.7,
        maxRetries: 0, // Disable automatic retries to prevent token multiplication
        onStepFinish: async (step) => {
        console.log('[Chat API] Step finished:', {
          stepType: step.stepType,
          toolCallsCount: step.toolCalls?.length || 0,
          toolResultsCount: step.toolResults?.length || 0,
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

        // Filter tool results if enabled (Task 1.13)
        if (responseFilter && step.toolResults && step.toolResults.length > 0) {
          console.log('[Chat API] Filtering tool results...');

          for (const toolResult of step.toolResults) {
            try {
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
              // Ensure proper JSON serialization to avoid [object Object] issues
              toolResult.result = JSON.parse(JSON.stringify(filtered));
            } catch (error) {
              console.error(`[Response Filter] Error filtering ${toolResult.toolName}:`, error);
              // Keep original result on error
            }
          }
        }

        // Log tool results for debugging (AI SDK v4 format)
        if (step.toolResults && step.toolResults.length > 0) {
          console.log('[Chat API] Tool results received:', step.toolResults.length);
        }
      },
      onError: (error) => {
        console.error('[Chat API] Streaming error:', error);
        console.error('[Chat API] Error type:', typeof error);
        console.error('[Chat API] Error keys:', error ? Object.keys(error) : 'null');
        console.error('[Chat API] Error details:', {
          name: error?.name,
          message: error?.message,
          stack: error?.stack,
          cause: (error as any)?.cause,
          toString: error?.toString?.(),
        });
      },
      });
    });

    console.log('[Chat API] Streaming response...');

    // Return streaming response (AI SDK v4)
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
