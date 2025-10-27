import Database from 'better-sqlite3';

/**
 * Initialize database schema
 */
export function initializeSchema(db: Database.Database): void {
  // Create nodes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS nodes (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      keywords TEXT NOT NULL,
      tags TEXT,
      entities TEXT NOT NULL,
      parent_id TEXT,
      source_type TEXT,
      external_links TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES nodes(id) ON DELETE SET NULL
    );
  `);

  // Create relations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS relations (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relation_type TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (source_id) REFERENCES nodes(id) ON DELETE CASCADE,
      FOREIGN KEY (target_id) REFERENCES nodes(id) ON DELETE CASCADE,
      UNIQUE(source_id, target_id, relation_type)
    );
  `);

  // Create indexes for nodes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_nodes_type ON nodes(type);
    CREATE INDEX IF NOT EXISTS idx_nodes_parent ON nodes(parent_id);
    CREATE INDEX IF NOT EXISTS idx_nodes_created ON nodes(created_at);
    CREATE INDEX IF NOT EXISTS idx_nodes_updated ON nodes(updated_at);
  `);

  // Create indexes for relations
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_relations_source ON relations(source_id);
    CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_id);
    CREATE INDEX IF NOT EXISTS idx_relations_type ON relations(relation_type);
  `);

  // Create FTS5 virtual table
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(
      title,
      summary,
      content,
      keywords,
      content='nodes',
      content_rowid='rowid'
    );
  `);

  // Create triggers for FTS synchronization
  db.exec(`
    DROP TRIGGER IF EXISTS nodes_fts_insert;
    CREATE TRIGGER nodes_fts_insert AFTER INSERT ON nodes BEGIN
      INSERT INTO nodes_fts(rowid, title, summary, content, keywords)
      VALUES (new.rowid, new.title, new.summary, new.content, new.keywords);
    END;
  `);

  db.exec(`
    DROP TRIGGER IF EXISTS nodes_fts_update;
    CREATE TRIGGER nodes_fts_update AFTER UPDATE ON nodes BEGIN
      UPDATE nodes_fts
      SET title=new.title, summary=new.summary, content=new.content, keywords=new.keywords
      WHERE rowid=new.rowid;
    END;
  `);

  db.exec(`
    DROP TRIGGER IF EXISTS nodes_fts_delete;
    CREATE TRIGGER nodes_fts_delete AFTER DELETE ON nodes BEGIN
      DELETE FROM nodes_fts WHERE rowid=old.rowid;
    END;
  `);
}
