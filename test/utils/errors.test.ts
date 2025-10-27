import { ErrorCode as McpErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import { mapKnowledgeErrorToMcp, wrapHandler } from '../../src/utils/errors.js';
import { KnowledgeError, ErrorCode } from '../../src/types/index.js';

describe('Error Handling', () => {
  describe('mapKnowledgeErrorToMcp', () => {
    test('should map NODE_NOT_FOUND to InvalidParams', () => {
      const error = new KnowledgeError(ErrorCode.NODE_NOT_FOUND, 'Node not found');
      const mcpError = mapKnowledgeErrorToMcp(error);

      expect(mcpError).toBeInstanceOf(McpError);
      expect(mcpError.code).toBe(McpErrorCode.InvalidParams);
      expect(mcpError.message).toContain('Node not found');
    });

    test('should map INVALID_INPUT to InvalidParams', () => {
      const error = new KnowledgeError(ErrorCode.INVALID_INPUT, 'Invalid input');
      const mcpError = mapKnowledgeErrorToMcp(error);

      expect(mcpError.code).toBe(McpErrorCode.InvalidParams);
    });

    test('should map INVALID_PARENT to InvalidParams', () => {
      const error = new KnowledgeError(ErrorCode.INVALID_PARENT, 'Invalid parent');
      const mcpError = mapKnowledgeErrorToMcp(error);

      expect(mcpError.code).toBe(McpErrorCode.InvalidParams);
    });

    test('should map DUPLICATE_RELATION to InvalidParams', () => {
      const error = new KnowledgeError(ErrorCode.DUPLICATE_RELATION, 'Duplicate');
      const mcpError = mapKnowledgeErrorToMcp(error);

      expect(mcpError.code).toBe(McpErrorCode.InvalidParams);
    });

    test('should map DATABASE_ERROR to InternalError', () => {
      const error = new KnowledgeError(ErrorCode.DATABASE_ERROR, 'DB error');
      const mcpError = mapKnowledgeErrorToMcp(error);

      expect(mcpError.code).toBe(McpErrorCode.InternalError);
    });
  });

  describe('wrapHandler', () => {
    test('should pass through successful results', () => {
      const handler = wrapHandler(() => {
        return { success: true };
      });

      const result = handler({});
      expect(result).toEqual({ success: true });
    });

    test('should catch and convert KnowledgeError', () => {
      const handler = wrapHandler(() => {
        throw new KnowledgeError(ErrorCode.NODE_NOT_FOUND, 'Node not found');
      });

      expect(() => handler({})).toThrow(McpError);

      try {
        handler({});
      } catch (error) {
        expect(error).toBeInstanceOf(McpError);
        expect((error as McpError).code).toBe(McpErrorCode.InvalidParams);
      }
    });

    test('should handle SQLite errors', () => {
      const handler = wrapHandler(() => {
        const error = new Error('SQLITE_ERROR: something went wrong');
        throw error;
      });

      expect(() => handler({})).toThrow(McpError);

      try {
        handler({});
      } catch (error) {
        expect(error).toBeInstanceOf(McpError);
        expect((error as McpError).code).toBe(McpErrorCode.InternalError);
      }
    });

    test('should pass through other errors', () => {
      const handler = wrapHandler(() => {
        throw new Error('Generic error');
      });

      expect(() => handler({})).toThrow('Generic error');
      expect(() => handler({})).not.toThrow(McpError);
    });
  });
});
