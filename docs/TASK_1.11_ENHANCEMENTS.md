# Task 1.11 Enhancements: Custom LLM Endpoint - Complete Implementation

**Created**: 2025-10-20
**Status**: In Progress
**Estimated Time**: 6-8 hours

## Overview

This document outlines the remaining enhancements for Task 1.11 (Custom LLM Endpoint with OAuth2 Support). The core implementation is complete, and this covers the production-ready features.

## Completed (Core Implementation)

✅ OAuth2 client credentials flow (`lib/llm-client.ts`)
✅ Configuration system with validation (`config/settings.ts`)
✅ Chat API integration (`app/api/chat/route.ts`)
✅ Environment variable documentation (`.env.example`)
✅ Implementation plan documentation (`docs/IMPLEMENTATION_PLAN.md`)

## Remaining Enhancements

### 1. Settings Panel UI for Custom Endpoint (1 hour)

**Objective**: Display custom endpoint configuration in the SettingsPanel UI

**Files to Modify**:
- `components/SettingsPanel.tsx`
- `app/api/config/route.ts`

**Implementation**:

```typescript
// app/api/config/route.ts - Add custom endpoint to response
export async function GET() {
  const settings = getSettings();

  const config = {
    // ... existing fields
    llmProvider: settings.llmProvider,
    customEndpoint: settings.llmProvider === 'custom' ? {
      baseURL: settings.customEndpoint?.baseURL || '',
      apiVersion: settings.customEndpoint?.apiVersion || '',
      modelDeploymentName: settings.customEndpoint?.modelDeploymentName || '',
      oauth2TokenUrl: settings.customEndpoint?.oauth2TokenUrl || '',
      hasOAuth2ClientId: !!settings.customEndpoint?.oauth2ClientId,
      hasOAuth2ClientSecret: !!settings.customEndpoint?.oauth2ClientSecret,
      oauth2Scope: settings.customEndpoint?.oauth2Scope,
    } : null,
  };

  return NextResponse.json(config);
}
```

```typescript
// components/SettingsPanel.tsx - Add Custom Endpoint section
{config.llmProvider === 'custom' && config.customEndpoint && (
  <>
    <Separator />
    <div className="space-y-3">
      <Label className="text-base font-semibold">Custom LLM Endpoint</Label>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-sm text-muted-foreground">Base URL</Label>
          <Input value={config.customEndpoint.baseURL} disabled className="bg-muted font-mono text-xs" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm text-muted-foreground">API Version</Label>
          <Input value={config.customEndpoint.apiVersion} disabled className="bg-muted" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm text-muted-foreground">Model Deployment</Label>
          <Input value={config.customEndpoint.modelDeploymentName} disabled className="bg-muted" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm text-muted-foreground">OAuth2 Token URL</Label>
          <Input value={config.customEndpoint.oauth2TokenUrl} disabled className="bg-muted font-mono text-xs" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">OAuth2 Client ID</span>
          {config.customEndpoint.hasOAuth2ClientId ? (
            <Badge variant="default" className="bg-green-600">
              <CheckCircle className="w-3 h-3 mr-1" />
              Configured
            </Badge>
          ) : (
            <Badge variant="destructive">
              <XCircle className="w-3 h-3 mr-1" />
              Missing
            </Badge>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">OAuth2 Client Secret</span>
          {config.customEndpoint.hasOAuth2ClientSecret ? (
            <Badge variant="default" className="bg-green-600">
              <CheckCircle className="w-3 h-3 mr-1" />
              Configured
            </Badge>
          ) : (
            <Badge variant="destructive">
              <XCircle className="w-3 h-3 mr-1" />
              Missing
            </Badge>
          )}
        </div>
        {config.customEndpoint.oauth2Scope && (
          <div className="space-y-1.5">
            <Label className="text-sm text-muted-foreground">OAuth2 Scope</Label>
            <Input value={config.customEndpoint.oauth2Scope} disabled className="bg-muted font-mono text-xs" />
          </div>
        )}
      </div>
    </div>
  </>
)}
```

