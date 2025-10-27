import Database from 'better-sqlite3';
import { homedir } from 'os';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';
import { initializeSchema } from './schema.js';

let db: Database.Database | null = null;

/**
 * Get database path from environment or use default
 */
function getDatabasePath(): string {
  // Support multiple environment variable names for flexibility
  const envPath = process.env.KNOWLEDGE_DB_PATH || process.env.DB_PATH;
  if (envPath) {
    return envPath;
  }

  const defaultDir = join(homedir(), '.knowledge-mcp');
  if (!existsSync(defaultDir)) {
    mkdirSync(defaultDir, { recursive: true });
  }

  return join(defaultDir, 'knowledge.db');
}

/**
 * Initialize database connection
 */
export function initializeDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const dbPath = getDatabasePath();
  db = new Database(dbPath);

  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Initialize schema
  initializeSchema(db);

  // Only log in non-test environments
  if (dbPath !== ':memory:' && process.env.NODE_ENV !== 'test') {
    console.error(`Database initialized at: ${dbPath}`);
  }

  return db;
}

/**
 * Initialize or get existing database connection
 */
export function getDatabase(): Database.Database {
  if (!db) {
    return initializeDatabase();
  }

  return db;
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Get current timestamp in ISO 8601 format
 */
export function now(): string {
  return new Date().toISOString();
}
