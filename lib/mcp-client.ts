import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import winston from 'winston';

// Configure Winston logger for MCP client
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});

// Singleton instance
let mcpClient: Client | null = null;

/**
 * Get or create MCP client singleton instance
 * Connects to supply-chain-api-mcp via stdio transport
 *
 * @returns MCP Client instance
 */
export async function getMCPClient(): Promise<Client> {
  if (mcpClient) {
    logger.debug('Reusing existing MCP client connection');
    return mcpClient;
  }

  logger.info('Initializing MCP client connection...');

  const mcpServerPath = process.env.MCP_SERVER_PATH || '../supply-chain-api-mcp/dist/index.js';

  logger.debug(`MCP Server Path: ${mcpServerPath}`);

  // Create stdio transport
  const transport = new StdioClientTransport({
    command: 'node',
    args: [mcpServerPath],
  });

  // Create MCP client
  mcpClient = new Client(
    {
      name: 'resolution-agent',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  try {
    // Connect to MCP server
    await mcpClient.connect(transport);
    logger.info('✅ Successfully connected to MCP server');

    return mcpClient;
  } catch (error) {
    logger.error('❌ Failed to connect to MCP server', { error });
    mcpClient = null; // Reset on failure
    throw error;
  }
}

/**
 * Get all available MCP tools from the connected server
 *
 * @returns Array of MCP tool definitions
 */
export async function getMCPTools() {
  logger.debug('Fetching MCP tools...');

  const client = await getMCPClient();
  const { tools } = await client.listTools();

  logger.info(`✅ Discovered ${tools.length} MCP tools`, {
    toolNames: tools.map((t) => t.name),
  });

  return tools;
}

/**
 * Call an MCP tool by name with given arguments
 *
 * @param toolName Name of the tool to call
 * @param args Arguments to pass to the tool
 * @returns Tool execution result
 */
export async function callMCPTool(toolName: string, args: any) {
  logger.debug(`Calling MCP tool: ${toolName}`, { args });

  const client = await getMCPClient();

  try {
    const result = await client.callTool({
      name: toolName,
      arguments: args,
    });

    logger.debug(`✅ MCP tool executed successfully: ${toolName}`);
    return result;
  } catch (error) {
    logger.error(`❌ MCP tool execution failed: ${toolName}`, { error, args });
    throw error;
  }
}

/**
 * Close the MCP client connection
 * Useful for cleanup in tests or shutdown
 */
export async function closeMCPClient() {
  if (mcpClient) {
    logger.info('Closing MCP client connection...');
    await mcpClient.close();
    mcpClient = null;
    logger.info('✅ MCP client connection closed');
  }
}