**Acceptance Criteria**:
- Settings panel shows custom endpoint section when `LLM_PROVIDER=custom`
- All custom endpoint fields displayed (base URL, API version, model, OAuth2 config)
- OAuth2 credentials shown as configured/missing (no actual secrets exposed)
- Clean, organized UI matching existing settings panel style

---

### 2. Unit Tests for OAuth2 Client (1.5 hours)

**Objective**: Comprehensive unit tests for `lib/llm-client.ts`

**File to Create**: `tests/unit/llm-client.test.ts`

**Implementation**:

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getOAuth2Token, createCustomLLMClient, validateCustomEndpointConfig } from '@/lib/llm-client';

describe('OAuth2 Client', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('getOAuth2Token', () => {
    it('should fetch OAuth2 token successfully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ access_token: 'mock-token-12345' }),
      });

      const token = await getOAuth2Token({
        tokenUrl: 'https://auth.example.com/token',
        clientId: 'test-client',
        clientSecret: 'test-secret',
        scope: 'api.read',
      });

      expect(token).toBe('mock-token-12345');
      expect(global.fetch).toHaveBeenCalledWith(
        'https://auth.example.com/token',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
      );
    });

    it('should handle missing scope parameter', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ access_token: 'token-without-scope' }),
      });

      const token = await getOAuth2Token({
        tokenUrl: 'https://auth.example.com/token',
        clientId: 'client',
        clientSecret: 'secret',
      });

      expect(token).toBe('token-without-scope');
    });

    it('should throw error on failed token fetch', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        statusText: 'Unauthorized',
        status: 401,
        text: async () => 'Invalid credentials',
      });

      await expect(
        getOAuth2Token({
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'bad-client',
          clientSecret: 'bad-secret',
        })
      ).rejects.toThrow('OAuth2 token fetch failed: Unauthorized');
    });

    it('should throw error if access_token missing in response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ token_type: 'Bearer' }), // Missing access_token
      });

      await expect(
        getOAuth2Token({
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'client',
          clientSecret: 'secret',
        })
      ).rejects.toThrow('OAuth2 response missing access_token field');
    });

    it('should include all required OAuth2 parameters', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ access_token: 'token' }),
      });
      global.fetch = mockFetch;

      await getOAuth2Token({
        tokenUrl: 'https://auth.example.com/token',
        clientId: 'my-client',
        clientSecret: 'my-secret',
        scope: 'read write',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = fetchCall[1].body as string;

      expect(body).toContain('grant_type=client_credentials');
      expect(body).toContain('client_id=my-client');
      expect(body).toContain('client_secret=my-secret');
      expect(body).toContain('scope=read+write');
    });
  });

  describe('validateCustomEndpointConfig', () => {
    it('should return empty array for valid config', () => {
      const config = {
        baseURL: 'https://api.example.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4',
        oauth2: {
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'client',
          clientSecret: 'secret',
        },
      };

      const errors = validateCustomEndpointConfig(config);
      expect(errors).toEqual([]);
    });

    it('should return errors for missing baseURL', () => {
      const config = {
        baseURL: '',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4',
        oauth2: {
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'client',
          clientSecret: 'secret',
        },
      };

      const errors = validateCustomEndpointConfig(config);
      expect(errors).toContain('Custom endpoint baseURL is required');
    });

    it('should return errors for missing OAuth2 credentials', () => {
      const config = {
        baseURL: 'https://api.example.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4',
        oauth2: {
          tokenUrl: '',
          clientId: '',
          clientSecret: '',
        },
      };

      const errors = validateCustomEndpointConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors).toContain('OAuth2 tokenUrl is required');
      expect(errors).toContain('OAuth2 clientId is required');
      expect(errors).toContain('OAuth2 clientSecret is required');
    });

    it('should return all validation errors at once', () => {
      const config = {
        baseURL: '',
        apiVersion: '2024-02-01',
        modelDeploymentName: '',
        oauth2: {
          tokenUrl: '',
          clientId: '',
          clientSecret: '',
        },
      };

      const errors = validateCustomEndpointConfig(config);
      expect(errors.length).toBe(5); // All fields missing
    });
  });

  describe('createCustomLLMClient', () => {
    it('should create client with valid configuration', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ access_token: 'valid-token' }),
      });

      const config = {
        baseURL: 'https://api.example.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4-deployment',
        oauth2: {
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'client',
          clientSecret: 'secret',
          scope: 'api.read',
        },
      };

      // Should not throw
      const model = await createCustomLLMClient(config);
      expect(model).toBeDefined();
    });

    it('should fail if OAuth2 token fetch fails', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        statusText: 'Unauthorized',
        text: async () => 'Bad credentials',
      });

      const config = {
        baseURL: 'https://api.example.com',
        apiVersion: '2024-02-01',
        modelDeploymentName: 'gpt-4',
        oauth2: {
          tokenUrl: 'https://auth.example.com/token',
          clientId: 'bad-client',
          clientSecret: 'bad-secret',
        },
      };

      await expect(createCustomLLMClient(config)).rejects.toThrow('OAuth2 token fetch failed');
    });
  });
});
```

**Acceptance Criteria**:
- All OAuth2 token fetch scenarios tested (success, failure, missing fields)
- Validation logic tested comprehensively
- Edge cases covered (missing scope, invalid responses, network errors)
- All tests pass with 100% coverage of `lib/llm-client.ts`

---

### 3. Token Caching with Expiration (2 hours)

**Objective**: Cache OAuth2 tokens to avoid fetching on every request

**Files to Modify**: `lib/llm-client.ts`

**Implementation**:

```typescript
// Token cache with expiration tracking
interface TokenCacheEntry {
  accessToken: string;
  expiresAt: number; // Unix timestamp in milliseconds
  config: OAuth2Config; // Store config for cache key
}

