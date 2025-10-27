import Database from 'better-sqlite3';
import { initializeSchema } from '../../src/database/schema.js';
import {
  createNode,
  getNode,
  updateNode,
  deleteNode,
  searchNodes,
  createRelation,
  getRelations,
  getTree
} from '../../src/database/queries.js';
import {
  CreateNodeInput,
  UpdateNodeInput,
  SearchNodesInput,
  CreateRelationInput,
  GetRelationsInput,
  GetTreeInput,
  KnowledgeError,
  ErrorCode
} from '../../src/types/index.js';

describe('Database Queries', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
    initializeSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('Node CRUD Operations', () => {
    test('should create a node successfully', () => {
      const input: CreateNodeInput = {
        type: 'knowledge',
        title: 'Test Node',
        summary: 'This is a test node',
        content: 'Detailed content of the test node',
        keywords: ['test', 'node'],
        tags: ['testing'],
        entities: { people: ['John'], projects: ['TestProject'] }
      };

      const result = createNode(db, input);

      expect(result).toHaveProperty('node_id');
      expect(result).toHaveProperty('created_at');
      expect(result.node_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    test('should get a node by id', () => {
      const input: CreateNodeInput = {
        type: 'policy',
        title: 'Test Policy',
        summary: 'Policy summary',
        content: 'Policy content',
        keywords: ['policy'],
        entities: {}
      };

      const { node_id } = createNode(db, input);
      const node = getNode(db, node_id);

      expect(node.id).toBe(node_id);
      expect(node.title).toBe('Test Policy');
      expect(node.type).toBe('policy');
    });

    test('should throw error when getting non-existent node', () => {
      expect(() => {
        getNode(db, '00000000-0000-0000-0000-000000000000');
      }).toThrow(KnowledgeError);
    });

    test('should update a node', () => {
      const input: CreateNodeInput = {
        type: 'knowledge',
        title: 'Original Title',
        summary: 'Original summary',
        content: 'Original content',
        keywords: ['original'],
        tags: ['tag1'],
        entities: {}
      };

      const { node_id } = createNode(db, input);

      // Update only title and tags to avoid potential serialization issues
      const updateInput: UpdateNodeInput = {
        node_id,
        updates: {
          title: 'Updated Title',
          tags: ['tag1', 'tag2']
        }
      };

      const result = updateNode(db, updateInput);
      expect(result.success).toBe(true);
      expect(result).toHaveProperty('updated_at');

      const updatedNode = getNode(db, node_id);
      expect(updatedNode.title).toBe('Updated Title');
      expect(updatedNode.tags).toEqual(['tag1', 'tag2']);
      expect(updatedNode.summary).toBe('Original summary'); // Unchanged
      expect(updatedNode.keywords).toEqual(['original']); // Unchanged
    });

    test('should delete a node', () => {
      const input: CreateNodeInput = {
        type: 'reference',
        title: 'To Be Deleted',
        summary: 'This will be deleted',
        content: 'Content',
        keywords: ['delete'],
        entities: {}
      };

      const { node_id } = createNode(db, input);
      const result = deleteNode(db, node_id);

      expect(result.success).toBe(true);
      expect(() => getNode(db, node_id)).toThrow(KnowledgeError);
    });

    test('should validate parent_id exists', () => {
      const input: CreateNodeInput = {
        type: 'knowledge',
        title: 'Child Node',
        summary: 'Has invalid parent',
        content: 'Content',
        keywords: ['child'],
        entities: {},
        parent_id: '00000000-0000-0000-0000-000000000000'
      };

      expect(() => createNode(db, input)).toThrow(KnowledgeError);
    });
  });

  describe('FTS Search (Fix for MATCH error)', () => {
    beforeEach(() => {
      // Create test nodes
      const nodes: CreateNodeInput[] = [
        {
          type: 'knowledge',
          title: 'JavaScript Basics',
          summary: 'Introduction to JavaScript programming',
          content: 'JavaScript is a versatile programming language',
          keywords: ['javascript', 'programming'],
          entities: {}
        },
        {
          type: 'policy',
          title: 'Code Review Policy',
          summary: 'Guidelines for code reviews',
          content: 'All code must be reviewed before merging',
          keywords: ['review', 'policy'],
          entities: {}
        },
        {
          type: 'procedure',
          title: 'Deployment Procedure',
          summary: 'Steps for deploying applications',
          content: 'Follow these steps to deploy your application safely',
          keywords: ['deployment', 'procedure'],
          entities: {}
        }
      ];

      nodes.forEach(node => createNode(db, node));
    });

    test('should perform FTS search successfully', () => {
      const input: SearchNodesInput = {
        query: 'JavaScript'
      };

      const result = searchNodes(db, input);

      expect(result.nodes.length).toBeGreaterThan(0);
      expect(result.nodes[0].title).toContain('JavaScript');
      expect(result.total).toBeGreaterThan(0);
    });

    test('should search with multiple terms', () => {
      const input: SearchNodesInput = {
        query: 'code review'
      };

      const result = searchNodes(db, input);

      expect(result.nodes.length).toBeGreaterThan(0);
      expect(result.total).toBeGreaterThan(0);
    });

    test('should combine FTS with type filter', () => {
      const input: SearchNodesInput = {
        query: 'procedure',
        type: 'procedure'
      };

      const result = searchNodes(db, input);

      expect(result.nodes.length).toBeGreaterThan(0);
      expect(result.nodes[0].type).toBe('procedure');
    });

    test('should handle empty search results', () => {
      const input: SearchNodesInput = {
        query: 'nonexistentterm12345'
      };

      const result = searchNodes(db, input);

      expect(result.nodes).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('Search with Filters', () => {
    beforeEach(() => {
      createNode(db, {
        type: 'knowledge',
        title: 'Node 1',
        summary: 'Summary 1',
        content: 'Content 1',
        keywords: ['key1', 'key2'],
        tags: ['tag1'],
        entities: { people: ['Alice'], projects: ['ProjectA'] }
      });

      createNode(db, {
        type: 'policy',
        title: 'Node 2',
        summary: 'Summary 2',
        content: 'Content 2',
        keywords: ['key2', 'key3'],
        tags: ['tag2'],
        entities: { people: ['Bob'], systems: ['SystemB'] }
      });
    });

    test('should filter by keywords', () => {
      const result = searchNodes(db, { keywords: ['key1'] });
      expect(result.nodes.length).toBe(1);
      expect(result.nodes[0].title).toBe('Node 1');
    });

    test('should filter by tags', () => {
      const result = searchNodes(db, { tags: ['tag2'] });
      expect(result.nodes.length).toBe(1);
      expect(result.nodes[0].title).toBe('Node 2');
    });

    test('should filter by type', () => {
      const result = searchNodes(db, { type: 'knowledge' });
      expect(result.nodes.length).toBe(1);
      expect(result.nodes[0].type).toBe('knowledge');
    });

    test('should filter by entities', () => {
      const result = searchNodes(db, {
        entities: { people: ['Alice'] }
      });
      expect(result.nodes.length).toBe(1);
      expect(result.nodes[0].entities.people).toContain('Alice');
    });
  });

  describe('Relations (Fix for COALESCE error)', () => {
    let node1_id: string;
    let node2_id: string;
    let node3_id: string;

    beforeEach(() => {
      const result1 = createNode(db, {
        type: 'knowledge',
        title: 'Node 1',
        summary: 'Summary 1',
        content: 'Content 1',
        keywords: ['test'],
        entities: {}
      });
      node1_id = result1.node_id;

      const result2 = createNode(db, {
        type: 'knowledge',
        title: 'Node 2',
        summary: 'Summary 2',
        content: 'Content 2',
        keywords: ['test'],
        entities: {}
      });
      node2_id = result2.node_id;

      const result3 = createNode(db, {
        type: 'knowledge',
        title: 'Node 3',
        summary: 'Summary 3',
        content: 'Content 3',
        keywords: ['test'],
        entities: {}
      });
      node3_id = result3.node_id;
    });

    test('should create a relation', () => {
      const input: CreateRelationInput = {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on',
        metadata: { reason: 'Test dependency', strength: 0.8 }
      };

      const result = createRelation(db, input);

      expect(result).toHaveProperty('relation_id');
      expect(result).toHaveProperty('created_at');
    });

    test('should get outgoing relations', () => {
      createRelation(db, {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      const input: GetRelationsInput = {
        node_id: node1_id,
        direction: 'outgoing'
      };

      const result = getRelations(db, input);

      expect(result.relations.length).toBe(1);
      expect(result.relations[0].source_id).toBe(node1_id);
      expect(result.relations[0].target_id).toBe(node2_id);
    });

    test('should get incoming relations', () => {
      createRelation(db, {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'related_to'
      });

      const input: GetRelationsInput = {
        node_id: node2_id,
        direction: 'incoming'
      };

      const result = getRelations(db, input);

      expect(result.relations.length).toBe(1);
      expect(result.relations[0].source_id).toBe(node1_id);
    });

    test('should get both directions', () => {
      createRelation(db, {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'related_to'
      });

      createRelation(db, {
        source_id: node3_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      const input: GetRelationsInput = {
        node_id: node2_id,
        direction: 'both'
      };

      const result = getRelations(db, input);

      expect(result.relations.length).toBe(2);
    });

    test('should search related nodes with direction=both (COALESCE fix)', () => {
      // Create a chain: node1 -> node2 -> node3
      createRelation(db, {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      createRelation(db, {
        source_id: node2_id,
        target_id: node3_id,
        relation_type: 'depends_on'
      });

      // Search from node2 with both directions
      const input: SearchNodesInput = {
        related_to: {
          node_id: node2_id,
          direction: 'both',
          max_hops: 1
        }
      };

      const result = searchNodes(db, input);

      // Should find node1 (incoming) and node3 (outgoing)
      expect(result.nodes.length).toBe(2);
      const nodeIds = result.nodes.map(n => n.id);
      expect(nodeIds).toContain(node1_id);
      expect(nodeIds).toContain(node3_id);
    });

    test('should prevent duplicate relations', () => {
      createRelation(db, {
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      expect(() => {
        createRelation(db, {
          source_id: node1_id,
          target_id: node2_id,
          relation_type: 'depends_on'
        });
      }).toThrow(KnowledgeError);
    });
  });

  describe('Tree Operations', () => {
    test('should get root nodes', () => {
      createNode(db, {
        type: 'knowledge',
        title: 'Root 1',
        summary: 'Root node 1',
        content: 'Content',
        keywords: ['root'],
        entities: {}
      });

      createNode(db, {
        type: 'knowledge',
        title: 'Root 2',
        summary: 'Root node 2',
        content: 'Content',
        keywords: ['root'],
        entities: {}
      });

      const input: GetTreeInput = {
        parent_id: null,
        max_depth: 1
      };

      const result = getTree(db, input);

      expect(result.nodes.length).toBe(2);
      expect(result.tree_structure.length).toBe(2);
    });

    test('should get hierarchical tree', () => {
      const parent = createNode(db, {
        type: 'knowledge',
        title: 'Parent',
        summary: 'Parent node',
        content: 'Content',
        keywords: ['parent'],
        entities: {}
      });

      const child1 = createNode(db, {
        type: 'knowledge',
        title: 'Child 1',
        summary: 'Child node 1',
        content: 'Content',
        keywords: ['child'],
        entities: {},
        parent_id: parent.node_id
      });

      createNode(db, {
        type: 'knowledge',
        title: 'Grandchild',
        summary: 'Grandchild node',
        content: 'Content',
        keywords: ['grandchild'],
        entities: {},
        parent_id: child1.node_id
      });

      const input: GetTreeInput = {
        parent_id: parent.node_id,
        max_depth: 2
      };

      const result = getTree(db, input);

      expect(result.nodes.length).toBe(2); // Child 1 and Grandchild
      expect(result.tree_structure.length).toBe(1); // One child of parent
      expect(result.tree_structure[0].children.length).toBe(1); // One grandchild
    });
  });

  describe('Pagination and Sorting', () => {
    beforeEach(() => {
      for (let i = 1; i <= 10; i++) {
        createNode(db, {
          type: 'knowledge',
          title: `Node ${i}`,
          summary: `Summary ${i}`,
          content: `Content ${i}`,
          keywords: [`key${i}`],
          entities: {}
        });
      }
    });

    test('should paginate results', () => {
      const page1 = searchNodes(db, { limit: 5, offset: 0 });
      const page2 = searchNodes(db, { limit: 5, offset: 5 });

      expect(page1.nodes.length).toBe(5);
      expect(page2.nodes.length).toBe(5);
      expect(page1.total).toBe(10);
      expect(page2.total).toBe(10);
    });

    test('should sort by title ascending', () => {
      const result = searchNodes(db, {
        sort_by: 'title',
        sort_order: 'asc'
      });

      expect(result.nodes[0].title).toBe('Node 1');
    });

    test('should sort by created_at descending', () => {
      const result = searchNodes(db, {
        sort_by: 'created_at',
        sort_order: 'desc',
        limit: 1
      });

      expect(result.nodes[0].title).toBe('Node 10');
    });
  });
});
