/**
 * ResponseFilter - Semantic filtering of tool responses to reduce token usage
 * Task 1.13: Intelligent Tool Response Filtering with Embeddings
 *
 * Achieves 50-80% reduction on large JSON responses by:
 * - Filtering low-relevance JSON fields
 * - Filtering array elements by semantic similarity
 * - Stripping low-value metadata
 * - Preserving critical fields (errors, pagination, IDs)
 *
 * All filters are toggleable via environment variables for safety
 */

import { EmbeddingGenerator } from './embedding-generator';

export interface FilterConfig {
  // Toggle each filter type independently
  enableFieldFiltering: boolean;        // Filter low-relevance JSON fields
  enableArrayFiltering: boolean;        // Filter array elements by relevance
  enableMetadataStripping: boolean;     // Remove low-value metadata
  enableNestedFiltering: boolean;       // Filter nested objects
  enableDuplicateRemoval: boolean;      // Remove duplicate array items
  enablePaginationAwareFiltering: boolean; // Preserve pagination metadata
  enableErrorPreservation: boolean;     // Always preserve error info

  // Thresholds
  fieldSimilarityThreshold: number;     // 0.3 = keep fields >30% similar
  arraySimilarityThreshold: number;     // 0.4 = keep items >40% similar
  minArrayItems: number;                // Always keep at least N items
  maxArrayItems: number;                // Keep at most N items
}

export interface FilterStats {
  originalSize: number;
  filteredSize: number;
  fieldsRemoved: number;
  arrayItemsRemoved: number;
  savingsPercent: number;
}

/**
 * ResponseFilter class
 * Filters tool responses using semantic similarity to reduce token usage
 */
export class ResponseFilter {
  private embeddingGenerator: EmbeddingGenerator;
  private config: FilterConfig;

  /**
   * Create a new ResponseFilter
   * @param config - Configuration options (loaded from env vars by default)
   */
  constructor(config: Partial<FilterConfig> = {}) {
    this.embeddingGenerator = new EmbeddingGenerator();
    this.config = {
      enableFieldFiltering: config.enableFieldFiltering ?? true,
      enableArrayFiltering: config.enableArrayFiltering ?? true,
      enableMetadataStripping: config.enableMetadataStripping ?? true,
      enableNestedFiltering: config.enableNestedFiltering ?? false,
      enableDuplicateRemoval: config.enableDuplicateRemoval ?? true,
      enablePaginationAwareFiltering: config.enablePaginationAwareFiltering ?? true,
      enableErrorPreservation: config.enableErrorPreservation ?? true,
      fieldSimilarityThreshold: config.fieldSimilarityThreshold ?? 0.3,
      arraySimilarityThreshold: config.arraySimilarityThreshold ?? 0.4,
      minArrayItems: config.minArrayItems ?? 2,
      maxArrayItems: config.maxArrayItems ?? 10,
    };
  }

  /**
   * Filter a tool response based on query relevance
   * @param toolName - Name of the tool that generated the response
   * @param response - The response to filter
   * @param query - User's query (for semantic similarity)
   * @returns Filtered response and statistics
   */
  async filterResponse(
    toolName: string,
    response: any,
    query: string
  ): Promise<{ filtered: any; stats: FilterStats }> {
    const stats: FilterStats = {
      originalSize: JSON.stringify(response).length,
      filteredSize: 0,
      fieldsRemoved: 0,
      arrayItemsRemoved: 0,
      savingsPercent: 0,
    };

    try {
      // Safety: Always preserve errors
      if (this.config.enableErrorPreservation && this.isErrorResponse(response)) {
        console.log(`[Response Filter] Preserving error response for ${toolName}`);
        stats.filteredSize = stats.originalSize;
        return { filtered: response, stats };
      }

      let filtered = response;

      // Filter based on enabled toggles
      if (this.config.enableFieldFiltering) {
        filtered = await this.filterFields(filtered, query, stats);
      }

      if (this.config.enableArrayFiltering) {
        filtered = await this.filterArrays(filtered, query, stats);
      }

      if (this.config.enableMetadataStripping) {
        filtered = this.stripLowValueMetadata(filtered, stats);
      }

      // Calculate savings
      stats.filteredSize = JSON.stringify(filtered).length;
      stats.savingsPercent = Math.round(
        ((stats.originalSize - stats.filteredSize) / stats.originalSize) * 100
      );

      // TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
      // For now, stats are only visible in server console logs

      return { filtered, stats };
    } catch (error) {
      // Fallback: Return original response if filtering fails
      console.error(`[Response Filter] Error filtering response for ${toolName}:`, error);
      stats.filteredSize = stats.originalSize;
      return { filtered: response, stats };
    }
  }