const tokenCache = new Map<string, TokenCacheEntry>();

// Generate cache key from OAuth2 config
function getCacheKey(config: OAuth2Config): string {
  return `${config.tokenUrl}:${config.clientId}:${config.scope || ''}`;
}

// Check if cached token is still valid (with 5-minute buffer)
function isCachedTokenValid(entry: TokenCacheEntry): boolean {
  const now = Date.now();
  const bufferMs = 5 * 60 * 1000; // 5 minutes
  return entry.expiresAt - bufferMs > now;
}

export async function getOAuth2Token(config: OAuth2Config): Promise<string> {
  // Check cache first
  const cacheKey = getCacheKey(config);
  const cached = tokenCache.get(cacheKey);

  if (cached && isCachedTokenValid(cached)) {
    console.log('[OAuth2] Using cached token');
    return cached.accessToken;
  }

  console.log('[OAuth2] Fetching fresh token from', config.tokenUrl);

  // Fetch new token
  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  if (config.scope) {
    params.append('scope', config.scope);
  }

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

  console.log(`[OAuth2] Token cached (expires in ${expiresIn} seconds)`);

  return data.access_token;
}

// Clear cache (useful for testing)
export function clearTokenCache(): void {
  tokenCache.clear();
  console.log('[OAuth2] Token cache cleared');
}

