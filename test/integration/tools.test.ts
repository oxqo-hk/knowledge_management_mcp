import Database from 'better-sqlite3';
import { initializeSchema } from '../../src/database/schema.js';
import { initializeDatabase, closeDatabase } from '../../src/database/db.js';
import {
  handleCreateNode,
  handleGetNode,
  handleUpdateNode,
  handleDeleteNode
} from '../../src/tools/node-tools.js';
import { handleSearchNodes } from '../../src/tools/search-tools.js';
import {
  handleCreateRelation,
  handleGetRelations
} from '../../src/tools/relation-tools.js';
import { handleGetTree } from '../../src/tools/tree-tools.js';
import { McpError } from '@modelcontextprotocol/sdk/types.js';

describe('Tool Handlers Integration', () => {
  beforeEach(() => {
    // Use in-memory database for tests
    process.env.DB_PATH = ':memory:';
    initializeDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('Node Tools', () => {
    test('should create node with validation', () => {
      const args = {
        type: 'knowledge',
        title: 'Test Node',
        summary: 'Test summary',
        content: 'Test content',
        keywords: ['test'],
        entities: {}
      };

      const result = handleCreateNode(args);

      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      expect(data).toHaveProperty('node_id');
      expect(data).toHaveProperty('created_at');
    });

    test('should reject invalid type', () => {
      const args = {
        type: 'invalid_type',
        title: 'Test',
        summary: 'Test',
        content: 'Test',
        keywords: ['test'],
        entities: {}
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should reject missing required fields', () => {
      const args = {
        type: 'knowledge',
        title: 'Test'
        // Missing summary, content, keywords, entities
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should reject empty title', () => {
      const args = {
        type: 'knowledge',
        title: '',
        summary: 'Test',
        content: 'Test',
        keywords: ['test'],
        entities: {}
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should reject title too long', () => {
      const args = {
        type: 'knowledge',
        title: 'x'.repeat(501),
        summary: 'Test',
        content: 'Test',
        keywords: ['test'],
        entities: {}
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should reject empty keywords array', () => {
      const args = {
        type: 'knowledge',
        title: 'Test',
        summary: 'Test',
        content: 'Test',
        keywords: [],
        entities: {}
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should reject invalid UUID for parent_id', () => {
      const args = {
        type: 'knowledge',
        title: 'Test',
        summary: 'Test',
        content: 'Test',
        keywords: ['test'],
        entities: {},
        parent_id: 'not-a-uuid'
      };

      expect(() => handleCreateNode(args)).toThrow(McpError);
    });

    test('should get node by id', () => {
      // First create a node
      const createResult = handleCreateNode({
        type: 'knowledge',
        title: 'Test',
        summary: 'Test',
        content: 'Test',
        keywords: ['test'],
        entities: {}
      });

      const createData = JSON.parse(createResult.content[0].text);
      const nodeId = createData.node_id;

      // Now get it
      const getResult = handleGetNode({ node_id: nodeId });
      const getData = JSON.parse(getResult.content[0].text);

      expect(getData.id).toBe(nodeId);
      expect(getData.title).toBe('Test');
    });

    test('should reject get with invalid UUID', () => {
      expect(() => {
        handleGetNode({ node_id: 'not-a-uuid' });
      }).toThrow(McpError);
    });

    test('should update node', () => {
      // Create node
      const createResult = handleCreateNode({
        type: 'knowledge',
        title: 'Original',
        summary: 'Original',
        content: 'Original',
        keywords: ['original'],
        entities: {}
      });

      const nodeId = JSON.parse(createResult.content[0].text).node_id;

      // Update it
      const updateResult = handleUpdateNode({
        node_id: nodeId,
        updates: {
          title: 'Updated'
        }
      });

      const updateData = JSON.parse(updateResult.content[0].text);
      expect(updateData.success).toBe(true);

      // Verify update
      const getResult = handleGetNode({ node_id: nodeId });
      const getData = JSON.parse(getResult.content[0].text);
      expect(getData.title).toBe('Updated');
      expect(getData.summary).toBe('Original'); // Unchanged
    });

    test('should delete node', () => {
      // Create node
      const createResult = handleCreateNode({
        type: 'knowledge',
        title: 'To Delete',
        summary: 'To Delete',
        content: 'To Delete',
        keywords: ['delete'],
        entities: {}
      });

      const nodeId = JSON.parse(createResult.content[0].text).node_id;

      // Delete it
      const deleteResult = handleDeleteNode({ node_id: nodeId });
      const deleteData = JSON.parse(deleteResult.content[0].text);
      expect(deleteData.success).toBe(true);

      // Verify it's gone
      expect(() => handleGetNode({ node_id: nodeId })).toThrow(McpError);
    });
  });

  describe('Search Tools', () => {
    beforeEach(() => {
      // Create test data
      handleCreateNode({
        type: 'knowledge',
        title: 'JavaScript Guide',
        summary: 'Learn JavaScript',
        content: 'JavaScript is a programming language',
        keywords: ['javascript', 'programming'],
        tags: ['tutorial'],
        entities: { people: ['John'] }
      });

      handleCreateNode({
        type: 'policy',
        title: 'Code Review Policy',
        summary: 'Review guidelines',
        content: 'All code must be reviewed',
        keywords: ['review', 'policy'],
        tags: ['process'],
        entities: { systems: ['GitHub'] }
      });
    });

    test('should search with FTS query', () => {
      const result = handleSearchNodes({ query: 'JavaScript' });
      const data = JSON.parse(result.content[0].text);

      expect(data.nodes.length).toBeGreaterThan(0);
      expect(data.nodes[0].title).toContain('JavaScript');
    });

    test('should filter by type', () => {
      const result = handleSearchNodes({ type: 'policy' });
      const data = JSON.parse(result.content[0].text);

      expect(data.nodes.length).toBe(1);
      expect(data.nodes[0].type).toBe('policy');
    });

    test('should filter by keywords', () => {
      const result = handleSearchNodes({ keywords: ['javascript'] });
      const data = JSON.parse(result.content[0].text);

      expect(data.nodes.length).toBe(1);
      expect(data.nodes[0].keywords).toContain('javascript');
    });

    test('should validate limit range', () => {
      expect(() => {
        handleSearchNodes({ limit: 0 });
      }).toThrow(McpError);

      expect(() => {
        handleSearchNodes({ limit: 1001 });
      }).toThrow(McpError);
    });

    test('should validate sort_by enum', () => {
      expect(() => {
        handleSearchNodes({ sort_by: 'invalid' });
      }).toThrow(McpError);
    });
  });

  describe('Relation Tools', () => {
    let node1_id: string;
    let node2_id: string;

    beforeEach(() => {
      const result1 = handleCreateNode({
        type: 'knowledge',
        title: 'Node 1',
        summary: 'Node 1',
        content: 'Content 1',
        keywords: ['test'],
        entities: {}
      });
      node1_id = JSON.parse(result1.content[0].text).node_id;

      const result2 = handleCreateNode({
        type: 'knowledge',
        title: 'Node 2',
        summary: 'Node 2',
        content: 'Content 2',
        keywords: ['test'],
        entities: {}
      });
      node2_id = JSON.parse(result2.content[0].text).node_id;
    });

    test('should create relation', () => {
      const result = handleCreateRelation({
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      const data = JSON.parse(result.content[0].text);
      expect(data).toHaveProperty('relation_id');
    });

    test('should validate relation_type enum', () => {
      expect(() => {
        handleCreateRelation({
          source_id: node1_id,
          target_id: node2_id,
          relation_type: 'invalid_type'
        });
      }).toThrow(McpError);
    });

    test('should validate strength range', () => {
      expect(() => {
        handleCreateRelation({
          source_id: node1_id,
          target_id: node2_id,
          relation_type: 'depends_on',
          metadata: { strength: 1.5 }
        });
      }).toThrow(McpError);
    });

    test('should get relations', () => {
      // Create relation
      handleCreateRelation({
        source_id: node1_id,
        target_id: node2_id,
        relation_type: 'depends_on'
      });

      // Get relations
      const result = handleGetRelations({
        node_id: node1_id,
        direction: 'outgoing'
      });

      const data = JSON.parse(result.content[0].text);
      expect(data.relations.length).toBe(1);
      expect(data.relations[0].source_id).toBe(node1_id);
    });

    test('should validate direction enum', () => {
      expect(() => {
        handleGetRelations({
          node_id: node1_id,
          direction: 'invalid'
        });
      }).toThrow(McpError);
    });
  });

  describe('Tree Tools', () => {
    test('should get root tree', () => {
      // Create root nodes
      handleCreateNode({
        type: 'knowledge',
        title: 'Root 1',
        summary: 'Root',
        content: 'Root',
        keywords: ['root'],
        entities: {}
      });

      const result = handleGetTree({ parent_id: null, max_depth: 1 });
      const data = JSON.parse(result.content[0].text);

      expect(data.nodes.length).toBeGreaterThan(0);
      expect(data.tree_structure).toBeDefined();
    });

    test('should validate max_depth range', () => {
      expect(() => {
        handleGetTree({ max_depth: 0 });
      }).toThrow(McpError);

      expect(() => {
        handleGetTree({ max_depth: 11 });
      }).toThrow(McpError);
    });
  });

  describe('End-to-End Workflow', () => {
    test('should handle complete knowledge management workflow', () => {
      // 1. Create a parent policy
      const policyResult = handleCreateNode({
        type: 'policy',
        title: 'Development Policy',
        summary: 'Guidelines for development',
        content: 'All code must follow these guidelines...',
        keywords: ['policy', 'development'],
        tags: ['guidelines'],
        entities: { projects: ['MainProject'] }
      });

      const policyId = JSON.parse(policyResult.content[0].text).node_id;

      // 2. Create a related procedure
      const procedureResult = handleCreateNode({
        type: 'procedure',
        title: 'Code Review Procedure',
        summary: 'How to conduct code reviews',
        content: 'Follow these steps...',
        keywords: ['review', 'procedure'],
        tags: ['process'],
        entities: { people: ['Alice', 'Bob'] },
        parent_id: policyId
      });

      const procedureId = JSON.parse(procedureResult.content[0].text).node_id;

      // 3. Create a relation
      handleCreateRelation({
        source_id: procedureId,
        target_id: policyId,
        relation_type: 'implements',
        metadata: { reason: 'Procedure implements policy', strength: 1.0 }
      });

      // 4. Search for nodes
      const searchResult = handleSearchNodes({ query: 'review' });
      const searchData = JSON.parse(searchResult.content[0].text);
      expect(searchData.nodes.length).toBeGreaterThan(0);

      // 5. Get tree structure
      const treeResult = handleGetTree({ parent_id: policyId, max_depth: 2 });
      const treeData = JSON.parse(treeResult.content[0].text);
      expect(treeData.nodes.length).toBe(1);
      expect(treeData.nodes[0].id).toBe(procedureId);

      // 6. Get relations
      const relationsResult = handleGetRelations({
        node_id: procedureId,
        direction: 'both'
      });
      const relationsData = JSON.parse(relationsResult.content[0].text);
      expect(relationsData.relations.length).toBe(1);

      // 7. Update procedure
      handleUpdateNode({
        node_id: procedureId,
        updates: {
          tags: ['process', 'updated']
        }
      });

      // 8. Verify update
      const updatedNode = handleGetNode({ node_id: procedureId });
      const nodeData = JSON.parse(updatedNode.content[0].text);
      expect(nodeData.tags).toContain('updated');
    });
  });
});
