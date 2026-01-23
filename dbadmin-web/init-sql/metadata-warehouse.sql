-- 元数据仓库表（可选部署到目标库）
-- 用于存储同步的表结构元数据

-- 表元数据
CREATE TABLE zcb_metadata_tables (
    id              BIGINT PRIMARY KEY,
    source_server   NVARCHAR(200) NOT NULL,
    source_database NVARCHAR(100) NOT NULL,
    db_type         NVARCHAR(20) NOT NULL,
    system_code     NVARCHAR(100),
    table_name      NVARCHAR(200) NOT NULL,
    table_desc      NVARCHAR(500),
    table_type      NVARCHAR(50),          -- TABLE/VIEW
    row_count       BIGINT,
    data_size_kb    DECIMAL(18,2),
    sync_time       DATETIME NOT NULL
);

-- 列元数据
CREATE TABLE zcb_metadata_columns (
    id              BIGINT PRIMARY KEY,
    table_id        BIGINT NOT NULL,
    column_order    INT NOT NULL,
    column_name     NVARCHAR(200) NOT NULL,
    column_desc     NVARCHAR(500),
    data_type       NVARCHAR(100) NOT NULL,
    max_length      INT,
    numeric_precision INT,
    numeric_scale   INT,
    is_nullable     BIT DEFAULT 1,
    is_primary_key  BIT DEFAULT 0,
    is_identity     BIT DEFAULT 0,
    default_value   NVARCHAR(500),
    sync_time       DATETIME NOT NULL,
    FOREIGN KEY (table_id) REFERENCES zcb_metadata_tables(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_metadata_tables_source ON zcb_metadata_tables(source_server, source_database);
CREATE INDEX idx_metadata_tables_system ON zcb_metadata_tables(system_code);
CREATE INDEX idx_metadata_columns_table ON zcb_metadata_columns(table_id);