// Get cache statistics (for debugging)
export function getTokenCacheStats(): { size: number; entries: Array<{ key: string; expiresAt: number }> } {
  return {
    size: tokenCache.size,
    entries: Array.from(tokenCache.entries()).map(([key, entry]) => ({
      key,
      expiresAt: entry.expiresAt,
    })),
  };
}
```

**Unit Tests for Caching**:

```typescript
describe('Token Caching', () => {
  beforeEach(() => {
    clearTokenCache();
  });

  it('should cache tokens and reuse them', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'cached-token', expires_in: 3600 }),
    });
    global.fetch = mockFetch;

    const config = {
      tokenUrl: 'https://auth.example.com/token',
      clientId: 'client',
      clientSecret: 'secret',
    };

    // First call should fetch
    const token1 = await getOAuth2Token(config);
    expect(token1).toBe('cached-token');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Second call should use cache
    const token2 = await getOAuth2Token(config);
    expect(token2).toBe('cached-token');
    expect(mockFetch).toHaveBeenCalledTimes(1); // Still only 1 call
  });

  it('should fetch new token when cache expires', async () => {
    const mockFetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: 'token1', expires_in: 0 }), // Immediate expiry
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: 'token2', expires_in: 3600 }),
      });
    global.fetch = mockFetch;

    const config = {
      tokenUrl: 'https://auth.example.com/token',
      clientId: 'client',
      clientSecret: 'secret',
    };

    const token1 = await getOAuth2Token(config);
    expect(token1).toBe('token1');

    // Wait for cache to expire
    await new Promise(resolve => setTimeout(resolve, 100));

    const token2 = await getOAuth2Token(config);
    expect(token2).toBe('token2');
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('should handle different cache keys for different configs', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: 'token-client1', expires_in: 3600 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: 'token-client2', expires_in: 3600 }),
      });

    const config1 = {
      tokenUrl: 'https://auth.example.com/token',
      clientId: 'client1',
      clientSecret: 'secret1',
    };

    const config2 = {
      tokenUrl: 'https://auth.example.com/token',
      clientId: 'client2',
      clientSecret: 'secret2',
    };

    const token1 = await getOAuth2Token(config1);
    const token2 = await getOAuth2Token(config2);

    expect(token1).toBe('token-client1');
    expect(token2).toBe('token-client2');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
```

**Acceptance Criteria**:
- Tokens cached with configurable expiration
- Cache hit logs "Using cached token"
- Cache miss fetches fresh token
- 5-minute buffer before expiration
- Different credentials cached separately
- Cache can be cleared for testing

---

### 4. Token Refresh Flow Support (1.5 hours)

**Objective**: Support OAuth2 refresh token flow for long-lived sessions

**Implementation**:

```typescript
export interface OAuth2ConfigWithRefresh extends OAuth2Config {
  refreshToken?: string;
  useRefreshToken?: boolean;
}

export interface OAuth2TokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
}

// Enhanced cache entry with refresh token
interface TokenCacheEntryWithRefresh extends TokenCacheEntry {
  refreshToken?: string;
}

