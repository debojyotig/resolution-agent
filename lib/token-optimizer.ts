/**
 * Token Optimization Utilities
 *
 * Industry-standard token optimization using:
 * 1. Anthropic Prompt Caching (90% cost savings, 85% latency reduction)
 * 2. Token-Efficient Tools (70% output token reduction for Claude 3.7+)
 * 3. Accurate Token Counting (Anthropic's official SDK)
 *
 * References:
 * - https://docs.claude.com/en/docs/build-with-claude/prompt-caching
 * - https://www.anthropic.com/news/token-saving-updates
 */

import Anthropic from '@anthropic-ai/sdk';

// Initialize Anthropic client for token counting
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * Accurate token counting using Anthropic's official SDK
 *
 * This is FREE but subject to rate limits.
 * Much more accurate than character-based estimation.
 */
export async function countTokens(params: {
  model: string;
  messages: Array<{ role: string; content: string | any }>;
  system?: string;
  tools?: any[];
}): Promise<{ input_tokens: number }> {
  try {
    // Note: countTokens is not available in current SDK version
    // Using type assertion for future compatibility
    const result = await (anthropic.messages as any).countTokens({
      model: params.model,
      messages: params.messages as any,
      system: params.system,
      tools: params.tools,
    });

    return { input_tokens: result.input_tokens };
  } catch (error) {
    console.error('[Token Optimizer] Count tokens error:', error);
    // Fallback to estimation
    const estimated = estimateTokens(
      JSON.stringify(params.messages) + (params.system || '') + JSON.stringify(params.tools || [])
    );
    return { input_tokens: estimated };
  }
}

/**
 * Fallback estimation (1 token ≈ 4 characters)
 * Use only when accurate counting fails
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Add cache control breakpoints for Anthropic Prompt Caching
 *
 * Caching Strategy:
 * - System prompt: Cached (rarely changes)
 * - Tools: Cached (static across requests)
 * - Recent messages: Not cached (changes every request)
 *
 * Cost Savings:
 * - Cache write: +25% of base input price
 * - Cache read: -90% of base input price (only 10% cost!)
 *
 * Best for prompts >= 1024 tokens, TTL = 5 minutes
 */
export function addPromptCaching(params: {
  system: string;
  messages: any[];
  tools?: any[];
}): {
  system: Array<{ type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }>;
  messages: any[];
  tools?: Array<any & { cache_control?: { type: 'ephemeral' } }>;
} {
  // Cache the system prompt (most stable, largest token consumer)
  const systemWithCache = [
    {
      type: 'text' as const,
      text: params.system,
      cache_control: { type: 'ephemeral' as const },
    },
  ];

  // Cache the tools (static across requests)
  const toolsWithCache = params.tools?.map((tool, index) => {
    // Add cache control to the LAST tool (Anthropic auto-reads longest prefix)
    if (index === params.tools!.length - 1) {
      return {
        ...tool,
        cache_control: { type: 'ephemeral' as const },
      };
    }
    return tool;
  });

  return {
    system: systemWithCache,
    messages: params.messages,
    tools: toolsWithCache,
  };
}

/**
 * Get token-efficient tools beta header
 *
 * Reduces output tokens by up to 70% for Claude 3.7 Sonnet
 * Average reduction: 14%
 *
 * Only works with Claude 3.7 Sonnet and later
 */
export function getTokenEfficientHeaders(model: string): Record<string, string> {
  const headers: Record<string, string> = {};

  // Enable for Claude 3.7+ models
  if (model.includes('claude-3-7') || model.includes('claude-sonnet-4')) {
    headers['anthropic-beta'] = 'token-efficient-tools-2025-02-19';
  }

  // Enable prompt caching for all Claude 3+ models
  if (model.includes('claude-3') || model.includes('claude-4') || model.includes('claude-sonnet') || model.includes('claude-haiku')) {
    // Prompt caching is now default, but we can add the header for explicitness
    headers['anthropic-beta'] = headers['anthropic-beta']
      ? `${headers['anthropic-beta']},prompt-caching-2024-07-31`
      : 'prompt-caching-2024-07-31';
  }

  return headers;
}

