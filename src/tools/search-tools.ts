import { getDatabase } from '../database/db.js';
import { searchNodes } from '../database/queries.js';
import { SearchNodesInput } from '../types/index.js';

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
export function handleSearchNodes(args: any) {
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
}
