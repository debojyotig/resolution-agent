/**
 * Conversation History Manager
 *
 * Implements token-based truncation to prevent rate limit issues
 * while maintaining conversation context.
 *
 * Features:
 * - Token-based truncation (more accurate than message-count)
 * - Always preserves first message (initial context)
 * - Optionally prunes tool results from old messages
 * - Configurable via environment variables
 * - Detailed logging for debugging
 */

export interface HistoryConfig {
  enabled: boolean;
  maxTokens: number;
  pruneToolResults: boolean;
  keepFirstMessage: boolean;
  keepRecentMessages: number;
}

export interface TruncationStats {
  originalMessages: number;
  keptMessages: number;
  estimatedOriginalTokens: number;
  estimatedKeptTokens: number;
  savingsPercent: number;
  toolResultsPruned: number;
}

/**
 * Estimate token count for a message
 * Uses a simple heuristic: 1 token ≈ 4 characters (for English text)
 * This is an approximation - actual tokenization varies by model
 */
function estimateTokens(text: string): number {
  if (!text) return 0;

  // Simple heuristic: 1 token ≈ 4 characters
  // This works reasonably well for English text
  const charCount = text.length;
  return Math.ceil(charCount / 4);
}

/**
 * Estimate tokens for a single message
 * Handles both simple text messages and messages with tool invocations
 */
function estimateMessageTokens(message: any): number {
  let tokens = 0;

  // Count role tokens
  tokens += 5; // Role overhead (e.g., "role: user")

  // Count content tokens
  if (typeof message.content === 'string') {
    tokens += estimateTokens(message.content);
  } else if (Array.isArray(message.content)) {
    // Handle multi-part content
    for (const part of message.content) {
      if (part.type === 'text' && part.text) {
        tokens += estimateTokens(part.text);
      } else if (part.type === 'image') {
        tokens += 500; // Rough estimate for image tokens
      }
    }
  }

  // Count tool invocation tokens (if present)
  if (message.toolInvocations && Array.isArray(message.toolInvocations)) {
    for (const invocation of message.toolInvocations) {
      // Tool name and args
      tokens += estimateTokens(JSON.stringify(invocation.args || {}));
      tokens += 10; // Tool name overhead

      // Tool result (can be very large!)
      if (invocation.result) {
        tokens += estimateTokens(JSON.stringify(invocation.result));
      }
    }
  }

  return tokens;
}

/**
 * Prune tool results from a message to reduce token usage
 * Keeps tool invocations but removes large result payloads
 */
function pruneToolResults(message: any): any {
  if (!message.toolInvocations || !Array.isArray(message.toolInvocations)) {
    return message;
  }

  return {
    ...message,
    toolInvocations: message.toolInvocations.map((invocation: any) => ({
      ...invocation,
      result: invocation.result ? '[pruned - see earlier in conversation]' : invocation.result,
    })),
  };
}

/**
 * Main history management class
 */
export class HistoryManager {
  private config: HistoryConfig;

  constructor(config?: Partial<HistoryConfig>) {
    // Default configuration
    this.config = {
      enabled: config?.enabled ?? true,
      maxTokens: config?.maxTokens ?? 20000, // Default: 20K tokens (40% of 50K rate limit)
      pruneToolResults: config?.pruneToolResults ?? true,
      keepFirstMessage: config?.keepFirstMessage ?? true,
      keepRecentMessages: config?.keepRecentMessages ?? 3, // Always keep last 3 messages
    };
  }

