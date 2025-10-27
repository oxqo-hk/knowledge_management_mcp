import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import {
  KnowledgeNode,
  NodeRelation,
  CreateNodeInput,
  UpdateNodeInput,
  SearchNodesInput,
  CreateRelationInput,
  GetRelationsInput,
  GetTreeInput,
  TreeNode,
  ErrorCode,
  KnowledgeError,
  Entities,
  ExternalLink
} from '../types/index.js';
import { now } from './db.js';

/**
 * Serialize and deserialize helpers
 */
function serializeArray(arr: string[]): string {
  return JSON.stringify(arr || []);
}

function deserializeArray(json: string): string[] {
  try {
    return JSON.parse(json || '[]');
  } catch {
    return [];
  }
}

function serializeEntities(entities: Entities): string {
  return JSON.stringify(entities || {});
}

function deserializeEntities(json: string): Entities {
  try {
    return JSON.parse(json || '{}');
  } catch {
    return {};
  }
}

function serializeExternalLinks(links: ExternalLink[]): string {
  return JSON.stringify(links || []);
}

function deserializeExternalLinks(json: string): ExternalLink[] {
  try {
    return JSON.parse(json || '[]');
  } catch {
    return [];
  }
}

/**
 * Convert database row to KnowledgeNode
 */
function rowToNode(row: any): KnowledgeNode {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    summary: row.summary,
    content: row.content,
    keywords: deserializeArray(row.keywords),
    tags: deserializeArray(row.tags),
    entities: deserializeEntities(row.entities),
    parent_id: row.parent_id,
    source_type: row.source_type || '',
    external_links: deserializeExternalLinks(row.external_links),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

/**
 * Convert database row to NodeRelation
 */
function rowToRelation(row: any): NodeRelation {
  return {
    id: row.id,
    source_id: row.source_id,
    target_id: row.target_id,
    relation_type: row.relation_type,
    metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    created_at: row.created_at
  };
}

/**
 * Create a new node
 */
export function createNode(db: Database.Database, input: CreateNodeInput): { node_id: string; created_at: string } {
  const id = uuidv4();
  const timestamp = now();

  // Validate parent_id if provided
  if (input.parent_id) {
    const parent = db.prepare('SELECT id FROM nodes WHERE id = ?').get(input.parent_id);
    if (!parent) {
      throw new KnowledgeError(
        ErrorCode.INVALID_PARENT,
        `Parent node not found: ${input.parent_id}`
      );
    }
  }

  const stmt = db.prepare(`
    INSERT INTO nodes (
      id, type, title, summary, content, keywords, tags, entities,
      parent_id, source_type, external_links, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    input.type,
    input.title,
    input.summary,
    input.content,
    serializeArray(input.keywords),
    serializeArray(input.tags || []),
    serializeEntities(input.entities),
    input.parent_id || null,
    input.source_type || '',
    serializeExternalLinks(input.external_links || []),
    timestamp,
    timestamp
  );

  return { node_id: id, created_at: timestamp };
}

/**
 * Get a node by ID
 */
export function getNode(db: Database.Database, node_id: string): KnowledgeNode {
  const row = db.prepare('SELECT * FROM nodes WHERE id = ?').get(node_id);

  if (!row) {
    throw new KnowledgeError(
      ErrorCode.NODE_NOT_FOUND,
      `Node not found: ${node_id}`
    );
  }

  return rowToNode(row);
}

/**
 * Update a node
 */
export function updateNode(db: Database.Database, input: UpdateNodeInput): { success: boolean; updated_at: string } {
  const timestamp = now();
  const updates = input.updates;

  // Check if node exists
  const existing = db.prepare('SELECT id FROM nodes WHERE id = ?').get(input.node_id);
  if (!existing) {
    throw new KnowledgeError(
      ErrorCode.NODE_NOT_FOUND,
      `Node not found: ${input.node_id}`
    );
  }

  // Validate parent_id if being updated
  if (updates.parent_id !== undefined && updates.parent_id !== null) {
    const parent = db.prepare('SELECT id FROM nodes WHERE id = ?').get(updates.parent_id);
    if (!parent) {
      throw new KnowledgeError(
        ErrorCode.INVALID_PARENT,
        `Parent node not found: ${updates.parent_id}`
      );
    }
  }

  // Build dynamic update query
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.type !== undefined) {
    fields.push('type = ?');
    values.push(updates.type);
  }
  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.summary !== undefined) {
    fields.push('summary = ?');
    values.push(updates.summary);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    values.push(updates.content);
  }
  if (updates.keywords !== undefined) {
    fields.push('keywords = ?');
    values.push(serializeArray(updates.keywords));
  }
  if (updates.tags !== undefined) {
    fields.push('tags = ?');
    values.push(serializeArray(updates.tags));
  }
  if (updates.entities !== undefined) {
    fields.push('entities = ?');
    values.push(serializeEntities(updates.entities));
  }
  if (updates.parent_id !== undefined) {
    fields.push('parent_id = ?');
    values.push(updates.parent_id);
  }
  if (updates.source_type !== undefined) {
    fields.push('source_type = ?');
    values.push(updates.source_type);
  }
  if (updates.external_links !== undefined) {
    fields.push('external_links = ?');
    values.push(serializeExternalLinks(updates.external_links));
  }

  fields.push('updated_at = ?');
  values.push(timestamp);

  values.push(input.node_id);

  const stmt = db.prepare(`
    UPDATE nodes SET ${fields.join(', ')} WHERE id = ?
  `);

  stmt.run(...values);

  return { success: true, updated_at: timestamp };
}

/**
 * Delete a node
 */
export function deleteNode(db: Database.Database, node_id: string): { success: boolean } {
  const result = db.prepare('DELETE FROM nodes WHERE id = ?').run(node_id);

  if (result.changes === 0) {
    throw new KnowledgeError(
      ErrorCode.NODE_NOT_FOUND,
      `Node not found: ${node_id}`
    );
  }

  return { success: true };
}

/**
 * Search nodes with complex filters
 */
export function searchNodes(
  db: Database.Database,
  input: SearchNodesInput
): { nodes: KnowledgeNode[]; total: number } {
  let query = 'SELECT DISTINCT n.* FROM nodes n';
  let countQuery = 'SELECT COUNT(DISTINCT n.id) as total FROM nodes n';
  const conditions: string[] = [];
  const params: any = {};

  // FTS search
  if (input.query) {
    query += ' LEFT JOIN nodes_fts fts ON fts.rowid = n.rowid';
    countQuery += ' LEFT JOIN nodes_fts fts ON fts.rowid = n.rowid';
    conditions.push('fts.nodes_fts MATCH :query');
    params.query = input.query;
  }

  // Type filter
  if (input.type) {
    conditions.push('n.type = :type');
    params.type = input.type;
  }

  // Keywords filter (OR)
  if (input.keywords && input.keywords.length > 0) {
    const keywordConditions = input.keywords.map((_, i) => `n.keywords LIKE :keyword${i}`);
    conditions.push(`(${keywordConditions.join(' OR ')})`);
    input.keywords.forEach((kw, i) => {
      params[`keyword${i}`] = `%"${kw}"%`;
    });
  }

  // Tags filter (OR)
  if (input.tags && input.tags.length > 0) {
    const tagConditions = input.tags.map((_, i) => `n.tags LIKE :tag${i}`);
    conditions.push(`(${tagConditions.join(' OR ')})`);
    input.tags.forEach((tag, i) => {
      params[`tag${i}`] = `%"${tag}"%`;
    });
  }

  // Entities filter (AND)
  if (input.entities) {
    if (input.entities.people && input.entities.people.length > 0) {
      input.entities.people.forEach((person, i) => {
        conditions.push(`n.entities LIKE :person${i}`);
        params[`person${i}`] = `%"${person}"%`;
      });
    }
    if (input.entities.projects && input.entities.projects.length > 0) {
      input.entities.projects.forEach((project, i) => {
        conditions.push(`n.entities LIKE :project${i}`);
        params[`project${i}`] = `%"${project}"%`;
      });
    }
    if (input.entities.systems && input.entities.systems.length > 0) {
      input.entities.systems.forEach((system, i) => {
        conditions.push(`n.entities LIKE :system${i}`);
        params[`system${i}`] = `%"${system}"%`;
      });
    }
  }

  // Parent filter
  if (input.parent_id !== undefined) {
    if (input.parent_id === null) {
      conditions.push('n.parent_id IS NULL');
    } else {
      conditions.push('n.parent_id = :parent_id');
      params.parent_id = input.parent_id;
    }
  }

  // Time filters
  if (input.created_after) {
    conditions.push('n.created_at >= :created_after');
    params.created_after = input.created_after;
  }
  if (input.created_before) {
    conditions.push('n.created_at <= :created_before');
    params.created_before = input.created_before;
  }
  if (input.updated_after) {
    conditions.push('n.updated_at >= :updated_after');
    params.updated_after = input.updated_after;
  }
  if (input.updated_before) {
    conditions.push('n.updated_at <= :updated_before');
    params.updated_before = input.updated_before;
  }

  // Related nodes filter
  if (input.related_to) {
    const relatedIds = getRelatedNodeIds(db, input.related_to);
    if (relatedIds.length > 0) {
      const placeholders = relatedIds.map((_, i) => `:related${i}`).join(', ');
      conditions.push(`n.id IN (${placeholders})`);
      relatedIds.forEach((id, i) => {
        params[`related${i}`] = id;
      });
    } else {
      // No related nodes found, return empty result
      return { nodes: [], total: 0 };
    }
  }

  // Add WHERE clause
  if (conditions.length > 0) {
    const whereClause = ' WHERE ' + conditions.join(' AND ');
    query += whereClause;
    countQuery += whereClause;
  }

  // Get total count
  const totalResult = db.prepare(countQuery).get(params) as any;
  const total = totalResult.total;

  // Sorting
  const sortBy = input.sort_by || 'updated_at';
  const sortOrder = input.sort_order || 'desc';
  const sortColumn = sortBy === 'relevance' ? 'n.updated_at' : `n.${sortBy}`;
  query += ` ORDER BY ${sortColumn} ${sortOrder.toUpperCase()}`;

  // Pagination
  const limit = input.limit || 50;
  const offset = input.offset || 0;
  query += ' LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;

  // Execute query
  const rows = db.prepare(query).all(params);
  const nodes = rows.map(rowToNode);

  return { nodes, total };
}

/**
 * Get related node IDs through graph traversal
 */
function getRelatedNodeIds(
  db: Database.Database,
  related: NonNullable<SearchNodesInput['related_to']>
): string[] {
  const maxHops = related.max_hops || 1;
  const direction = related.direction || 'both';
  const relationTypes = related.relation_types;

  // Build recursive CTE query
  let cteQuery = `
    WITH RECURSIVE related_nodes(id, hop) AS (
      VALUES(:start_node_id, 0)
      UNION
      SELECT
        CASE
          WHEN :direction = 'outgoing' THEN r.target_id
          WHEN :direction = 'incoming' THEN r.source_id
          ELSE COALESCE(
            CASE WHEN r.source_id = rn.id THEN r.target_id ELSE r.source_id END
          )
        END,
        rn.hop + 1
      FROM related_nodes rn
      JOIN relations r ON (
        (:direction = 'outgoing' AND r.source_id = rn.id) OR
        (:direction = 'incoming' AND r.target_id = rn.id) OR
        (:direction = 'both' AND (r.source_id = rn.id OR r.target_id = rn.id))
      )
      WHERE rn.hop < :max_hops
  `;

  const params: any = {
    start_node_id: related.node_id,
    direction: direction,
    max_hops: maxHops
  };

  // Add relation type filter
  if (relationTypes && relationTypes.length > 0) {
    const placeholders = relationTypes.map((_, i) => `:rel_type${i}`).join(', ');
    cteQuery += ` AND r.relation_type IN (${placeholders})`;
    relationTypes.forEach((type, i) => {
      params[`rel_type${i}`] = type;
    });
  }

  cteQuery += `
    )
    SELECT DISTINCT id FROM related_nodes WHERE hop > 0
  `;

  const rows = db.prepare(cteQuery).all(params);
  return rows.map((row: any) => row.id);
}

/**
 * Create a relation
 */
export function createRelation(
  db: Database.Database,
  input: CreateRelationInput
): { relation_id: string; created_at: string } {
  const id = uuidv4();
  const timestamp = now();

  // Validate source and target nodes exist
  const source = db.prepare('SELECT id FROM nodes WHERE id = ?').get(input.source_id);
  const target = db.prepare('SELECT id FROM nodes WHERE id = ?').get(input.target_id);

  if (!source) {
    throw new KnowledgeError(
      ErrorCode.NODE_NOT_FOUND,
      `Source node not found: ${input.source_id}`
    );
  }
  if (!target) {
    throw new KnowledgeError(
      ErrorCode.NODE_NOT_FOUND,
      `Target node not found: ${input.target_id}`
    );
  }

  // Check for duplicate relation
  const existing = db.prepare(`
    SELECT id FROM relations
    WHERE source_id = ? AND target_id = ? AND relation_type = ?
  `).get(input.source_id, input.target_id, input.relation_type);

  if (existing) {
    throw new KnowledgeError(
      ErrorCode.DUPLICATE_RELATION,
      `Relation already exists: ${input.source_id} -[${input.relation_type}]-> ${input.target_id}`
    );
  }

  const stmt = db.prepare(`
    INSERT INTO relations (id, source_id, target_id, relation_type, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    input.source_id,
    input.target_id,
    input.relation_type,
    input.metadata ? JSON.stringify(input.metadata) : null,
    timestamp
  );

  return { relation_id: id, created_at: timestamp };
}

/**
 * Get relations for a node
 */
export function getRelations(
  db: Database.Database,
  input: GetRelationsInput
): { relations: NodeRelation[] } {
  const direction = input.direction || 'both';
  const conditions: string[] = [];
  const params: any = { node_id: input.node_id };

  // Direction filter
  if (direction === 'outgoing') {
    conditions.push('source_id = :node_id');
  } else if (direction === 'incoming') {
    conditions.push('target_id = :node_id');
  } else {
    conditions.push('(source_id = :node_id OR target_id = :node_id)');
  }

  // Relation type filter
  if (input.relation_type) {
    conditions.push('relation_type = :relation_type');
    params.relation_type = input.relation_type;
  }

  const query = `SELECT * FROM relations WHERE ${conditions.join(' AND ')}`;
  const rows = db.prepare(query).all(params);
  const relations = rows.map(rowToRelation);

  return { relations };
}

/**
 * Get tree structure
 */
export function getTree(
  db: Database.Database,
  input: GetTreeInput
): { nodes: KnowledgeNode[]; tree_structure: TreeNode[] } {
  const parentId = input.parent_id !== undefined ? input.parent_id : null;
  const maxDepth = input.max_depth || 1;

  // Get all nodes in the tree
  const allNodes = new Map<string, KnowledgeNode>();
  const nodesByParent = new Map<string | null, KnowledgeNode[]>();

  function fetchChildren(currentParentId: string | null, currentDepth: number) {
    if (currentDepth > maxDepth) return;

    const query = currentParentId === null
      ? 'SELECT * FROM nodes WHERE parent_id IS NULL'
      : 'SELECT * FROM nodes WHERE parent_id = ?';

    const rows = currentParentId === null
      ? db.prepare(query).all()
      : db.prepare(query).all(currentParentId);

    const nodes = rows.map(rowToNode);

    nodesByParent.set(currentParentId, nodes);

    for (const node of nodes) {
      allNodes.set(node.id, node);
      if (currentDepth < maxDepth) {
        fetchChildren(node.id, currentDepth + 1);
      }
    }
  }

  fetchChildren(parentId, 0);

  // Build tree structure
  function buildTree(currentParentId: string | null, depth: number): TreeNode[] {
    const children = nodesByParent.get(currentParentId) || [];
    return children.map(node => ({
      node,
      children: buildTree(node.id, depth + 1),
      depth
    }));
  }

  const tree_structure = buildTree(parentId, 0);
  const nodes = Array.from(allNodes.values());

  return { nodes, tree_structure };
}
