# MONITOR CENTER 资产导出与报表模块 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 DBAdmin 现有架构上,新增"MONITOR CENTER"模块:连接所属类型标签、本地元数据仓库、按业务系统把元数据导出到 `MONITOR_CENTER_MAIN.ZCB_TableInfo_HPHG/HGZS`,以及三张直接从 MCM 导出的 Excel 报表。交付 Docker 镜像 tar.gz。

**Architecture:** Node.js + TypeScript(ESM) 后端,better-sqlite3 本地存储,mssql 包连 MCM,exceljs 出 Excel;React + antd 前端。新功能走 `MonitorCenter` 前端命名空间 + `monitor-center.service.ts` 后端服务,复用 `task.manager.ts` 做异步任务。`MCM` 连接封装在 `db/mcm.ts`,走 env 注入。

**Tech Stack:** Node.js 20+, TypeScript 5.3, better-sqlite3 9.4, mssql 10, exceljs 4, vitest(新引入做单测), React 18, antd 5, react-router 6。SQL Server 2019 docker 做测试环境。

**Repo root:** `/home/lidesheng/projects/Yxk_Manage/DBAdmin`(主要工作路径)
**Web 工程根:** `dbadmin-web/`
**Spec:** `docs/superpowers/specs/2026-04-17-monitor-center-asset-export-design.md`

---

## 任务总览

| # | 任务 | M | 类别 |
|---|------|---|------|
| T01 | 引入 vitest 单测框架 | M1 | 基础设施 |
| T02 | SQLite schema 加 category + metadata 仓库两张表 | M1 | 后端 |
| T03 | 类型与 DTO 扩展 | M1 | 后端 |
| T04 | 连接 CRUD 支持 category 字段 | M1 | 后端 |
| T05 | 前端连接管理页加"所属类型"下拉 | M1 | 前端 |
| T06 | 本地元数据仓库服务(读写) | M2 | 后端 |
| T07 | 扫描任务 + task.manager 扩展 | M2 | 后端 |
| T08 | /api/metadata/scan 路由 | M2 | 后端 |
| T09 | 前端元数据扫描按钮 + 进度轮询 | M2 | 前端 |
| T10 | MCM 配置(env + config/index.ts) | M3 | 后端 |
| T11 | MCM 连接池封装(db/mcm.ts) | M3 | 后端 |
| T12 | docker-compose.dev.yml 加 mssql 服务 | M3 | Docker |
| T13 | mssql 初始化 SQL + 假数据 | M3 | Docker |
| T14 | 字段映射函数(TDD) | M4 | 后端 |
| T15 | 增量 DELETE 范围计算(TDD) | M4 | 后端 |
| T16 | monitor-center.service 资产导出主流程 | M4 | 后端 |
| T17 | /api/monitor-center/assets/export 路由 | M4 | 后端 |
| T18 | 前端 AssetExport 页面 | M4 | 前端 |
| T19 | 三段报表 SQL 文件 | M5 | 后端 |
| T20 | monitor-center.service 报表导出函数 | M5 | 后端 |
| T21 | /api/monitor-center/reports/* 路由 | M5 | 后端 |
| T22 | 前端三张报表页面 | M5 | 前端 |
| T23 | MONITOR CENTER 主菜单 + 路由整合 | M6 | 前端 |
| T24 | docker-compose.yml(生产)加 MCM env | M6 | Docker |
| T25 | 手工 E2E 验收 | M6 | 测试 |
| T26 | 运行 scripts/build.sh 打包 | M7 | 交付 |

---

## T01:引入 vitest 单测框架

**Files:**
- Modify: `dbadmin-web/server/package.json`
- Create: `dbadmin-web/server/vitest.config.ts`
- Create: `dbadmin-web/server/src/services/__tests__/.gitkeep`

- [ ] **Step 1: 安装 vitest**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin/dbadmin-web/server
npm install -D vitest@1.3.1
```

- [ ] **Step 2: 添加 test script**

修改 `package.json` 的 `scripts` 字段,在 `"lint"` 之后加一行:

```json
"scripts": {
  "dev": "tsx watch src/app.ts",
  "build": "tsc",
  "start": "node dist/app.js",
  "lint": "eslint src --ext .ts",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 3: 创建 vitest 配置**

Create `dbadmin-web/server/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
    globals: false,
  },
});
```

- [ ] **Step 4: 验证框架能跑**

```bash
cd dbadmin-web/server && npm test
```

Expected: `No test files found, exiting with code 0` 或 `No test files found` 提示。

- [ ] **Step 5: 放置占位测试目录**

```bash
mkdir -p dbadmin-web/server/src/services/__tests__
touch dbadmin-web/server/src/services/__tests__/.gitkeep
```

- [ ] **Step 6: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/package.json dbadmin-web/server/package-lock.json \
        dbadmin-web/server/vitest.config.ts \
        dbadmin-web/server/src/services/__tests__/.gitkeep
git commit -m "chore(server): add vitest for unit tests"
```

---

## T02:SQLite schema 加 category + metadata 仓库

**Files:**
- Modify: `dbadmin-web/server/src/db/sqlite.ts`
- Modify: `dbadmin-web/init-sql/sqlite-schema.sql`(仅文档同步)

- [ ] **Step 1: 在 initDatabase 中加 category 字段(运行时幂等 ALTER)**

在 `dbadmin-web/server/src/db/sqlite.ts` 的 `initDatabase()` 函数里,紧跟 `db_connections` 的 `CREATE TABLE IF NOT EXISTS` 之后,追加 migration 逻辑:

```typescript
  // === Migration: db_connections.category ===
  const connCols = database.prepare(`PRAGMA table_info(db_connections)`).all() as { name: string }[];
  if (!connCols.some(c => c.name === 'category')) {
    database.exec(`ALTER TABLE db_connections ADD COLUMN category VARCHAR(50)`);
  }
```

- [ ] **Step 2: 追加 metadata_tables 和 metadata_columns 表创建**

在 `initDatabase()` 末尾(所有索引创建之后,但函数 return 之前)追加:

```typescript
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
```

- [ ] **Step 3: 同步更新 init-sql/sqlite-schema.sql(文档)**

在 `dbadmin-web/init-sql/sqlite-schema.sql` 的 `db_connections` 字段列表里,在 `description` 字段之后加:
```sql
    category        VARCHAR(50),          -- 所属类型(见枚举)
```

在文件末尾追加 `metadata_tables` / `metadata_columns` 的 CREATE 语句(与步骤 2 一致)。这份 SQL 文件是文档性质,代码读的是 `sqlite.ts` 里的内嵌 SQL。

- [ ] **Step 4: 启动服务器验证 migration 无报错**

```bash
cd dbadmin-web/server && npm run dev
```

Expected: 日志打印 `Database initialized` + `Server running on port 3001`,无 SQL 异常。Ctrl+C 退出。

- [ ] **Step 5: 验证字段/表已创建**

```bash
sqlite3 dbadmin-web/server/data/dbadmin.db ".schema db_connections" | grep -i category
sqlite3 dbadmin-web/server/data/dbadmin.db ".tables" | tr -s ' ' '\n' | grep metadata
```

Expected: 第一条输出含 `category VARCHAR(50)`;第二条输出 `metadata_columns` 和 `metadata_tables`。

- [ ] **Step 6: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/db/sqlite.ts dbadmin-web/init-sql/sqlite-schema.sql
git commit -m "feat(db): add connection category + local metadata warehouse tables"
```

---

## T03:类型与 DTO 扩展

**Files:**
- Modify: `dbadmin-web/server/src/types/index.ts`

- [ ] **Step 1: 加 Category 枚举和 DatabaseConnection.category 字段**

在 `dbadmin-web/server/src/types/index.ts` 文件顶部(DbType 定义之后)加:

```typescript
export type ConnectionCategory =
  | 'zongshu_xiafa'       // 总署下发库
  | 'wuliu_xiafa'         // 物流下发库
  | 'guanji_yingyong'     // 关级应用数据库
  | 'jiu_yuding'          // 旧预定数据库
  | 'heps_xin_yuding';    // HEPS新预定数据库

export const CATEGORY_LABELS: Record<ConnectionCategory, string> = {
  zongshu_xiafa: '总署下发库',
  wuliu_xiafa: '物流下发库',
  guanji_yingyong: '关级应用数据库',
  jiu_yuding: '旧预定数据库',
  heps_xin_yuding: 'HEPS新预定数据库',
};
```

同时在 `DatabaseConnection` interface 里,紧跟 `description` 字段之后加:

```typescript
  category?: ConnectionCategory;
```

- [ ] **Step 2: 加本地元数据仓库的 DTO**

在文件末尾追加:

```typescript
/**
 * 本地元数据仓库 - 表记录
 */
export interface MetadataTableRow {
  id?: number;
  connectionId: number;
  sourceServer: string;
  sourceDatabase: string;
  tableName: string;
  tableDesc?: string;
  tableType?: string;
  rowCount?: number;
  dataSizeKb?: number;
  syncTime: string;
}

/**
 * 本地元数据仓库 - 列记录
 */
export interface MetadataColumnRow {
  id?: number;
  tableId: number;
  columnOrder: number;
  columnName: string;
  columnDesc?: string;
  dataType: string;
  maxLength?: number;
  numericPrecision?: number;
  numericScale?: number;
  isNullable: boolean;
  isPrimaryKey: boolean;
}

/**
 * MCM 资产导出请求
 */
export type AssetExportTargetTable = 'HPHG' | 'HGZS';
export type AssetExportMode = 'incremental' | 'truncate';

export interface AssetExportRequest {
  systemIds: number[];
  targetTable: AssetExportTargetTable;
  mode: AssetExportMode;
}

/**
 * MCM 资产导出:单行写入记录(平铺)
 */
export interface AssetRow {
  Server: string;
  DbName: string;
  TableName: string;
  TableDesc: string | null;
  ColName: string;
  ColDesc: string | null;
  DataSize: number | null;
  RowNum: number | null;
  ColType: string;
  ColTypeDesc: string;
  ColLength: number | null;
  ColScale: number | null;
}
```

- [ ] **Step 3: 扩展 export_history 任务类型**

搜索现有 `ExportHistory` 的 `exportType` 字段:

```bash
grep -n "exportType" dbadmin-web/server/src/types/index.ts
```

将 `exportType: 'excel' | 'markdown'` 改为 `exportType: 'excel' | 'markdown' | 'configTable' | 'configTableV2' | 'metadata_scan' | 'asset_to_db'`。

- [ ] **Step 4: 编译无错**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/types/index.ts
git commit -m "feat(types): add ConnectionCategory + metadata warehouse + asset export DTOs"
```

---

## T04:连接 CRUD 支持 category 字段

**Files:**
- Modify: `dbadmin-web/server/src/services/connection.service.ts`
- Modify: `dbadmin-web/server/src/routes/connections.ts`(如有对字段白名单的限制)

- [ ] **Step 1: 定位 mapRowToConnection + INSERT/UPDATE 代码**

```bash
grep -n "mapRowToConnection\|INSERT INTO db_connections\|UPDATE db_connections" \
  dbadmin-web/server/src/services/connection.service.ts
```

记下行号。

- [ ] **Step 2: 在 mapRowToConnection 里加 category 映射**

在 `mapRowToConnection` 函数体里,找到返回 object 的构造,在 `description: row.description` 那一项之后加:

```typescript
    category: row.category || undefined,
```

同时在 `DatabaseConnectionRow` 类型(如果有定义在本文件顶部)里加:

```typescript
  category?: string;
```

- [ ] **Step 3: 在 createConnection 的 INSERT 里加字段**

找到 INSERT 语句,在字段列表末尾加 `, category`,VALUES 加 `, ?`,参数数组末尾加 `conn.category || null`。

示例(如果现有是 INSERT 列表 + run 多参数模式):

```typescript
  const stmt = db.prepare(`
    INSERT INTO db_connections (
      name, display_name, db_type, host, port,
      database_name, username, password, dsn, options, description, category
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    conn.name, conn.displayName || null, conn.type, conn.host, conn.port || null,
    conn.database || null, conn.user || null, encryptedPwd,
    conn.dsn || null, JSON.stringify(conn.options || {}),
    conn.description || null, conn.category || null
  );
```

- [ ] **Step 4: 在 updateConnection 的 UPDATE 里加字段**

找到 UPDATE 语句,在 SET 子句末尾加 `, category = ?`,参数数组对应位置加 `conn.category || null`。

- [ ] **Step 5: 验证路由层透传 category**

检查 `dbadmin-web/server/src/routes/connections.ts`,确保 POST/PUT body 解析时 `category` 字段被读到(多数代码直接 `req.body as DatabaseConnection`,天然支持;如果用的是字段白名单,加上)。

```bash
grep -n "category\|req.body" dbadmin-web/server/src/routes/connections.ts
```

如果看到明确白名单,在里面加 `category`。没有就跳过。

- [ ] **Step 6: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 7: 用 curl 手工测试**

```bash
# 先启动
cd dbadmin-web/server && npm run dev &
sleep 3

# 登录(拿 token)
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")

