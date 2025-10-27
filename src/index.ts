#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ErrorCode,
  McpError
} from '@modelcontextprotocol/sdk/types.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { KnowledgeError } from './types/index.js';

// Tool handlers
import {
  createNodeSchema,
  getNodeSchema,
  updateNodeSchema,
  deleteNodeSchema,
  handleCreateNode,
  handleGetNode,
  handleUpdateNode,
  handleDeleteNode
} from './tools/node-tools.js';

import {
  searchNodesSchema,
  handleSearchNodes
} from './tools/search-tools.js';

import {
  createRelationSchema,
  getRelationsSchema,
  handleCreateRelation,
  handleGetRelations
} from './tools/relation-tools.js';

import {
  getTreeSchema,
  handleGetTree
} from './tools/tree-tools.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create MCP server
const server = new Server(
  {
    name: 'knowledge-mcp',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {},
      resources: {}
    }
  }
);

/**
 * List all available tools
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'create_node',
        description: '새로운 지식 노드를 생성합니다. LLM이 입력을 분석하여 type, title, summary, keywords, tags, entities를 추출하고 중복 확인 후 생성해야 합니다.',
        inputSchema: createNodeSchema
      },
      {
        name: 'get_node',
        description: '노드 ID로 특정 노드를 조회합니다.',
        inputSchema: getNodeSchema
      },
      {
        name: 'update_node',
        description: '기존 노드를 수정합니다. 제공된 필드만 업데이트됩니다.',
        inputSchema: updateNodeSchema
      },
      {
        name: 'delete_node',
        description: '노드를 삭제합니다. 관련 관계도 함께 삭제됩니다.',
        inputSchema: deleteNodeSchema
      },
      {
        name: 'search_nodes',
        description: '복합 조건으로 노드를 검색합니다. FTS 전문 검색, 분류 필터, 엔티티 필터, 시간 필터, 관계 기반 검색을 지원합니다.',
        inputSchema: searchNodesSchema
      },
      {
        name: 'create_relation',
        description: '두 노드 간의 관계를 생성합니다. LLM이 관계 타입과 이유를 판단해야 합니다.',
        inputSchema: createRelationSchema
      },
      {
        name: 'get_relations',
        description: '노드의 관계들을 조회합니다. 방향(incoming/outgoing/both)과 타입으로 필터링 가능합니다.',
        inputSchema: getRelationsSchema
      },
      {
        name: 'get_tree',
        description: '노드의 계층 구조를 조회합니다. 지정된 깊이만큼 재귀적으로 조회합니다.',
        inputSchema: getTreeSchema
      }
    ]
  };
});

/**
 * Handle tool calls
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'create_node':
        return handleCreateNode(args);

      case 'get_node':
        return handleGetNode(args);

      case 'update_node':
        return handleUpdateNode(args);

      case 'delete_node':
        return handleDeleteNode(args);

      case 'search_nodes':
        return handleSearchNodes(args);

      case 'create_relation':
        return handleCreateRelation(args);

      case 'get_relations':
        return handleGetRelations(args);

      case 'get_tree':
        return handleGetTree(args);

      default:
        throw new McpError(
          ErrorCode.MethodNotFound,
          `Unknown tool: ${name}`
        );
    }
  } catch (error) {
    if (error instanceof KnowledgeError) {
      throw new McpError(
        ErrorCode.InternalError,
        `${error.code}: ${error.message}`
      );
    }
    throw error;
  }
});

/**
 * List available resources
 */
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'guide://knowledge-system',
        name: '지식 관리 시스템 사용 가이드',
        mimeType: 'text/markdown',
        description: 'LLM이 지식 시스템을 효과적으로 사용하기 위한 가이드'
      }
    ]
  };
});

/**
 * Read resource content
 */
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  if (uri === 'guide://knowledge-system') {
    const guidePath = join(__dirname, 'resources', 'guide.md');
    const content = readFileSync(guidePath, 'utf-8');

    return {
      contents: [
        {
          uri,
          mimeType: 'text/markdown',
          text: content
        }
      ]
    };
  }

  throw new McpError(
    ErrorCode.InvalidRequest,
    `Unknown resource: ${uri}`
  );
});

/**
 * Start the server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Knowledge MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
