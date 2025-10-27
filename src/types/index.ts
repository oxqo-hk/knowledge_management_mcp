/**
 * Node types for categorizing knowledge
 */
export type NodeType =
  | "policy"      // 규정, 정책, 준수사항
  | "procedure"   // 절차, 프로세스, 워크플로우
  | "decision"    // 결정 사항, 선택의 이유와 배경
  | "knowledge"   // 도메인 지식, 기술 지식, 베스트 프랙티스
  | "meeting"     // 회의록, 논의 내용, 액션 아이템
  | "template"    // 재사용 가능한 양식, 템플릿
  | "reference";  // 참고 자료, 외부 문서 링크

/**
 * Relation types for connecting nodes
 */
export type RelationType =
  | "depends_on"      // A는 B가 필요함 (의존성)
  | "related_to"      // 같은 주제/맥락 (일반 연관)
  | "supersedes"      // A가 B를 대체함 (버전 관리)
  | "conflicts_with"  // 서로 모순 (충돌)
  | "implements"      // A가 B를 구현함 (구현 관계)
  | "references";     // A가 B를 참조함 (참조)

/**
 * External link information
 */
export interface ExternalLink {
  type: string;  // "dooray_task", "document", "confluence", "jira" 등
  url: string;
  title?: string;
  description?: string;
}

/**
 * Entities extracted from content
 */
export interface Entities {
  people?: string[];
  projects?: string[];
  systems?: string[];
}

/**
 * Knowledge node data structure
 */
export interface KnowledgeNode {
  // 식별자
  id: string;  // UUID v4

  // 분류
  type: NodeType;

  // 내용
  title: string;
  summary: string;  // 100-200 토큰 권장
  content: string;

  // 메타데이터 (LLM이 추출)
  keywords: string[];
  tags: string[];
  entities: Entities;

  // 구조
  parent_id: string | null;

  // 출처
  source_type: string;  // "email", "chat", "document" 등
  external_links: ExternalLink[];

  // 타임스탬프
  created_at: string;  // ISO 8601 format
  updated_at: string;  // ISO 8601 format
}

/**
 * Node relation data structure
 */
export interface NodeRelation {
  // 식별자
  id: string;  // UUID v4

  // 관계
  source_id: string;
  target_id: string;
  relation_type: RelationType;

  // 추가 정보 (LLM이 제공)
  metadata?: {
    reason?: string;      // 관계의 이유
    strength?: number;    // 0.0 ~ 1.0
  };

  // 타임스탬프
  created_at: string;  // ISO 8601 format
}

/**
 * Tree node structure for hierarchical queries
 */
export interface TreeNode {
  node: KnowledgeNode;
  children: TreeNode[];
  depth: number;
}

/**
 * Input for creating a new node
 */
export interface CreateNodeInput {
  type: NodeType;
  title: string;
  summary: string;
  content: string;
  keywords: string[];
  tags?: string[];
  entities: Entities;
  parent_id?: string;
  source_type?: string;
  external_links?: ExternalLink[];
}

/**
 * Input for updating an existing node
 */
export interface UpdateNodeInput {
  node_id: string;
  updates: Partial<Omit<KnowledgeNode, 'id' | 'created_at' | 'updated_at'>>;
}

/**
 * Input for searching nodes
 */
export interface SearchNodesInput {
  // 텍스트 검색
  query?: string;  // FTS5로 title, summary, content, keywords 검색

  // 분류 필터
  type?: NodeType;
  keywords?: string[];  // OR 조건
  tags?: string[];      // OR 조건

  // 엔티티 필터 (AND 조건)
  entities?: Entities;

  // 구조 필터
  parent_id?: string | null;  // null이면 루트 노드만

  // 시간 필터
  created_after?: string;   // ISO 8601
  created_before?: string;
  updated_after?: string;
  updated_before?: string;

  // 관계 기반 검색
  related_to?: {
    node_id: string;
    relation_types?: RelationType[];
    direction?: "incoming" | "outgoing" | "both";
    max_hops?: number;
  };

  // 결과 제어
  sort_by?: "relevance" | "created_at" | "updated_at" | "title";
  sort_order?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

/**
 * Input for creating a relation
 */
export interface CreateRelationInput {
  source_id: string;
  target_id: string;
  relation_type: RelationType;
  metadata?: {
    reason?: string;
    strength?: number;
  };
}

/**
 * Input for getting relations
 */
export interface GetRelationsInput {
  node_id: string;
  direction?: "incoming" | "outgoing" | "both";
  relation_type?: RelationType;
}

/**
 * Input for getting tree structure
 */
export interface GetTreeInput {
  parent_id?: string | null;
  max_depth?: number;
}

/**
 * Error codes
 */
export enum ErrorCode {
  NODE_NOT_FOUND = "NODE_NOT_FOUND",
  INVALID_INPUT = "INVALID_INPUT",
  DATABASE_ERROR = "DATABASE_ERROR",
  DUPLICATE_RELATION = "DUPLICATE_RELATION",
  INVALID_PARENT = "INVALID_PARENT"
}

/**
 * Custom error class
 */
export class KnowledgeError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'KnowledgeError';
  }
}