# 创建一条带 category 的连接(用 sqlite 类型,不会真连)
curl -s -X POST http://localhost:3001/api/connections \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"cat_test","type":"sqlserver","host":"127.0.0.1","port":1433,
       "database":"tempdb","user":"sa","password":"x","category":"guanji_yingyong"}'

# 查询
curl -s http://localhost:3001/api/connections -H "Authorization: Bearer $TOKEN" | grep -o 'guanji_yingyong'
```

Expected: 最后一条 grep 输出 `guanji_yingyong`。

停掉 dev server:`kill %1`。

- [ ] **Step 8: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/connection.service.ts dbadmin-web/server/src/routes/connections.ts
git commit -m "feat(connections): persist category field on create/update/read"
```

---

## T05:前端连接管理页加"所属类型"下拉

**Files:**
- Modify: `dbadmin-web/app/src/types/index.ts`
- Modify: `dbadmin-web/app/src/pages/Connections/*`(具体文件需先 ls 定位)

- [ ] **Step 1: 定位连接表单组件**

```bash
ls dbadmin-web/app/src/pages/Connections/
```

预期看到类似 `index.tsx` / `ConnectionForm.tsx` / `ConnectionList.tsx`。确定哪个文件含 antd Form 的连接字段。

- [ ] **Step 2: 前端类型加 ConnectionCategory**

在 `dbadmin-web/app/src/types/index.ts` 里添加与后端同步的类型(保持两端类型字符串一致):

```typescript
export type ConnectionCategory =
  | 'zongshu_xiafa'
  | 'wuliu_xiafa'
  | 'guanji_yingyong'
  | 'jiu_yuding'
  | 'heps_xin_yuding';

export const CATEGORY_OPTIONS: { value: ConnectionCategory; label: string }[] = [
  { value: 'zongshu_xiafa',   label: '总署下发库' },
  { value: 'wuliu_xiafa',     label: '物流下发库' },
  { value: 'guanji_yingyong', label: '关级应用数据库' },
  { value: 'jiu_yuding',      label: '旧预定数据库' },
  { value: 'heps_xin_yuding', label: 'HEPS新预定数据库' },
];
```

同时在 `DatabaseConnection` interface 里加 `category?: ConnectionCategory;`(紧跟 `description` 字段之后)。

- [ ] **Step 3: 在连接表单加 Select**

在连接编辑表单组件里(步骤 1 定位到的那个),导入:

```tsx
import { Form, Select } from 'antd';
import { CATEGORY_OPTIONS } from '@/types';
```

在"描述"字段 `Form.Item` 之后加:

```tsx
<Form.Item label="所属类型" name="category">
  <Select allowClear placeholder="可选" options={CATEGORY_OPTIONS} />
</Form.Item>
```

- [ ] **Step 4: 在连接列表加"所属类型"列**

在展示连接的 antd Table 的 `columns` 数组里(找到现有 "描述" 列之前),加:

```tsx
import { CATEGORY_OPTIONS } from '@/types';

// ... columns 数组里:
{
  title: '所属类型',
  dataIndex: 'category',
  key: 'category',
  render: (value) => {
    const opt = CATEGORY_OPTIONS.find(o => o.value === value);
    return opt ? opt.label : '—';
  },
  width: 140,
},
```

- [ ] **Step 5: 启动前端验证**

```bash
cd dbadmin-web/app && npm run dev
```

打开浏览器到 `http://localhost:5173`,登录,打开连接管理 →
- 新建连接时,表单里有"所属类型"下拉,5 个中文选项
- 创建后列表展示对应中文

Ctrl+C 退出 dev。

- [ ] **Step 6: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/app/src/types/index.ts dbadmin-web/app/src/pages/Connections/
git commit -m "feat(app/connections): add category dropdown on form & list"
```

---

## T06:本地元数据仓库服务(读写)

**Files:**
- Create: `dbadmin-web/server/src/services/metadata-warehouse.service.ts`

- [ ] **Step 1: 新建仓库服务**

Create `dbadmin-web/server/src/services/metadata-warehouse.service.ts`:

```typescript
/**
 * 本地元数据仓库读写
 */
import { getDatabase } from '../db/sqlite.js';
import type { MetadataTableRow, MetadataColumnRow } from '../types/index.js';

export interface SavedTable {
  id: number;
  tableName: string;
}

/**
 * 替换式写入:某连接 + 某表的信息整体覆盖
 * 返回 tableId
 */
export function upsertTable(row: MetadataTableRow): number {
  const db = getDatabase();
  const existing = db.prepare(
    `SELECT id FROM metadata_tables WHERE connection_id = ? AND table_name = ?`
  ).get(row.connectionId, row.tableName) as { id: number } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE metadata_tables SET
        source_server = ?, source_database = ?, table_desc = ?, table_type = ?,
        row_count = ?, data_size_kb = ?, sync_time = ?
      WHERE id = ?
    `).run(
      row.sourceServer, row.sourceDatabase, row.tableDesc || null,
      row.tableType || null, row.rowCount ?? null, row.dataSizeKb ?? null,
      row.syncTime, existing.id
    );
    // 先清掉旧列再插新列
    db.prepare(`DELETE FROM metadata_columns WHERE table_id = ?`).run(existing.id);
    return existing.id;
  } else {
    const r = db.prepare(`
      INSERT INTO metadata_tables
        (connection_id, source_server, source_database, table_name, table_desc,
         table_type, row_count, data_size_kb, sync_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.connectionId, row.sourceServer, row.sourceDatabase, row.tableName,
      row.tableDesc || null, row.tableType || null, row.rowCount ?? null,
      row.dataSizeKb ?? null, row.syncTime
    );
    return r.lastInsertRowid as number;
  }
}

export function insertColumns(tableId: number, cols: Omit<MetadataColumnRow, 'id' | 'tableId'>[]): void {
  if (!cols.length) return;
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO metadata_columns
      (table_id, column_order, column_name, column_desc, data_type,
       max_length, numeric_precision, numeric_scale, is_nullable, is_primary_key)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMany = db.transaction((rows: typeof cols) => {
    for (const c of rows) {
      stmt.run(
        tableId, c.columnOrder, c.columnName, c.columnDesc || null,
        c.dataType, c.maxLength ?? null, c.numericPrecision ?? null,
        c.numericScale ?? null, c.isNullable ? 1 : 0, c.isPrimaryKey ? 1 : 0
      );
    }
  });
  insertMany(cols);
}

/**
 * 读取某组 connectionId 的全部表+列,扁平化为 (table, columns[]) 清单
 */
export function readByConnections(connectionIds: number[]): {
  table: MetadataTableRow;
  columns: MetadataColumnRow[];
}[] {
  if (!connectionIds.length) return [];
  const db = getDatabase();
  const placeholders = connectionIds.map(() => '?').join(',');
  const tables = db.prepare(
    `SELECT * FROM metadata_tables WHERE connection_id IN (${placeholders})`
  ).all(...connectionIds) as any[];

  if (!tables.length) return [];

  const tableIds = tables.map(t => t.id);
  const colPlaceholders = tableIds.map(() => '?').join(',');
  const cols = db.prepare(
    `SELECT * FROM metadata_columns WHERE table_id IN (${colPlaceholders}) ORDER BY table_id, column_order`
  ).all(...tableIds) as any[];

  const colsByTable = new Map<number, MetadataColumnRow[]>();
  for (const c of cols) {
    const list = colsByTable.get(c.table_id) || [];
    list.push({
      id: c.id, tableId: c.table_id, columnOrder: c.column_order,
      columnName: c.column_name, columnDesc: c.column_desc || undefined,
      dataType: c.data_type, maxLength: c.max_length ?? undefined,
      numericPrecision: c.numeric_precision ?? undefined,
      numericScale: c.numeric_scale ?? undefined,
      isNullable: !!c.is_nullable, isPrimaryKey: !!c.is_primary_key,
    });
    colsByTable.set(c.table_id, list);
  }

  return tables.map(t => ({
    table: {
      id: t.id, connectionId: t.connection_id,
      sourceServer: t.source_server, sourceDatabase: t.source_database,
      tableName: t.table_name, tableDesc: t.table_desc || undefined,
      tableType: t.table_type || undefined,
      rowCount: t.row_count ?? undefined, dataSizeKb: t.data_size_kb ?? undefined,
      syncTime: t.sync_time,
    },
    columns: colsByTable.get(t.id) || [],
  }));
}
```

- [ ] **Step 2: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/metadata-warehouse.service.ts
git commit -m "feat(metadata): add local warehouse read/write service"
```

---

## T07:扫描任务 + task.manager 扩展

**Files:**
- Modify: `dbadmin-web/server/src/services/task.manager.ts`
- Create: `dbadmin-web/server/src/services/metadata-scan.service.ts`

- [ ] **Step 1: 新建扫描服务(后台 job 主体)**

Create `dbadmin-web/server/src/services/metadata-scan.service.ts`:

```typescript
/**
 * 元数据扫描任务主体
 */
import { createAdapter } from '../db/adapters/index.js';
import { getConnectionWithPassword } from './connection.service.js';
import { upsertTable, insertColumns } from './metadata-warehouse.service.js';
import { getDatabase } from '../db/sqlite.js';
import { logger } from '../utils/logger.js';

export interface ScanProgressUpdater {
  setTotal(n: number): void;
  increment(): void;
  appendError(msg: string): void;
}

export async function runMetadataScan(
  connectionIds: number[],
  progress: ScanProgressUpdater
): Promise<{ scannedTables: number; errors: string[] }> {
  const errors: string[] = [];
  let totalTables = 0;
  let scannedTables = 0;

  // 第一遍:统计总表数(粗估,让进度条动)
  for (const connId of connectionIds) {
    try {
      const conn = getConnectionWithPassword(connId);
      if (!conn) { errors.push(`连接 ${connId} 不存在`); continue; }
      const adapter = await createAdapter(conn);
      const tables = await adapter.getTables();
      totalTables += tables.length;
    } catch (e: any) {
      errors.push(`连接 ${connId} 枚举表失败: ${e.message}`);
    }
  }
  progress.setTotal(totalTables);

  // 第二遍:实际扫描
  for (const connId of connectionIds) {
    try {
      const conn = getConnectionWithPassword(connId);
      if (!conn) continue;
      const adapter = await createAdapter(conn);
      const tables = await adapter.getTables();
      const now = new Date().toISOString();

      for (const t of tables) {
        try {
          const cols = await adapter.getColumns(t.tableName);
          const tableId = upsertTable({
            connectionId: connId,
            sourceServer: conn.host,
            sourceDatabase: conn.database || '',
            tableName: t.tableName,
            tableDesc: t.tableDesc,
            tableType: t.tableType,
            rowCount: t.rowCount,
            dataSizeKb: undefined, // 大多数适配器未返回,暂空
            syncTime: now,
          });
          insertColumns(tableId, cols.map(c => ({
            columnOrder: c.ordinalPosition,
            columnName: c.columnName,
            columnDesc: c.columnDesc,
            dataType: c.dataType,
            maxLength: c.maxLength,
            numericPrecision: c.numericPrecision,
            numericScale: c.numericScale,
            isNullable: c.isNullable,
            isPrimaryKey: c.isPrimaryKey,
          })));
          scannedTables++;
          progress.increment();
        } catch (e: any) {
          errors.push(`连接 ${connId} 表 ${t.tableName} 扫描失败: ${e.message}`);
          logger?.error?.(`scan table error`, { connId, table: t.tableName, err: e.message });
          progress.increment();
        }
      }
    } catch (e: any) {
      errors.push(`连接 ${connId} 扫描失败: ${e.message}`);
    }
  }

  return { scannedTables, errors };
}
```

- [ ] **Step 2: 给 task.manager 加通用"任务注册"机制**

阅读现有 `task.manager.ts`(前 100 行已在上下文),它使用内存队列 + 串行处理。为少改动现有代码,追加一个新 exported 函数 `createGenericTask(type, payload, runner)`:

在 `task.manager.ts` 文件末尾(现有代码之后)追加:

```typescript
import { runMetadataScan } from './metadata-scan.service.js';

/**
 * 元数据扫描任务:复用 export_history 表,type='metadata_scan'
 */
export function createMetadataScanTask(connectionIds: number[]): number {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO export_history (
      export_type, connection_ids, system_id, status, progress, total_tables, created_at
    ) VALUES ('metadata_scan', ?, NULL, 'pending', 0, 0, datetime('now', 'localtime'))
  `);
  const taskId = stmt.run(JSON.stringify(connectionIds)).lastInsertRowid as number;

  // fire and forget
  void runScanInBackground(taskId, connectionIds);
  return taskId;
}