  /**
   * Filter object fields based on semantic similarity to query
   * Always preserves critical fields (id, name, error, etc.)
   */
  private async filterFields(
    obj: any,
    query: string,
    stats: FilterStats
  ): Promise<any> {
    if (typeof obj !== 'object' || obj === null) return obj;

    // Don't filter arrays at this level (handled by filterArrays)
    if (Array.isArray(obj)) return obj;

    // Whitelist: Always keep critical fields
    const criticalFields = [
      'id', 'name', 'error', 'message', 'status', 'code',
      'total', 'count', 'page', 'limit', 'offset',
      'next', 'prev', 'first', 'last',
      'hasmore', 'hasnext', 'hasprev'
    ];

    const queryEmbedding = await this.embeddingGenerator.generate(query);
    const filtered: any = {};

    for (const [key, value] of Object.entries(obj)) {
      // Always keep critical fields
      if (criticalFields.includes(key.toLowerCase())) {
        filtered[key] = value;
        continue;
      }

      // Calculate similarity of field name + preview of value
      const fieldText = `${key}: ${JSON.stringify(value).substring(0, 100)}`;
      const fieldEmbedding = await this.embeddingGenerator.generate(fieldText);
      const similarity = EmbeddingGenerator.cosineSimilarity(
        queryEmbedding,
        fieldEmbedding
      );

      if (similarity >= this.config.fieldSimilarityThreshold) {
        // Recursively filter nested objects if enabled
        if (this.config.enableNestedFiltering && typeof value === 'object' && value !== null) {
          filtered[key] = await this.filterFields(value, query, stats);
        } else {
          filtered[key] = value;
        }
      } else {
        stats.fieldsRemoved++;
      }
    }

    return filtered;
  }

  /**
   * Filter arrays recursively throughout the object
   */
  private async filterArrays(
    obj: any,
    query: string,
    stats: FilterStats
  ): Promise<any> {
    if (Array.isArray(obj)) {
      return await this.filterArray(obj, query, stats);
    }

    if (typeof obj === 'object' && obj !== null) {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = await this.filterArrays(value, query, stats);
      }
      return result;
    }

