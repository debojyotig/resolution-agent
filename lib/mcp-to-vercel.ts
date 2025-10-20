import { tool } from 'ai';
import { getMCPClient, getMCPTools } from './mcp-client';
import { jsonSchemaToZod } from './schema-converter';
import type { CoreTool } from 'ai';

/**
 * Convert a single MCP tool to Vercel AI SDK tool format
 *
 * This function:
 * 1. Finds the MCP tool by name
 * 2. Converts its JSON Schema to Zod schema
 * 3. Wraps it as a Vercel AI SDK tool
 * 4. Executes via MCP client when called
 *
 * @param mcpToolName - Name of the MCP tool to convert
 * @returns Vercel AI SDK tool
 */
export async function convertMCPToolToVercelTool(mcpToolName: string): Promise<CoreTool> {
  const tools = await getMCPTools();
  const mcpTool = tools.find((t) => t.name === mcpToolName);

  if (!mcpTool) {
    throw new Error(`MCP tool "${mcpToolName}" not found`);
  }

  return tool({
    description: mcpTool.description || `Execute ${mcpToolName}`,
    parameters: jsonSchemaToZod(mcpTool.inputSchema),
    execute: async (params) => {
      console.log(`[MCP Tool] Executing: ${mcpToolName}`, {
        params: JSON.stringify(params, null, 2),
      });

      const mcpClient = await getMCPClient();

      try {
        const result = await mcpClient.callTool({
          name: mcpToolName,
          arguments: params,
        });

        console.log(`[MCP Tool] Success: ${mcpToolName}`);

        // Parse text content if it's JSON
        if (result.content && Array.isArray(result.content) && result.content.length > 0) {
          const firstContent = result.content[0] as any;
          if (firstContent?.type === 'text') {
            try {
              const parsed = JSON.parse(firstContent.text);
              return parsed;
            } catch {
              // Not JSON, return as text wrapper
              return { text: firstContent.text };
            }
          }
        }

        // Return raw result if not text content
        return result;
      } catch (error) {
        console.error(`[MCP Tool] Error: ${mcpToolName}`, error);

        // Return error in a structured format
        return {
          error: true,
          message: error instanceof Error ? error.message : 'Unknown error',
          tool: mcpToolName,
        };
      }
    },
  });
}

/**
 * Convert all MCP tools to Vercel AI SDK tools
 *
 * This function discovers all available MCP tools and converts them
 * to Vercel AI SDK format. The returned object can be passed directly
 * to the `tools` parameter of `streamText()`.
 *
 * @returns Record of tool names to Vercel AI SDK tools
 */
export async function getAllVercelTools(): Promise<Record<string, CoreTool>> {
  console.log('[MCP Tool Converter] Discovering and converting all MCP tools...');

  const mcpTools = await getMCPTools();
  const vercelTools: Record<string, CoreTool> = {};

  for (const mcpTool of mcpTools) {
    try {
      const vercelTool = await convertMCPToolToVercelTool(mcpTool.name);
      vercelTools[mcpTool.name] = vercelTool;
    } catch (error) {
      console.error(`[MCP Tool Converter] Failed to convert tool: ${mcpTool.name}`, error);
      // Continue converting other tools even if one fails
    }
  }

  console.log(`[MCP Tool Converter] Successfully converted ${Object.keys(vercelTools).length} tools:`, Object.keys(vercelTools));

  return vercelTools;
}

/**
 * Get a subset of MCP tools by name
 *
 * Useful if you want to expose only specific tools to the LLM
 *
 * @param toolNames - Array of tool names to convert
 * @returns Record of tool names to Vercel AI SDK tools
 */
export async function getSpecificVercelTools(toolNames: string[]): Promise<Record<string, CoreTool>> {
  console.log('[MCP Tool Converter] Converting specific tools:', toolNames);

  const vercelTools: Record<string, CoreTool> = {};

  for (const toolName of toolNames) {
    try {
      const vercelTool = await convertMCPToolToVercelTool(toolName);
      vercelTools[toolName] = vercelTool;
    } catch (error) {
      console.error(`[MCP Tool Converter] Failed to convert tool: ${toolName}`, error);
      // Continue converting other tools even if one fails
    }
  }

  console.log(`[MCP Tool Converter] Successfully converted ${Object.keys(vercelTools).length}/${toolNames.length} tools`);

  return vercelTools;
}