async function runScanInBackground(taskId: number, connectionIds: number[]) {
  const db = getDatabase();
  const updateStatus = (status: string) =>
    db.prepare(`UPDATE export_history SET status = ? WHERE id = ?`).run(status, taskId);

  updateStatus('running');

  let totalHolder = 0;
  let doneHolder = 0;
  const errors: string[] = [];
  const progress = {
    setTotal(n: number) {
      totalHolder = n;
      db.prepare(`UPDATE export_history SET total_tables = ? WHERE id = ?`).run(n, taskId);
    },
    increment() {
      doneHolder++;
      const pct = totalHolder > 0 ? Math.floor((doneHolder / totalHolder) * 100) : 0;
      db.prepare(`UPDATE export_history SET progress = ? WHERE id = ?`).run(pct, taskId);
    },
    appendError(msg: string) { errors.push(msg); },
  };

  try {
    const result = await runMetadataScan(connectionIds, progress);
    errors.push(...result.errors);
    const finalStatus = errors.length === 0 ? 'completed' : 'completed_with_errors';
    db.prepare(`
      UPDATE export_history SET status = ?, progress = 100,
        error_message = ?,
        file_name = ?
      WHERE id = ?
    `).run(
      finalStatus,
      errors.length ? errors.slice(0, 50).join('\n') : null,
      `scan-${result.scannedTables}-tables`,
      taskId
    );
  } catch (e: any) {
    db.prepare(`UPDATE export_history SET status = 'failed', error_message = ? WHERE id = ?`)
      .run(e.message, taskId);
  }
}
```

- [ ] **Step 3: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。若报错 `export_history` 缺字段 `progress`/`total_tables`,说明现有 schema 不带这俩字段 —— 去 `sqlite.ts` 查并在 initDatabase 里幂等加:

```typescript
  const histCols = database.prepare(`PRAGMA table_info(export_history)`).all() as { name: string }[];
  if (!histCols.some(c => c.name === 'progress')) {
    database.exec(`ALTER TABLE export_history ADD COLUMN progress INTEGER DEFAULT 0`);
  }
  if (!histCols.some(c => c.name === 'total_tables')) {
    database.exec(`ALTER TABLE export_history ADD COLUMN total_tables INTEGER DEFAULT 0`);
  }
```

- [ ] **Step 4: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/metadata-scan.service.ts \
        dbadmin-web/server/src/services/task.manager.ts \
        dbadmin-web/server/src/db/sqlite.ts
git commit -m "feat(metadata): add background metadata scan task"
```

---

## T08:/api/metadata/scan 路由

**Files:**
- Modify: `dbadmin-web/server/src/routes/metadata.ts`

- [ ] **Step 1: 定位现有 metadata 路由结构**

```bash
cat dbadmin-web/server/src/routes/metadata.ts | head -40
```

确认使用的是 express Router。

- [ ] **Step 2: 追加两个新接口**

在 `metadata.ts` 末尾(export default router 之前)加:

```typescript
import { createMetadataScanTask } from '../services/task.manager.js';
import { getDatabase } from '../db/sqlite.js';

/**
 * 启动元数据扫描(异步)
 * POST /api/metadata/scan { connectionIds: number[] }
 */
router.post('/scan', async (req, res, next) => {
  try {
    const { connectionIds } = req.body as { connectionIds?: number[] };
    if (!Array.isArray(connectionIds) || connectionIds.length === 0) {
      return res.status(400).json({ error: 'connectionIds 不能为空' });
    }
    const taskId = createMetadataScanTask(connectionIds);
    res.json({ taskId });
  } catch (e) { next(e); }
});

/**
 * 查询扫描进度
 * GET /api/metadata/scan/:taskId
 */
router.get('/scan/:taskId', async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.taskId, 10);
    const db = getDatabase();
    const row = db.prepare(`SELECT * FROM export_history WHERE id = ? AND export_type = 'metadata_scan'`)
      .get(taskId) as any;
    if (!row) return res.status(404).json({ error: '任务不存在' });
    res.json({
      taskId: row.id,
      status: row.status,
      progress: row.progress ?? 0,
      totalTables: row.total_tables ?? 0,
      errorMessage: row.error_message || null,
      createdAt: row.created_at,
    });
  } catch (e) { next(e); }
});
```

- [ ] **Step 3: 编译 + 启动**

```bash
cd dbadmin-web/server && npm run build && npm run dev &
sleep 3
```

- [ ] **Step 4: curl 验证**

```bash
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")

curl -s -X POST http://localhost:3001/api/metadata/scan \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"connectionIds":[]}'
# Expected: {"error":"connectionIds 不能为空"}

curl -s -X POST http://localhost:3001/api/metadata/scan \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"connectionIds":[99999]}'
# Expected: {"taskId":<number>}

# 拿上一条 taskId,查询
curl -s "http://localhost:3001/api/metadata/scan/<TASK_ID>" -H "Authorization: Bearer $TOKEN"
# Expected: 返回 status, progress 等字段;因为连接 99999 不存在,最终 status 会是 completed_with_errors
```

停服务:`kill %1`。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/routes/metadata.ts
git commit -m "feat(api): add metadata scan start & status endpoints"
```

---

## T09:前端元数据扫描按钮 + 进度轮询

**Files:**
- Modify: `dbadmin-web/app/src/services/api.ts`
- Modify: `dbadmin-web/app/src/pages/Metadata/*`(定位后确定)

- [ ] **Step 1: 定位 Metadata 页文件**

```bash
ls dbadmin-web/app/src/pages/Metadata/
```

- [ ] **Step 2: api.ts 加扫描相关调用**

在 `dbadmin-web/app/src/services/api.ts` 里追加:

```typescript
export async function startMetadataScan(connectionIds: number[]): Promise<{ taskId: number }> {
  const { data } = await api.post('/metadata/scan', { connectionIds });
  return data;
}

export async function getMetadataScanStatus(taskId: number): Promise<{
  taskId: number;
  status: string;
  progress: number;
  totalTables: number;
  errorMessage: string | null;
}> {
  const { data } = await api.get(`/metadata/scan/${taskId}`);
  return data;
}
```

(若文件中已有 axios 实例名不同,按实际调整)

- [ ] **Step 3: 在 Metadata 页加"扫描元数据"按钮 + Modal**

在步骤 1 定位到的主页面(例如 `Metadata/index.tsx`)顶部工具区加按钮 + 抽屉,典型实现(React + antd):

```tsx
import { Button, Modal, Select, Progress, message } from 'antd';
import { useState, useEffect } from 'react';
import { getAllConnections } from '@/services/api';
import { startMetadataScan, getMetadataScanStatus } from '@/services/api';
import type { DatabaseConnection } from '@/types';

// 组件内:
const [scanOpen, setScanOpen] = useState(false);
const [selectedConns, setSelectedConns] = useState<number[]>([]);
const [runningTaskId, setRunningTaskId] = useState<number | null>(null);
const [scanProgress, setScanProgress] = useState(0);
const [scanStatus, setScanStatus] = useState<string>('');
const [allConns, setAllConns] = useState<DatabaseConnection[]>([]);

useEffect(() => {
  getAllConnections().then(setAllConns);
}, []);

useEffect(() => {
  if (!runningTaskId) return;
  const timer = setInterval(async () => {
    const s = await getMetadataScanStatus(runningTaskId);
    setScanProgress(s.progress);
    setScanStatus(s.status);
    if (s.status === 'completed' || s.status === 'completed_with_errors' || s.status === 'failed') {
      clearInterval(timer);
      message.info(`扫描${s.status === 'failed' ? '失败' : '完成'}`);
    }
  }, 1500);
  return () => clearInterval(timer);
}, [runningTaskId]);

const onStartScan = async () => {
  if (!selectedConns.length) { message.warning('请选择至少一个连接'); return; }
  const { taskId } = await startMetadataScan(selectedConns);
  setRunningTaskId(taskId);
  setScanProgress(0);
  setScanStatus('pending');
};

// JSX 部分:
<Button type="primary" onClick={() => setScanOpen(true)}>扫描元数据</Button>
<Modal
  title="扫描元数据"
  open={scanOpen}
  onOk={onStartScan}
  onCancel={() => setScanOpen(false)}
  okText="开始扫描"
>
  <Select
    mode="multiple"
    style={{ width: '100%' }}
    placeholder="选择要扫描的连接"
    options={allConns.map(c => ({ value: c.id!, label: c.displayName || c.name }))}
    value={selectedConns}
    onChange={setSelectedConns}
  />
  {runningTaskId && (
    <div style={{ marginTop: 16 }}>
      <Progress percent={scanProgress} />
      <div>状态:{scanStatus}</div>
    </div>
  )}
</Modal>
```

如果 `getAllConnections` 在 api.ts 不存在,先加一个:

```typescript
export async function getAllConnections(): Promise<DatabaseConnection[]> {
  const { data } = await api.get('/connections/all');
  return data;
}
```

对应后端检查 `/api/connections/all` 是否已存在,没有就加。

- [ ] **Step 4: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/app/src/services/api.ts dbadmin-web/app/src/pages/Metadata/
git commit -m "feat(app/metadata): add scan metadata button with progress polling"
```

---

## T10:MCM 配置(env + config/index.ts)

**Files:**
- Modify: `dbadmin-web/server/src/config/index.ts`
- Modify: `dbadmin-web/.env`
- Modify: `dbadmin-web/.env.example`

- [ ] **Step 1: config/index.ts 加 mcm 字段**

在 `dbadmin-web/server/src/config/index.ts` 的 `config` 对象里(tableExportConnStr 之后)加:

```typescript
  // MONITOR_CENTER_MAIN 内置连接(env 注入)
  mcm: {
    host: process.env.MCM_HOST || '',
    port: parseInt(process.env.MCM_PORT || '1433', 10),
    database: process.env.MCM_DATABASE || 'MONITOR_CENTER_MAIN',
    user: process.env.MCM_USER || '',
    password: process.env.MCM_PASSWORD || '',
    encrypt: (process.env.MCM_ENCRYPT || 'false') === 'true',
    trustServerCertificate: (process.env.MCM_TRUST_SERVER_CERT || 'true') === 'true',
    requestTimeout: parseInt(process.env.MCM_REQUEST_TIMEOUT_MS || '60000', 10),
  },
```

- [ ] **Step 2: .env.example 追加**

```bash
cat >> dbadmin-web/.env.example << 'EOF'

# MONITOR_CENTER_MAIN(MCM)内置连接
MCM_HOST=10.6.2.157
MCM_PORT=1433
MCM_DATABASE=MONITOR_CENTER_MAIN
MCM_USER=ZHJGWeb75
MCM_PASSWORD=zhjg.2020
MCM_ENCRYPT=false
MCM_TRUST_SERVER_CERT=true
MCM_REQUEST_TIMEOUT_MS=60000
EOF
```

- [ ] **Step 3: .env(开发时指向 docker-compose.dev.yml 里的 mssql 容器)**

```bash
cat >> dbadmin-web/.env << 'EOF'

# MCM 开发环境(指向 docker 起的 mssql)
MCM_HOST=127.0.0.1
MCM_PORT=1433
MCM_DATABASE=MONITOR_CENTER_MAIN
MCM_USER=sa
MCM_PASSWORD=Pass@word1
MCM_ENCRYPT=false
MCM_TRUST_SERVER_CERT=true
MCM_REQUEST_TIMEOUT_MS=60000
EOF
```

- [ ] **Step 4: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/config/index.ts dbadmin-web/.env dbadmin-web/.env.example
git commit -m "feat(config): add MCM env-based configuration"
```

---

## T11:MCM 连接池封装

**Files:**
- Create: `dbadmin-web/server/src/db/mcm.ts`

- [ ] **Step 1: 创建连接池封装**

Create `dbadmin-web/server/src/db/mcm.ts`:

```typescript
/**
 * MONITOR_CENTER_MAIN 内置 SQL Server 连接池
 */
import mssql from 'mssql';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let pool: mssql.ConnectionPool | null = null;
let connecting: Promise<mssql.ConnectionPool> | null = null;

export class McmUnreachableError extends Error {
  code = 'MCM_UNREACHABLE' as const;
  constructor(reason: string) {
    super(`MCM 连接失败: ${reason}。请检查 MCM_HOST / MCM_USER / MCM_PASSWORD 等环境变量。`);
  }
}

function assertConfigured() {
  const c = config.mcm;
  if (!c.host || !c.user || !c.password) {
    throw new McmUnreachableError('MCM_HOST/MCM_USER/MCM_PASSWORD 未配置');
  }
}

export async function getMcmPool(): Promise<mssql.ConnectionPool> {
  if (pool?.connected) return pool;
  if (connecting) return connecting;

  assertConfigured();

  connecting = (async () => {
    try {
      const c = config.mcm;
      const p = new mssql.ConnectionPool({
        server: c.host,
        port: c.port,
        database: c.database,
        user: c.user,
        password: c.password,
        requestTimeout: c.requestTimeout,
        options: {
          encrypt: c.encrypt,
          trustServerCertificate: c.trustServerCertificate,
          cryptoCredentialsDetails: {
            minVersion: 'TLSv1',
          },
        },
      });
      await p.connect();
      p.on('error', (err) => {
        logger?.error?.('MCM pool error', err);
        pool = null;
      });
      pool = p;
      return p;
    } catch (e: any) {
      pool = null;
      throw new McmUnreachableError(e.message || String(e));
    } finally {
      connecting = null;
    }
  })();
  return connecting;
}

