import { getDatabase } from '../database/db.js';
import { searchNodes } from '../database/queries.js';
import { SearchNodesInput } from '../types/index.js';
import { wrapHandler } from '../utils/errors.js';
import { validateEnum, validateArray, validateString, validateUUID, validateNumber } from '../utils/validation.js';

/**
 * Schema for search_nodes tool
 */
export const searchNodesSchema = {
  type: "object" as const,
  properties: {
    query: {
      type: "string",
      description: "전문 검색 쿼리 (제목, 요약, 내용, 키워드 검색)"
    },
    type: {
      type: "string",
      enum: ["policy", "procedure", "decision", "knowledge", "meeting", "template", "reference"],
      description: "노드 타입 필터"
    },
    keywords: {
      type: "array",
      items: { type: "string" },
      description: "키워드 필터 (OR 조건)"
    },
    tags: {
      type: "array",
      items: { type: "string" },
      description: "태그 필터 (OR 조건)"
    },
    entities: {
      type: "object",
      properties: {
        people: { type: "array", items: { type: "string" } },
        projects: { type: "array", items: { type: "string" } },
        systems: { type: "array", items: { type: "string" } }
      },
      description: "엔티티 필터 (AND 조건)"
    },
    parent_id: {
      type: "string",
      description: "부모 노드 ID 필터 (null이면 루트 노드만)"
    },
    created_after: {
      type: "string",
      description: "생성일 이후 필터 (ISO 8601)"
    },
    created_before: {
      type: "string",
      description: "생성일 이전 필터 (ISO 8601)"
    },
    updated_after: {
      type: "string",
      description: "수정일 이후 필터 (ISO 8601)"
    },
    updated_before: {
      type: "string",
      description: "수정일 이전 필터 (ISO 8601)"
    },
    related_to: {
      type: "object",
      properties: {
        node_id: { type: "string" },
        relation_types: {
          type: "array",
          items: { type: "string" }
        },
        direction: {
          type: "string",
          enum: ["incoming", "outgoing", "both"]
        },
        max_hops: { type: "number" }
      },
      description: "관계 기반 검색"
    },
    sort_by: {
      type: "string",
      enum: ["relevance", "created_at", "updated_at", "title"],
      description: "정렬 기준"
    },
    sort_order: {
      type: "string",
      enum: ["asc", "desc"],
      description: "정렬 순서"
    },
    limit: {
      type: "number",
      description: "결과 개수 제한 (기본값: 50)"
    },
    offset: {
      type: "number",
      description: "결과 오프셋 (기본값: 0)"
    }
  }
};

/**
 * Handle search_nodes tool call
 */
export const handleSearchNodes = wrapHandler((args: any) => {
  // Validate optional fields
  if (args.query !== undefined) {
    validateString(args.query, 'query', { minLength: 1 });
  }

  if (args.type !== undefined) {
    validateEnum(args.type, 'type', ['policy', 'procedure', 'decision', 'knowledge', 'meeting', 'template', 'reference'] as const);
  }

  if (args.keywords !== undefined) {
    validateArray(args.keywords, 'keywords', {
      itemValidator: (item) => validateString(item, 'keyword', { minLength: 1 })
    });
  }

  if (args.tags !== undefined) {
    validateArray(args.tags, 'tags', {
      itemValidator: (item) => validateString(item, 'tag', { minLength: 1 })
    });
  }

  if (args.parent_id !== undefined && args.parent_id !== null) {
    validateUUID(args.parent_id, 'parent_id');
  }

  if (args.related_to !== undefined) {
    validateUUID(args.related_to.node_id, 'related_to.node_id');
    if (args.related_to.direction !== undefined) {
      validateEnum(args.related_to.direction, 'related_to.direction', ['incoming', 'outgoing', 'both'] as const);
    }
    if (args.related_to.max_hops !== undefined) {
      validateNumber(args.related_to.max_hops, 'related_to.max_hops', { min: 1, max: 10, integer: true });
    }
  }

  if (args.sort_by !== undefined) {
    validateEnum(args.sort_by, 'sort_by', ['relevance', 'created_at', 'updated_at', 'title'] as const);
  }

  if (args.sort_order !== undefined) {
    validateEnum(args.sort_order, 'sort_order', ['asc', 'desc'] as const);
  }

  if (args.limit !== undefined) {
    validateNumber(args.limit, 'limit', { min: 1, max: 1000, integer: true });
  }

  if (args.offset !== undefined) {
    validateNumber(args.offset, 'offset', { min: 0, integer: true });
  }

  const db = getDatabase();
  const input: SearchNodesInput = {
    query: args.query,
    type: args.type,
    keywords: args.keywords,
    tags: args.tags,
    entities: args.entities,
    parent_id: args.parent_id,
    created_after: args.created_after,
    created_before: args.created_before,
    updated_after: args.updated_after,
    updated_before: args.updated_before,
    related_to: args.related_to,
    sort_by: args.sort_by,
    sort_order: args.sort_order,
    limit: args.limit,
    offset: args.offset
  };

  const result = searchNodes(db, input);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});