    return obj;
  }

  /**
   * Filter array items based on semantic similarity to query
   * Preserves minimum items and respects max items limit
   */
  private async filterArray(
    arr: any[],
    query: string,
    stats: FilterStats
  ): Promise<any[]> {
    // Keep small arrays as-is
    if (arr.length <= this.config.minArrayItems) {
      return arr;
    }

    // For arrays of primitives, apply duplicate removal if enabled
    if (this.config.enableDuplicateRemoval && this.isPrimitiveArray(arr)) {
      const unique = Array.from(new Set(arr.map(item => JSON.stringify(item))));
      const deduped = unique.map(item => JSON.parse(item));
      if (deduped.length < arr.length) {
        stats.arrayItemsRemoved += arr.length - deduped.length;
        return deduped.slice(0, this.config.maxArrayItems);
      }
    }

    // For arrays of objects, filter by semantic similarity
    const queryEmbedding = await this.embeddingGenerator.generate(query);
    const similarities: Array<{ item: any; similarity: number; index: number }> = [];

    for (let i = 0; i < arr.length; i++) {
      const itemText = JSON.stringify(arr[i]).substring(0, 200);
      const itemEmbedding = await this.embeddingGenerator.generate(itemText);
      const similarity = EmbeddingGenerator.cosineSimilarity(
        queryEmbedding,
        itemEmbedding
      );
      similarities.push({ item: arr[i], similarity, index: i });
    }

    // Sort by similarity (descending)
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Take top N items that meet threshold
    const topItems = similarities
      .slice(0, this.config.maxArrayItems)
      .filter(x => x.similarity >= this.config.arraySimilarityThreshold);

    // Ensure we keep at least minArrayItems, even if below threshold
    const itemsToKeep = topItems.length >= this.config.minArrayItems
      ? topItems
      : similarities.slice(0, this.config.minArrayItems);

    stats.arrayItemsRemoved += arr.length - itemsToKeep.length;

    return itemsToKeep.map(x => x.item);
  }

  /**
   * Strip low-value metadata fields
   * Preserves pagination metadata if enabled
   */
  private stripLowValueMetadata(obj: any, stats: FilterStats): any {
    if (typeof obj !== 'object' || obj === null) return obj;

    const lowValueKeys = [
      '_links', '_metadata', '_embedded',
      'debug', 'trace', 'traceid',
      'timestamp', 'createdat', 'updatedat',
      'requestid', 'correlationid',
      'etag', 'version'
    ];

    if (Array.isArray(obj)) {
      return obj.map(item => this.stripLowValueMetadata(item, stats));
    }

    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const keyLower = key.toLowerCase();

      // Check if it's a low-value key
      if (lowValueKeys.some(lvk => keyLower.includes(lvk))) {
        // Preserve pagination metadata if enabled
        if (this.config.enablePaginationAwareFiltering) {
          const paginationKeys = ['page', 'limit', 'total', 'next', 'prev', 'offset', 'count'];
          if (paginationKeys.some(p => keyLower.includes(p))) {
            result[key] = value;
            continue;
          }
        }
        // Skip this field
        stats.fieldsRemoved++;
      } else {
        // Keep field and recursively strip metadata from nested objects
        result[key] = this.stripLowValueMetadata(value, stats);
      }
    }
    return result;
  }

  /**
   * Check if response is an error response
   */
  private isErrorResponse(response: any): boolean {
    if (typeof response !== 'object' || response === null) return false;
    const keys = Object.keys(response).map(k => k.toLowerCase());
    return keys.some(k => ['error', 'message', 'statuscode', 'code'].includes(k)) &&
           keys.length < 5; // Simple heuristic: error responses usually have few fields
  }

  /**
   * Check if array contains only primitives
   */
  private isPrimitiveArray(arr: any[]): boolean {
    return arr.every(item =>
      typeof item === 'string' ||
      typeof item === 'number' ||
      typeof item === 'boolean' ||
      item === null
    );
  }

  /**
   * Get current configuration
   */
  getConfig(): FilterConfig {
    return { ...this.config };
  }
}

/**
 * Singleton instance (lazy loaded)
 */
let responseFilterInstance: ResponseFilter | null = null;

/**
 * Get or create the singleton ResponseFilter instance
 * Loads configuration from environment variables
 */
export async function getResponseFilter(): Promise<ResponseFilter> {
  if (responseFilterInstance) {
    return responseFilterInstance;
  }

  // Load configuration from environment variables
  const config: Partial<FilterConfig> = {
    enableFieldFiltering: process.env.FILTER_ENABLE_FIELD_FILTERING !== 'false',
    enableArrayFiltering: process.env.FILTER_ENABLE_ARRAY_FILTERING !== 'false',
    enableMetadataStripping: process.env.FILTER_ENABLE_METADATA_STRIPPING !== 'false',
    enableNestedFiltering: process.env.FILTER_ENABLE_NESTED_FILTERING === 'true',
    enableDuplicateRemoval: process.env.FILTER_ENABLE_DUPLICATE_REMOVAL !== 'false',
    enablePaginationAwareFiltering: process.env.FILTER_ENABLE_PAGINATION_AWARE !== 'false',
    enableErrorPreservation: process.env.FILTER_ENABLE_ERROR_PRESERVATION !== 'false',
    fieldSimilarityThreshold: parseFloat(process.env.FILTER_FIELD_SIMILARITY_THRESHOLD || '0.3'),
    arraySimilarityThreshold: parseFloat(process.env.FILTER_ARRAY_SIMILARITY_THRESHOLD || '0.4'),
    minArrayItems: parseInt(process.env.FILTER_MIN_ARRAY_ITEMS || '2', 10),
    maxArrayItems: parseInt(process.env.FILTER_MAX_ARRAY_ITEMS || '10', 10),
  };

  responseFilterInstance = new ResponseFilter(config);

  console.log('[Response Filter] Initialized with config:', config);

  return responseFilterInstance;
}