export async function closeMcmPool(): Promise<void> {
  if (pool) {
    await pool.close();
    pool = null;
  }
}
```

- [ ] **Step 2: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/db/mcm.ts
git commit -m "feat(db): add MCM connection pool wrapper"
```

---

## T12:docker-compose.dev.yml 加 mssql 服务

**Files:**
- Modify: `dbadmin-web/docker-compose.dev.yml`

- [ ] **Step 1: 追加 mssql 服务**

替换 `dbadmin-web/docker-compose.dev.yml` 的内容为(在现有 dameng/gbase 基础上新增 mssql):

```yaml
services:
  # 达梦数据库测试实例
  dameng:
    image: if010/dameng:latest
    container_name: dbadmin-dameng
    ports:
      - "5236:5236"
    volumes:
      - dameng-data:/opt/dmdbms/data
    restart: unless-stopped
    networks:
      - dbadmin-dev-net

  # GBase 8a 数据库测试实例
  gbase:
    image: shihd/gbase8a:1.0
    container_name: dbadmin-gbase
    ports:
      - "5258:5258"
    volumes:
      - gbase-data:/opt/gbase/userdata
    restart: unless-stopped
    networks:
      - dbadmin-dev-net

  # SQL Server(MONITOR_CENTER_MAIN 测试实例)
  mssql:
    image: mcr.microsoft.com/mssql/server:2019-latest
    container_name: dbadmin-mssql
    environment:
      - ACCEPT_EULA=Y
      - MSSQL_SA_PASSWORD=Pass@word1
      - MSSQL_PID=Developer
    ports:
      - "1433:1433"
    volumes:
      - mssql-data:/var/opt/mssql
      - ./init-sql/mssql-init.sql:/init/mssql-init.sql:ro
      - ./scripts/mssql-init.sh:/init/mssql-init.sh:ro
    # 先在后台启动 sqlservr,再起 init 脚本;wait 保持容器前台
    command: /bin/bash -c "/init/mssql-init.sh & /opt/mssql/bin/sqlservr"
    restart: unless-stopped
    networks:
      - dbadmin-dev-net

volumes:
  dameng-data:
  gbase-data:
  mssql-data:

networks:
  dbadmin-dev-net:
    driver: bridge
```

- [ ] **Step 2: 先不启动(init 脚本尚未创建,下一个任务创建后再启)**

只做文件修改,不验证运行。

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/docker-compose.dev.yml
git commit -m "chore(docker): add mssql dev service for MCM testing"
```

---

## T13:mssql 初始化 SQL + 假数据

**Files:**
- Create: `dbadmin-web/init-sql/mssql-init.sql`
- Create: `dbadmin-web/scripts/mssql-init.sh`

- [ ] **Step 1: 初始化 SQL(建库 + 建表 + 假数据)**

Create `dbadmin-web/init-sql/mssql-init.sql`:

```sql
-- 幂等:若库已存在则跳过 DDL
IF DB_ID('MONITOR_CENTER_MAIN') IS NULL
BEGIN
  CREATE DATABASE MONITOR_CENTER_MAIN;
END;
GO

USE MONITOR_CENTER_MAIN;
GO

-- 导出目标表 HPHG
IF OBJECT_ID('dbo.ZCB_TableInfo_HPHG') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo_HPHG](
    [id] BIGINT IDENTITY(1,1) NOT NULL,
    [Server] NVARCHAR(200) NULL,
    [DbName] NVARCHAR(100) NULL,
    [TableName] NVARCHAR(100) NULL,
    [TableDesc] NVARCHAR(100) NULL,
    [ColName] NVARCHAR(100) NULL,
    [ColDesc] NVARCHAR(200) NULL,
    [DataSize] NUMERIC(18, 2) NULL,
    [RowNum] NUMERIC(18, 0) NULL,
    [ColType] NVARCHAR(100) NULL,
    [ColTypeDesc] NVARCHAR(100) NULL,
    [ColLength] NUMERIC(18, 0) NULL,
    [ColScale] NUMERIC(18, 0) NULL,
    CONSTRAINT PK_ZCB_TableInfo_HPHG PRIMARY KEY CLUSTERED ([id] ASC)
  );
END;
GO

-- 导出目标表 HGZS
IF OBJECT_ID('dbo.ZCB_TableInfo_HGZS') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo_HGZS](
    [id] BIGINT IDENTITY(1,1) NOT NULL,
    [Server] NVARCHAR(200) NULL,
    [DbName] NVARCHAR(100) NULL,
    [TableName] NVARCHAR(100) NULL,
    [TableDesc] NVARCHAR(100) NULL,
    [ColName] NVARCHAR(100) NULL,
    [ColDesc] NVARCHAR(200) NULL,
    [DataSize] NUMERIC(18, 2) NULL,
    [RowNum] NUMERIC(18, 0) NULL,
    [ColType] NVARCHAR(100) NULL,
    [ColTypeDesc] NVARCHAR(100) NULL,
    [ColLength] NUMERIC(18, 0) NULL,
    [ColScale] NUMERIC(18, 0) NULL,
    CONSTRAINT PK_ZCB_TableInfo_HGZS PRIMARY KEY CLUSTERED ([id] ASC)
  );
END;
GO

-- 报表一依赖:ZCB_System_Database_Relation / ZCB_System_Database_Table_Relation / ZCB_TableInfo / ZCB_GUIDE_ITEM
IF OBJECT_ID('dbo.ZCB_System_Database_Relation') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_System_Database_Relation](
    FeatureCode NVARCHAR(50),
    SystemName NVARCHAR(200),
    DatabaseName NVARCHAR(100)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_System_Database_Table_Relation') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_System_Database_Table_Relation](
    FeatureCode NVARCHAR(50),
    SystemName NVARCHAR(200),
    DatabaseName NVARCHAR(100),
    TableName NVARCHAR(200)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_TableInfo') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo](
    DbName NVARCHAR(100),
    TableName NVARCHAR(200),
    TableDesc NVARCHAR(500),
    ColName NVARCHAR(200),
    ColDesc NVARCHAR(500),
    DataSize NUMERIC(18,2),
    RowNum NUMERIC(18,0)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_GUIDE_ITEM') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_GUIDE_ITEM](
    CODE NVARCHAR(50),
    SUBSYSNAME NVARCHAR(200),
    DEPART NVARCHAR(200),
    IS_SHOW NVARCHAR(2)
  );
END;
GO

-- 正面清单
IF OBJECT_ID('dbo.ZCB_ZsDataPositiveList') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_ZsDataPositiveList](
    SystemId NVARCHAR(50), Manager NVARCHAR(200), [System] NVARCHAR(200),
    Id NVARCHAR(50), TableName NVARCHAR(200), TableDesc NVARCHAR(500),
    Scope NVARCHAR(100), DistributeMode NVARCHAR(100), [Rule] NVARCHAR(500),
    Rule_Add NVARCHAR(500), TableType NVARCHAR(50),
    LocalServer NVARCHAR(200), LocalDbname NVARCHAR(100), LocalTableName NVARCHAR(200),
    Remark NVARCHAR(500)
  );
END;
GO

-- 非正面清单
IF OBJECT_ID('dbo.ZCB_APPLY_HISTORY_NEW') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_APPLY_HISTORY_NEW](
    FileNumber NVARCHAR(200), [FileName] NVARCHAR(500),
    LocalServer NVARCHAR(200), LocalDbname NVARCHAR(100), LocalTableName NVARCHAR(200),
    [系统名称] NVARCHAR(200), [系统中间库英文表名] NVARCHAR(200),
    [系统中间库中文表名] NVARCHAR(500), [备注] NVARCHAR(500),
    ZMQD_ID NVARCHAR(50)
  );
END;
GO

-- 假数据(幂等:用 NOT EXISTS 判断)
IF NOT EXISTS (SELECT 1 FROM ZCB_GUIDE_ITEM WHERE CODE='R101')
BEGIN
  INSERT INTO ZCB_GUIDE_ITEM VALUES
    ('R101','二级分类A','业务一处','1'),
    ('R102','二级分类B','业务二处','1'),
    ('R201','其它','业务三处','0');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_System_Database_Relation WHERE FeatureCode='R101')
BEGIN
  INSERT INTO ZCB_System_Database_Relation VALUES
    ('R101','报关系统','BG_DB'),
    ('R101','报关系统','BG_DB2'),
    ('R102','查验系统','CY_DB');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_System_Database_Table_Relation WHERE FeatureCode='R102')
BEGIN
  INSERT INTO ZCB_System_Database_Table_Relation VALUES
    ('R102','查验系统','CY_DB','T_CY_ITEM');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_TableInfo WHERE DbName='BG_DB' AND TableName='T_DECL')
BEGIN
  INSERT INTO ZCB_TableInfo VALUES
    ('BG_DB','T_DECL','报关单','decl_id','报关单号', 102400, 10000),
    ('BG_DB','T_DECL','报关单','decl_time','申报时间', 102400, 10000),
    ('BG_DB2','T_ITEM','商品项','item_name','商品名称', 51200, 5000),
    ('CY_DB','T_CY_ITEM','查验项','cy_id','查验ID', 10240, 800);
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_ZsDataPositiveList WHERE TableName='T_APPROVED')
BEGIN
  INSERT INTO ZCB_ZsDataPositiveList VALUES
    ('S01','张三','报关系统','1','T_APPROVED','已批准清单','全量','下发','规则A','附加A','TABLE','10.6.2.100','BG_DB','LOCAL_APPROVED','备注'),
    ('S01','张三','查验系统','2','T_CY','查验清单','增量','下发','规则B','附加B','TABLE','10.6.2.101','CY_DB','LOCAL_CY','');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_APPLY_HISTORY_NEW WHERE FileNumber='WH-001')
BEGIN
  INSERT INTO ZCB_APPLY_HISTORY_NEW VALUES
    ('WH-001','非清单申请1.pdf','10.6.2.200','DATA_DB','T_NEW_A','进口系统','T_NEW_A','新增表A','测试', NULL),
    ('WH-002','非清单申请2.pdf','10.6.2.200','RH2K','T_OLD_B','旧系统','T_OLD_B','旧系统表B','', NULL);
END;
GO

PRINT 'MONITOR_CENTER_MAIN init done';
GO
```

- [ ] **Step 2: 初始化脚本**

Create `dbadmin-web/scripts/mssql-init.sh`:

```bash
#!/bin/bash
# 等 sqlservr 起来,跑 init SQL
set -e

SA_PWD="${MSSQL_SA_PASSWORD:-Pass@word1}"
SQLCMD=/opt/mssql-tools18/bin/sqlcmd
if [ ! -x "$SQLCMD" ]; then SQLCMD=/opt/mssql-tools/bin/sqlcmd; fi

echo "[init] waiting for SQL Server to be ready..."
for i in $(seq 1 60); do
  "$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -l 3 -Q "SELECT 1" > /dev/null 2>&1 && break
  sleep 2
done

"$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -Q "SELECT 1" > /dev/null 2>&1 || {
  echo "[init] SQL Server not reachable, abort init"; exit 0;
}

echo "[init] running mssql-init.sql"
"$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -i /init/mssql-init.sql || {
  echo "[init] init failed"; exit 0;
}
echo "[init] done"
```

```bash
chmod +x dbadmin-web/scripts/mssql-init.sh
```

- [ ] **Step 3: 启动 mssql 容器并验证**

```bash
cd dbadmin-web
docker compose -f docker-compose.dev.yml up -d mssql
sleep 40
docker logs dbadmin-mssql 2>&1 | tail -20
docker exec dbadmin-mssql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'Pass@word1' -C \
  -Q "USE MONITOR_CENTER_MAIN; SELECT COUNT(*) FROM ZCB_TableInfo;"
```

Expected: 最后一条 SQL 输出 `4`(插入了 4 行假数据)。若 `sqlcmd` 找不到,用容器内 `/opt/mssql-tools/bin/sqlcmd`。

- [ ] **Step 4: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/init-sql/mssql-init.sql dbadmin-web/scripts/mssql-init.sh
git commit -m "feat(docker): init MCM schema and fixtures for dev mssql"
```

---

## T14:字段映射函数(TDD)

**Files:**
- Create: `dbadmin-web/server/src/services/__tests__/asset-mapping.test.ts`
- Create: `dbadmin-web/server/src/services/asset-mapping.ts`

- [ ] **Step 1: 先写失败测试**

