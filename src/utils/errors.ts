import { ErrorCode as McpErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import { ErrorCode as KnowledgeErrorCode, KnowledgeError } from '../types/index.js';

/**
 * Map KnowledgeError to appropriate MCP error
 */
export function mapKnowledgeErrorToMcp(error: KnowledgeError): McpError {
  switch (error.code) {
    case KnowledgeErrorCode.NODE_NOT_FOUND:
      return new McpError(
        McpErrorCode.InvalidParams,
        `Node not found: ${error.message}`
      );

    case KnowledgeErrorCode.INVALID_INPUT:
      return new McpError(
        McpErrorCode.InvalidParams,
        `Invalid input: ${error.message}`
      );

    case KnowledgeErrorCode.INVALID_PARENT:
      return new McpError(
        McpErrorCode.InvalidParams,
        `Invalid parent reference: ${error.message}`
      );

    case KnowledgeErrorCode.DUPLICATE_RELATION:
      return new McpError(
        McpErrorCode.InvalidParams,
        `Duplicate relation: ${error.message}`
      );

    case KnowledgeErrorCode.DATABASE_ERROR:
      return new McpError(
        McpErrorCode.InternalError,
        `Database error: ${error.message}`
      );

    default:
      return new McpError(
        McpErrorCode.InternalError,
        `Internal error: ${error.message}`
      );
  }
}

/**
 * Wrap handler with error mapping
 */
export function wrapHandler<T>(handler: (args: any) => T) {
  return (args: any): T => {
    try {
      return handler(args);
    } catch (error) {
      if (error instanceof KnowledgeError) {
        throw mapKnowledgeErrorToMcp(error);
      }
      if (error instanceof Error) {
        // Handle SQLite errors
        if (error.message.includes('SQLITE_')) {
          throw new McpError(
            McpErrorCode.InternalError,
            `Database error: ${error.message}`
          );
        }
      }
      throw error;
    }
  };
}