export async function refreshOAuth2Token(
  config: OAuth2ConfigWithRefresh,
  refreshToken: string
): Promise<OAuth2TokenResponse> {
  console.log('[OAuth2] Refreshing token...');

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
    throw new Error(`OAuth2 token refresh failed: ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error('OAuth2 refresh response missing access_token');
  }

  console.log('[OAuth2] Token refreshed successfully');
  return data;
}

// Enhanced getOAuth2Token with refresh support
export async function getOAuth2TokenWithRefresh(
  config: OAuth2ConfigWithRefresh
): Promise<string> {
  const cacheKey = getCacheKey(config);
  const cached = tokenCache.get(cacheKey) as TokenCacheEntryWithRefresh | undefined;

  // Try to use cached token
  if (cached && isCachedTokenValid(cached)) {
    console.log('[OAuth2] Using cached token');
    return cached.accessToken;
  }

  // Try to refresh if refresh token available
  if (cached?.refreshToken && config.useRefreshToken) {
    try {
      const refreshed = await refreshOAuth2Token(config, cached.refreshToken);

      // Update cache with new token
      const expiresIn = refreshed.expires_in || 3600;
      const expiresAt = Date.now() + expiresIn * 1000;

      tokenCache.set(cacheKey, {
        accessToken: refreshed.access_token,
        expiresAt,
        config,
        refreshToken: refreshed.refresh_token || cached.refreshToken,
      });

      return refreshed.access_token;
    } catch (error) {
      console.warn('[OAuth2] Token refresh failed, fetching new token', error);
      // Fall through to fetch new token
    }
  }

  // Fetch new token (standard client credentials flow)
  return getOAuth2Token(config);
}
```

**Acceptance Criteria**:
- Refresh token flow implemented
- Falls back to client credentials if refresh fails
- Refresh token stored in cache
- Unit tests cover refresh scenarios

---

### 5. Mock OAuth2 Server for Integration Tests (2 hours)

**Objective**: Create mock OAuth2 server for testing without real credentials

**File to Create**: `tests/mocks/oauth2-server.ts`

**Implementation**:

```typescript
import { createServer, Server, IncomingMessage, ServerResponse } from 'http';
import { URLSearchParams } from 'url';

export interface MockOAuth2ServerConfig {
  port?: number;
  tokenEndpoint?: string;
  validClientId?: string;
  validClientSecret?: string;
  tokenExpiry?: number;
}

export class MockOAuth2Server {
  private server: Server | null = null;
  private config: Required<MockOAuth2ServerConfig>;
  private tokenCounter = 0;

  constructor(config: MockOAuth2ServerConfig = {}) {
    this.config = {
      port: config.port || 3999,
      tokenEndpoint: config.tokenEndpoint || '/oauth2/token',
      validClientId: config.validClientId || 'test-client',
      validClientSecret: config.validClientSecret || 'test-secret',
      tokenExpiry: config.tokenExpiry || 3600,
    };
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      this.server = createServer((req, res) => this.handleRequest(req, res));
      this.server.listen(this.config.port, () => {
        console.log(`[Mock OAuth2 Server] Running on http://localhost:${this.config.port}`);
        resolve();
      });
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.server) {
        resolve();
        return;
      }

      this.server.close((err) => {
        if (err) reject(err);
        else {
          console.log('[Mock OAuth2 Server] Stopped');
          resolve();
        }
      });
    });
  }

  private handleRequest(req: IncomingMessage, res: ServerResponse): void {
    if (req.url === this.config.tokenEndpoint && req.method === 'POST') {
      this.handleTokenRequest(req, res);
    } else {
      res.writeHead(404);
      res.end(JSON.stringify({ error: 'not_found' }));
    }
  }

  private handleTokenRequest(req: IncomingMessage, res: ServerResponse): void {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      const params = new URLSearchParams(body);
      const grantType = params.get('grant_type');
      const clientId = params.get('client_id');
      const clientSecret = params.get('client_secret');

      // Validate credentials
      if (clientId !== this.config.validClientId || clientSecret !== this.config.validClientSecret) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'invalid_client',
          error_description: 'Invalid client credentials',
        }));
        return;
      }

      // Handle grant types
      if (grantType === 'client_credentials') {
        this.handleClientCredentials(params, res);
      } else if (grantType === 'refresh_token') {
        this.handleRefreshToken(params, res);
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'unsupported_grant_type',
          error_description: 'Grant type not supported',
        }));
      }
    });
  }

  private handleClientCredentials(params: URLSearchParams, res: ServerResponse): void {
    this.tokenCounter++;
    const token = `mock-access-token-${this.tokenCounter}`;
    const refreshToken = `mock-refresh-token-${this.tokenCounter}`;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      access_token: token,
      token_type: 'Bearer',
      expires_in: this.config.tokenExpiry,
      refresh_token: refreshToken,
      scope: params.get('scope') || '',
    }));
  }

  private handleRefreshToken(params: URLSearchParams, res: ServerResponse): void {
    const refreshToken = params.get('refresh_token');

    if (!refreshToken || !refreshToken.startsWith('mock-refresh-token-')) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'invalid_grant',
        error_description: 'Invalid refresh token',
      }));
      return;
    }

    this.tokenCounter++;
    const newToken = `mock-access-token-refreshed-${this.tokenCounter}`;
    const newRefreshToken = `mock-refresh-token-${this.tokenCounter}`;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      access_token: newToken,
      token_type: 'Bearer',
      expires_in: this.config.tokenExpiry,
      refresh_token: newRefreshToken,
    }));
  }

  getTokenUrl(): string {
    return `http://localhost:${this.config.port}${this.config.tokenEndpoint}`;
  }
}
```

**Integration Test Example**:

```typescript
// tests/integration/custom-endpoint.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MockOAuth2Server } from '../mocks/oauth2-server';
import { getOAuth2Token, createCustomLLMClient } from '@/lib/llm-client';

