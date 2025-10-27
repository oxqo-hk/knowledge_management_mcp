import { getDatabase } from '../database/db.js';
import { createNode, getNode, updateNode, deleteNode } from '../database/queries.js';
import { CreateNodeInput, UpdateNodeInput, NodeType } from '../types/index.js';
import { wrapHandler } from '../utils/errors.js';
import {
  validateRequired,
  validateString,
  validateArray,
  validateEnum,
  validateUUID
} from '../utils/validation.js';

/**
 * Schema for create_node tool
 */
export const createNodeSchema = {
  type: "object" as const,
  properties: {
    type: {
      type: "string",
      enum: ["policy", "procedure", "decision", "knowledge", "meeting", "template", "reference"],
      description: "노드 타입"
    },
    title: {
      type: "string",
      description: "노드 제목"
    },
    summary: {
      type: "string",
      description: "요약 (100-200 토큰 권장)"
    },
    content: {
      type: "string",
      description: "전체 내용"
    },
    keywords: {
      type: "array",
      items: { type: "string" },
      description: "검색용 키워드"
    },
    tags: {
      type: "array",
      items: { type: "string" },
      description: "분류용 태그"
    },
    entities: {
      type: "object",
      properties: {
        people: {
          type: "array",
          items: { type: "string" }
        },
        projects: {
          type: "array",
          items: { type: "string" }
        },
        systems: {
          type: "array",
          items: { type: "string" }
        }
      },
      description: "엔티티 정보"
    },
    parent_id: {
      type: "string",
      description: "부모 노드 ID"
    },
    source_type: {
      type: "string",
      description: "출처 타입 (email, chat, document 등)"
    },
    external_links: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string" },
          url: { type: "string" },
          title: { type: "string" },
          description: { type: "string" }
        }
      },
      description: "외부 링크"
    }
  },
  required: ["type", "title", "summary", "content", "keywords", "entities"]
};

/**
 * Schema for get_node tool
 */
export const getNodeSchema = {
  type: "object" as const,
  properties: {
    node_id: {
      type: "string",
      description: "조회할 노드 ID"
    }
  },
  required: ["node_id"]
};

/**
 * Schema for update_node tool
 */
export const updateNodeSchema = {
  type: "object" as const,
  properties: {
    node_id: {
      type: "string",
      description: "수정할 노드 ID"
    },
    updates: {
      type: "object",
      properties: {
        type: { type: "string" },
        title: { type: "string" },
        summary: { type: "string" },
        content: { type: "string" },
        keywords: {
          type: "array",
          items: { type: "string" }
        },
        tags: {
          type: "array",
          items: { type: "string" }
        },
        entities: {
          type: "object",
          properties: {
            people: { type: "array", items: { type: "string" } },
            projects: { type: "array", items: { type: "string" } },
            systems: { type: "array", items: { type: "string" } }
          }
        },
        parent_id: { type: "string" },
        source_type: { type: "string" },
        external_links: {
          type: "array",
          items: { type: "object" }
        }
      },
      description: "수정할 필드들"
    }
  },
  required: ["node_id", "updates"]
};

/**
 * Schema for delete_node tool
 */
export const deleteNodeSchema = {
  type: "object" as const,
  properties: {
    node_id: {
      type: "string",
      description: "삭제할 노드 ID"
    }
  },
  required: ["node_id"]
};

/**
 * Handle create_node tool call
 */
export const handleCreateNode = wrapHandler((args: any) => {
  // Validate required fields
  validateRequired(args, ['type', 'title', 'summary', 'content', 'keywords', 'entities'], 'create_node');

  // Validate field types
  validateEnum(args.type, 'type', ['policy', 'procedure', 'decision', 'knowledge', 'meeting', 'template', 'reference'] as const);
  validateString(args.title, 'title', { minLength: 1, maxLength: 500 });
  validateString(args.summary, 'summary', { minLength: 1, maxLength: 2000 });
  validateString(args.content, 'content', { minLength: 1 });
  validateArray(args.keywords, 'keywords', {
    minLength: 1,
    itemValidator: (item) => validateString(item, 'keyword', { minLength: 1 })
  });

  if (args.tags !== undefined && args.tags !== null) {
    validateArray(args.tags, 'tags', {
      itemValidator: (item) => validateString(item, 'tag', { minLength: 1 })
    });
  }

  if (args.parent_id !== undefined && args.parent_id !== null) {
    validateUUID(args.parent_id, 'parent_id');
  }

  const db = getDatabase();
  const input: CreateNodeInput = {
    type: args.type as NodeType,
    title: args.title,
    summary: args.summary,
    content: args.content,
    keywords: args.keywords,
    tags: args.tags,
    entities: args.entities || {},
    parent_id: args.parent_id,
    source_type: args.source_type,
    external_links: args.external_links
  };

  const result = createNode(db, input);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});

/**
 * Handle get_node tool call
 */
export const handleGetNode = wrapHandler((args: any) => {
  validateRequired(args, ['node_id'], 'get_node');
  validateUUID(args.node_id, 'node_id');

  const db = getDatabase();
  const node = getNode(db, args.node_id);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(node, null, 2)
      }
    ]
  };
});

/**
 * Handle update_node tool call
 */
export const handleUpdateNode = wrapHandler((args: any) => {
  validateRequired(args, ['node_id', 'updates'], 'update_node');
  validateUUID(args.node_id, 'node_id');

  // Validate updates object
  const updates = args.updates;
  if (updates.type !== undefined) {
    validateEnum(updates.type, 'updates.type', ['policy', 'procedure', 'decision', 'knowledge', 'meeting', 'template', 'reference'] as const);
  }
  if (updates.title !== undefined) {
    validateString(updates.title, 'updates.title', { minLength: 1, maxLength: 500 });
  }
  if (updates.parent_id !== undefined && updates.parent_id !== null) {
    validateUUID(updates.parent_id, 'updates.parent_id');
  }

  const db = getDatabase();
  const input: UpdateNodeInput = {
    node_id: args.node_id,
    updates: args.updates
  };

  const result = updateNode(db, input);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});

/**
 * Handle delete_node tool call
 */
export const handleDeleteNode = wrapHandler((args: any) => {
  validateRequired(args, ['node_id'], 'delete_node');
  validateUUID(args.node_id, 'node_id');

  const db = getDatabase();
  const result = deleteNode(db, args.node_id);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});
