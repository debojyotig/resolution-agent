import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  convertMCPToolToVercelTool,
  getAllVercelTools,
  getSpecificVercelTools,
} from '@/lib/mcp-to-vercel';
import { closeMCPClient } from '@/lib/mcp-client';

/**
 * MCP to Vercel Tool Converter Unit Tests
 *
 * These tests verify that:
 * 1. MCP tools are converted to Vercel AI SDK format
 * 2. Tool schemas are properly transformed (JSON Schema → Zod)
 * 3. Tool execution works via MCP client
 * 4. All 8 tools can be converted
 */
describe('MCP to Vercel Tool Converter', () => {
  afterAll(async () => {
    // Clean up connection after all tests
    await closeMCPClient();
  });

  describe('convertMCPToolToVercelTool', () => {
    it('should convert a single MCP tool to Vercel format', async () => {
      const vercelTool = await convertMCPToolToVercelTool('get_service_stats');

      expect(vercelTool).toBeDefined();
      expect(vercelTool.description).toBeDefined();
      expect(vercelTool.parameters).toBeDefined();
      expect(vercelTool.execute).toBeDefined();
      expect(typeof vercelTool.execute).toBe('function');
    }, 10000);

    it('should throw error for non-existent tool', async () => {
      await expect(
        convertMCPToolToVercelTool('non_existent_tool')
      ).rejects.toThrow('MCP tool "non_existent_tool" not found');
    }, 10000);

    it('should have valid description from MCP tool', async () => {
      const vercelTool = await convertMCPToolToVercelTool('call_rest_api');

      expect(vercelTool.description).toBeDefined();
      expect(typeof vercelTool.description).toBe('string');
      expect(vercelTool.description.length).toBeGreaterThan(0);
    }, 10000);
  });

  describe('getAllVercelTools', () => {
    it('should convert all MCP tools to Vercel format', async () => {
      const tools = await getAllVercelTools();

      expect(tools).toBeDefined();
      expect(typeof tools).toBe('object');
      expect(Object.keys(tools).length).toBe(8);

      // Verify all expected tools are present
      expect(tools).toHaveProperty('call_rest_api');
      expect(tools).toHaveProperty('call_graphql');
      expect(tools).toHaveProperty('introspect_graphql_schema');
      expect(tools).toHaveProperty('explore_rest_patterns');
      expect(tools).toHaveProperty('analyze_rest_response');
      expect(tools).toHaveProperty('save_api_pattern');
      expect(tools).toHaveProperty('search_learned_patterns');
      expect(tools).toHaveProperty('get_service_stats');
    }, 15000);

    it('should have valid execute functions for all tools', async () => {
      const tools = await getAllVercelTools();

      for (const [toolName, tool] of Object.entries(tools)) {
        expect(tool.execute).toBeDefined();
        expect(typeof tool.execute).toBe('function');
      }
    }, 15000);
  });

  describe('getSpecificVercelTools', () => {
    it('should convert only specified tools', async () => {
      const toolNames = ['call_rest_api', 'get_service_stats'];
      const tools = await getSpecificVercelTools(toolNames);

      expect(Object.keys(tools).length).toBe(2);
      expect(tools).toHaveProperty('call_rest_api');
      expect(tools).toHaveProperty('get_service_stats');
      expect(tools).not.toHaveProperty('call_graphql');
    }, 10000);

    it('should handle empty tool list', async () => {
      const tools = await getSpecificVercelTools([]);

      expect(Object.keys(tools).length).toBe(0);
    }, 10000);

    it('should continue converting even if one tool fails', async () => {
      const toolNames = ['call_rest_api', 'non_existent_tool', 'get_service_stats'];
      const tools = await getSpecificVercelTools(toolNames);

      // Should convert the valid tools and skip the invalid one
      expect(Object.keys(tools).length).toBe(2);
      expect(tools).toHaveProperty('call_rest_api');
      expect(tools).toHaveProperty('get_service_stats');
      expect(tools).not.toHaveProperty('non_existent_tool');
    }, 10000);
  });

  describe('Tool Execution', () => {
    it('should execute get_service_stats tool successfully', async () => {
      const vercelTool = await convertMCPToolToVercelTool('get_service_stats');

      // Execute the tool with no parameters (optional service parameter)
      const result = await vercelTool.execute({});

      expect(result).toBeDefined();
      // Result should be an object with statistics
      expect(typeof result).toBe('object');
    }, 15000);

    it('should handle tool execution errors gracefully', async () => {
      const vercelTool = await convertMCPToolToVercelTool('call_rest_api');

      // Execute with invalid parameters (missing required fields)
      const result = await vercelTool.execute({});

      // Should return error object instead of throwing
      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
    }, 15000);
  });

  describe('Integration with Schema Converter', () => {
    it('should have Zod schema parameters from JSON Schema', async () => {
      const vercelTool = await convertMCPToolToVercelTool('call_rest_api');

      expect(vercelTool.parameters).toBeDefined();

      // Parameters should be a Zod schema object
      // We can verify this by checking if it has Zod schema properties
      expect(vercelTool.parameters).toHaveProperty('_def');
    }, 10000);

    it('should validate parameters using Zod schema', async () => {
      const vercelTool = await convertMCPToolToVercelTool('call_rest_api');

      // Valid parameters
      const validParams = {
        service: 'orders',
        method: 'GET',
        path: '/api/orders',
      };

      // This should not throw (Zod validation passes)
      const validResult = vercelTool.parameters.safeParse(validParams);
      expect(validResult.success).toBe(true);

      // Invalid parameters (missing required field)
      const invalidParams = {
        method: 'GET',
        path: '/api/orders',
      };

      // This should fail Zod validation
      const invalidResult = vercelTool.parameters.safeParse(invalidParams);
      expect(invalidResult.success).toBe(false);
    }, 10000);
  });
});