  /**
   * Truncate conversation history to fit within token budget
   *
   * Strategy:
   * 1. Always keep the first message (initial context/question)
   * 2. Always keep the last N messages (current conversation flow)
   * 3. Fill remaining budget with older messages (newest first)
   * 4. Optionally prune tool results from old messages
   */
  truncateHistory(messages: any[]): { messages: any[], stats: TruncationStats } {
    if (!this.config.enabled || messages.length === 0) {
      return {
        messages,
        stats: {
          originalMessages: messages.length,
          keptMessages: messages.length,
          estimatedOriginalTokens: 0,
          estimatedKeptTokens: 0,
          savingsPercent: 0,
          toolResultsPruned: 0,
        },
      };
    }

    // Calculate original token count
    const originalTokens = messages.reduce((sum, msg) => sum + estimateMessageTokens(msg), 0);

    // If we're already under budget, return as-is
    if (originalTokens <= this.config.maxTokens) {
      return {
        messages,
        stats: {
          originalMessages: messages.length,
          keptMessages: messages.length,
          estimatedOriginalTokens: originalTokens,
          estimatedKeptTokens: originalTokens,
          savingsPercent: 0,
          toolResultsPruned: 0,
        },
      };
    }

    // Start building the truncated message list
    const truncated: any[] = [];
    let currentTokens = 0;
    let toolResultsPruned = 0;

    // Step 1: Always keep the first message (if enabled)
    if (this.config.keepFirstMessage && messages.length > 0) {
      const firstMsg = messages[0];
      const firstMsgTokens = estimateMessageTokens(firstMsg);
      truncated.push(firstMsg);
      currentTokens += firstMsgTokens;
    }

    // Step 2: Always keep the last N messages
    const recentStartIndex = Math.max(
      this.config.keepFirstMessage ? 1 : 0,
      messages.length - this.config.keepRecentMessages
    );
    const recentMessages = messages.slice(recentStartIndex);

    for (const msg of recentMessages) {
      const msgTokens = estimateMessageTokens(msg);
      truncated.push(msg);
      currentTokens += msgTokens;
    }

    // Step 3: Fill remaining budget with older messages (if any space left)
    if (this.config.keepFirstMessage && messages.length > this.config.keepRecentMessages + 1) {
      // Get middle messages (between first and recent)
      const middleMessages = messages.slice(1, recentStartIndex);

      // Add messages from newest to oldest until budget exhausted
      for (let i = middleMessages.length - 1; i >= 0; i--) {
        let msg = middleMessages[i];
        let msgTokens = estimateMessageTokens(msg);

        // If this message would exceed budget, try pruning tool results
        if (currentTokens + msgTokens > this.config.maxTokens && this.config.pruneToolResults) {
          const prunedMsg = pruneToolResults(msg);
          const prunedTokens = estimateMessageTokens(prunedMsg);

          if (currentTokens + prunedTokens <= this.config.maxTokens) {
            // Pruned version fits!
            truncated.splice(truncated.length - recentMessages.length, 0, prunedMsg);
            currentTokens += prunedTokens;
            toolResultsPruned++;
            continue;
          }
        }

        // If still won't fit, skip this message
        if (currentTokens + msgTokens > this.config.maxTokens) {
          break;
        }

        // Add message before recent messages
        truncated.splice(truncated.length - recentMessages.length, 0, msg);
        currentTokens += msgTokens;
      }
    }

    // Calculate stats
    const stats: TruncationStats = {
      originalMessages: messages.length,
      keptMessages: truncated.length,
      estimatedOriginalTokens: originalTokens,
      estimatedKeptTokens: currentTokens,
      savingsPercent: Math.round(((originalTokens - currentTokens) / originalTokens) * 100),
      toolResultsPruned,
    };

    // TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
    // For now, stats are only visible in server console logs

    return { messages: truncated, stats };
  }
}

/**
 * Singleton instance (lazy-loaded from environment variables)
 */
let historyManagerInstance: HistoryManager | null = null;

/**
 * Get the history manager instance (lazy-loaded singleton)
 * Loads configuration from environment variables
 */
export async function getHistoryManager(): Promise<HistoryManager> {
  if (historyManagerInstance) {
    return historyManagerInstance;
  }

  // Load config from environment variables
  const config: Partial<HistoryConfig> = {
    enabled: process.env.ENABLE_HISTORY_MANAGEMENT !== 'false', // Default: enabled
    maxTokens: parseInt(process.env.HISTORY_MAX_TOKENS || '20000', 10),
    pruneToolResults: process.env.HISTORY_PRUNE_TOOL_RESULTS !== 'false', // Default: enabled
    keepFirstMessage: process.env.HISTORY_KEEP_FIRST_MESSAGE !== 'false', // Default: enabled
    keepRecentMessages: parseInt(process.env.HISTORY_KEEP_RECENT_MESSAGES || '3', 10),
  };

  historyManagerInstance = new HistoryManager(config);

  console.log('[History Manager] Initialized with config:', config);

  return historyManagerInstance;
}
