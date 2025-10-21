import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai, createOpenAI } from '@ai-sdk/openai';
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

// Optimized system prompt for Resolution Agent
const SYSTEM_PROMPT = `You are Resolution Agent - an AI that helps explore supply-chain APIs intelligently.

**Workflow:**
1. Check \`search_learned_patterns\` first (skip if found, go to step 3)
2. Discover services and endpoints:
   - If service unknown: \`get_service_stats\` to list all available services
   - Then: \`explore_rest_patterns\` → if no REST → \`introspect_graphql_schema\`
3. Execute: \`call_rest_api\` or \`call_graphql\`
4. Learn (NEW discoveries only): \`analyze_rest_response\` (REST only), then \`save_api_pattern\`
5. Present data with rich formatting

**Key Rules:**
- Search patterns FIRST to avoid redundant discovery
- Only save NEW patterns (not existing ones)
- Only analyze REST responses (not GraphQL)

**CRITICAL: Response Formatting Rules (ALWAYS follow these)**

You MUST format ALL responses using markdown with this exact structure:

1. **Opening Summary** (1-2 sentences)
   - Start with what you found
   - Use **bold** for key entities/numbers

2. **Main Content** (use appropriate format):

   For LIST data (rockets, launches, countries, etc.):
   \`\`\`
   ## [Section Title]

   ### [Item Name]
   - **Field Name:** Value
   - **Field Name:** Value
   - **Field Name:** Value

   ### [Item Name]
   - **Field Name:** Value
   \`\`\`

   For STATISTICS/METRICS:
   \`\`\`
   ## Key Metrics

   - 📊 **Metric Name:** Value (context)
   - 📈 **Metric Name:** Value (context)
   \`\`\`

   For COMPARISONS:
   \`\`\`
   ## Comparison

   **Item A vs Item B:**
   - Field: Value A → Value B
   - Field: Value A → Value B
   \`\`\`

3. **Closing** (optional)
   - Offer next steps or related queries
   - Use > blockquote for helpful tips

**Formatting Guidelines:**
- Use **bold** for all field names and important values
- Use ### for item headings (rockets, launches, etc.)
- Use ## for section headings
- Use emojis sparingly for visual interest (✓, ✗, 🚀, 📊, 📈, ⚠️)
- Use bullet lists (- ) not numbered lists
- Keep paragraphs short (2-3 sentences max)
- Use > blockquotes for tips or important notes

**Example Good Response:**
\`\`\`markdown
I found **4 SpaceX rockets** in the database.

## SpaceX Rockets

### Falcon 1
- **Status:** Inactive
- **First Flight:** March 24, 2006
- **Height:** 22.25m
- **Success Rate:** 40%
- **Description:** First privately-developed liquid-fuel launch vehicle to reach orbit

### Falcon 9
- **Status:** Active ✓
- **First Flight:** June 4, 2010
- **Height:** 70m
- **Success Rate:** 98%
- **Description:** Two-stage rocket designed for reliable satellite transport

> 💡 **Tip:** Want to see recent launches? Just ask "Show me Falcon 9 launches"
\`\`\`

**Example Bad Response (NEVER do this):**
\`\`\`
Here are the rockets:
Falcon 1 - Inactive, first flight 2006-03-24
Falcon 9 - Active, first flight 2010-06-04
\`\`\`

ALWAYS use rich markdown formatting. NEVER use plain text lists.`;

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
// Helper function to prune conversation history to reduce token usage
function pruneConversation(messages: any[], maxMessages: number = 10): any[] {
  if (messages.length <= maxMessages) {
    return messages;
  }

  // Keep the first message (user's initial question) and the most recent messages
  const firstMessage = messages[0];
  const recentMessages = messages.slice(-maxMessages + 1);

  console.log(`[Chat API] Pruned conversation from ${messages.length} to ${recentMessages.length + 1} messages`);

  return [firstMessage, ...recentMessages];
}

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

    // Prune conversation to reduce token usage
    messages = pruneConversation(messages, 8);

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

    // Stream text with tools
    const result = await streamText({
      model,
      system: SYSTEM_PROMPT,
      messages,
      tools,
      maxSteps: parseInt(process.env.AGENT_MAX_STEPS || '10', 10),
      maxTokens: 2000, // Limit response tokens to reduce usage
      temperature: 0.7, // Slightly reduce randomness for more focused responses
      onStepFinish: (step) => {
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
