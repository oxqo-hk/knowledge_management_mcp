import { getDatabase } from '../database/db.js';
import { getTree } from '../database/queries.js';
import { GetTreeInput } from '../types/index.js';
import { wrapHandler } from '../utils/errors.js';
import { validateUUID, validateNumber } from '../utils/validation.js';

/**
 * Schema for get_tree tool
 */
export const getTreeSchema = {
  type: "object" as const,
  properties: {
    parent_id: {
      type: "string",
      description: "부모 노드 ID (null이면 루트 노드들, 생략 시에도 루트)"
    },
    max_depth: {
      type: "number",
      description: "최대 깊이 (기본값: 1)"
    }
  }
};

/**
 * Handle get_tree tool call
 */
export const handleGetTree = wrapHandler((args: any) => {
  if (args.parent_id !== undefined && args.parent_id !== null) {
    validateUUID(args.parent_id, 'parent_id');
  }

  if (args.max_depth !== undefined) {
    validateNumber(args.max_depth, 'max_depth', { min: 1, max: 10, integer: true });
  }

  const db = getDatabase();
  const input: GetTreeInput = {
    parent_id: args.parent_id,
    max_depth: args.max_depth
  };

  const result = getTree(db, input);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});
