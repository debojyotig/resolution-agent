import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getMCPClient, getMCPTools, closeMCPClient } from '@/lib/mcp-client';

/**
 * MCP Client Unit Tests
 *
 * These tests verify that the MCP client can:
 * 1. Connect to the supply-chain-api-mcp server
 * 2. Discover tools dynamically
 * 3. Maintain singleton pattern
 *
 * Prerequisites:
 * - supply-chain-api-mcp must be built (npm run build in that project)
 * - MCP_SERVER_PATH must be set in .env.local
 */
describe('MCP Client', () => {
  afterAll(async () => {
    // Clean up connection after all tests
    await closeMCPClient();
  });

  it('should connect to MCP server', async () => {
    const client = await getMCPClient();
    expect(client).toBeDefined();
    expect(client).not.toBeNull();
  }, 10000); // 10 second timeout for connection

  it('should maintain singleton pattern', async () => {
    const client1 = await getMCPClient();
    const client2 = await getMCPClient();

    // Should return the same instance
    expect(client1).toBe(client2);
  });

  it('should list all MCP tools', async () => {
    const tools = await getMCPTools();

    expect(tools).toBeDefined();
    expect(Array.isArray(tools)).toBe(true);
    expect(tools.length).toBeGreaterThan(0);

    // Verify expected tools from supply-chain-api-mcp
    const toolNames = tools.map((t) => t.name);

    // Check for core tools
    expect(toolNames).toContain('call_rest_api');
    expect(toolNames).toContain('call_graphql');
    expect(toolNames).toContain('save_api_pattern');
    expect(toolNames).toContain('search_learned_patterns');

    console.log(`✅ Discovered ${tools.length} tools:`, toolNames);
  }, 10000);

  it('should have proper tool schema structure', async () => {
    const tools = await getMCPTools();

    // Verify each tool has required fields
    tools.forEach((tool) => {
      expect(tool.name).toBeDefined();
      expect(typeof tool.name).toBe('string');

      expect(tool.description).toBeDefined();
      expect(typeof tool.description).toBe('string');

      expect(tool.inputSchema).toBeDefined();
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.inputSchema.properties).toBeDefined();
    });
  }, 10000);

  it('should have call_rest_api tool with correct schema', async () => {
    const tools = await getMCPTools();
    const callRestApiTool = tools.find((t) => t.name === 'call_rest_api');

    expect(callRestApiTool).toBeDefined();
    expect(callRestApiTool!.inputSchema.properties).toHaveProperty('service');
    expect(callRestApiTool!.inputSchema.properties).toHaveProperty('method');
    expect(callRestApiTool!.inputSchema.properties).toHaveProperty('path');

    // Verify required fields
    expect(callRestApiTool!.inputSchema.required).toContain('service');
    expect(callRestApiTool!.inputSchema.required).toContain('method');
    expect(callRestApiTool!.inputSchema.required).toContain('path');
  }, 10000);
});
