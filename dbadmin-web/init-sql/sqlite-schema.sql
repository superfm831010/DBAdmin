-- DBAdmin Web SQLite Schema
-- 本地存储：连接配置、系统管理、导出历史

-- 数据库连接配置表
CREATE TABLE IF NOT EXISTS db_connections (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(100) NOT NULL UNIQUE,
    display_name    VARCHAR(200),
    db_type         VARCHAR(20) NOT NULL,  -- sqlserver/oracle/dameng/gbase
    host            VARCHAR(200) NOT NULL,
    port            INTEGER,
    database_name   VARCHAR(100),
    username        VARCHAR(100),
    password        VARCHAR(500),          -- AES 加密
    dsn             VARCHAR(200),          -- GBase ODBC DSN
    options         TEXT,                  -- JSON
    description     TEXT,
    category        VARCHAR(50),          -- 所属类型(见枚举)
    is_active       BOOLEAN DEFAULT 1,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 业务系统表
CREATE TABLE IF NOT EXISTS systems (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            VARCHAR(100) NOT NULL UNIQUE,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    department      VARCHAR(200),
    is_active       BOOLEAN DEFAULT 1,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 系统-数据库关联表
CREATE TABLE IF NOT EXISTS system_database_relations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    system_id       INTEGER NOT NULL,
    connection_id   INTEGER NOT NULL,
    relation_type   VARCHAR(50) DEFAULT 'primary',
    is_active       BOOLEAN DEFAULT 1,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (system_id) REFERENCES systems(id) ON DELETE CASCADE,
    FOREIGN KEY (connection_id) REFERENCES db_connections(id) ON DELETE CASCADE,
    UNIQUE(system_id, connection_id)
);

-- 导出历史表
CREATE TABLE IF NOT EXISTS export_history (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    export_type     VARCHAR(20) NOT NULL,  -- excel/markdown
    connection_ids  TEXT NOT NULL,         -- JSON array
    system_id       INTEGER,
    file_name       VARCHAR(500),
    file_path       VARCHAR(1000),
    status          VARCHAR(20) DEFAULT 'completed',
    error_message   TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_connections_name ON db_connections(name);
CREATE INDEX IF NOT EXISTS idx_connections_type ON db_connections(db_type);
CREATE INDEX IF NOT EXISTS idx_systems_code ON systems(code);
CREATE INDEX IF NOT EXISTS idx_relations_system ON system_database_relations(system_id);
CREATE INDEX IF NOT EXISTS idx_relations_connection ON system_database_relations(connection_id);
CREATE INDEX IF NOT EXISTS idx_export_history_type ON export_history(export_type);
CREATE INDEX IF NOT EXISTS idx_export_history_created ON export_history(created_at);

-- 配置表导出方案表
CREATE TABLE IF NOT EXISTS config_export_scheme (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(100) DEFAULT 'default',
    config          TEXT NOT NULL,              -- JSON: ConfigExportScheme
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_config_export_scheme_name ON config_export_scheme(name);

-- 本地元数据仓库：表信息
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
);

-- 本地元数据仓库：列信息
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
);

CREATE INDEX IF NOT EXISTS idx_md_tables_conn ON metadata_tables(connection_id);
CREATE INDEX IF NOT EXISTS idx_md_cols_table  ON metadata_columns(table_id);
