/**
 * LLM Client with OAuth2 Support
 *
 * Enables custom OAuth2-protected Azure OpenAI-compatible endpoints for enterprise deployments.
 *
 * Use Case: Organizations that expose LLMs via custom gateways with OAuth2 authentication
 * can use this module to integrate with Resolution Agent.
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
 * Custom LLM Endpoint Configuration (Azure OpenAI compatible)
 */
export interface CustomLLMEndpoint {
  baseURL: string;
  apiVersion: string;
  modelDeploymentName: string;
  oauth2: OAuth2Config;
}

/**
 * Fetch OAuth2 access token using client credentials flow
 *
 * @param config - OAuth2 configuration
 * @returns Access token string
 * @throws Error if token fetch fails
 */
export async function getOAuth2Token(config: OAuth2Config): Promise<string> {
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

  console.log('[OAuth2] Token fetched successfully');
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
