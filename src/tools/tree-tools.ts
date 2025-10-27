import { getDatabase } from '../database/db.js';
import { getTree } from '../database/queries.js';
import { GetTreeInput } from '../types/index.js';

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
export function handleGetTree(args: any) {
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
}