Create `dbadmin-web/server/src/services/__tests__/asset-mapping.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { toAssetRows, buildColTypeDesc } from '../asset-mapping.js';
import type { MetadataTableRow, MetadataColumnRow } from '../../types/index.js';

describe('buildColTypeDesc', () => {
  it('拼 data_type(max_length) 当有长度', () => {
    expect(buildColTypeDesc({ dataType: 'nvarchar', maxLength: 200 } as MetadataColumnRow))
      .toBe('nvarchar(200)');
  });
  it('拼 data_type(precision,scale) 当是 numeric/decimal 且有 precision', () => {
    expect(buildColTypeDesc({ dataType: 'numeric', numericPrecision: 18, numericScale: 2 } as MetadataColumnRow))
      .toBe('numeric(18,2)');
  });
  it('退化为 data_type 当无长度/精度', () => {
    expect(buildColTypeDesc({ dataType: 'int' } as MetadataColumnRow))
      .toBe('int');
  });
});

describe('toAssetRows', () => {
  it('把一个 table + 3 列扁平化成 3 行,表级字段重复', () => {
    const t: MetadataTableRow = {
      id: 1, connectionId: 1, sourceServer: '10.0.0.1', sourceDatabase: 'BG_DB',
      tableName: 'T_DECL', tableDesc: '报关单', rowCount: 100, dataSizeKb: 5000,
      syncTime: '2026-04-17T00:00:00Z',
    };
    const cols: MetadataColumnRow[] = [
      { id: 1, tableId: 1, columnOrder: 1, columnName: 'id', dataType: 'bigint',
        isNullable: false, isPrimaryKey: true },
      { id: 2, tableId: 1, columnOrder: 2, columnName: 'name', columnDesc: '名称',
        dataType: 'nvarchar', maxLength: 200, isNullable: true, isPrimaryKey: false },
      { id: 3, tableId: 1, columnOrder: 3, columnName: 'amt', dataType: 'numeric',
        numericPrecision: 18, numericScale: 2, isNullable: true, isPrimaryKey: false },
    ];
    const rows = toAssetRows(t, cols);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      Server: '10.0.0.1', DbName: 'BG_DB', TableName: 'T_DECL', TableDesc: '报关单',
      ColName: 'id', ColType: 'bigint', ColTypeDesc: 'bigint',
      DataSize: 5000, RowNum: 100,
    });
    expect(rows[1].ColTypeDesc).toBe('nvarchar(200)');
    expect(rows[2].ColTypeDesc).toBe('numeric(18,2)');
  });

  it('空列数组返回空数组', () => {
    const t = { connectionId: 1, sourceServer: 'x', sourceDatabase: 'y',
      tableName: 'z', syncTime: '' } as MetadataTableRow;
    expect(toAssetRows(t, [])).toEqual([]);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

```bash
cd dbadmin-web/server && npm test
```

Expected: FAIL,因为 `asset-mapping.ts` 还没建。

- [ ] **Step 3: 实现最小代码**

Create `dbadmin-web/server/src/services/asset-mapping.ts`:

```typescript
import type { MetadataTableRow, MetadataColumnRow, AssetRow } from '../types/index.js';

export function buildColTypeDesc(c: MetadataColumnRow): string {
  const dt = (c.dataType || '').toLowerCase();
  const isNumeric = dt === 'numeric' || dt === 'decimal';
  if (isNumeric && c.numericPrecision != null) {
    const scale = c.numericScale ?? 0;
    return `${c.dataType}(${c.numericPrecision},${scale})`;
  }
  if (c.maxLength != null && c.maxLength > 0) {
    return `${c.dataType}(${c.maxLength})`;
  }
  return c.dataType;
}

function truncate(s: string | undefined | null, n: number): string | null {
  if (s == null) return null;
  return s.length > n ? s.slice(0, n) : s;
}

export function toAssetRows(t: MetadataTableRow, cols: MetadataColumnRow[]): AssetRow[] {
  return cols.map(c => ({
    Server: truncate(t.sourceServer, 200) ?? '',
    DbName: truncate(t.sourceDatabase, 100) ?? '',
    TableName: truncate(t.tableName, 100) ?? '',
    TableDesc: truncate(t.tableDesc, 100),
    ColName: truncate(c.columnName, 100) ?? '',
    ColDesc: truncate(c.columnDesc, 200),
    DataSize: t.dataSizeKb ?? null,
    RowNum: t.rowCount ?? null,
    ColType: truncate(c.dataType, 100) ?? '',
    ColTypeDesc: truncate(buildColTypeDesc(c), 100) ?? '',
    ColLength: c.maxLength ?? null,
    ColScale: c.numericScale ?? null,
  }));
}
```

- [ ] **Step 4: 跑测试确认通过**

```bash
cd dbadmin-web/server && npm test
```

Expected: 所有测试通过(4 passed)。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/asset-mapping.ts \
        dbadmin-web/server/src/services/__tests__/asset-mapping.test.ts
git commit -m "feat(mcm): add metadata→AssetRow mapping with unit tests"
```

---

## T15:增量 DELETE 范围计算(TDD)

**Files:**
- Create: `dbadmin-web/server/src/services/__tests__/incremental-delete.test.ts`
- Create: `dbadmin-web/server/src/services/incremental-delete.ts`

- [ ] **Step 1: 写测试**

Create `dbadmin-web/server/src/services/__tests__/incremental-delete.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { buildIncrementalDeleteSql } from '../incremental-delete.js';
import type { AssetRow } from '../../types/index.js';

function row(server: string, db: string): AssetRow {
  return {
    Server: server, DbName: db, TableName: 't', TableDesc: null,
    ColName: 'c', ColDesc: null, DataSize: null, RowNum: null,
    ColType: 'int', ColTypeDesc: 'int', ColLength: null, ColScale: null,
  };
}

describe('buildIncrementalDeleteSql', () => {
  it('按 Server+DbName 去重生成 DELETE', () => {
    const rows = [
      row('10.0.0.1', 'BG_DB'),
      row('10.0.0.1', 'BG_DB'),
      row('10.0.0.2', 'CY_DB'),
    ];
    const { sql, params } = buildIncrementalDeleteSql('HPHG', rows);
    expect(sql).toContain('DELETE FROM [dbo].[ZCB_TableInfo_HPHG]');
    expect(sql).toContain('WHERE');
    // 两个 OR 组
    expect((sql.match(/\([Server]/g) || []).length).toBe(0); // 不是这种模式
    expect(sql.split('OR').length - 1).toBe(1); // 两组=1 个 OR
    expect(params).toEqual(['10.0.0.1', 'BG_DB', '10.0.0.2', 'CY_DB']);
  });

  it('空 rows 返回 null', () => {
    expect(buildIncrementalDeleteSql('HGZS', [])).toBeNull();
  });

  it('目标表名注入:targetTable HGZS', () => {
    const { sql } = buildIncrementalDeleteSql('HGZS', [row('a', 'b')])!;
    expect(sql).toContain('ZCB_TableInfo_HGZS');
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

```bash
cd dbadmin-web/server && npm test
```

Expected: FAIL。

- [ ] **Step 3: 实现**

Create `dbadmin-web/server/src/services/incremental-delete.ts`:

```typescript
import type { AssetRow, AssetExportTargetTable } from '../types/index.js';

/**
 * 给定即将写入的 AssetRow 列表,生成"按本次涉及 Server+DbName 清理"的 SQL。
 * 返回 { sql, params };空输入返 null。
 */
export function buildIncrementalDeleteSql(
  targetTable: AssetExportTargetTable,
  rows: AssetRow[]
): { sql: string; params: string[] } | null {
  if (!rows.length) return null;
  const pairs = new Set<string>();
  const keyed: { server: string; db: string }[] = [];
  for (const r of rows) {
    const key = `${r.Server}||${r.DbName}`;
    if (!pairs.has(key)) {
      pairs.add(key);
      keyed.push({ server: r.Server, db: r.DbName });
    }
  }
  const table = targetTable === 'HPHG' ? 'ZCB_TableInfo_HPHG' : 'ZCB_TableInfo_HGZS';
  const clauses = keyed.map(() => `([Server] = ? AND [DbName] = ?)`);
  const params: string[] = [];
  for (const k of keyed) { params.push(k.server, k.db); }
  const sql = `DELETE FROM [dbo].[${table}] WHERE ${clauses.join(' OR ')}`;
  return { sql, params };
}
```

- [ ] **Step 4: 跑测试**

```bash
cd dbadmin-web/server && npm test
```

Expected: 所有测试通过。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/incremental-delete.ts \
        dbadmin-web/server/src/services/__tests__/incremental-delete.test.ts
git commit -m "feat(mcm): add incremental-delete SQL builder with unit tests"
```

---

## T16:monitor-center.service 资产导出主流程

**Files:**
- Create: `dbadmin-web/server/src/services/monitor-center.service.ts`
- Modify: `dbadmin-web/server/src/services/task.manager.ts`

- [ ] **Step 1: 新建服务**

Create `dbadmin-web/server/src/services/monitor-center.service.ts`:

```typescript
/**
 * MONITOR CENTER:资产表导出 + 报表生成
 */
import { getMcmPool } from '../db/mcm.js';
import mssql from 'mssql';
import { readByConnections } from './metadata-warehouse.service.js';
import { getSystemDatabases } from './system.service.js';
import { toAssetRows } from './asset-mapping.js';
import { buildIncrementalDeleteSql } from './incremental-delete.js';
import type {
  AssetExportRequest, AssetExportTargetTable, AssetRow,
} from '../types/index.js';

const BATCH_SIZE = 1000;

export interface AssetExportProgressUpdater {
  setTotal(rows: number): void;
  advance(rows: number): void;
  setError(msg: string): void;
}

export async function runAssetExport(
  req: AssetExportRequest,
  progress: AssetExportProgressUpdater
): Promise<{ inserted: number }> {
  // 1. 通过 systems 收集 connectionIds
  const connIdSet = new Set<number>();
  for (const sid of req.systemIds) {
    const dbs = getSystemDatabases(sid);
    for (const d of dbs) if (d.id != null) connIdSet.add(d.id);
  }
  const connectionIds = [...connIdSet];

  // 2. 读本地仓库
  const dataset = readByConnections(connectionIds);

  // 3. 扁平化成 AssetRow
  const allRows: AssetRow[] = [];
  for (const { table, columns } of dataset) {
    allRows.push(...toAssetRows(table, columns));
  }

  progress.setTotal(allRows.length);

  if (allRows.length === 0) {
    return { inserted: 0 };
  }

  const table = req.targetTable === 'HPHG' ? 'ZCB_TableInfo_HPHG' : 'ZCB_TableInfo_HGZS';
  const pool = await getMcmPool();
  const transaction = new mssql.Transaction(pool);
  await transaction.begin();
  try {
    const reqX = new mssql.Request(transaction);

    // 4. 清理
    if (req.mode === 'truncate') {
      await reqX.query(`TRUNCATE TABLE [dbo].[${table}]`);
    } else {
      const del = buildIncrementalDeleteSql(req.targetTable, allRows);
      if (del) {
        const r = new mssql.Request(transaction);
        del.params.forEach((p, i) => r.input(`p${i}`, mssql.NVarChar, p));
        const sqlText = del.sql.replace(/\?/g, (_, ..._rest) => {
          // mssql 不支持 ? 占位符,转成命名参数
          return ''; // 占位
        });
        // 直接用命名参数重写 SQL
        const named = rewriteQMarks(del.sql, del.params.length);
        await r.query(named);
      }
    }

    // 5. 分批插入(bulk)
    const tvp = buildBulkTable(table, allRows);
    const bulkReq = new mssql.Request(transaction);
    await bulkReq.bulk(tvp);
    progress.advance(allRows.length);

    await transaction.commit();
    return { inserted: allRows.length };
  } catch (e: any) {
    try { await transaction.rollback(); } catch { /* ignore */ }
    progress.setError(e.message || String(e));
    throw e;
  }
}

function rewriteQMarks(sql: string, n: number): string {
  let i = 0;
  return sql.replace(/\?/g, () => `@p${i++}`) + (n ? '' : '');
}

function buildBulkTable(tableName: string, rows: AssetRow[]): mssql.Table {
  const t = new mssql.Table(tableName);
  t.create = false;
  t.columns.add('Server', mssql.NVarChar(200), { nullable: true });
  t.columns.add('DbName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('TableName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('TableDesc', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColDesc', mssql.NVarChar(200), { nullable: true });
  t.columns.add('DataSize', mssql.Numeric(18, 2), { nullable: true });
  t.columns.add('RowNum', mssql.Numeric(18, 0), { nullable: true });
  t.columns.add('ColType', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColTypeDesc', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColLength', mssql.Numeric(18, 0), { nullable: true });
  t.columns.add('ColScale', mssql.Numeric(18, 0), { nullable: true });
  for (const r of rows) {
    t.rows.add(
      r.Server, r.DbName, r.TableName, r.TableDesc,
      r.ColName, r.ColDesc, r.DataSize, r.RowNum,
      r.ColType, r.ColTypeDesc, r.ColLength, r.ColScale
    );
  }
  return t;
}
```

**注意**:步骤 1 代码里的 `rewriteQMarks` + `reqX` 那段因 `?` → `@p0` 参数绑定稍绕。**下面步骤 2 精简实现**,保持逻辑清晰。

- [ ] **Step 2: 简化增量 DELETE 的参数绑定(替换上面 runAssetExport 里的 else 分支)**

将上面 `runAssetExport` 里 `else { ... }` 分支替换为:

```typescript
    } else {
      const del = buildIncrementalDeleteSql(req.targetTable, allRows);
      if (del) {
        const r = new mssql.Request(transaction);
        let idx = 0;
        const namedSql = del.sql.replace(/\?/g, () => {
          const n = `p${idx}`;
          r.input(n, mssql.NVarChar, del.params[idx]);
          idx++;
          return `@${n}`;
        });
        await r.query(namedSql);
      }
    }
```

