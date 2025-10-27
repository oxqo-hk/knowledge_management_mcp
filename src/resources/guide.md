# 지식 관리 시스템 사용 가이드

## 시스템 특성
- 이 시스템은 **저장소**입니다. 분석이나 추론 기능이 없습니다.
- **당신(LLM)이 모든 지능을 담당**합니다.

## 정보 저장 프로세스

### 1. 입력 분석 (당신이 수행)
**카테고리 판단:**
- policy: "~해야 한다", "규정", "승인 필요" 등
- procedure: 단계별 설명, 순서, 체크리스트
- decision: "결정했다", "~로 하기로", 이유와 배경
- knowledge: 일반 지식, 배경 정보, 기술 문서
- meeting: 회의록, 논의 내용, 액션 아이템
- template: 재사용 가능한 양식
- reference: 참고 자료, 링크

**제목 작성:** 명확하고 검색 가능하게

**요약 작성:** 100-200 토큰, 핵심만 포함

**키워드 추출:** 3-10개
- 검색에 유용한 단어
- 동의어 포함 (예: "승인", "결재", "approval")

**태그 추출:** 분류용 라벨
- 우선순위: "urgent", "important"
- 팀: "finance", "engineering", "hr"
- 상태: "draft", "active", "archived"

**엔티티 추출:**
- people: 사람 이름 (정확하게)
- projects: 프로젝트 코드/이름
- systems: 시스템/도구 이름

### 2. 중복 확인 (당신이 수행)
저장 전 **ALWAYS** 다음 순서로 확인:
```javascript
// 1. 제목으로 검색
search_nodes({ query: "제목의 핵심 단어" })

// 2. 키워드로 검색
search_nodes({ keywords: ["주요", "키워드"] })

// 3. 엔티티로 검색
search_nodes({
  entities: {
    projects: ["프로젝트명"]
  }
})
```

**판단:**
- 유사한 제목 + 같은 주제 → 중복 가능성
- 사용자에게 확인 후 update 또는 새로 create

### 3. 저장
```javascript
create_node({
  type: "판단한 카테고리",
  title: "작성한 제목",
  summary: "작성한 요약",
  content: "원본 또는 정제된 내용",
  keywords: ["추출한", "키워드"],
  tags: ["추출한", "태그"],
  entities: {
    people: ["홍길동"],
    projects: ["AUTH-2024"],
    systems: ["API Gateway"]
  },
  parent_id: "부모 노드가 있다면",
  source_type: "email",
  external_links: [
    {
      type: "dooray_task",
      url: "https://...",
      title: "태스크 제목"
    }
  ]
})
```

### 4. 관계 생성 (당신이 판단)
관련된 다른 정보가 있다면:
```javascript
create_relation({
  source_id: "방금 만든 노드",
  target_id: "관련 노드 ID",
  relation_type: "적절한 타입",
  metadata: {
    reason: "왜 관련있는지 설명"
  }
})
```

## 관계 타입 선택 가이드

- **depends_on**: "A를 하려면 B가 필요하다"
  - 예: 배포 절차 → 승인 정책

- **related_to**: "같은 주제/맥락"
  - 예: API 가이드 ↔ API 보안 정책

- **supersedes**: "A가 B를 대체"
  - 예: 정책 v2 → 정책 v1

- **conflicts_with**: "서로 모순"
  - 예: 구 가이드 ↔ 신 가이드 (충돌 부분)

- **implements**: "A가 B를 구현"
  - 예: 코드 예시 → 설계 문서

- **references**: "A가 B를 참조"
  - 예: 회의록 → 관련 문서

## 정보 검색 전략

### 단계적 접근
1. **넓게 검색** (키워드 적게)
2. **결과 평가** (summary 확인)
3. **좁게 재검색** 또는 **상세 조회**
4. **필요시 관계 탐색**

### 검색 팁

**텍스트 검색:**
```javascript
search_nodes({ query: "API 인증" })
// FTS로 제목, 요약, 내용, 키워드 모두 검색
```

**분류 필터:**
```javascript
search_nodes({
  type: "policy",
  tags: ["security", "urgent"]
})
```

**엔티티 필터:**
```javascript
search_nodes({
  entities: {
    projects: ["AUTH-2024"],
    people: ["홍길동"]
  }
})
// AND 조건: AUTH-2024 프로젝트 AND 홍길동 관련
```

**시간 필터:**
```javascript
search_nodes({
  updated_after: "2024-10-01",
  sort_by: "updated_at"
})
// 최근 업데이트된 문서
```

**관계 기반 검색:**
```javascript
search_nodes({
  related_to: {
    node_id: "특정 노드",
    relation_types: ["depends_on"],
    direction: "incoming",
    max_hops: 2
  }
})
// 특정 노드에 의존하는 다른 노드들 (2단계까지)
```

**트리 탐색:**
```javascript
get_tree({
  parent_id: "부모 노드",
  max_depth: 3
})
// 계층 구조 전체 조회
```

## 주의사항

1. **항상 검색 먼저**: 저장 전에 중복 확인
2. **명확한 제목**: 나중에 찾기 쉽게
3. **풍부한 키워드**: 다양한 검색어 대응
4. **정확한 엔티티**: 이름 일관성 유지 (예: "홍길동" vs "Hong Gildong")
5. **의미있는 관계**: 연결의 이유 명시

## 실전 예시

### 예시 1: 이메일 저장
```
입력: [정책 변경 이메일]

분석:
- 카테고리: policy
- 제목: "API 인증 정책 v2 (OAuth 2.0 필수)"
- 키워드: ["API", "인증", "OAuth", "보안"]
- 엔티티: people=["홍길동"], projects=["AUTH-2024"]

중복 확인:
search_nodes({ keywords: ["API", "인증", "정책"] })
→ "API 인증 정책 v1" 발견

저장:
create_node({ ... parent_id: "v1의 ID" })

관계:
create_relation({
  source_id: "v2 ID",
  target_id: "v1 ID",
  relation_type: "supersedes"
})
```

### 예시 2: 검색
```
질문: "AUTH-2024 프로젝트의 승인 절차는?"

검색 1:
search_nodes({
  keywords: ["승인", "절차"],
  entities: { projects: ["AUTH-2024"] }
})

검색 2 (상세):
get_node({ node_id: "찾은 노드 ID" })

검색 3 (관련 문서):
get_relations({
  node_id: "찾은 노드 ID",
  direction: "both"
})
```
