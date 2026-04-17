import Database from 'better-sqlite3';
import { config } from '../config/index.js';

let db: Database.Database | null = null;

/**
 * 获取数据库连接
 */
export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(config.dbPath);
    db.pragma('journal_mode = WAL');
  }
  return db;
}

/**
 * 初始化数据库表结构
 */
export async function initDatabase(): Promise<void> {
  const database = getDatabase();

  // 数据库连接配置表
  database.exec(`
    CREATE TABLE IF NOT EXISTS db_connections (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      name            VARCHAR(100) NOT NULL UNIQUE,
      display_name    VARCHAR(200),
      db_type         VARCHAR(20) NOT NULL,
      host            VARCHAR(200) NOT NULL,
      port            INTEGER,
      database_name   VARCHAR(100),
      username        VARCHAR(100),
      password        VARCHAR(500),
      dsn             VARCHAR(200),
      options         TEXT,
      description     TEXT,
      is_active       INTEGER DEFAULT 1,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // === Migration: db_connections.category ===
  const connCols = database.prepare(`PRAGMA table_info(db_connections)`).all() as { name: string }[];
  if (!connCols.some(c => c.name === 'category')) {
    database.exec(`ALTER TABLE db_connections ADD COLUMN category VARCHAR(50)`);
  }

  // 业务系统表
  database.exec(`
    CREATE TABLE IF NOT EXISTS systems (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            VARCHAR(100) NOT NULL UNIQUE,
      name            VARCHAR(200) NOT NULL,
      description     TEXT,
      department      VARCHAR(200),
      is_active       INTEGER DEFAULT 1,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 系统-数据库关联表
  database.exec(`
    CREATE TABLE IF NOT EXISTS system_database_relations (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      system_id       INTEGER NOT NULL,
      connection_id   INTEGER NOT NULL,
      relation_type   VARCHAR(50) DEFAULT 'primary',
      is_active       INTEGER DEFAULT 1,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (system_id) REFERENCES systems(id) ON DELETE CASCADE,
      FOREIGN KEY (connection_id) REFERENCES db_connections(id) ON DELETE CASCADE,
      UNIQUE(system_id, connection_id)
    )
  `);

  // 导出历史表
  database.exec(`
    CREATE TABLE IF NOT EXISTS export_history (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      export_type     VARCHAR(20) NOT NULL,
      connection_ids  TEXT NOT NULL,
      system_id       INTEGER,
      file_name       VARCHAR(500),
      status          VARCHAR(20) DEFAULT 'completed',
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 导出流水号表（每日重置）
  database.exec(`
    CREATE TABLE IF NOT EXISTS export_sequence (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      export_date DATE NOT NULL UNIQUE,
      last_seq    INTEGER NOT NULL DEFAULT 0
    )
  `);

  // 配置表导出方案表
  database.exec(`
    CREATE TABLE IF NOT EXISTS config_export_scheme (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        VARCHAR(100) DEFAULT 'default',
      config      TEXT NOT NULL,
      updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建索引
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_connections_name ON db_connections(name);
    CREATE INDEX IF NOT EXISTS idx_systems_code ON systems(code);
    CREATE INDEX IF NOT EXISTS idx_relations_system ON system_database_relations(system_id);
    CREATE INDEX IF NOT EXISTS idx_relations_connection ON system_database_relations(connection_id);
  `);

  // Migration: 为 export_history 表添加异步任务相关字段
  // 检查是否需要添加新列
  const tableInfo = database.prepare("PRAGMA table_info(export_history)").all() as { name: string }[];
  const existingColumns = tableInfo.map(col => col.name);

  if (!existingColumns.includes('progress')) {
    database.exec(`
      ALTER TABLE export_history ADD COLUMN progress INTEGER DEFAULT 0;
      ALTER TABLE export_history ADD COLUMN total_tables INTEGER DEFAULT 0;
      ALTER TABLE export_history ADD COLUMN current_table VARCHAR(200);
      ALTER TABLE export_history ADD COLUMN error_message TEXT;
      ALTER TABLE export_history ADD COLUMN started_at DATETIME;
      ALTER TABLE export_history ADD COLUMN completed_at DATETIME;
    `);
  }

  // === 本地元数据仓库 ===
  database.exec(`
    CREATE TABLE IF NOT EXISTS metadata_tables (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id   INTEGER NOT NULL,
      source_server   VARCHAR(200) NOT NULL,
      source_database VARCHAR(100) NOT NULL,
      table_name      VARCHAR(200) NOT NULL,
      table_desc      VARCHAR(500),
      table_type      VARCHAR(50),
      row_count       BIGINT,
      data_size_kb    DECIMAL(18,2),
      sync_time       DATETIME NOT NULL,
      FOREIGN KEY (connection_id) REFERENCES db_connections(id) ON DELETE CASCADE,
      UNIQUE(connection_id, table_name)
    )
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS metadata_columns (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      table_id        INTEGER NOT NULL,
      column_order    INTEGER NOT NULL,
      column_name     VARCHAR(200) NOT NULL,
      column_desc     VARCHAR(500),
      data_type       VARCHAR(100) NOT NULL,
      max_length      INTEGER,
      numeric_precision INTEGER,
      numeric_scale   INTEGER,
      is_nullable     INTEGER DEFAULT 1,
      is_primary_key  INTEGER DEFAULT 0,
      FOREIGN KEY (table_id) REFERENCES metadata_tables(id) ON DELETE CASCADE
    )
  `);

  database.exec(`CREATE INDEX IF NOT EXISTS idx_md_tables_conn ON metadata_tables(connection_id)`);
  database.exec(`CREATE INDEX IF NOT EXISTS idx_md_cols_table  ON metadata_columns(table_id)`);
}

/**
 * 关闭数据库连接
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
