import { z } from 'zod';

/**
 * Convert JSON Schema to Zod schema
 *
 * This function converts MCP tool input schemas (JSON Schema format)
 * to Zod schemas for use with Vercel AI SDK.
 *
 * Supports:
 * - String (with enum, minLength, maxLength, pattern)
 * - Number/Integer (with min, max)
 * - Boolean
 * - Object (nested)
 * - Array (with minItems, maxItems)
 * - Required vs optional fields
 *
 * @param jsonSchema - JSON Schema object
 * @returns Zod schema object
 */
export function jsonSchemaToZod(jsonSchema: any): z.ZodObject<any> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const [key, value] of Object.entries(jsonSchema.properties || {})) {
    const prop = value as any;
    let zodType: z.ZodTypeAny;

    switch (prop.type) {
      case 'string':
        zodType = prop.enum
          ? z.enum(prop.enum as [string, ...string[]])
          : z.string();

        // Add string validations
        if (prop.minLength !== undefined) {
          zodType = (zodType as z.ZodString).min(prop.minLength);
        }
        if (prop.maxLength !== undefined) {
          zodType = (zodType as z.ZodString).max(prop.maxLength);
        }
        if (prop.pattern) {
          zodType = (zodType as z.ZodString).regex(new RegExp(prop.pattern));
        }
        break;

      case 'number':
      case 'integer':
        zodType = z.number();

        // Add number validations
        if (prop.minimum !== undefined) {
          zodType = (zodType as z.ZodNumber).min(prop.minimum);
        }
        if (prop.maximum !== undefined) {
          zodType = (zodType as z.ZodNumber).max(prop.maximum);
        }
        if (prop.type === 'integer') {
          zodType = (zodType as z.ZodNumber).int();
        }
        break;

      case 'boolean':
        zodType = z.boolean();
        break;

      case 'object':
        // Recursively handle nested objects
        if (prop.properties) {
          zodType = jsonSchemaToZod(prop);
        } else if (prop.additionalProperties) {
          // Handle additionalProperties with proper type
          const additionalPropsType = typeof prop.additionalProperties === 'object' && prop.additionalProperties.type
            ? convertSingleType(prop.additionalProperties)
            : z.string(); // Default to string for OpenAI compatibility
          zodType = z.record(z.string(), additionalPropsType);
        } else {
          zodType = z.object({});
        }
        break;

      case 'array':
        const itemType = prop.items ? convertSingleType(prop.items) : z.any();
        zodType = z.array(itemType);

        // Add array validations
        if (prop.minItems !== undefined) {
          zodType = (zodType as z.ZodArray<any>).min(prop.minItems);
        }
        if (prop.maxItems !== undefined) {
          zodType = (zodType as z.ZodArray<any>).max(prop.maxItems);
        }
        break;

      default:
        zodType = z.any();
    }

    // Add description if available
    if (prop.description) {
      zodType = zodType.describe(prop.description);
    }

    // Mark as optional if not in required array
    if (!jsonSchema.required?.includes(key)) {
      zodType = zodType.optional();
    }

    shape[key] = zodType;
  }

  // Don't use .strict() - it causes issues with OpenAI's required array validation
  // OpenAI requires that 'required' array includes ONLY required fields, not all fields
  return z.object(shape);
}

/**
 * Convert a single JSON Schema type to Zod type
 * Helper function for array items and nested types
 *
 * @param schema - JSON Schema for a single type
 * @returns Zod type
 */
function convertSingleType(schema: any): z.ZodTypeAny {
  if (!schema.type) {
    return z.any();
  }

  switch (schema.type) {
    case 'string':
      let stringType = z.string();
      if (schema.enum) {
        stringType = z.enum(schema.enum as [string, ...string[]]) as any;
      }
      return stringType;

    case 'number':
    case 'integer':
      let numberType = z.number();
      if (schema.type === 'integer') {
        numberType = numberType.int();
      }
      return numberType;

    case 'boolean':
      return z.boolean();

    case 'object':
      if (schema.properties) {
        return jsonSchemaToZod(schema);
      } else if (schema.additionalProperties) {
        const additionalPropsType = typeof schema.additionalProperties === 'object' && schema.additionalProperties.type
          ? convertSingleType(schema.additionalProperties)
          : z.string(); // Default to string for OpenAI compatibility
        return z.record(z.string(), additionalPropsType);
      } else {
        return z.record(z.string(), z.string()); // Default record type
      }

    case 'array':
      const itemType = schema.items ? convertSingleType(schema.items) : z.any();
      return z.array(itemType);

    default:
      return z.any();
  }
}
