/**
 * Universal Rate Limiter for LLM APIs
 *
 * Uses Bottleneck to queue and throttle requests to stay within provider rate limits.
 * Works with ANY API: Anthropic, OpenAI, Google, Cohere, etc.
 *
 * This prevents 429 rate limit errors by queueing requests when limits are approached.
 */

import Bottleneck from 'bottleneck';

/**
 * Rate Limit Configuration for any provider
 */
interface RateLimitConfig {
  tokensPerMinute: number;
  requestsPerMinute: number;
  reservoirRefreshInterval: number; // milliseconds
  reservoirRefreshAmount: number;
}

/**
 * Provider-specific rate limit defaults
 *
 * Anthropic tiers:
 * - Free tier: 20,000 tokens/min, 5 requests/min
 * - Build tier 1: 40,000 tokens/min, 50 requests/min
 * - Build tier 2: 80,000 tokens/min, 1,000 requests/min
 * - Scale: 400,000 tokens/min, 4,000 requests/min
 *
 * OpenAI tiers:
 * - Free: 200,000 tokens/min, 500 requests/min
 * - Tier 1: 2M tokens/min, 3,500 requests/min
 * - Tier 2: 10M tokens/min, 5,000 requests/min
 */
const PROVIDER_DEFAULTS: Record<string, Partial<RateLimitConfig>> = {
  anthropic: {
    tokensPerMinute: 20000,
    requestsPerMinute: 5,
  },
  openai: {
    tokensPerMinute: 200000,
    requestsPerMinute: 500,
  },
  custom: {
    tokensPerMinute: 100000,
    requestsPerMinute: 60,
  },
};

// Get rate limit config from environment or use defaults
const getRateLimitConfig = (provider: string = 'anthropic'): RateLimitConfig => {
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.anthropic;

  const tokensPerMinute = parseInt(
    process.env[`${provider.toUpperCase()}_TOKENS_PER_MINUTE`] || String(defaults.tokensPerMinute),
    10
  );
  const requestsPerMinute = parseInt(
    process.env[`${provider.toUpperCase()}_REQUESTS_PER_MINUTE`] || String(defaults.requestsPerMinute),
    10
  );

  return {
    tokensPerMinute,
    requestsPerMinute,
    reservoirRefreshInterval: 60 * 1000, // 1 minute in milliseconds
    reservoirRefreshAmount: requestsPerMinute,
  };
};

/**
 * Create a Bottleneck limiter for any provider
 */
function createLimiter(provider: string): Bottleneck {
  const config = getRateLimitConfig(provider);

  // For Anthropic with high token usage, enforce minimum 65 second delay between requests
  // to stay under 50K tokens/minute limit (since each request uses ~40-50K tokens)
  const minTimeMs = provider === 'anthropic' ? 65000 : Math.ceil(60000 / config.requestsPerMinute);

  return new Bottleneck({
    reservoir: config.requestsPerMinute, // Start with full capacity
    reservoirRefreshInterval: config.reservoirRefreshInterval,
    reservoirRefreshAmount: config.reservoirRefreshAmount,
    maxConcurrent: 1, // Process requests serially to better control token usage
    minTime: minTimeMs, // Enforce minimum delay between requests
  });
}

// Create limiters for all supported providers
export const anthropicLimiter = createLimiter('anthropic');
export const openaiLimiter = createLimiter('openai');
export const customLimiter = createLimiter('custom');

// Provider-to-limiter mapping
const LIMITERS: Record<string, Bottleneck> = {
  anthropic: anthropicLimiter,
  openai: openaiLimiter,
  custom: customLimiter,
};

/**
 * Get the appropriate limiter for a provider
 */
export function getLimiterForProvider(provider: string): Bottleneck {
  return LIMITERS[provider] || anthropicLimiter;
}

/**
 * Token Usage Estimator
 *
 * Rough estimation: 1 token ≈ 4 characters for English text
 * This is a conservative estimate. For more accurate counting, use @anthropic-ai/tokenizer
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Estimate total tokens for a conversation
 */
export function estimateConversationTokens(messages: any[], systemPrompt: string): number {
  let total = estimateTokens(systemPrompt);

  for (const message of messages) {
    if (message.content) {
      total += estimateTokens(typeof message.content === 'string' ? message.content : JSON.stringify(message.content));
    }
  }

  return total;
}

/**
 * Check if we're approaching rate limits for a specific provider
 */
export function checkTokenLimit(estimatedTokens: number, provider: string = 'anthropic'): {
  ok: boolean;
  message?: string;
  estimatedTokens: number;
  limit: number;
} {
  const providerConfig = getRateLimitConfig(provider);
  const limit = providerConfig.tokensPerMinute;

  if (estimatedTokens > limit * 0.9) {
    return {
      ok: false,
      message: `Request would use ~${estimatedTokens} tokens, approaching limit of ${limit} tokens/minute. Please reduce conversation length or wait.`,
      estimatedTokens,
      limit,
    };
  }

  return {
    ok: true,
    estimatedTokens,
    limit,
  };
}

/**
 * Wrap an async function with rate limiting for a specific provider
 *
 * Usage:
 * ```typescript
 * const result = await withRateLimit('anthropic', async () => {
 *   return await anthropicClient.messages.create({...});
 * });
 * ```
 */
export async function withRateLimit<T>(provider: string, fn: () => Promise<T>): Promise<T> {
  const limiter = getLimiterForProvider(provider);
  return limiter.schedule(fn);
}

/**
 * Get current limiter status for a specific provider
 */
export function getLimiterStatus(provider: string = 'anthropic') {
  const limiter = getLimiterForProvider(provider);
  const providerConfig = getRateLimitConfig(provider);

  return {
    provider,
    running: limiter.counts().EXECUTING,
    queued: limiter.counts().QUEUED,
    done: limiter.counts().DONE,
    config: {
      tokensPerMinute: providerConfig.tokensPerMinute,
      requestsPerMinute: providerConfig.requestsPerMinute,
    },
  };
}

/**
 * Setup event listeners for a limiter
 */
function setupLimiterEvents(limiter: Bottleneck, providerName: string) {
  limiter.on('failed', async (error, jobInfo) => {
    console.error(`[Rate Limiter - ${providerName}] Job failed:`, {
      error: error.message,
      retryCount: jobInfo.retryCount,
    });

    // Retry on rate limit errors
    if (error.message?.includes('rate limit') || error.message?.includes('429')) {
      const retryAfter = 60000; // 1 minute
      console.log(`[Rate Limiter - ${providerName}] Rate limit hit, retrying after ${retryAfter}ms`);
      return retryAfter;
    }
  });

  limiter.on('queued', () => {
    const status = getLimiterStatus(providerName);
    console.log(`[Rate Limiter - ${providerName}] Request queued`, status);
  });

  limiter.on('done', () => {
    const status = getLimiterStatus(providerName);
    console.log(`[Rate Limiter - ${providerName}] Request completed`, status);
  });
}

// Setup event listeners for all providers
setupLimiterEvents(anthropicLimiter, 'Anthropic');
setupLimiterEvents(openaiLimiter, 'OpenAI');
setupLimiterEvents(customLimiter, 'Custom');

export default anthropicLimiter;
