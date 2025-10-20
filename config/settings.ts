/**
 * Centralized application settings and configuration
 * Reads from environment variables with sensible defaults
 */

export type LLMProvider = "anthropic" | "openai";

export interface AppSettings {
  // LLM Configuration
  llmProvider: LLMProvider;
  anthropicModel: string;
  openaiModel: string;
  maxSteps: number;

  // MCP Configuration
  mcpServerPath: string;

  // UI Configuration
  appName: string;
  appDescription: string;
  includeLeftSidebar: boolean;
  includeRightSidebar: boolean;

  // Logging
  logLevel: string;
}

/**
 * Get application settings from environment variables
 * @returns AppSettings object with all configuration
 */
export function getSettings(): AppSettings {
  return {
    // LLM Configuration
    llmProvider: (process.env.LLM_PROVIDER as LLMProvider) || "anthropic",
    anthropicModel:
      process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
    openaiModel: process.env.OPENAI_MODEL || "gpt-4-turbo",
    maxSteps: parseInt(process.env.AGENT_MAX_STEPS || "10", 10),

    // MCP Configuration
    mcpServerPath:
      process.env.MCP_SERVER_PATH ||
      "../supply-chain-api-mcp/dist/index.js",

    // UI Configuration
    appName:
      process.env.NEXT_PUBLIC_APP_NAME || "Resolution Agent",
    appDescription:
      process.env.NEXT_PUBLIC_APP_DESCRIPTION ||
      "General-purpose AI agent for API exploration and data correlation",
    includeLeftSidebar:
      process.env.NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR === "true",
    includeRightSidebar:
      process.env.NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR === "true",

    // Logging
    logLevel: process.env.LOG_LEVEL || "info",
  };
}

/**
 * Validate that required environment variables are set
 * @throws Error if required variables are missing
 */
export function validateSettings(): void {
  const settings = getSettings();
  const errors: string[] = [];

  // Validate MCP server path exists
  if (!settings.mcpServerPath) {
    errors.push("MCP_SERVER_PATH is required");
  }

  // Validate at least one API key is set
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const hasOpenAIKey = !!process.env.OPENAI_API_KEY;

  if (!hasAnthropicKey && !hasOpenAIKey) {
    errors.push(
      "At least one API key is required (ANTHROPIC_API_KEY or OPENAI_API_KEY)"
    );
  }

  // Validate provider matches available key
  if (settings.llmProvider === "anthropic" && !hasAnthropicKey) {
    errors.push(
      "LLM_PROVIDER is set to 'anthropic' but ANTHROPIC_API_KEY is not set"
    );
  }

  if (settings.llmProvider === "openai" && !hasOpenAIKey) {
    errors.push(
      "LLM_PROVIDER is set to 'openai' but OPENAI_API_KEY is not set"
    );
  }

  // Validate maxSteps is reasonable
  if (settings.maxSteps < 1 || settings.maxSteps > 50) {
    errors.push("AGENT_MAX_STEPS must be between 1 and 50");
  }

  if (errors.length > 0) {
    throw new Error(
      `Configuration validation failed:\n${errors.map((e) => `  - ${e}`).join("\n")}`
    );
  }
}

/**
 * Get settings with validation
 * @returns AppSettings object
 * @throws Error if validation fails
 */
export function getValidatedSettings(): AppSettings {
  validateSettings();
  return getSettings();
}

// Export default settings for convenience
export default getSettings();
