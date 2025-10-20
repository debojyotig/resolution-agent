import { describe, it, expect } from 'vitest';
import { jsonSchemaToZod } from '@/lib/schema-converter';
import { z } from 'zod';

/**
 * Schema Converter Unit Tests
 *
 * These tests verify that the JSON Schema to Zod converter:
 * 1. Handles all basic types (string, number, boolean, object, array)
 * 2. Handles enums correctly
 * 3. Marks required vs optional fields
 * 4. Applies validation rules (min/max, patterns)
 * 5. Handles nested objects and arrays
 */
describe('JSON Schema to Zod Converter', () => {
  describe('Basic Types', () => {
    it('should convert simple string property', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        required: ['name'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);
      const result = zodSchema.safeParse({ name: 'test' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('test');
      }
    });

    it('should convert number property', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          age: { type: 'number' },
        },
        required: ['age'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);
      const result = zodSchema.safeParse({ age: 25 });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.age).toBe(25);
      }
    });

    it('should convert integer property', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          count: { type: 'integer' },
        },
        required: ['count'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept integers
      expect(zodSchema.safeParse({ count: 5 }).success).toBe(true);

      // Should reject non-integers
      expect(zodSchema.safeParse({ count: 5.5 }).success).toBe(false);
    });

    it('should convert boolean property', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          active: { type: 'boolean' },
        },
        required: ['active'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);
      const result = zodSchema.safeParse({ active: true });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.active).toBe(true);
      }
    });
  });

  describe('Enums', () => {
    it('should convert string enum property', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'] },
        },
        required: ['method'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept valid enum values
      expect(zodSchema.safeParse({ method: 'GET' }).success).toBe(true);
      expect(zodSchema.safeParse({ method: 'POST' }).success).toBe(true);

      // Should reject invalid enum values
      expect(zodSchema.safeParse({ method: 'PATCH' }).success).toBe(false);
    });
  });

  describe('Required vs Optional', () => {
    it('should handle optional properties', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'number' },
        },
        required: ['name'], // Only name is required
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept object with only required field
      expect(zodSchema.safeParse({ name: 'test' }).success).toBe(true);

      // Should accept object with both fields
      expect(zodSchema.safeParse({ name: 'test', age: 25 }).success).toBe(true);

      // Should reject object missing required field
      expect(zodSchema.safeParse({ age: 25 }).success).toBe(false);
    });

    it('should handle all optional properties', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'number' },
        },
        required: [], // Nothing required
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept empty object
      expect(zodSchema.safeParse({}).success).toBe(true);

      // Should accept partial objects
      expect(zodSchema.safeParse({ name: 'test' }).success).toBe(true);
      expect(zodSchema.safeParse({ age: 25 }).success).toBe(true);
    });
  });

  describe('Validation Rules', () => {
    it('should apply string minLength validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          password: { type: 'string', minLength: 8 },
        },
        required: ['password'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept strings >= minLength
      expect(zodSchema.safeParse({ password: '12345678' }).success).toBe(true);

      // Should reject strings < minLength
      expect(zodSchema.safeParse({ password: '1234567' }).success).toBe(false);
    });

    it('should apply string maxLength validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          username: { type: 'string', maxLength: 20 },
        },
        required: ['username'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept strings <= maxLength
      expect(zodSchema.safeParse({ username: '12345678901234567890' }).success).toBe(true);

      // Should reject strings > maxLength
      expect(zodSchema.safeParse({ username: '123456789012345678901' }).success).toBe(false);
    });

    it('should apply number minimum validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          score: { type: 'number', minimum: 0 },
        },
        required: ['score'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept numbers >= minimum
      expect(zodSchema.safeParse({ score: 0 }).success).toBe(true);
      expect(zodSchema.safeParse({ score: 100 }).success).toBe(true);

      // Should reject numbers < minimum
      expect(zodSchema.safeParse({ score: -1 }).success).toBe(false);
    });

    it('should apply number maximum validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          percentage: { type: 'number', maximum: 100 },
        },
        required: ['percentage'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept numbers <= maximum
      expect(zodSchema.safeParse({ percentage: 100 }).success).toBe(true);

      // Should reject numbers > maximum
      expect(zodSchema.safeParse({ percentage: 101 }).success).toBe(false);
    });

    it('should apply string pattern validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          email: { type: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' },
        },
        required: ['email'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept valid emails
      expect(zodSchema.safeParse({ email: 'test@example.com' }).success).toBe(true);

      // Should reject invalid emails
      expect(zodSchema.safeParse({ email: 'invalid-email' }).success).toBe(false);
    });
  });

  describe('Nested Objects', () => {
    it('should handle nested objects', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
            },
            required: ['name'],
          },
        },
        required: ['user'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept valid nested object
      expect(
        zodSchema.safeParse({
          user: { name: 'John', email: 'john@example.com' },
        }).success
      ).toBe(true);

      // Should accept nested object with only required fields
      expect(zodSchema.safeParse({ user: { name: 'John' } }).success).toBe(true);

      // Should reject nested object missing required field
      expect(zodSchema.safeParse({ user: { email: 'john@example.com' } }).success).toBe(false);
    });
  });

  describe('Arrays', () => {
    it('should handle array of strings', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['tags'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept array of strings
      expect(zodSchema.safeParse({ tags: ['tag1', 'tag2'] }).success).toBe(true);

      // Should reject array with non-string items
      expect(zodSchema.safeParse({ tags: ['tag1', 123] }).success).toBe(false);
    });

    it('should handle array minItems validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: { type: 'string' },
            minItems: 2,
          },
        },
        required: ['items'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept arrays with >= minItems
      expect(zodSchema.safeParse({ items: ['a', 'b'] }).success).toBe(true);
      expect(zodSchema.safeParse({ items: ['a', 'b', 'c'] }).success).toBe(true);

      // Should reject arrays with < minItems
      expect(zodSchema.safeParse({ items: ['a'] }).success).toBe(false);
    });

    it('should handle array maxItems validation', () => {
      const jsonSchema = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: { type: 'string' },
            maxItems: 3,
          },
        },
        required: ['items'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept arrays with <= maxItems
      expect(zodSchema.safeParse({ items: ['a', 'b', 'c'] }).success).toBe(true);

      // Should reject arrays with > maxItems
      expect(zodSchema.safeParse({ items: ['a', 'b', 'c', 'd'] }).success).toBe(false);
    });
  });

  describe('Real MCP Tool Schema', () => {
    it('should convert call_rest_api schema from MCP', () => {
      // This is a simplified version of the actual call_rest_api schema
      const jsonSchema = {
        type: 'object',
        properties: {
          service: { type: 'string', description: 'Service identifier' },
          method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] },
          path: { type: 'string', description: 'API path' },
          pathParams: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
          queryParams: {
            type: 'object',
            additionalProperties: true,
          },
          body: { type: 'object' },
          headers: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        },
        required: ['service', 'method', 'path'],
      };

      const zodSchema = jsonSchemaToZod(jsonSchema);

      // Should accept valid call_rest_api parameters
      const validParams = {
        service: 'orders',
        method: 'GET',
        path: '/api/orders',
      };
      expect(zodSchema.safeParse(validParams).success).toBe(true);

      // Should accept with optional parameters
      const validParamsWithOptional = {
        service: 'orders',
        method: 'POST',
        path: '/api/orders',
        body: { orderId: '123' },
        headers: { 'Content-Type': 'application/json' },
      };
      expect(zodSchema.safeParse(validParamsWithOptional).success).toBe(true);

      // Should reject invalid method enum
      const invalidMethod = {
        service: 'orders',
        method: 'INVALID',
        path: '/api/orders',
      };
      expect(zodSchema.safeParse(invalidMethod).success).toBe(false);

      // Should reject missing required field
      const missingRequired = {
        method: 'GET',
        path: '/api/orders',
      };
      expect(zodSchema.safeParse(missingRequired).success).toBe(false);
    });
  });
});