describe('Custom Endpoint Integration', () => {
  let mockServer: MockOAuth2Server;

  beforeAll(async () => {
    mockServer = new MockOAuth2Server();
    await mockServer.start();
  });

  afterAll(async () => {
    await mockServer.stop();
  });

  it('should authenticate with mock OAuth2 server', async () => {
    const token = await getOAuth2Token({
      tokenUrl: mockServer.getTokenUrl(),
      clientId: 'test-client',
      clientSecret: 'test-secret',
      scope: 'api.read',
    });

    expect(token).toMatch(/^mock-access-token-\d+$/);
  });

  it('should create custom LLM client with mock auth', async () => {
    // This tests the full flow without hitting real Azure OpenAI
    // Note: Model creation will still try to validate with Azure SDK,
    // so this test verifies the OAuth2 portion only

    const config = {
      baseURL: 'https://mock-azure.openai.com',
      apiVersion: '2024-02-01',
      modelDeploymentName: 'gpt-4-mock',
      oauth2: {
        tokenUrl: mockServer.getTokenUrl(),
        clientId: 'test-client',
        clientSecret: 'test-secret',
      },
    };

    // Should successfully fetch token without throwing
    await expect(async () => {
      // Only test token fetch, not full model creation
      const token = await getOAuth2Token(config.oauth2);
      expect(token).toBeDefined();
    }).not.toThrow();
  });
});
```

**Acceptance Criteria**:
- Mock server implements OAuth2 client credentials flow
- Mock server implements refresh token flow
- Integration tests use mock server
- No real credentials needed for testing
- Server can be started/stopped cleanly

---

## Testing Strategy

### Unit Tests
- `tests/unit/llm-client.test.ts` - OAuth2 client logic
- Coverage target: 100% of `lib/llm-client.ts`

### Integration Tests
- `tests/integration/custom-endpoint.test.ts` - End-to-end flow with mock server
- Tests token caching behavior
- Tests refresh token flow

### Manual Testing
1. Configure custom endpoint in `.env.local`
2. Start dev server
3. Open Settings panel - verify custom endpoint section visible
4. Send chat message with `provider='custom'`
5. Check logs for OAuth2 token fetch
6. Send second message - verify cached token used
7. Wait for token expiry - verify refresh/re-fetch

---

## Timeline

| Enhancement | Estimated Time | Priority |
|-------------|----------------|----------|
| Settings Panel UI | 1 hour | High |
| Unit Tests | 1.5 hours | High |
| Token Caching | 2 hours | Medium |
| Token Refresh | 1.5 hours | Low |
| Mock OAuth2 Server | 2 hours | Medium |
| **Total** | **8 hours** | |

---

## Success Criteria

✅ Settings panel displays custom endpoint configuration
✅ All OAuth2 client functions have unit tests
✅ Token caching reduces redundant OAuth2 calls
✅ Token refresh extends session without re-authentication
✅ Mock OAuth2 server enables testing without credentials
✅ Documentation updated with all enhancements
✅ All tests pass (unit + integration)

---

## Next Steps

1. Start with Settings Panel UI (highest priority, user-facing)
2. Add unit tests (ensures reliability)
3. Implement token caching (performance optimization)
4. Add token refresh (optional, for long-running sessions)
5. Create mock OAuth2 server (enables CI/CD testing)
6. Update documentation and commit all changes

---

**Document Version**: 1.0
**Last Updated**: 2025-10-20
