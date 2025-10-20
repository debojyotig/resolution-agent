/**
 * LLM Client with OAuth2 Support
 *
 * Enables custom OAuth2-protected Azure OpenAI-compatible endpoints for enterprise deployments.
 *
 * Use Case: Organizations that expose LLMs via custom gateways with OAuth2 authentication
 * can use this module to integrate with Resolution Agent.
 *
 * Features:
 * - OAuth2 client credentials flow
 * - Token caching with expiration
 * - Automatic token refresh
 */

import { createAzure } from '@ai-sdk/azure';

/**
 * OAuth2 Client Credentials Configuration
 */
export interface OAuth2Config {
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scope?: string;
}

/**
 * Cached token entry with expiration
 */
interface CachedToken {
  accessToken: string;
  expiresAt: number; // Unix timestamp in milliseconds
  config: OAuth2Config;
}

/**
 * Custom LLM Endpoint Configuration (Azure OpenAI compatible)
 */
export interface CustomLLMEndpoint {
  baseURL: string;
  apiVersion: string;
  modelDeploymentName: string;
  oauth2: OAuth2Config;
}

/**
 * Token cache (Map: cacheKey -> CachedToken)
 * Uses in-memory storage for simplicity
 */
const tokenCache = new Map<string, CachedToken>();

/**
 * Buffer time before token expiration (5 minutes in milliseconds)
 * Tokens will be refreshed 5 minutes before actual expiry
 */
const TOKEN_EXPIRY_BUFFER = 5 * 60 * 1000;

/**
 * Generate cache key from OAuth2 configuration
 * Uses tokenUrl + clientId as unique identifier
 */
function getCacheKey(config: OAuth2Config): string {
  return `${config.tokenUrl}:${config.clientId}`;
}

/**
 * Check if cached token is still valid
 * Returns true if token exists and hasn't expired (with buffer)
 */
function isCachedTokenValid(cached: CachedToken): boolean {
  const now = Date.now();
  const timeUntilExpiry = cached.expiresAt - now;

  // Consider token invalid if it expires within the buffer window
  return timeUntilExpiry > TOKEN_EXPIRY_BUFFER;
}

/**
 * Fetch OAuth2 access token using client credentials flow
 *
 * Features:
 * - Automatic token caching with expiration
 * - 5-minute buffer before expiry for safety
 * - Reuses cached tokens when valid
 *
 * @param config - OAuth2 configuration
 * @returns Access token string
 * @throws Error if token fetch fails
 */
export async function getOAuth2Token(config: OAuth2Config): Promise<string> {
  // Check cache first
  const cacheKey = getCacheKey(config);
  const cached = tokenCache.get(cacheKey);

  if (cached && isCachedTokenValid(cached)) {
    const timeUntilExpiry = Math.floor((cached.expiresAt - Date.now()) / 1000);
    console.log(`[OAuth2] Using cached token (expires in ${timeUntilExpiry}s)`);
    return cached.accessToken;
  }

  console.log(`[OAuth2] Fetching token from ${config.tokenUrl}...`);
  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  // Only add scope if provided (some OAuth2 servers don't require it)
  if (config.scope) {
    params.append('scope', config.scope);
  }

  console.log(`[OAuth2] Fetching token from ${config.tokenUrl}...`);

  const response = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[OAuth2] Token fetch failed: ${response.status} ${response.statusText}`);
    console.error(`[OAuth2] Error details: ${errorText}`);
    throw new Error(`OAuth2 token fetch failed: ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error('OAuth2 response missing access_token field');
  }

  // Calculate expiration (default to 1 hour if not provided)
  const expiresIn = data.expires_in || 3600; // seconds
  const expiresAt = Date.now() + expiresIn * 1000;

  // Cache the token
  tokenCache.set(cacheKey, {
    accessToken: data.access_token,
    expiresAt,
    config,
  });

  console.log(`[OAuth2] Token fetched successfully (expires in ${expiresIn}s, cached)`);
  return data.access_token;
}

/**
 * Create Azure OpenAI-compatible client with OAuth2 authentication
 *
 * This function:
 * 1. Fetches OAuth2 access token using client credentials
 * 2. Creates Azure AI SDK client with the token
 * 3. Returns configured model instance
 *
 * @param config - Custom endpoint configuration
 * @returns Azure AI SDK model instance
 */
export async function createCustomLLMClient(config: CustomLLMEndpoint) {
  console.log(`[LLM Client] Creating custom client for ${config.baseURL}`);
  console.log(`[LLM Client] Model deployment: ${config.modelDeploymentName}`);

  // Fetch fresh OAuth2 token
  const accessToken = await getOAuth2Token(config.oauth2);

  // Create Azure-compatible client
  const azureClient = createAzure({
    baseURL: config.baseURL,
    apiKey: accessToken,
    apiVersion: config.apiVersion,
  });

  // Return model instance
  const model = azureClient(config.modelDeploymentName);

  console.log('[LLM Client] Custom client created successfully');
  return model;
}

/**
 * Validate custom endpoint configuration
 *
 * @param config - Custom endpoint configuration to validate
 * @returns Validation errors array (empty if valid)
 */
export function validateCustomEndpointConfig(config: CustomLLMEndpoint): string[] {
  const errors: string[] = [];

  if (!config.baseURL) {
    errors.push('Custom endpoint baseURL is required');
  }

  if (!config.modelDeploymentName) {
    errors.push('Custom endpoint modelDeploymentName is required');
  }

  if (!config.oauth2.tokenUrl) {
    errors.push('OAuth2 tokenUrl is required');
  }

  if (!config.oauth2.clientId) {
    errors.push('OAuth2 clientId is required');
  }

  if (!config.oauth2.clientSecret) {
    errors.push('OAuth2 clientSecret is required');
  }

  return errors;
}

/**
 * Clear token cache
 * Useful for testing and forcing token refresh
 */
export function clearTokenCache(): void {
  tokenCache.clear();
  console.log('[OAuth2] Token cache cleared');
}

/**
 * Get token cache statistics
 * Useful for debugging and monitoring
 *
 * @returns Cache statistics with size and expiration info
 */
export function getTokenCacheStats(): {
  size: number;
  entries: Array<{ key: string; expiresAt: number; expiresIn: number }>;
} {
  return {
    size: tokenCache.size,
    entries: Array.from(tokenCache.entries()).map(([key, entry]) => ({
      key,
      expiresAt: entry.expiresAt,
      expiresIn: Math.floor((entry.expiresAt - Date.now()) / 1000), // seconds until expiry
    })),
  };
}
