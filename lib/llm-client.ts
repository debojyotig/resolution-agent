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
 * OAuth2 token response from server
 */
export interface OAuth2TokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
}

/**
 * Cached token entry with expiration and optional refresh token
 */
interface CachedToken {
  accessToken: string;
  expiresAt: number; // Unix timestamp in milliseconds
  config: OAuth2Config;
  refreshToken?: string; // Optional refresh token for token renewal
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

  // Cache the token (including refresh_token if provided)
  tokenCache.set(cacheKey, {
    accessToken: data.access_token,
    expiresAt,
    config,
    refreshToken: data.refresh_token, // Store refresh token for future renewals
  });

  const refreshInfo = data.refresh_token ? ' (with refresh token)' : '';
  console.log(`[OAuth2] Token fetched successfully (expires in ${expiresIn}s, cached${refreshInfo})`);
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
 * Refresh OAuth2 access token using refresh_token grant
 *
 * @param config - OAuth2 configuration
 * @param refreshToken - Refresh token from previous authentication
 * @returns OAuth2 token response with new access token
 * @throws Error if refresh fails
 */
export async function refreshOAuth2Token(
  config: OAuth2Config,
  refreshToken: string
): Promise<OAuth2TokenResponse> {
  console.log(`[OAuth2] Refreshing token from ${config.tokenUrl}...`);

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const response = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[OAuth2] Token refresh failed: ${response.status} ${response.statusText}`);
    console.error(`[OAuth2] Error details: ${errorText}`);
    throw new Error(`OAuth2 token refresh failed: ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error('OAuth2 refresh response missing access_token');
  }

  console.log('[OAuth2] Token refreshed successfully');
  return data;
}

/**
 * Get OAuth2 token with automatic refresh support
 *
 * Flow:
 * 1. Check cache for valid token → return if found
 * 2. Try to refresh using cached refresh_token → return if successful
 * 3. Fall back to client credentials flow → return new token
 *
 * @param config - OAuth2 configuration
 * @param useRefresh - Enable automatic refresh (default: true)
 * @returns Access token string
 */
export async function getOAuth2TokenWithRefresh(
  config: OAuth2Config,
  useRefresh: boolean = true
): Promise<string> {
  const cacheKey = getCacheKey(config);
  const cached = tokenCache.get(cacheKey);

  // Try to use cached token
  if (cached && isCachedTokenValid(cached)) {
    const timeUntilExpiry = Math.floor((cached.expiresAt - Date.now()) / 1000);
    console.log(`[OAuth2] Using cached token (expires in ${timeUntilExpiry}s)`);
    return cached.accessToken;
  }

  // Try to refresh if refresh token available
  if (useRefresh && cached?.refreshToken) {
    try {
      console.log('[OAuth2] Cached token expired, attempting refresh...');
      const refreshed = await refreshOAuth2Token(config, cached.refreshToken);

      // Update cache with refreshed token
      const expiresIn = refreshed.expires_in || 3600;
      const expiresAt = Date.now() + expiresIn * 1000;

      tokenCache.set(cacheKey, {
        accessToken: refreshed.access_token,
        expiresAt,
        config,
        refreshToken: refreshed.refresh_token || cached.refreshToken, // Keep old refresh token if no new one
      });

      console.log(`[OAuth2] Token refreshed and cached (expires in ${expiresIn}s)`);
      return refreshed.access_token;
    } catch (error) {
      console.warn('[OAuth2] Token refresh failed, falling back to client credentials', error);
      // Fall through to fetch new token via client credentials
    }
  }

  // Fetch new token using client credentials flow
  console.log('[OAuth2] Fetching new token via client credentials...');
  return getOAuth2Token(config);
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
