# Knowledge Management MCP Server

업무 지식을 효율적으로 저장하고 검색할 수 있는 MCP (Model Context Protocol) 서버입니다.

## 특징

- **지능 없는 저장소**: MCP 서버는 데이터 저장/조회만 담당
- **LLM이 모든 지능 담당**: 분석, 분류, 키워드 추출, 관계 파악, 중복 검사는 LLM이 수행
- **단순하고 명확한 인터페이스**: 8개의 핵심 도구로 모든 기능 제공
- **전문 검색 (FTS5)**: SQLite FTS5를 사용한 고성능 전문 검색
- **관계 그래프**: 노드 간 의존성, 연관성, 버전 관계 등을 관리
- **계층 구조**: 부모-자식 관계를 통한 트리 구조 지원

## 설치

### NPM으로 설치

```bash
npm install -g knowledge-mcp
```

### 로컬 개발

```bash
git clone <repository-url>
cd knowledge-mcp
npm install
npm run build
```

## 사용법

### Claude Desktop과 연동

`~/.config/claude-code/claude_desktop_config.json` 파일에 다음을 추가:

```json
{
  "mcpServers": {
    "knowledge": {
      "command": "npx",
      "args": ["-y", "knowledge-mcp"]
    }
  }
}
```

로컬 개발 버전 사용 시:

```json
{
  "mcpServers": {
    "knowledge": {
      "command": "node",
      "args": ["/path/to/knowledge-mcp/dist/index.js"]
    }
  }
}
```

### 독립 실행

```bash
# NPM 설치 버전
npx knowledge-mcp

# 로컬 빌드 버전
node dist/index.js
```

## 데이터베이스 위치

기본적으로 데이터베이스는 다음 위치에 생성됩니다:

```
~/.knowledge-mcp/knowledge.db
```

환경 변수로 위치 변경 가능:

```bash
KNOWLEDGE_DB_PATH=/custom/path/knowledge.db npx knowledge-mcp
```

## 제공하는 도구

### 1. create_node

새로운 지식 노드를 생성합니다.

```javascript
create_node({
  type: "policy",           // policy, procedure, decision, knowledge, meeting, template, reference
  title: "API 인증 정책",
  summary: "모든 API는 OAuth 2.0 인증 필요",
  content: "상세 내용...",
  keywords: ["API", "인증", "OAuth"],
  tags: ["security", "urgent"],
  entities: {
    people: ["홍길동"],
    projects: ["AUTH-2024"],
    systems: ["API Gateway"]
  },
  parent_id: "부모_노드_ID",  // 선택사항
  source_type: "email",
  external_links: [{
    type: "dooray_task",
    url: "https://...",
    title: "관련 태스크"
  }]
})
```

### 2. get_node

노드 ID로 특정 노드를 조회합니다.

```javascript
get_node({ node_id: "노드_ID" })
```

### 3. update_node

기존 노드를 수정합니다.

```javascript
update_node({
  node_id: "노드_ID",
  updates: {
    tags: ["security", "urgent", "reviewed"]
  }
})
```

### 4. delete_node

노드를 삭제합니다.

```javascript
delete_node({ node_id: "노드_ID" })
```

### 5. search_nodes

복합 조건으로 노드를 검색합니다.

```javascript
// 텍스트 검색
search_nodes({ query: "API 인증" })

// 분류 필터
search_nodes({
  type: "policy",
  tags: ["security"],
  keywords: ["API", "인증"]
})

// 엔티티 필터
search_nodes({
  entities: {
    projects: ["AUTH-2024"],
    people: ["홍길동"]
  }
})

// 시간 필터
search_nodes({
  updated_after: "2024-10-01",
  sort_by: "updated_at"
})

// 관계 기반 검색
search_nodes({
  related_to: {
    node_id: "특정_노드_ID",
    relation_types: ["depends_on"],
    direction: "incoming",
    max_hops: 2
  }
})
```

### 6. create_relation

두 노드 간의 관계를 생성합니다.

```javascript
create_relation({
  source_id: "노드_A",
  target_id: "노드_B",
  relation_type: "depends_on",  // depends_on, related_to, supersedes, conflicts_with, implements, references
  metadata: {
    reason: "배포 전 승인 필요",
    strength: 0.9
  }
})
```

### 7. get_relations

노드의 관계들을 조회합니다.

```javascript
get_relations({
  node_id: "노드_ID",
  direction: "both",        // incoming, outgoing, both
  relation_type: "depends_on"  // 선택사항
})
```

### 8. get_tree

노드의 계층 구조를 조회합니다.

```javascript
// 루트 노드들 조회
get_tree({ parent_id: null })

// 특정 노드의 하위 트리
get_tree({
  parent_id: "부모_노드_ID",
  max_depth: 3
})
```

## 노드 타입

- **policy**: 규정, 정책, 준수사항
- **procedure**: 절차, 프로세스, 워크플로우
- **decision**: 결정 사항, 선택의 이유와 배경
- **knowledge**: 도메인 지식, 기술 지식, 베스트 프랙티스
- **meeting**: 회의록, 논의 내용, 액션 아이템
- **template**: 재사용 가능한 양식, 템플릿
- **reference**: 참고 자료, 외부 문서 링크

## 관계 타입

- **depends_on**: A는 B가 필요함 (의존성)
- **related_to**: 같은 주제/맥락 (일반 연관)
- **supersedes**: A가 B를 대체함 (버전 관리)
- **conflicts_with**: 서로 모순 (충돌)
- **implements**: A가 B를 구현함 (구현 관계)
- **references**: A가 B를 참조함 (참조)

## LLM 가이드

시스템에는 LLM이 효과적으로 사용할 수 있도록 가이드 리소스가 포함되어 있습니다:

- URI: `guide://knowledge-system`
- 내용: 정보 저장 프로세스, 검색 전략, 실전 예시

## 개발

### 빌드

```bash
npm run build
```

### 개발 모드 실행

```bash
npm run dev
```

### 프로젝트 구조

```
knowledge-mcp/
├── src/
│   ├── index.ts              # MCP 서버 엔트리 포인트
│   ├── database/
│   │   ├── db.ts            # SQLite 연결 및 초기화
│   │   ├── schema.ts        # 테이블/인덱스 생성
│   │   └── queries.ts       # SQL 쿼리 함수들
│   ├── tools/
│   │   ├── node-tools.ts    # 노드 관련 도구
│   │   ├── search-tools.ts  # 검색 도구
│   │   ├── relation-tools.ts # 관계 도구
│   │   └── tree-tools.ts    # 트리 도구
│   ├── types/
│   │   └── index.ts         # TypeScript 타입 정의
│   └── resources/
│       └── guide.md         # LLM 가이드 문서
├── package.json
├── tsconfig.json
└── README.md
```

## 기술 스택

- **언어**: TypeScript
- **프레임워크**: Anthropic MCP SDK (@modelcontextprotocol/sdk)
- **데이터베이스**: SQLite3 (better-sqlite3)
- **전문 검색**: SQLite FTS5

## 라이선스

MIT

## 기여

이슈와 PR을 환영합니다!

## 향후 계획

- [ ] 버전 관리 (노드 수정 이력)
- [ ] 자동 백업
- [ ] 데이터 익스포트/임포트
- [ ] 노드 병합 기능
- [ ] 검색 성능 최적화
- [ ] 캐싱 레이어
