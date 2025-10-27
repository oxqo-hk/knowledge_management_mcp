# Knowledge Management MCP - Test Guide

## Overview

This test suite provides comprehensive coverage for the Knowledge Management MCP server, ensuring reliability and preventing regressions.

## Test Structure

```
test/
├── database/
│   └── queries.test.ts      # Database query tests (FTS, COALESCE fixes)
├── utils/
│   ├── validation.test.ts   # Input validation tests
│   └── errors.test.ts       # Error handling tests
└── integration/
    └── tools.test.ts        # End-to-end tool handler tests
```

## Running Tests

### Install Dependencies

```bash
npm install
```

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

## Test Coverage

### Database Queries (test/database/queries.test.ts)

**Fixed Issues:**
- ✅ FTS search MATCH context error - Tests validate proper FTS5 table usage
- ✅ COALESCE() arguments error - Tests verify recursive CTE queries work correctly

**Coverage:**
- Node CRUD operations
- FTS full-text search
- Complex search filters (keywords, tags, entities, time ranges)
- Relation creation and traversal
- Tree hierarchy operations
- Pagination and sorting
- Edge cases and error conditions

### Input Validation (test/utils/validation.test.ts)

**Coverage:**
- Required field validation
- String validation (length, pattern)
- Array validation (length, item validation)
- Enum validation
- Number validation (range, integer check)
- UUID format validation
- ISO date validation

### Error Handling (test/utils/errors.test.ts)

**Coverage:**
- KnowledgeError to McpError mapping
- Proper MCP error codes (InvalidParams, InternalError)
- SQLite error handling
- Error wrapping in handlers

### Integration Tests (test/integration/tools.test.ts)

**Coverage:**
- All MCP tool handlers
- Input validation at handler level
- Complete workflows (create → search → update → delete)
- Relation and tree operations
- Error propagation through handlers

## Key Test Scenarios

### 1. FTS Search Tests

These tests validate the fix for the "unable to use function MATCH in the requested context" error:

```typescript
test('should perform FTS search successfully', () => {
  const result = searchNodes(db, { query: 'JavaScript' });
  expect(result.nodes.length).toBeGreaterThan(0);
});

test('should combine FTS with type filter', () => {
  const result = searchNodes(db, {
    query: 'procedure',
    type: 'procedure'
  });
  expect(result.nodes[0].type).toBe('procedure');
});
```

### 2. Relation Traversal Tests

These tests validate the fix for the "wrong number of arguments to function COALESCE()" error:

```typescript
test('should search related nodes with direction=both', () => {
  // Create chain: node1 -> node2 -> node3
  const result = searchNodes(db, {
    related_to: {
      node_id: node2_id,
      direction: 'both',
      max_hops: 1
    }
  });
  // Should find both incoming and outgoing relations
  expect(result.nodes.length).toBe(2);
});
```

### 3. Input Validation Tests

These tests ensure all inputs are properly validated:

```typescript
test('should reject invalid UUID', () => {
  expect(() => {
    handleGetNode({ node_id: 'not-a-uuid' });
  }).toThrow(McpError);
});

test('should reject out of range values', () => {
  expect(() => {
    handleSearchNodes({ limit: 1001 });
  }).toThrow(McpError);
});
```

### 4. Error Mapping Tests

These tests verify proper error code mapping:

```typescript
test('should map NODE_NOT_FOUND to InvalidParams', () => {
  const error = new KnowledgeError(ErrorCode.NODE_NOT_FOUND, 'Not found');
  const mcpError = mapKnowledgeErrorToMcp(error);
  expect(mcpError.code).toBe(McpErrorCode.InvalidParams);
});
```

## Coverage Requirements

The test suite enforces minimum coverage thresholds:

- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%
- **Statements**: 70%

## Testing Best Practices

### 1. Isolated Tests

Each test uses an in-memory database and cleans up after itself:

```typescript
beforeEach(() => {
  db = new Database(':memory:');
  initializeSchema(db);
});

afterEach(() => {
  db.close();
});
```

### 2. Descriptive Test Names

Tests clearly describe what they validate:

```typescript
test('should throw error when getting non-existent node', () => {
  // ...
});
```

### 3. Comprehensive Edge Cases

Tests cover both happy paths and error cases:

```typescript
test('should handle empty search results', () => {
  const result = searchNodes(db, { query: 'nonexistent' });
  expect(result.nodes).toEqual([]);
  expect(result.total).toBe(0);
});
```

## Continuous Integration

The test suite is designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Run tests
  run: npm test

- name: Check coverage
  run: npm run test:coverage
```

## Troubleshooting

### Test Failures

1. **Database errors**: Ensure SQLite is properly installed
2. **Timeout errors**: Increase Jest timeout for slower systems
3. **Coverage failures**: Add tests for uncovered code paths

### Common Issues

**Issue**: Tests pass individually but fail when run together
**Solution**: Ensure proper cleanup in `afterEach` hooks

**Issue**: FTS search tests fail
**Solution**: Verify FTS5 extension is enabled in SQLite

**Issue**: UUID validation fails
**Solution**: Check that test data uses valid UUID v4 format

## Future Test Additions

Areas for expanded test coverage:

1. **Concurrency tests**: Multiple simultaneous operations
2. **Performance tests**: Large dataset handling
3. **Migration tests**: Schema version upgrades
4. **Integration tests**: MCP protocol compliance
5. **Stress tests**: Resource limits and error recovery

## Contributing

When adding new features:

1. Write tests first (TDD approach)
2. Ensure all tests pass
3. Maintain coverage thresholds
4. Add integration tests for new tools
5. Document test scenarios in this guide

## References

- [Jest Documentation](https://jestjs.io/)
- [SQLite FTS5](https://www.sqlite.org/fts5.html)
- [MCP Protocol](https://modelcontextprotocol.io/)