/**
 * Calculate cost savings from caching
 */
export function calculateCacheSavings(params: {
  totalInputTokens: number;
  cachedTokens: number;
  model: string;
}): {
  withoutCache: number;
  withCache: number;
  savings: number;
  savingsPercent: number;
} {
  // Claude Haiku 4.5 pricing: $1 per M input tokens
  // Claude Sonnet 4.5 pricing: $3 per M input tokens
  const basePrice = params.model.includes('sonnet') ? 3 / 1_000_000 : 1 / 1_000_000;

  const cacheWritePrice = basePrice * 1.25; // +25%
  const cacheReadPrice = basePrice * 0.1;   // -90%

  const uncachedTokens = params.totalInputTokens - params.cachedTokens;

  // Without cache: all tokens at base price
  const withoutCache = params.totalInputTokens * basePrice;

  // With cache: write once, read many times (assuming 10 reads per 5min window)
  const cacheWrites = params.cachedTokens * cacheWritePrice;
  const cacheReads = params.cachedTokens * cacheReadPrice * 9; // 9 subsequent reads
  const uncachedCost = uncachedTokens * basePrice * 10; // 10 requests total

  const withCache = (cacheWrites + cacheReads + uncachedCost) / 10; // Average per request

  const savings = withoutCache - withCache;
  const savingsPercent = (savings / withoutCache) * 100;

  return {
    withoutCache,
    withCache,
    savings,
    savingsPercent,
  };
}

/**
 * Check if a model supports prompt caching
 */
export function supportsPromptCaching(model: string): boolean {
  // All Claude 3+ models support caching
  return (
    model.includes('claude-3') ||
    model.includes('claude-4') ||
    model.includes('claude-sonnet') ||
    model.includes('claude-haiku') ||
    model.includes('claude-opus')
  );
}

/**
 * Check if a model supports token-efficient tools
 */
export function supportsTokenEfficientTools(model: string): boolean {
  // Only Claude 3.7+ and Claude 4+ models
  return model.includes('claude-3-7') || model.includes('claude-4') || model.includes('claude-sonnet-4') || model.includes('claude-haiku-4');
}

/**
 * Get optimization recommendations for a given usage pattern
 */
export function getOptimizationRecommendations(params: {
  averageInputTokens: number;
  requestsPerMinute: number;
  model: string;
}): string[] {
  const recommendations: string[] = [];

  // Recommend caching for large prompts
  if (params.averageInputTokens >= 1024 && supportsPromptCaching(params.model)) {
    recommendations.push('✅ Enable Prompt Caching (90% cost savings for cached content)');
  }

  // Recommend token-efficient tools
  if (supportsTokenEfficientTools(params.model)) {
    recommendations.push('✅ Enable Token-Efficient Tools beta (70% output token reduction)');
  }

  // Recommend conversation pruning
  if (params.averageInputTokens > 5000) {
    recommendations.push('⚠️ Consider aggressive conversation pruning (keep fewer messages)');
  }

  // Recommend upgrading model
  if (!params.model.includes('claude-4') && !params.model.includes('claude-haiku-4')) {
    recommendations.push('💡 Consider upgrading to Claude 4.5 models for better token efficiency');
  }

  // Recommend rate limit increase
  if (params.requestsPerMinute > 5) {
    recommendations.push('📈 Consider requesting a rate limit increase from Anthropic');
  }

  return recommendations;
}

export default {
  countTokens,
  estimateTokens,
  addPromptCaching,
  getTokenEfficientHeaders,
  calculateCacheSavings,
  supportsPromptCaching,
  supportsTokenEfficientTools,
  getOptimizationRecommendations,
};
