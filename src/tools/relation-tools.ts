import { getDatabase } from '../database/db.js';
import { createRelation, getRelations } from '../database/queries.js';
import { CreateRelationInput, GetRelationsInput, RelationType } from '../types/index.js';
import { wrapHandler } from '../utils/errors.js';
import { validateRequired, validateEnum, validateUUID, validateNumber } from '../utils/validation.js';

/**
 * Schema for create_relation tool
 */
export const createRelationSchema = {
  type: "object" as const,
  properties: {
    source_id: {
      type: "string",
      description: "출발 노드 ID"
    },
    target_id: {
      type: "string",
      description: "도착 노드 ID"
    },
    relation_type: {
      type: "string",
      enum: ["depends_on", "related_to", "supersedes", "conflicts_with", "implements", "references"],
      description: "관계 타입"
    },
    metadata: {
      type: "object",
      properties: {
        reason: {
          type: "string",
          description: "관계의 이유"
        },
        strength: {
          type: "number",
          description: "관계의 강도 (0.0 ~ 1.0)"
        }
      },
      description: "추가 메타데이터"
    }
  },
  required: ["source_id", "target_id", "relation_type"]
};

/**
 * Schema for get_relations tool
 */
export const getRelationsSchema = {
  type: "object" as const,
  properties: {
    node_id: {
      type: "string",
      description: "조회할 노드 ID"
    },
    direction: {
      type: "string",
      enum: ["incoming", "outgoing", "both"],
      description: "관계 방향 (기본값: both)"
    },
    relation_type: {
      type: "string",
      enum: ["depends_on", "related_to", "supersedes", "conflicts_with", "implements", "references"],
      description: "관계 타입 필터"
    }
  },
  required: ["node_id"]
};

/**
 * Handle create_relation tool call
 */
export const handleCreateRelation = wrapHandler((args: any) => {
  validateRequired(args, ['source_id', 'target_id', 'relation_type'], 'create_relation');
  validateUUID(args.source_id, 'source_id');
  validateUUID(args.target_id, 'target_id');
  validateEnum(args.relation_type, 'relation_type', ['depends_on', 'related_to', 'supersedes', 'conflicts_with', 'implements', 'references'] as const);

  if (args.metadata?.strength !== undefined) {
    validateNumber(args.metadata.strength, 'metadata.strength', { min: 0, max: 1 });
  }

  const db = getDatabase();
  const input: CreateRelationInput = {
    source_id: args.source_id,
    target_id: args.target_id,
    relation_type: args.relation_type as RelationType,
    metadata: args.metadata
  };

  const result = createRelation(db, input);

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
 * Handle get_relations tool call
 */
export const handleGetRelations = wrapHandler((args: any) => {
  validateRequired(args, ['node_id'], 'get_relations');
  validateUUID(args.node_id, 'node_id');

  if (args.direction !== undefined) {
    validateEnum(args.direction, 'direction', ['incoming', 'outgoing', 'both'] as const);
  }

  if (args.relation_type !== undefined) {
    validateEnum(args.relation_type, 'relation_type', ['depends_on', 'related_to', 'supersedes', 'conflicts_with', 'implements', 'references'] as const);
  }

  const db = getDatabase();
  const input: GetRelationsInput = {
    node_id: args.node_id,
    direction: args.direction,
    relation_type: args.relation_type
  };

  const result = getRelations(db, input);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
});
