/**
 * Intelligent Tool Selection using Embeddings
 *
 * NOTE: Currently configured to allow ALL discovered MCP tools (no restrictions)
 * Previous behavior: Limited to top 5 tools for token savings
 *
 * How it works:
 * 1. Pre-embed all tool descriptions on server startup (once)
 * 2. For each query, embed the user message
 * 3. Calculate cosine similarity between query and each tool
 * 4. Select top N tools with highest similarity (N=100 to allow all tools)
 * 5. Return tool names sorted by relevance
 */

import { EmbeddingGenerator } from './embedding-generator';
import { getMCPTools } from './mcp-client';

interface ToolEmbedding {
  name: string;
  description: string;
  embedding: Float32Array;
}

export class ToolSelector {
  private embeddingGenerator: EmbeddingGenerator;
  private toolEmbeddings: ToolEmbedding[] = [];
  private initialized: boolean = false;

  constructor() {
    this.embeddingGenerator = new EmbeddingGenerator();
  }

  /**
   * Pre-embed all tool descriptions on server startup
   * Call this once during app initialization
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    console.log('[Tool Selector] Pre-embedding tool descriptions...');
    const start = Date.now();

    try {
      const mcpTools = await getMCPTools();

      for (const tool of mcpTools) {
        // Create rich description combining name + description
        const description = `${tool.name}: ${tool.description || ''}`;
        const embedding = await this.embeddingGenerator.generate(description);

        this.toolEmbeddings.push({
          name: tool.name,
          description: tool.description || '',
          embedding,
        });
      }

      const elapsed = Date.now() - start;
      this.initialized = true;
      console.log(`✅ Pre-embedded ${this.toolEmbeddings.length} tools in ${elapsed}ms`);
    } catch (error) {
      console.error('[Tool Selector] Failed to initialize:', error);
      throw error;
    }
  }

  /**
   * Select top N most relevant tools for a query
   * @param query - User query
   * @param topN - Number of tools to select (default: 5)
   * @returns Array of tool names to include
   */
  async selectRelevantTools(query: string, topN: number = 5): Promise<string[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Mandatory tools that should always be included
    // Both REST and GraphQL are core API calling tools
    const mandatoryTools = ['call_rest_api', 'call_graphql'];

    // Generate embedding for user query
    const queryEmbedding = await this.embeddingGenerator.generate(query);

    // Calculate cosine similarity with each tool
    const similarities = this.toolEmbeddings.map((tool) => ({
      name: tool.name,
      description: tool.description,
      similarity: EmbeddingGenerator.cosineSimilarity(queryEmbedding, tool.embedding),
    }));

    // Sort by similarity (descending)
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Ensure mandatory tools are included
    const selectedTools = new Set<string>();

    // Add mandatory tools first
    for (const mandatoryTool of mandatoryTools) {
      if (this.toolEmbeddings.find(t => t.name === mandatoryTool)) {
        selectedTools.add(mandatoryTool);
      }
    }

    // Add top N tools by similarity (skip if already added as mandatory)
    for (const tool of similarities) {
      if (selectedTools.size >= topN) break;
      selectedTools.add(tool.name);
    }

    const selected = Array.from(selectedTools);

    console.log(`[Tool Selector] Query: "${query.substring(0, 50)}${query.length > 50 ? '...' : ''}"`);
    console.log('[Tool Selector] Selected tools (with mandatory):');
    selected.forEach(name => {
      const sim = similarities.find(s => s.name === name);
      const isMandatory = mandatoryTools.includes(name);
      console.log(`  - ${name} ${isMandatory ? '[MANDATORY]' : `(similarity: ${sim?.similarity.toFixed(3)})`}`);
    });

    // TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
    // For now, stats are only visible in server console logs

    return selected;
  }

  /**
   * Get all available tool names
   * @returns Array of all tool names
   */
  getAvailableTools(): string[] {
    return this.toolEmbeddings.map(t => t.name);
  }

  /**
   * Check if tool selector is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Singleton instance
let toolSelectorInstance: ToolSelector | null = null;

/**
 * Get the singleton ToolSelector instance
 * Automatically initializes on first call
 */
export async function getToolSelector(): Promise<ToolSelector> {
  if (!toolSelectorInstance) {
    toolSelectorInstance = new ToolSelector();
    await toolSelectorInstance.initialize();
  }
  return toolSelectorInstance;
}
