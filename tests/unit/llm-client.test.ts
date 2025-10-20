import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getOAuth2Token,
  createCustomLLMClient,
  validateCustomEndpointConfig,
  clearTokenCache,
  getTokenCacheStats,
  refreshOAuth2Token,
  getOAuth2TokenWithRefresh,
  type OAuth2Config,
  type CustomLLMEndpoint,
  type OAuth2TokenResponse,
} from '@/lib/llm-client';

// Mock fetch globally
global.fetch = vi.fn();

describe('OAuth2 Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearTokenCache(); // Clear cache before each test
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

  describe('Token Caching', () => {
    const mockConfig: OAuth2Config = {
      tokenUrl: 'https://auth.example.com/oauth2/token',
      clientId: 'cache-test-client',
      clientSecret: 'cache-test-secret',
      scope: 'test.scope',
    };

    it('should cache tokens and reuse them on subsequent calls', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'cached-token-12345',
          expires_in: 3600,
        }),
      });
      global.fetch = mockFetch;

      // First call should fetch
      const token1 = await getOAuth2Token(mockConfig);
      expect(token1).toBe('cached-token-12345');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Second call should use cache (no additional fetch)
      const token2 = await getOAuth2Token(mockConfig);
      expect(token2).toBe('cached-token-12345');
      expect(mockFetch).toHaveBeenCalledTimes(1); // Still only 1 call

      // Third call should also use cache
      const token3 = await getOAuth2Token(mockConfig);
      expect(token3).toBe('cached-token-12345');
      expect(mockFetch).toHaveBeenCalledTimes(1); // Still only 1 call
    });

    it('should fetch new token when cache expires', async () => {
      // Mock Date.now to control time
      const originalDateNow = Date.now;
      const startTime = Date.now();
      let currentTime = startTime;
      Date.now = vi.fn(() => currentTime);

      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            access_token: 'token-1',
            expires_in: 700, // 11m40s
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            access_token: 'token-2',
            expires_in: 3600,
          }),
        });
      global.fetch = mockFetch;

      // First call fetches and caches (expires at +700s, buffer kicks in at +400s)
      const token1 = await getOAuth2Token(mockConfig);
      expect(token1).toBe('token-1');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Move forward 300 seconds (still valid: 400s remaining > 300s buffer)
      currentTime += 300 * 1000;

      // Second call should use cache
      const token1b = await getOAuth2Token(mockConfig);
      expect(token1b).toBe('token-1');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Move forward to within buffer (450 seconds total, only 250s left < 300s buffer)
      currentTime += 150 * 1000;

      // Third call should fetch new token (within buffer window)
      const token2 = await getOAuth2Token(mockConfig);
      expect(token2).toBe('token-2');
      expect(mockFetch).toHaveBeenCalledTimes(2); // New fetch happened

      // Restore Date.now
      Date.now = originalDateNow;
    });

    it('should use different cache entries for different configurations', async () => {
      const mockFetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: async () => ({
            access_token: `token-${Math.random()}`,
            expires_in: 3600,
          }),
        })
      );
      global.fetch = mockFetch;

      const config1 = {
        tokenUrl: 'https://auth1.example.com/token',
        clientId: 'client1',
        clientSecret: 'secret1',
      };

      const config2 = {
        tokenUrl: 'https://auth2.example.com/token',
        clientId: 'client2',
        clientSecret: 'secret2',
      };

      // Fetch tokens for both configs
      const token1 = await getOAuth2Token(config1);
      const token2 = await getOAuth2Token(config2);

      expect(mockFetch).toHaveBeenCalledTimes(2); // Two different fetches
      expect(token1).not.toBe(token2); // Different tokens

      // Verify both are cached (no new fetches)
      await getOAuth2Token(config1);
      await getOAuth2Token(config2);
      expect(mockFetch).toHaveBeenCalledTimes(2); // Still only 2 fetches
    });

    it('should clear cache when clearTokenCache is called', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'fresh-token',
          expires_in: 3600,
        }),
      });
      global.fetch = mockFetch;

      // Fetch and cache token
      await getOAuth2Token(mockConfig);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Verify cache is used
      await getOAuth2Token(mockConfig);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Clear cache
      clearTokenCache();

      // Should fetch again after clearing
      await getOAuth2Token(mockConfig);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should return cache statistics', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'stats-token',
          expires_in: 3600,
        }),
      });
      global.fetch = mockFetch;

      // Initially empty cache
      let stats = getTokenCacheStats();
      expect(stats.size).toBe(0);
      expect(stats.entries).toEqual([]);

      // Fetch token to populate cache
      await getOAuth2Token(mockConfig);

      // Check stats
      stats = getTokenCacheStats();
      expect(stats.size).toBe(1);
      expect(stats.entries.length).toBe(1);
      expect(stats.entries[0].key).toContain('auth.example.com');
      expect(stats.entries[0].key).toContain('cache-test-client');
      expect(stats.entries[0].expiresIn).toBeGreaterThan(0);
      expect(stats.entries[0].expiresIn).toBeLessThanOrEqual(3600);
    });

    it('should respect 5-minute expiry buffer', async () => {
      const originalDateNow = Date.now;
      const startTime = Date.now();
      let currentTime = startTime;
      Date.now = vi.fn(() => currentTime);

      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            access_token: 'buffer-token-1',
            expires_in: 600, // 10 minutes
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            access_token: 'buffer-token-2',
            expires_in: 3600,
          }),
        });
      global.fetch = mockFetch;

      // Fetch token (expires in 10 minutes = 600s)
      const token1 = await getOAuth2Token(mockConfig);
      expect(token1).toBe('buffer-token-1');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Move forward 200 seconds (still outside 5-min buffer: 400s remaining > 300s buffer)
      currentTime += 200 * 1000;

      const token2 = await getOAuth2Token(mockConfig);
      expect(token2).toBe('buffer-token-1'); // Still cached
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Move forward to within buffer (350 seconds total, only 250s left < 300s buffer)
      currentTime += 150 * 1000;

      const token3 = await getOAuth2Token(mockConfig);
      expect(token3).toBe('buffer-token-2'); // New fetch due to buffer
      expect(mockFetch).toHaveBeenCalledTimes(2);

      // Restore Date.now
      Date.now = originalDateNow;
    });
  });

  describe('Token Refresh Flow', () => {
    const mockConfig: OAuth2Config = {
      tokenUrl: 'https://auth.example.com/oauth2/token',
      clientId: 'refresh-test-client',
      clientSecret: 'refresh-test-secret',
    };

    describe('refreshOAuth2Token', () => {
      it('should successfully refresh token with refresh_token grant', async () => {
        const mockResponse: OAuth2TokenResponse = {
          access_token: 'refreshed-token-abc123',
          expires_in: 3600,
          refresh_token: 'new-refresh-token-xyz',
          token_type: 'Bearer',
        };

        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => mockResponse,
        });

        const result = await refreshOAuth2Token(mockConfig, 'old-refresh-token');

        expect(result.access_token).toBe('refreshed-token-abc123');
        expect(result.refresh_token).toBe('new-refresh-token-xyz');
        expect(result.expires_in).toBe(3600);
        expect(global.fetch).toHaveBeenCalledTimes(1);

        // Verify refresh_token grant parameters
        const fetchCall = (global.fetch as any).mock.calls[0];
        expect(fetchCall[0]).toBe('https://auth.example.com/oauth2/token');
        const bodyParams = new URLSearchParams(fetchCall[1].body);
        expect(bodyParams.get('grant_type')).toBe('refresh_token');
        expect(bodyParams.get('refresh_token')).toBe('old-refresh-token');
        expect(bodyParams.get('client_id')).toBe('refresh-test-client');
        expect(bodyParams.get('client_secret')).toBe('refresh-test-secret');
      });

      it('should throw error when refresh fails with 401', async () => {
        (global.fetch as any).mockResolvedValueOnce({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          text: async () => 'Invalid refresh token',
        });

        await expect(
          refreshOAuth2Token(mockConfig, 'invalid-refresh-token')
        ).rejects.toThrow('OAuth2 token refresh failed: Unauthorized');
      });

      it('should throw error when access_token missing in response', async () => {
        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            token_type: 'Bearer',
            // missing access_token
          }),
        });

        await expect(
          refreshOAuth2Token(mockConfig, 'valid-refresh-token')
        ).rejects.toThrow('OAuth2 refresh response missing access_token');
      });
    });

    describe('getOAuth2TokenWithRefresh', () => {
      it('should use cached token when valid', async () => {
        const mockFetch = vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            access_token: 'initial-token',
            expires_in: 3600,
            refresh_token: 'refresh-abc',
          }),
        });
        global.fetch = mockFetch;

        // First call fetches and caches
        const token1 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token1).toBe('initial-token');
        expect(mockFetch).toHaveBeenCalledTimes(1);

        // Second call uses cache
        const token2 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token2).toBe('initial-token');
        expect(mockFetch).toHaveBeenCalledTimes(1); // No additional fetch
      });

      it('should refresh token when expired and refresh_token available', async () => {
        const originalDateNow = Date.now;
        const startTime = Date.now();
        let currentTime = startTime;
        Date.now = vi.fn(() => currentTime);

        const mockFetch = vi
          .fn()
          .mockResolvedValueOnce({
            // Initial client credentials response
            ok: true,
            json: async () => ({
              access_token: 'initial-token',
              expires_in: 600, // 10 minutes
              refresh_token: 'refresh-token-123',
            }),
          })
          .mockResolvedValueOnce({
            // Refresh response
            ok: true,
            json: async () => ({
              access_token: 'refreshed-token',
              expires_in: 3600,
              refresh_token: 'new-refresh-token-456',
            }),
          });
        global.fetch = mockFetch;

        // Initial fetch
        const token1 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token1).toBe('initial-token');
        expect(mockFetch).toHaveBeenCalledTimes(1);

        // Move time forward past expiry + buffer
        currentTime += 700 * 1000; // 11m40s later

        // Should trigger refresh (not client credentials)
        const token2 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token2).toBe('refreshed-token');
        expect(mockFetch).toHaveBeenCalledTimes(2);

        // Verify refresh_token was used
        const refreshCall = mockFetch.mock.calls[1];
        const bodyParams = new URLSearchParams(refreshCall[1].body);
        expect(bodyParams.get('grant_type')).toBe('refresh_token');
        expect(bodyParams.get('refresh_token')).toBe('refresh-token-123');

        // Restore Date.now
        Date.now = originalDateNow;
      });

      it('should fall back to client credentials when refresh fails', async () => {
        const originalDateNow = Date.now;
        const startTime = Date.now();
        let currentTime = startTime;
        Date.now = vi.fn(() => currentTime);

        const mockFetch = vi
          .fn()
          .mockResolvedValueOnce({
            // Initial client credentials
            ok: true,
            json: async () => ({
              access_token: 'initial-token',
              expires_in: 600,
              refresh_token: 'refresh-token-xyz',
            }),
          })
          .mockResolvedValueOnce({
            // Failed refresh
            ok: false,
            status: 401,
            statusText: 'Unauthorized',
            text: async () => 'Refresh token expired',
          })
          .mockResolvedValueOnce({
            // Fallback client credentials
            ok: true,
            json: async () => ({
              access_token: 'new-client-creds-token',
              expires_in: 3600,
            }),
          });
        global.fetch = mockFetch;

        // Initial fetch
        const token1 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token1).toBe('initial-token');

        // Move past expiry
        currentTime += 700 * 1000;

        // Should try refresh (fail) then fallback to client credentials
        const token2 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token2).toBe('new-client-creds-token');
        expect(mockFetch).toHaveBeenCalledTimes(3);

        // Verify fallback used client_credentials grant
        const fallbackCall = mockFetch.mock.calls[2];
        const bodyParams = new URLSearchParams(fallbackCall[1].body);
        expect(bodyParams.get('grant_type')).toBe('client_credentials');

        // Restore Date.now
        Date.now = originalDateNow;
      });

      it('should use client credentials when no refresh_token available', async () => {
        const originalDateNow = Date.now;
        const startTime = Date.now();
        let currentTime = startTime;
        Date.now = vi.fn(() => currentTime);

        const mockFetch = vi
          .fn()
          .mockResolvedValueOnce({
            // Initial response WITHOUT refresh_token
            ok: true,
            json: async () => ({
              access_token: 'initial-token-no-refresh',
              expires_in: 600,
              // No refresh_token provided
            }),
          })
          .mockResolvedValueOnce({
            // Second client credentials call
            ok: true,
            json: async () => ({
              access_token: 'second-token',
              expires_in: 3600,
            }),
          });
        global.fetch = mockFetch;

        // Initial fetch
        const token1 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token1).toBe('initial-token-no-refresh');

        // Move past expiry
        currentTime += 700 * 1000;

        // Should fetch new token via client credentials (not refresh)
        const token2 = await getOAuth2TokenWithRefresh(mockConfig);
        expect(token2).toBe('second-token');
        expect(mockFetch).toHaveBeenCalledTimes(2);

        // Both calls should be client_credentials
        const call1Params = new URLSearchParams(mockFetch.mock.calls[0][1].body);
        const call2Params = new URLSearchParams(mockFetch.mock.calls[1][1].body);
        expect(call1Params.get('grant_type')).toBe('client_credentials');
        expect(call2Params.get('grant_type')).toBe('client_credentials');

        // Restore Date.now
        Date.now = originalDateNow;
      });

      it('should respect useRefresh parameter', async () => {
        const originalDateNow = Date.now;
        const startTime = Date.now();
        let currentTime = startTime;
        Date.now = vi.fn(() => currentTime);

        const mockFetch = vi
          .fn()
          .mockResolvedValueOnce({
            ok: true,
            json: async () => ({
              access_token: 'initial-token',
              expires_in: 600,
              refresh_token: 'refresh-available',
            }),
          })
          .mockResolvedValueOnce({
            ok: true,
            json: async () => ({
              access_token: 'new-client-creds-token',
              expires_in: 3600,
            }),
          });
        global.fetch = mockFetch;

        // Initial fetch
        await getOAuth2TokenWithRefresh(mockConfig);

        // Move past expiry
        currentTime += 700 * 1000;

        // Call with useRefresh=false (should skip refresh attempt)
        const token2 = await getOAuth2TokenWithRefresh(mockConfig, false);
        expect(token2).toBe('new-client-creds-token');
        expect(mockFetch).toHaveBeenCalledTimes(2);

        // Second call should be client_credentials (not refresh)
        const call2Params = new URLSearchParams(mockFetch.mock.calls[1][1].body);
        expect(call2Params.get('grant_type')).toBe('client_credentials');

        // Restore Date.now
        Date.now = originalDateNow;
      });
    });
  });
});