并删除辅助函数 `rewriteQMarks`。

- [ ] **Step 3: 在 task.manager 里加资产导出任务**

在 `task.manager.ts` 末尾追加:

```typescript
import { runAssetExport } from './monitor-center.service.js';
import type { AssetExportRequest } from '../types/index.js';

export function createAssetExportTask(req: AssetExportRequest): number {
  const db = getDatabase();
  // connectionIds 先不解析,存 systemIds 的 JSON
  const stmt = db.prepare(`
    INSERT INTO export_history (
      export_type, connection_ids, system_id, status, progress, total_tables, created_at
    ) VALUES ('asset_to_db', ?, NULL, 'pending', 0, 0, datetime('now', 'localtime'))
  `);
  const taskId = stmt.run(JSON.stringify({ systemIds: req.systemIds,
    targetTable: req.targetTable, mode: req.mode })).lastInsertRowid as number;

  void runAssetExportInBackground(taskId, req);
  return taskId;
}

async function runAssetExportInBackground(taskId: number, req: AssetExportRequest) {
  const db = getDatabase();
  const setStatus = (s: string) =>
    db.prepare(`UPDATE export_history SET status = ? WHERE id = ?`).run(s, taskId);
  setStatus('running');
  let totalRows = 0;
  let doneRows = 0;
  const progress = {
    setTotal(n: number) {
      totalRows = n;
      db.prepare(`UPDATE export_history SET total_tables = ? WHERE id = ?`).run(n, taskId);
    },
    advance(n: number) {
      doneRows += n;
      const pct = totalRows > 0 ? Math.floor((doneRows / totalRows) * 100) : 100;
      db.prepare(`UPDATE export_history SET progress = ? WHERE id = ?`).run(pct, taskId);
    },
    setError(msg: string) {
      db.prepare(`UPDATE export_history SET error_message = ? WHERE id = ?`).run(msg, taskId);
    },
  };
  try {
    const { inserted } = await runAssetExport(req, progress);
    db.prepare(`
      UPDATE export_history SET status = 'completed', progress = 100,
        file_name = ?
      WHERE id = ?
    `).run(`asset-${inserted}-rows-to-${req.targetTable}`, taskId);
  } catch (e: any) {
    db.prepare(`UPDATE export_history SET status = 'failed', error_message = ? WHERE id = ?`)
      .run(e.message, taskId);
  }
}
```

- [ ] **Step 4: 编译**

```bash
cd dbadmin-web/server && npm run build && npm test
```

Expected: build 成功,所有单测仍然通过(T14/T15 的测试)。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/monitor-center.service.ts \
        dbadmin-web/server/src/services/task.manager.ts
git commit -m "feat(mcm): add asset export service with bulk insert & incremental delete"
```

---

## T17:/api/monitor-center/assets/export 路由

**Files:**
- Create: `dbadmin-web/server/src/routes/monitor-center.ts`
- Modify: `dbadmin-web/server/src/app.ts`

- [ ] **Step 1: 创建路由**

Create `dbadmin-web/server/src/routes/monitor-center.ts`:

```typescript
import { Router } from 'express';
import { createAssetExportTask } from '../services/task.manager.js';
import { getDatabase } from '../db/sqlite.js';
import type { AssetExportRequest } from '../types/index.js';

const router = Router();

router.post('/assets/export', async (req, res, next) => {
  try {
    const body = req.body as AssetExportRequest;
    if (!Array.isArray(body.systemIds) || body.systemIds.length === 0) {
      return res.status(400).json({ error: 'systemIds 不能为空' });
    }
    if (body.targetTable !== 'HPHG' && body.targetTable !== 'HGZS') {
      return res.status(400).json({ error: 'targetTable 必须是 HPHG 或 HGZS' });
    }
    if (body.mode !== 'incremental' && body.mode !== 'truncate') {
      return res.status(400).json({ error: 'mode 必须是 incremental 或 truncate' });
    }
    const taskId = createAssetExportTask(body);
    res.json({ taskId });
  } catch (e) { next(e); }
});

router.get('/assets/export/:taskId', async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.taskId, 10);
    const db = getDatabase();
    const row = db.prepare(
      `SELECT * FROM export_history WHERE id = ? AND export_type = 'asset_to_db'`
    ).get(taskId) as any;
    if (!row) return res.status(404).json({ error: '任务不存在' });
    res.json({
      taskId: row.id,
      status: row.status,
      progress: row.progress ?? 0,
      totalRows: row.total_tables ?? 0,
      errorMessage: row.error_message || null,
      fileName: row.file_name || null,
      createdAt: row.created_at,
    });
  } catch (e) { next(e); }
});

export default router;
```

- [ ] **Step 2: 在 app.ts 注册**

修改 `dbadmin-web/server/src/app.ts`:

```typescript
import monitorCenterRoutes from './routes/monitor-center.js';
// ...
app.use('/api/monitor-center', monitorCenterRoutes);
```

放在 `app.use('/api/import', importRoutes);` 那一行之后。

- [ ] **Step 3: 编译 + 启动 + curl 验证**

```bash
cd dbadmin-web/server && npm run build && npm run dev &
sleep 3
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")

# 参数校验
curl -s -X POST http://localhost:3001/api/monitor-center/assets/export \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"systemIds":[],"targetTable":"HPHG","mode":"truncate"}'
# Expected: {"error":"systemIds 不能为空"}

# 正常提交(systemIds=99999 不存在,任务会完成并 inserted=0)
curl -s -X POST http://localhost:3001/api/monitor-center/assets/export \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"systemIds":[99999],"targetTable":"HPHG","mode":"incremental"}'
# Expected: {"taskId":<number>}
```

Expected: MCM 已配置(T10 已加 env + T12/T13 已启动 mssql),任务能跑到 completed,inserted=0。

停服务:`kill %1`。

- [ ] **Step 4: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/routes/monitor-center.ts dbadmin-web/server/src/app.ts
git commit -m "feat(api): add monitor-center asset export routes"
```

---

## T18:前端 AssetExport 页面

**Files:**
- Modify: `dbadmin-web/app/src/services/api.ts`
- Create: `dbadmin-web/app/src/pages/MonitorCenter/AssetExport.tsx`

- [ ] **Step 1: api.ts 加相关调用**

在 `api.ts` 追加:

```typescript
export interface AssetExportRequest {
  systemIds: number[];
  targetTable: 'HPHG' | 'HGZS';
  mode: 'incremental' | 'truncate';
}

export async function startAssetExport(req: AssetExportRequest): Promise<{ taskId: number }> {
  const { data } = await api.post('/monitor-center/assets/export', req);
  return data;
}

export async function getAssetExportStatus(taskId: number) {
  const { data } = await api.get(`/monitor-center/assets/export/${taskId}`);
  return data as {
    taskId: number; status: string; progress: number;
    totalRows: number; errorMessage: string | null;
    fileName: string | null; createdAt: string;
  };
}

export async function getAllSystems(): Promise<{ id: number; code: string; name: string }[]> {
  const { data } = await api.get('/systems');
  // 兼容分页或直接数组
  return Array.isArray(data) ? data : (data.items ?? []);
}
```

- [ ] **Step 2: 新建页面**

```bash
mkdir -p dbadmin-web/app/src/pages/MonitorCenter
```

Create `dbadmin-web/app/src/pages/MonitorCenter/AssetExport.tsx`:

```tsx
import { useEffect, useState } from 'react';
import {
  Card, Form, Select, Radio, Button, Progress, message, Space, Alert,
} from 'antd';
import {
  getAllSystems, startAssetExport, getAssetExportStatus,
} from '@/services/api';

interface SystemOption { id: number; code: string; name: string; }

export default function AssetExport() {
  const [systems, setSystems] = useState<SystemOption[]>([]);
  const [selectedSystems, setSelectedSystems] = useState<number[]>([]);
  const [targetTable, setTargetTable] = useState<'HPHG' | 'HGZS'>('HPHG');
  const [mode, setMode] = useState<'incremental' | 'truncate'>('incremental');
  const [running, setRunning] = useState(false);
  const [taskId, setTaskId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [totalRows, setTotalRows] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { getAllSystems().then(setSystems); }, []);

  useEffect(() => {
    if (!taskId) return;
    const t = setInterval(async () => {
      const s = await getAssetExportStatus(taskId);
      setProgress(s.progress);
      setStatus(s.status);
      setTotalRows(s.totalRows);
      setErr(s.errorMessage);
      if (s.status === 'completed' || s.status === 'failed') {
        clearInterval(t);
        setRunning(false);
        message[s.status === 'completed' ? 'success' : 'error'](`导出${s.status}`);
      }
    }, 1500);
    return () => clearInterval(t);
  }, [taskId]);

  const onSubmit = async () => {
    if (!selectedSystems.length) { message.warning('请选择至少一个业务系统'); return; }
    setRunning(true);
    setErr(null);
    setProgress(0);
    setStatus('pending');
    const { taskId } = await startAssetExport({
      systemIds: selectedSystems, targetTable, mode,
    });
    setTaskId(taskId);
  };

  return (
    <Card title="资产表导出至数据库(MONITOR_CENTER_MAIN)">
      <Alert type="info" showIcon style={{ marginBottom: 16 }}
        message="从本地元数据仓库读取所选业务系统关联的连接的表/字段,写入 MCM 的目标表。需先在『元数据』页扫描。" />
      <Form layout="vertical">
        <Form.Item label="业务系统(多选)" required>
          <Select mode="multiple" value={selectedSystems} onChange={setSelectedSystems}
            placeholder="选择要导出的业务系统"
            options={systems.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
          />
        </Form.Item>
        <Form.Item label="目标表">
          <Radio.Group value={targetTable} onChange={e => setTargetTable(e.target.value)}>
            <Radio value="HPHG">ZCB_TableInfo_HPHG(关级)</Radio>
            <Radio value="HGZS">ZCB_TableInfo_HGZS(署级)</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item label="模式">
          <Radio.Group value={mode} onChange={e => setMode(e.target.value)}>
            <Radio value="incremental">增量(本次涉及 Server+DbName 先 DELETE 再 INSERT)</Radio>
            <Radio value="truncate">清空重插(TRUNCATE + INSERT 整表)</Radio>
          </Radio.Group>
        </Form.Item>
        <Space>
          <Button type="primary" loading={running} onClick={onSubmit}>导出</Button>
        </Space>
      </Form>

      {taskId && (
        <div style={{ marginTop: 24 }}>
          <Progress percent={progress} />
          <div>状态:{status};目标行数:{totalRows}</div>
          {err && <Alert type="error" message={err} style={{ marginTop: 8 }} />}
        </div>
      )}
    </Card>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/app/src/services/api.ts dbadmin-web/app/src/pages/MonitorCenter/AssetExport.tsx
git commit -m "feat(app/mcm): add asset export page"
```

---

## T19:三段报表 SQL 文件

**Files:**
- Create: `dbadmin-web/server/src/db/mcm/reports/tjc.sql`
- Create: `dbadmin-web/server/src/db/mcm/reports/positive.sql`
- Create: `dbadmin-web/server/src/db/mcm/reports/non_positive.sql`

- [ ] **Step 1: 创建目录**

```bash
mkdir -p dbadmin-web/server/src/db/mcm/reports
```

- [ ] **Step 2: 统计处报表**

Create `dbadmin-web/server/src/db/mcm/reports/tjc.sql`:

