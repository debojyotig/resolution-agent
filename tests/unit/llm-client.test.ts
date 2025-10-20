import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getOAuth2Token,
  createCustomLLMClient,
  validateCustomEndpointConfig,
  type OAuth2Config,
  type CustomLLMEndpoint,
} from '@/lib/llm-client';

// Mock fetch globally
global.fetch = vi.fn();

describe('OAuth2 Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('getOAuth2Token', () => {
    const mockOAuth2Config: OAuth2Config = {
      tokenUrl: 'https://auth.example.com/oauth2/token',
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
      scope: 'https://cognitiveservices.azure.com/.default',
    };

    it('should successfully fetch OAuth2 token with all parameters', async () => {
      const mockResponse = {
        access_token: 'mock-access-token-12345',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const token = await getOAuth2Token(mockOAuth2Config);

      expect(token).toBe('mock-access-token-12345');
      expect(global.fetch).toHaveBeenCalledTimes(1);

      const fetchCall = (global.fetch as any).mock.calls[0];
      expect(fetchCall[0]).toBe('https://auth.example.com/oauth2/token');
      expect(fetchCall[1].method).toBe('POST');
      expect(fetchCall[1].headers['Content-Type']).toBe(
        'application/x-www-form-urlencoded'
      );

      const bodyParams = new URLSearchParams(fetchCall[1].body);
      expect(bodyParams.get('grant_type')).toBe('client_credentials');
      expect(bodyParams.get('client_id')).toBe('test-client-id');
      expect(bodyParams.get('client_secret')).toBe('test-client-secret');
      expect(bodyParams.get('scope')).toBe(
        'https://cognitiveservices.azure.com/.default'
      );
    });

    it('should fetch token without optional scope parameter', async () => {
      const configWithoutScope: OAuth2Config = {
        tokenUrl: 'https://auth.example.com/oauth2/token',
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
      };

      const mockResponse = {
        access_token: 'mock-access-token-67890',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const token = await getOAuth2Token(configWithoutScope);

      expect(token).toBe('mock-access-token-67890');

      const fetchCall = (global.fetch as any).mock.calls[0];
      const bodyParams = new URLSearchParams(fetchCall[1].body);
      expect(bodyParams.has('scope')).toBe(false);
    });

    it('should throw error when token fetch fails with 401 Unauthorized', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: async () => 'Invalid client credentials',
      });

      await expect(getOAuth2Token(mockOAuth2Config)).rejects.toThrow(
        'OAuth2 token fetch failed: Unauthorized'
      );
    });

    it('should throw error when token fetch fails with 403 Forbidden', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        text: async () => 'Access denied',
      });

      await expect(getOAuth2Token(mockOAuth2Config)).rejects.toThrow(
        'OAuth2 token fetch failed: Forbidden'
      );
    });

    it('should throw error when response is missing access_token', async () => {
      const mockResponseWithoutToken = {
        token_type: 'Bearer',
        expires_in: 3600,
        // access_token is missing
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponseWithoutToken,
      });

      // The implementation throws an error when access_token is missing
      await expect(getOAuth2Token(mockOAuth2Config)).rejects.toThrow(
        'OAuth2 response missing access_token field'
      );
    });

    it('should throw error when network request fails', async () => {
      (global.fetch as any).mockRejectedValueOnce(
        new Error('Network error: ECONNREFUSED')
      );

      await expect(getOAuth2Token(mockOAuth2Config)).rejects.toThrow(
        'Network error: ECONNREFUSED'
      );
    });
  });

  describe('validateCustomEndpointConfig', () => {
    const validConfig: CustomLLMEndpoint = {
      baseURL: 'https://example.openai.azure.com',
      apiVersion: '2024-02-01',
      modelDeploymentName: 'gpt-4-deployment',
      oauth2: {
        tokenUrl: 'https://auth.example.com/oauth2/token',
        clientId: 'valid-client-id',
        clientSecret: 'valid-client-secret',
        scope: 'https://cognitiveservices.azure.com/.default',
      },
    };

    it('should return empty array for valid configuration', () => {
      const errors = validateCustomEndpointConfig(validConfig);
      expect(errors).toEqual([]);
    });

    it('should return error when baseURL is missing', () => {
      const invalidConfig = { ...validConfig, baseURL: '' };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors).toContain('Custom endpoint baseURL is required');
    });

    it('should return error when modelDeploymentName is missing', () => {
      const invalidConfig = { ...validConfig, modelDeploymentName: '' };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors).toContain('Custom endpoint modelDeploymentName is required');
    });

    it('should return error when OAuth2 tokenUrl is missing', () => {
      const invalidConfig = {
        ...validConfig,
        oauth2: { ...validConfig.oauth2, tokenUrl: '' },
      };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors).toContain('OAuth2 tokenUrl is required');
    });

    it('should return error when OAuth2 clientId is missing', () => {
      const invalidConfig = {
        ...validConfig,
        oauth2: { ...validConfig.oauth2, clientId: '' },
      };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors).toContain('OAuth2 clientId is required');
    });

    it('should return error when OAuth2 clientSecret is missing', () => {
      const invalidConfig = {
        ...validConfig,
        oauth2: { ...validConfig.oauth2, clientSecret: '' },
      };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors).toContain('OAuth2 clientSecret is required');
    });

    it('should return multiple errors when multiple fields are missing', () => {
      const invalidConfig: CustomLLMEndpoint = {
        baseURL: '',
        apiVersion: '2024-02-01',
        modelDeploymentName: '',
        oauth2: {
          tokenUrl: '',
          clientId: '',
          clientSecret: 'valid-secret',
        },
      };
      const errors = validateCustomEndpointConfig(invalidConfig);
      expect(errors.length).toBe(4);
      expect(errors).toContain('Custom endpoint baseURL is required');
      expect(errors).toContain('Custom endpoint modelDeploymentName is required');
      expect(errors).toContain('OAuth2 tokenUrl is required');
      expect(errors).toContain('OAuth2 clientId is required');
    });

    it('should validate configuration with optional scope missing', () => {
      const configWithoutScope: CustomLLMEndpoint = {
        baseURL: 'https://example.openai.azure.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4-deployment',
        oauth2: {
          tokenUrl: 'https://auth.example.com/oauth2/token',
          clientId: 'valid-client-id',
          clientSecret: 'valid-client-secret',
        },
      };

      const errors = validateCustomEndpointConfig(configWithoutScope);
      expect(errors).toEqual([]);
    });
  });

  describe('createCustomLLMClient', () => {
    const mockConfig: CustomLLMEndpoint = {
      baseURL: 'https://example.openai.azure.com',
      apiVersion: '2024-02-01',
      modelDeploymentName: 'gpt-4-deployment',
      oauth2: {
        tokenUrl: 'https://auth.example.com/oauth2/token',
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        scope: 'https://cognitiveservices.azure.com/.default',
      },
    };

    it('should successfully create custom LLM client with valid config', async () => {
      const mockResponse = {
        access_token: 'mock-access-token-abcdef',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const client = await createCustomLLMClient(mockConfig);

      expect(client).toBeDefined();
      expect(global.fetch).toHaveBeenCalledTimes(1);

      // Verify OAuth2 token was fetched
      const fetchCall = (global.fetch as any).mock.calls[0];
      expect(fetchCall[0]).toBe('https://auth.example.com/oauth2/token');
    });

    it('should propagate OAuth2 token fetch errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: async () => 'Invalid credentials',
      });

      await expect(createCustomLLMClient(mockConfig)).rejects.toThrow(
        'OAuth2 token fetch failed: Unauthorized'
      );
    });

    it('should handle network failures during client creation', async () => {
      (global.fetch as any).mockRejectedValueOnce(
        new Error('Network timeout')
      );

      await expect(createCustomLLMClient(mockConfig)).rejects.toThrow(
        'Network timeout'
      );
    });

    it('should handle missing access_token in OAuth2 response', async () => {
      const mockResponse = {
        token_type: 'Bearer',
        expires_in: 3600,
        // missing access_token
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await expect(createCustomLLMClient(mockConfig)).rejects.toThrow(
        'OAuth2 response missing access_token field'
      );
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complete OAuth2 flow with Azure OpenAI endpoint', async () => {
      const azureConfig: CustomLLMEndpoint = {
        baseURL: 'https://myorg.openai.azure.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4-turbo',
        oauth2: {
          tokenUrl: 'https://login.microsoftonline.com/tenant-id/oauth2/v2.0/token',
          clientId: 'azure-client-id',
          clientSecret: 'azure-client-secret',
          scope: 'https://cognitiveservices.azure.com/.default',
        },
      };

      const mockTokenResponse = {
        access_token: 'azure-token-xyz789',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockTokenResponse,
      });

      const client = await createCustomLLMClient(azureConfig);

      expect(client).toBeDefined();
      expect(global.fetch).toHaveBeenCalledWith(
        'https://login.microsoftonline.com/tenant-id/oauth2/v2.0/token',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
      );

      const bodyParams = new URLSearchParams(
        (global.fetch as any).mock.calls[0][1].body
      );
      expect(bodyParams.get('grant_type')).toBe('client_credentials');
      expect(bodyParams.get('client_id')).toBe('azure-client-id');
      expect(bodyParams.get('client_secret')).toBe('azure-client-secret');
      expect(bodyParams.get('scope')).toBe(
        'https://cognitiveservices.azure.com/.default'
      );
    });
  });
});