```sql
SET NOCOUNT ON;

IF OBJECT_ID('tempdb..#ALL_COLUMN_TJC') IS NOT NULL DROP TABLE #ALL_COLUMN_TJC;

CREATE TABLE #ALL_COLUMN_TJC  (
  FeatureCode VARCHAR(2555),
  SystemName VARCHAR(2555),
  DatabaseName VARCHAR(2555),
  [TableName] VARCHAR(2555),
  [TableDesc]VARCHAR(2555),
  [ColName]VARCHAR(2555),
  [ColDesc]VARCHAR(2555),
  [DataSize]VARCHAR(2555),
  RowNum VARCHAR(2555)
);

INSERT INTO #ALL_COLUMN_TJC
SELECT R.FeatureCode,R.SystemName,R.DatabaseName,T.[TableName],T.[TableDesc],[ColName],[ColDesc],[DataSize],T.RowNum
FROM [ZCB_System_Database_Relation] R JOIN ZCB_TableInfo T ON R.[DatabaseName]=T.DbName
WHERE R.SystemName NOT IN ('供港蔬菜管理应用','检疫处理管理应用')
  AND T.TableName NOT LIKE '%_YXK'
  AND T.TableName NOT LIKE '%BAK%'
  AND T.TableName NOT LIKE '%_TEMP'
UNION ALL
SELECT R.FeatureCode,R.SystemName,R.DatabaseName,T.[TableName],T.[TableDesc],[ColName],[ColDesc],[DataSize],T.RowNum
FROM [ZCB_System_Database_Table_Relation] R JOIN ZCB_TableInfo T ON R.[DatabaseName]=T.DbName AND R.TableName=T.TableName
WHERE T.TableName NOT LIKE '%_YXK'
  AND T.TableName NOT LIKE '%BAK%'
  AND T.TableName NOT LIKE '%_TEMP';

SELECT I.CODE, I.SUBSYSNAME, TT.SystemName, '二级' AS [Level], I.DEPART,
       '曾涛/13500039895' AS Owner, '' AS Col7,
       CONCAT(TT.SystemName, '数据库') AS DbTitle,
       TT.DatabaseName, TT.TableDesc, TT.TableName, '' AS C1, '' AS C2, '' AS C3,
       TT.ColDesc, TT.ColName,
       CONVERT(decimal(15,2), TT.DataSize)/1024/1024 AS DataSizeMB,
       CONVERT(decimal(15,2), TT.RowNum)/10000 AS RowNumWan,
       '全关区' AS Scope
FROM [dbo].[ZCB_GUIDE_ITEM] I
JOIN (
  SELECT FeatureCode, SystemName, DatabaseName, TableName, TableDesc,
         STUFF(( SELECT ',' + ColName FROM #ALL_COLUMN_TJC t2
                 WHERE t1.FeatureCode = t2.FeatureCode AND t1.SystemName = t2.SystemName
                   AND t1.DatabaseName = t2.DatabaseName AND t1.TableName = t2.TableName
                   AND t1.TableDesc = t2.TableDesc
                 FOR XML PATH('') ), 1, 1, '') AS ColName,
         REPLACE(REPLACE(STUFF(( SELECT ',' + ColDesc FROM #ALL_COLUMN_TJC t2
                                 WHERE t1.FeatureCode = t2.FeatureCode AND t1.SystemName = t2.SystemName
                                   AND t1.DatabaseName = t2.DatabaseName AND t1.TableName = t2.TableName
                                   AND t1.TableDesc = t2.TableDesc
                                 FOR XML PATH('') ), 1, 1, ''), CHAR(10), ''), CHAR(13), '') AS ColDesc,
         MAX(DataSize) AS DataSize, MAX(RowNum) AS RowNum
  FROM #ALL_COLUMN_TJC t1
  WHERE t1.RowNum <> '' AND t1.RowNum <> '0'
  GROUP BY FeatureCode, SystemName, DatabaseName, TableName, TableDesc
) AS TT
  ON I.CODE = TT.FeatureCode AND I.CODE LIKE 'R1%' AND I.IS_SHOW = '1';

IF OBJECT_ID('tempdb..#ALL_COLUMN_TJC') IS NOT NULL DROP TABLE #ALL_COLUMN_TJC;
```

**说明**:需求原文有两处笔误 —— `ANDR.TableName=T.TableName`(缺空格)、UNION ALL 的第二个 SELECT 缺 WHERE 子句的 Server 条件。上面 SQL 已修正语法笔误(`AND R.TableName`),语义保持。

- [ ] **Step 3: 正面清单报表**

Create `dbadmin-web/server/src/db/mcm/reports/positive.sql`:

```sql
SELECT TOP 10000
  REPLACE(REPLACE([SystemId], CHAR(10), ''), CHAR(13), '') AS [SystemId],
  REPLACE(REPLACE([Manager], CHAR(10), ''), CHAR(13), '') AS [Manager],
  REPLACE(REPLACE([System], CHAR(10), ''), CHAR(13), '') AS [System],
  REPLACE(REPLACE([Id], CHAR(10), ''), CHAR(13), '') AS [Id],
  REPLACE(REPLACE([TableName], CHAR(10), ''), CHAR(13), '') AS [TableName],
  REPLACE(REPLACE([TableDesc], CHAR(10), ''), CHAR(13), '') AS [TableDesc],
  REPLACE(REPLACE([Scope], CHAR(10), ''), CHAR(13), '') AS [Scope],
  REPLACE(REPLACE([DistributeMode], CHAR(10), ''), CHAR(13), '') AS [DistributeMode],
  REPLACE(REPLACE([Rule], CHAR(10), ''), CHAR(13), '') AS [Rule],
  REPLACE(REPLACE([Rule_Add], CHAR(10), ''), CHAR(13), '') AS [Rule_Add],
  REPLACE(REPLACE([TableType], CHAR(10), ''), CHAR(13), '') AS [TableType],
  REPLACE(REPLACE([LocalServer], CHAR(10), ''), CHAR(13), '') AS [LocalServer],
  REPLACE(REPLACE([LocalDbname], CHAR(10), ''), CHAR(13), '') AS [LocalDbname],
  REPLACE(REPLACE([LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE([Remark], CHAR(10), ''), CHAR(13), '') AS [Remark]
FROM [dbo].[ZCB_ZsDataPositiveList]
WHERE [System] <> 'H2010通关管理'
ORDER BY CASE LEN([Id])
  WHEN 1 THEN CONCAT('000', [Id])
  WHEN 2 THEN CONCAT('00', [Id])
  WHEN 3 THEN CONCAT('0', [Id])
  ELSE [Id]
END;
```

- [ ] **Step 4: 非正面清单报表**

Create `dbadmin-web/server/src/db/mcm/reports/non_positive.sql`:

```sql
SELECT TOP 1000
  '我关收到的非正面清单数据' AS [数据分类],
  REPLACE(REPLACE(N.[FileNumber], CHAR(10), ''), CHAR(13), '') AS [文号],
  REPLACE(REPLACE(N.[FileName], CHAR(10), ''), CHAR(13), '') AS [文件名称],
  REPLACE(REPLACE(N.[LocalServer], CHAR(10), ''), CHAR(13), '') AS [存储数据库地址],
  REPLACE(REPLACE(N.[LocalDbname], CHAR(10), ''), CHAR(13), '') AS [存储数据库],
  REPLACE(REPLACE(N.[LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE(N.[系统名称], CHAR(10), ''), CHAR(13), '') AS [系统名称],
  REPLACE(REPLACE(N.[系统中间库英文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库英文表名],
  REPLACE(REPLACE(N.[系统中间库中文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库中文表名],
  REPLACE(REPLACE(N.[备注], CHAR(10), ''), CHAR(13), '') AS [备注]
FROM [ZCB_APPLY_HISTORY_NEW] AS N
WHERE (N.ZMQD_ID = '' OR N.ZMQD_ID IS NULL)
  AND N.LocalServer IS NOT NULL AND N.LocalServer <> ''
  AND N.LocalTableName <> '' AND N.LocalTableName IS NOT NULL
  AND N.[系统中间库英文表名] NOT IN (
    SELECT [TableName] FROM [dbo].[ZCB_ZsDataPositiveList]
  )
  AND [LocalDbname] <> 'RH2K'
UNION
SELECT TOP 1000
  '我关收到的非正面清单数据' AS [数据分类],
  REPLACE(REPLACE(N.[FileNumber], CHAR(10), ''), CHAR(13), '') AS [文号],
  REPLACE(REPLACE(N.[FileName], CHAR(10), ''), CHAR(13), '') AS [文件名称],
  REPLACE(REPLACE(N.[LocalServer], CHAR(10), ''), CHAR(13), '') AS [存储数据库地址],
  REPLACE(REPLACE(N.[LocalDbname], CHAR(10), ''), CHAR(13), '') AS [存储数据库],
  REPLACE(REPLACE(N.[LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE(N.[系统名称], CHAR(10), ''), CHAR(13), '') AS [系统名称],
  REPLACE(REPLACE(N.[系统中间库英文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库英文表名],
  REPLACE(REPLACE(N.[系统中间库中文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库中文表名],
  REPLACE(REPLACE(N.[备注], CHAR(10), ''), CHAR(13), '') AS [备注]
FROM [ZCB_APPLY_HISTORY_NEW] AS N
WHERE [LocalDbname] = 'RH2K'
ORDER BY [系统名称], [系统中间库英文表名];
```

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/db/mcm/reports/
git commit -m "feat(mcm): add three report SQL files (tjc / positive / non_positive)"
```

---

## T20:monitor-center.service 报表导出函数

**Files:**
- Modify: `dbadmin-web/server/src/services/monitor-center.service.ts`

- [ ] **Step 1: 在 monitor-center.service.ts 末尾追加报表生成函数**

```typescript
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPORTS_DIR = path.resolve(__dirname, '../db/mcm/reports');

export type ReportKey = 'tjc' | 'positive' | 'non_positive';

const REPORT_FILE_MAP: Record<ReportKey, string> = {
  tjc: 'tjc.sql',
  positive: 'positive.sql',
  non_positive: 'non_positive.sql',
};

const REPORT_NAME_MAP: Record<ReportKey, string> = {
  tjc: '统计处报表',
  positive: '正面清单报表',
  non_positive: '非正面清单报表',
};

export async function generateReportExcel(key: ReportKey): Promise<{
  buffer: Buffer;
  fileName: string;
}> {
  const sqlPath = path.join(REPORTS_DIR, REPORT_FILE_MAP[key]);
  const sqlText = await fs.readFile(sqlPath, 'utf-8');

  const pool = await getMcmPool();
  const request = pool.request();
  // 用 batch() 允许多语句(tjc 含 CREATE/INSERT/SELECT)
  const result = await request.batch(sqlText);

  // 报表 SQL 最后一条 SELECT 的结果在 recordsets 的最后一个元素
  const lastSet = Array.isArray(result.recordsets) && result.recordsets.length > 0
    ? (result.recordsets[result.recordsets.length - 1] as Record<string, unknown>[])
    : [];

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(REPORT_NAME_MAP[key]);

  if (lastSet.length > 0) {
    const headers = Object.keys(lastSet[0]);
    sheet.addRow(headers);
    for (const row of lastSet) {
      sheet.addRow(headers.map(h => {
        const v = row[h];
        return v instanceof Date ? v.toISOString() : v;
      }));
    }
  } else {
    sheet.addRow(['(无数据)']);
  }

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const stamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
  const fileName = `${REPORT_NAME_MAP[key]}_${stamp}.xlsx`;
  return { buffer, fileName };
}
```

- [ ] **Step 2: 编译**

```bash
cd dbadmin-web/server && npm run build
```

Expected: 退出码 0。

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/services/monitor-center.service.ts
git commit -m "feat(mcm): add report Excel generator"
```

---

## T21:/api/monitor-center/reports/* 路由

**Files:**
- Modify: `dbadmin-web/server/src/routes/monitor-center.ts`

- [ ] **Step 1: 追加三个 GET 路由**

在 `monitor-center.ts` 的 `export default router;` 之前追加:

```typescript
import { generateReportExcel, ReportKey } from '../services/monitor-center.service.js';

const REPORT_KEYS: ReportKey[] = ['tjc', 'positive', 'non_positive'];

for (const key of REPORT_KEYS) {
  router.get(`/reports/${key.replace('_', '-')}`, async (_req, res, next) => {
    try {
      const { buffer, fileName } = await generateReportExcel(key);
      res.setHeader('Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition',
        `attachment; filename="${encodeURIComponent(fileName)}"`);
      res.send(buffer);
    } catch (e: any) {
      if (e.code === 'MCM_UNREACHABLE') {
        return res.status(503).json({ code: 'MCM_UNREACHABLE', message: e.message });
      }
      next(e);
    }
  });
}
```

**路由名映射**:
- `tjc` → `/reports/tjc`
- `positive` → `/reports/positive`
- `non_positive` → `/reports/non-positive`(下划线→中划线,前端 URL 友好)

- [ ] **Step 2: 编译 + 启动 + 验证**

```bash
cd dbadmin-web/server && npm run build && npm run dev &
sleep 3
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")

curl -s -o /tmp/tjc.xlsx -w "%{http_code}\n" \
  "http://localhost:3001/api/monitor-center/reports/tjc" \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 + /tmp/tjc.xlsx 是有效 xlsx(file /tmp/tjc.xlsx 应识别为 Office Open XML)

file /tmp/tjc.xlsx
```

Expected: `Microsoft Excel 2007+` 或 `Zip archive`。

同样验证 positive / non-positive。

停服务:`kill %1`。

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/server/src/routes/monitor-center.ts
git commit -m "feat(api): add report download endpoints"
```

---

## T22:前端三张报表页面

**Files:**
- Create: `dbadmin-web/app/src/pages/MonitorCenter/ReportTjc.tsx`
- Create: `dbadmin-web/app/src/pages/MonitorCenter/ReportPositive.tsx`
- Create: `dbadmin-web/app/src/pages/MonitorCenter/ReportNonPositive.tsx`
- Modify: `dbadmin-web/app/src/services/api.ts`

- [ ] **Step 1: api.ts 加下载函数**

```typescript
export async function downloadReport(key: 'tjc' | 'positive' | 'non-positive'): Promise<void> {
  const resp = await api.get(`/monitor-center/reports/${key}`, { responseType: 'blob' });
  const disposition = resp.headers['content-disposition'] || '';
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const filename = m ? decodeURIComponent(m[1]) : `report-${key}.xlsx`;
  const url = URL.createObjectURL(resp.data);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  a.remove(); URL.revokeObjectURL(url);
}
```

- [ ] **Step 2: 通用报表页组件**

Create `dbadmin-web/app/src/pages/MonitorCenter/ReportTjc.tsx`:

```tsx
import { Button, Card, message, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { downloadReport } from '@/services/api';

export default function ReportTjc() {
  const [loading, setLoading] = useState(false);
  const onDownload = async () => {
    setLoading(true);
    try { await downloadReport('tjc'); message.success('下载完成'); }
    catch (e: any) { message.error(`生成失败: ${e?.response?.data?.message || e.message}`); }
    finally { setLoading(false); }
  };
  return (
    <Card title="统计处报表">
      <p>执行 MCM 上的统计处报表 SQL,并生成 Excel 下载。</p>
      <Space>
        <Button type="primary" icon={<DownloadOutlined />} loading={loading} onClick={onDownload}>
          导出 Excel
        </Button>
      </Space>
    </Card>
  );
}
```

Create `dbadmin-web/app/src/pages/MonitorCenter/ReportPositive.tsx`:

```tsx
import { Button, Card, message, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { downloadReport } from '@/services/api';

export default function ReportPositive() {
  const [loading, setLoading] = useState(false);
  const onDownload = async () => {
    setLoading(true);
    try { await downloadReport('positive'); message.success('下载完成'); }
    catch (e: any) { message.error(`生成失败: ${e?.response?.data?.message || e.message}`); }
    finally { setLoading(false); }
  };
  return (
    <Card title="正面清单报表">
      <p>从 ZCB_ZsDataPositiveList 导出正面清单 Excel。</p>
      <Space>
        <Button type="primary" icon={<DownloadOutlined />} loading={loading} onClick={onDownload}>
          导出 Excel
        </Button>
      </Space>
    </Card>
  );
}
```

Create `dbadmin-web/app/src/pages/MonitorCenter/ReportNonPositive.tsx`:

```tsx
import { Button, Card, message, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { downloadReport } from '@/services/api';

export default function ReportNonPositive() {
  const [loading, setLoading] = useState(false);
  const onDownload = async () => {
    setLoading(true);
    try { await downloadReport('non-positive'); message.success('下载完成'); }
    catch (e: any) { message.error(`生成失败: ${e?.response?.data?.message || e.message}`); }
    finally { setLoading(false); }
  };
  return (
    <Card title="非正面清单报表">
      <p>从 ZCB_APPLY_HISTORY_NEW 导出非正面清单 Excel。</p>
      <Space>
        <Button type="primary" icon={<DownloadOutlined />} loading={loading} onClick={onDownload}>
          导出 Excel
        </Button>
      </Space>
    </Card>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/app/src/pages/MonitorCenter/ dbadmin-web/app/src/services/api.ts
git commit -m "feat(app/mcm): add three report pages"
```

---

## T23:MONITOR CENTER 主菜单 + 路由整合

**Files:**
- Modify: `dbadmin-web/app/src/App.tsx`
- Modify: `dbadmin-web/app/src/layouts/*`(定位后编辑)

- [ ] **Step 1: 定位主布局文件**

```bash
ls dbadmin-web/app/src/layouts/
grep -rn "Connections\|Systems\|Export" dbadmin-web/app/src/layouts/ | head -10
```

- [ ] **Step 2: 在 layouts 里加 MONITOR CENTER 菜单项**

找到 antd 的 `Menu items` 数组(通常在主 layout 文件中),在合适位置加:

```tsx
import { DatabaseOutlined, FileExcelOutlined, DashboardOutlined } from '@ant-design/icons';

// 菜单 items 数组中加:
{
  key: 'monitor-center',
  icon: <DashboardOutlined />,
  label: 'MONITOR CENTER',
  children: [
    { key: '/monitor-center/asset-export',   label: '资产表导出至数据库', icon: <DatabaseOutlined /> },
    { key: '/monitor-center/report-tjc',     label: '统计处报表',         icon: <FileExcelOutlined /> },
    { key: '/monitor-center/report-positive',label: '正面清单报表',       icon: <FileExcelOutlined /> },
    { key: '/monitor-center/report-non-positive', label: '非正面清单报表', icon: <FileExcelOutlined /> },
  ],
},
```

菜单点击跳转:按该 layout 已有的 `onClick` / `useNavigate` 模式接入。

- [ ] **Step 3: 在 App.tsx 注册四条子路由**

在 `dbadmin-web/app/src/App.tsx` 的 Routes 里加:

```tsx
import AssetExport from './pages/MonitorCenter/AssetExport';
import ReportTjc from './pages/MonitorCenter/ReportTjc';
import ReportPositive from './pages/MonitorCenter/ReportPositive';
import ReportNonPositive from './pages/MonitorCenter/ReportNonPositive';

// <Routes> 里:
<Route path="/monitor-center/asset-export" element={<AssetExport />} />
<Route path="/monitor-center/report-tjc" element={<ReportTjc />} />
<Route path="/monitor-center/report-positive" element={<ReportPositive />} />
<Route path="/monitor-center/report-non-positive" element={<ReportNonPositive />} />
```

(包裹在现有 ProtectedRoute/Layout 结构里,与其他页面保持一致)

- [ ] **Step 4: 启动前端检查**

```bash
cd dbadmin-web/app && npm run dev
```

打开浏览器,登录,侧栏应看到 MONITOR CENTER 菜单 + 4 个子项,点击跳转正常。Ctrl+C。

- [ ] **Step 5: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/app/src/App.tsx dbadmin-web/app/src/layouts/
git commit -m "feat(app): add MONITOR CENTER menu and routes"
```

---

## T24:docker-compose.yml(生产)加 MCM env

**Files:**
- Modify: `dbadmin-web/docker-compose.yml`

- [ ] **Step 1: 在 server 服务的 environment 追加 MCM 变量**

修改 `dbadmin-web/docker-compose.yml`,在 `server.environment` 列表末尾(在 `TABLE_EXPORT_CONN_STR` 那行之后)追加:

```yaml
      - MCM_HOST=${MCM_HOST:-}
      - MCM_PORT=${MCM_PORT:-1433}
      - MCM_DATABASE=${MCM_DATABASE:-MONITOR_CENTER_MAIN}
      - MCM_USER=${MCM_USER:-}
      - MCM_PASSWORD=${MCM_PASSWORD:-}
      - MCM_ENCRYPT=${MCM_ENCRYPT:-false}
      - MCM_TRUST_SERVER_CERT=${MCM_TRUST_SERVER_CERT:-true}
      - MCM_REQUEST_TIMEOUT_MS=${MCM_REQUEST_TIMEOUT_MS:-60000}
```

- [ ] **Step 2: Commit**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
git add dbadmin-web/docker-compose.yml
git commit -m "chore(docker): pass MCM env vars to production server container"
```

---

## T25:手工 E2E 验收

**Files:**(无)

- [ ] **Step 1: 启动 mssql 测试容器(若未启动)**

```bash
cd dbadmin-web
docker compose -f docker-compose.dev.yml up -d mssql
sleep 40
docker exec dbadmin-mssql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'Pass@word1' -C \
  -Q "USE MONITOR_CENTER_MAIN; SELECT COUNT(*) FROM ZCB_TableInfo;"
# Expected: 4
```

- [ ] **Step 2: 启动后端**

```bash
cd dbadmin-web/server && npm run dev
```

(另开终端)

- [ ] **Step 3: 启动前端**

```bash
cd dbadmin-web/app && npm run dev
```

- [ ] **Step 4: 浏览器登录**

访问 `http://localhost:5173`,用 `admin / admin123` 登录。

- [ ] **Step 5: 连接管理验收(需求一)**

- 新建连接:填写 mssql(主机 127.0.0.1,端口 1433,sa/Pass@word1,库 tempdb),所属类型选"关级应用数据库" → 保存
- 列表应展示该连接且"所属类型"列显示"关级应用数据库"
- 编辑该连接改成"总署下发库" → 保存 → 列表变化

- [ ] **Step 6: 本地元数据扫描验收**

- 去"元数据"页,点"扫描元数据",勾选刚建的 mssql 连接 → 开始扫描
- 进度条到 100%,状态 completed 或 completed_with_errors
- 在数据库里确认:

```bash
sqlite3 dbadmin-web/server/data/dbadmin.db \
  "SELECT COUNT(*) FROM metadata_tables; SELECT COUNT(*) FROM metadata_columns;"
```

Expected:metadata_tables > 0,metadata_columns > 0。

- [ ] **Step 7: 业务系统 + 资产导出验收(需求二)**

- 在"系统管理"新建一个系统 `TEST_SYS`,关联刚才那条 mssql 连接
- 去 MONITOR CENTER > 资产表导出至数据库
- 勾选 `TEST_SYS`,目标表 `HPHG`,模式 `truncate` → 导出
- 等到 status=completed
- 验证 MCM:

```bash
docker exec dbadmin-mssql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'Pass@word1' -C \
  -Q "USE MONITOR_CENTER_MAIN; SELECT COUNT(*) FROM ZCB_TableInfo_HPHG;"
```

Expected: > 0。

- 再次导出(模式 incremental) → 行数不应重复暴涨,应是"先按 Server+DbName 删再插"后的相同数量

- [ ] **Step 8: 三张报表验收(需求三)**

- MONITOR CENTER > 统计处报表 → 下载 → 打开 xlsx,应有至少若干行数据(基于假数据的 R1% + IS_SHOW=1 的记录)
- 正面清单 → 下载 → 至少 1–2 行(假数据)
- 非正面清单 → 下载 → 至少 1–2 行

- [ ] **Step 9: 清理 & 记录**

若任何一步异常,回头修对应任务代码;全部通过再进 T26。

- [ ] **Step 10: Commit E2E 笔记(可选)**

```bash
cd /home/lidesheng/projects/Yxk_Manage/DBAdmin
mkdir -p docs/superpowers/notes
cat > docs/superpowers/notes/2026-04-17-mcm-e2e-log.md << 'EOF'
# MONITOR CENTER E2E Log
- 连接所属类型 CRUD 通过
- 元数据扫描(mssql/tempdb, N tables)通过
- 资产导出 TRUNCATE + INCREMENTAL 模式通过
- 三张报表 Excel 下载通过
EOF
git add docs/superpowers/notes/2026-04-17-mcm-e2e-log.md
git commit -m "docs: add MCM E2E verification log"
```

---

## T26:运行 scripts/build.sh 打包

**Files:**(无代码变更)

- [ ] **Step 1: 确认 docker 可用**

```bash
docker version
```

- [ ] **Step 2: 执行 build 脚本**

```bash
cd dbadmin-web
VERSION=1.1.0 ./scripts/build.sh
```

Expected: 最后输出 "构建完成!" + 打印 tar.gz 路径和大小。

- [ ] **Step 3: 验证 tar.gz 存在**

```bash
ls -lh dbadmin-web/images/dbadmin-images-1.1.0.tar.gz
```

Expected: 一个几百 MB 的文件。

- [ ] **Step 4: 把交付物路径告诉用户**

在终端打印:

```
交付文件:/home/lidesheng/projects/Yxk_Manage/DBAdmin/dbadmin-web/images/dbadmin-images-1.1.0.tar.gz
部署步骤:
  1. scp 到内网服务器
  2. 参照 dbadmin-web/docker-compose.yml 准备 .env(补全 MCM_* 变量)
  3. ./scripts/load-images.sh dbadmin-images-1.1.0.tar.gz
  4. docker compose up -d
```

- [ ] **Step 5: 记录交付 commit**

本步无代码改动,不 commit。若 `scripts/build.sh` 本身需改(例如修 VERSION 默认值),单独 commit。

---

## 自查(Self-Review 清单)

- [x] 所有需求章节有对应任务
  - 需求一(所属类型):T02/T03/T04/T05
  - 需求二(资产导出):T06/T07/T08/T09/T14/T15/T16/T17/T18
  - 需求三(三张报表):T19/T20/T21/T22
  - Docker + 交付:T10/T11/T12/T13/T23/T24/T25/T26
- [x] 无 TBD / TODO / "implement later" 占位
- [x] 字段命名统一:`category`(不是 `type`/`kind`),`metadata_tables`/`metadata_columns`(不是 `zcb_metadata_*` —— 已与 spec 保持一致,spec 中 SQL Server 侧的 `zcb_metadata_*` 是不同层,见 spec §5.1)
- [x] 类型一致性:`AssetExportTargetTable` / `AssetExportMode` / `ConnectionCategory` 在 T03 定义后,T14/T15/T16/T17/T18 一致使用
- [x] 测试命令用统一的 `npm test`(T01 中定义)

---

## Execution Handoff

Plan 已保存到 `docs/superpowers/plans/2026-04-17-monitor-center-asset-export.md`,共 26 个任务。两种执行模式:

**1. Subagent-Driven(推荐)**:我为每个 task 派出一个独立 subagent,review 产出,再进下一个。并行度高、上下文干净。

**2. Inline Execution**:我自己一路跑完,中途根据 task 粒度 checkpoint 给你看进度。

你选哪种?
