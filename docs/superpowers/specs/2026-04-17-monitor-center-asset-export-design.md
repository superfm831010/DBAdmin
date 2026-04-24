# DBAdmin — MONITOR CENTER 资产导出与报表模块设计

日期:2026-04-17
作者:Claude (for 超)
状态:待审

---

## 1. 背景与目标

DBAdmin Web 已具备多数据库(SQL Server/Oracle/达梦/GBase)连接、表/字段元数据浏览、Excel/Word 结构导出等能力,本地元数据存储使用 SQLite。

本次需求新增一组围绕 `MONITOR_CENTER_MAIN`(SQL Server, `10.6.2.157`)运行的"MONITOR CENTER"能力:

1. **数据库连接增加"所属类型"属性**(5 枚举,仅作标签)
2. **资产表导出至数据库**:将本地元数据仓库中勾选的"业务系统"下属所有表/字段元数据,推送到 MCM 的 `ZCB_TableInfo_HPHG` 或 `ZCB_TableInfo_HGZS`
3. **三张 Excel 报表**:统计处报表、正面清单、非正面清单 —— 均以原始 SQL 直接在 MCM 上执行

## 2. 术语

| 术语 | 含义 |
|---|---|
| MCM | `MONITOR_CENTER_MAIN` 数据库(SQL Server) |
| 业务系统 | `systems` 表记录,每个系统关联 1..N 个 `db_connections` |
| 本地元数据仓库 | SQLite 里新增的 `zcb_metadata_tables` / `zcb_metadata_columns`,由"扫描"任务填充 |
| 所属类型 | 连接级标签:总署下发库/物流下发库/关级应用数据库/旧预定数据库/HEPS新预定数据库 |
| HPHG / HGZS | MCM 上两张平铺宽表,分别存"关级"/"署级"资产,目标写入表 |

## 3. 范围与非范围

**本次做**
- 连接表 schema 扩展 + 前端下拉
- 本地元数据仓库(SQLite)+ 扫描任务
- MCM 适配器(复用现有 `sqlserver.ts`)
- 资产表导出(异步任务,增量/清空两种模式)
- 三张 Excel 报表(同步生成 + 下载)
- MONITOR CENTER 一级菜单
- Docker 测试环境(mssql 服务 + schema + 假数据)
- 打包镜像(`scripts/build.sh`)

**本次不做**
- MySQL 适配器(暂不需要)
- 将本地存储从 SQLite 迁移到 MySQL
- 报表 SQL 的可视化编辑/管理(SQL 硬编码在代码中)
- 多租户、权限细分(沿用现有 admin 账号)

## 4. 架构总览

```
┌─────────────────────────────────────────────────────────┐
│                   dbadmin-frontend (React)              │
│  ┌─────────────┐  ┌───────────────────────────────┐     │
│  │ Connections │  │   MONITOR CENTER (新菜单)     │     │
│  │  + 所属类型 │  │   ├─ 资产表导出至数据库       │     │
│  │  下拉       │  │   ├─ 统计处报表               │     │
│  └─────────────┘  │   ├─ 正面清单报表             │     │
│  ┌─────────────┐  │   └─ 非正面清单报表           │     │
│  │  Metadata   │  └───────────────────────────────┘     │
│  │  + 扫描按钮 │                                         │
│  └─────────────┘                                         │
└────────────────────────┬────────────────────────────────┘
                         │ REST
┌────────────────────────▼────────────────────────────────┐
│                  dbadmin-server (Node/TS)               │
│                                                         │
│  routes/                                                │
│    monitor-center.ts        ← 新增                      │
│      POST /api/monitor-center/assets/export (异步)      │
│      GET  /api/monitor-center/assets/export/:taskId     │
│      GET  /api/monitor-center/reports/tjc (同步)        │
│      GET  /api/monitor-center/reports/positive (同步)   │
│      GET  /api/monitor-center/reports/non-positive (同步)│
│    metadata.ts                                          │
│      POST /api/metadata/scan   ← 新增(异步任务)         │
│      GET  /api/metadata/scan/:taskId                    │
│                                                         │
│  services/                                              │
│    monitor-center.service.ts   ← 新增                   │
│    metadata-warehouse.service.ts ← 新增                 │
│    task.manager.ts             ← 扩展 (scan/assetExport)│
│                                                         │
│  db/                                                    │
│    sqlite.ts (init schema: 加 category,加仓库两张表) │
│    mcm.ts     ← 新增:MCM 专用连接池(走 env)            │
│    adapters/sqlserver.ts (复用)                         │
└─────────────────────────────────────────────────────────┘
          │                    │
          ▼                    ▼
    本地 SQLite         MONITOR_CENTER_MAIN
    - connections       - ZCB_TableInfo_HPHG
    - systems           - ZCB_TableInfo_HGZS
    - metadata_tables   - ZCB_System_Database_Relation
    - metadata_columns  - ZCB_TableInfo, ZCB_GUIDE_ITEM …
```

## 5. 数据模型变更

### 5.1 SQLite schema 变更

**`db_connections` 加字段**
```sql
ALTER TABLE db_connections ADD COLUMN category VARCHAR(50);
-- 5 枚举值('zongshu_xiafa', 'wuliu_xiafa', 'guanji_yingyong',
--         'jiu_yuding', 'heps_xin_yuding'),允许 NULL(旧连接)
```

**本地元数据仓库(新)**
```sql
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

CREATE TABLE IF NOT EXISTS metadata_columns (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id        INTEGER NOT NULL,
    column_order    INT NOT NULL,
    column_name     VARCHAR(200) NOT NULL,
    column_desc     VARCHAR(500),
    data_type       VARCHAR(100) NOT NULL,
    max_length      INT,
    numeric_precision INT,
    numeric_scale   INT,
    is_nullable     BOOLEAN DEFAULT 1,
    is_primary_key  BOOLEAN DEFAULT 0,
    FOREIGN KEY (table_id) REFERENCES metadata_tables(id) ON DELETE CASCADE
);

CREATE INDEX idx_md_tables_conn ON metadata_tables(connection_id);
CREATE INDEX idx_md_cols_table  ON metadata_columns(table_id);
```

**复用 `export_history`**:资产导出任务也落入此表,用 `export_type='asset_to_db'` 区分。

### 5.2 MCM 目标表

采用需求文件原样(字段类型保留 `nvarchar`、`numeric`),不改 DDL。导出到 MCM 的 DDL 仅用于 docker 测试初始化脚本。

## 6. 关键流程

### 6.1 扫描元数据(异步)

```
前端"扫描"按钮
  → POST /api/metadata/scan { connectionIds: [1,2,3] }
  → 后端创建 scan 任务(export_history 中新类型 'metadata_scan')
  → 立即返回 taskId
  → task.manager 在队列里串行处理:
      for each connectionId:
        adapter = createAdapter(conn)
        tables  = adapter.getTables()
        for each table:
          columns = adapter.getColumns(table)
          INSERT OR REPLACE INTO metadata_tables / metadata_columns
        更新 progress
  → 前端轮询 GET /api/metadata/scan/:taskId 显示进度
```

### 6.2 资产表导出至 MCM(异步)

```
前端 MONITOR CENTER > 资产表导出至数据库
  ├─ 选择一个或多个"业务系统"(来自 systems 表)
  ├─ 选目标表:[ ] ZCB_TableInfo_HPHG  [ ] ZCB_TableInfo_HGZS
  └─ 选模式:     [x] 增量导出  [ ] 清空重插

点导出 → POST /api/monitor-center/assets/export
           { systemIds, targetTable: 'HPHG'|'HGZS', mode: 'incremental'|'truncate' }
  → 创建任务(export_type='asset_to_db'),立即返回 taskId
  → task.manager 处理:
      1. 通过 systems → system_database_relations → 收集所有 connectionIds
      2. 从 SQLite 读这些连接的 metadata_tables + metadata_columns
      3. 连接 MCM(通过 db/mcm.ts,读 env)
      4. BEGIN TRAN
         - 若 mode=truncate: TRUNCATE TABLE ZCB_TableInfo_xxxx
         - 若 mode=incremental: DELETE WHERE Server+DbName IN (本次涉及的集合)
      5. 批量 INSERT(字段映射见 6.2.1),分批 1000 行/批
      6. COMMIT,更新 progress 到 100%
  → 前端轮询进度 + 完成后弹提示
```

#### 6.2.1 字段映射(SQLite 仓库 → MCM 宽表)

| MCM 列 | 来源 |
|---|---|
| Server | metadata_tables.source_server |
| DbName | metadata_tables.source_database |
| TableName | metadata_tables.table_name |
| TableDesc | metadata_tables.table_desc |
| ColName | metadata_columns.column_name |
| ColDesc | metadata_columns.column_desc |
| DataSize | metadata_tables.data_size_kb |
| RowNum | metadata_tables.row_count |
| ColType | metadata_columns.data_type |
| ColTypeDesc | 拼接 `data_type(max_length[,numeric_scale])`,无长度时退化为 `data_type` |
| ColLength | metadata_columns.max_length |
| ColScale | metadata_columns.numeric_scale |

**一个表 = N 个字段 = N 行写入**。表级字段(Server/DbName/TableName/TableDesc/DataSize/RowNum)在每行中重复。

### 6.3 三张 Excel 报表(同步)

```
前端 MONITOR CENTER > 统计处报表  → 点"导出"按钮
  → GET /api/monitor-center/reports/tjc
  → 后端:连 MCM → 执行 src/db/mcm/reports/tjc.sql(原样)
        → 用 exceljs 生成 .xlsx(固定列头或用 SQL 返回列名)
        → 流式响应 200 OK, Content-Disposition: attachment;
          filename=统计处报表_YYYYMMDD_HHmmss.xlsx
  → 浏览器直接下载
```

三段 SQL 分别放:
- `server/src/db/mcm/reports/tjc.sql`(统计处报表,含临时表 + XML PATH 聚合)
- `server/src/db/mcm/reports/positive.sql`(正面清单)
- `server/src/db/mcm/reports/non_positive.sql`(非正面清单)

**注意**:统计处报表 SQL 使用 `#ALL_COLUMN_TJC` 临时表,在 mssql 驱动中需用 **同一个连接** 顺序执行(或包成一个 batch 用 `request.batch(sqlText)`)。这在 `monitor-center.service.ts` 里用 `pool.request().batch()` 实现。

### 6.4 连接所属类型

**后端**:
- `db_connections.category` 可空,返回给前端的连接 DTO 加 `category` 字段
- 创建/更新连接接口接受可选 `category`

**前端**:
- 连接新增/编辑表单加 `Select` 下拉,选项:
  ```
  总署下发库 / 物流下发库 / 关级应用数据库 / 旧预定数据库 / HEPS新预定数据库
  ```
- 连接列表展示该列
- 类型仅作标签,不参与导出逻辑

## 7. MCM 连接(内置)

**新文件 `server/src/db/mcm.ts`**:
```typescript
import mssql from 'mssql';
import { config } from '../config/index.js';

let pool: mssql.ConnectionPool | null = null;

export async function getMcmPool(): Promise<mssql.ConnectionPool> {
  if (pool?.connected) return pool;
  pool = await new mssql.ConnectionPool(config.mcm).connect();
  return pool;
}
```

**`config/index.ts` 读 env**:
```
MCM_HOST=10.6.2.157
MCM_PORT=1433
MCM_DATABASE=MONITOR_CENTER_MAIN
MCM_USER=ZHJGWeb75
MCM_PASSWORD=zhjg.2020
MCM_ENCRYPT=false
MCM_TRUST_SERVER_CERT=true
```

`docker-compose.yml` 的 server 服务通过 `environment:` 注入;`.env.example` 加上示例,`.env` 填实际值。

**健康检查**:启动时不强连(启动成功不应依赖 MCM);首次调用 MCM 接口时懒连,失败返 503 + 提示"请检查 MCM_* 配置"。

## 8. 任务管理

扩展现有 `task.manager.ts`:
- 队列项新增 `type: 'metadata_scan' | 'asset_to_db'`(原有 'excel'/'markdown'/'configTable' 保留)
- 进度更新:扫描以"已扫/总表数"计,资产导出以"已写行/总行数"计
- `export_history` 表通用,按 `export_type` 区分

## 9. 前端改动

**新页面目录 `app/src/pages/MonitorCenter/`**:
```
MonitorCenter/
├── index.tsx              # 路由入口 + 子菜单
├── AssetExport.tsx        # 资产表导出至数据库
├── ReportTjc.tsx          # 统计处报表
├── ReportPositive.tsx     # 正面清单
└── ReportNonPositive.tsx  # 非正面清单
```

**路由**:`/monitor-center/asset-export` 等,在 `App.tsx` 注册。

**布局**:在 `layouts/` 主菜单加一级项 "MONITOR CENTER",图标用 monitor 类。

**连接页**:在现有 `Connections/` 表单加 `category` Select,列表加"所属类型"列(中文展示 + Badge 颜色)。

## 10. 错误处理

| 场景 | 表现 |
|---|---|
| MCM 未配 / 连不上 | API 返 503 `{ code:'MCM_UNREACHABLE', message:'MCM 连接失败,请检查 MCM_* 环境变量' }`,前端弹错误提示 |
| 扫描中某连接失败 | 记入任务 `error_message`,继续下一个;最终状态 `completed_with_errors` |
| 资产导出批量 INSERT 某批失败 | 整个任务 ROLLBACK,状态 `failed`,保留 `error_message` |
| 报表 SQL 执行失败 | 500 + 错误堆栈(开发模式)或统一提示(生产) |
| 前端轮询任务找不到 taskId | 404 |

## 11. Docker 开发环境变更

**`docker-compose.dev.yml` 加 mssql 服务**:
```yaml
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
  entrypoint: /bin/bash -c "/opt/mssql/bin/sqlservr & /init/mssql-init.sh; wait"
  networks:
    - dbadmin-dev-net

volumes:
  ...
  mssql-data:
```

**`init-sql/mssql-init.sql`** 新建:
- CREATE DATABASE MONITOR_CENTER_MAIN;
- 建 6 张表:HPHG / HGZS / System_Database_Relation / System_Database_Table_Relation / TableInfo / GUIDE_ITEM / ZsDataPositiveList / APPLY_HISTORY_NEW
- 每表 5–10 行假数据,覆盖:
  - GUIDE_ITEM.CODE 有 'R1%' 且 IS_SHOW='1'
  - ZsDataPositiveList.System 有 '!=H2010通关管理' 的行
  - APPLY_HISTORY_NEW 同时有 ZMQD_ID=null 和 LocalDbname='RH2K' 的行,保证 UNION 两边都有结果

**`scripts/mssql-init.sh`**:等 mssql 起来后 `sqlcmd -i /init/mssql-init.sql`,做幂等判断(判断库是否存在)。

**配对的 `.env` 变更**:开发环境 `MCM_HOST=mssql`(容器间走 service name),生产环境用 `10.6.2.157`。

## 12. 打包

沿用 `scripts/build.sh`:
- 后端/前端 `npm ci && npm run build`(新增代码走 TS 编译)
- 打 `dbadmin-server:VERSION` + `dbadmin-frontend:VERSION` 镜像
- 导出 `images/dbadmin-images-$VERSION.tar.gz`

**`docker-compose.yml` 的 server 环境变量追加**:`MCM_HOST` / `MCM_PORT` / `MCM_DATABASE` / `MCM_USER` / `MCM_PASSWORD`(都走 env)。

## 13. 测试方案

**单元/集成**
- 字段映射函数(SQLite metadata row → MCM INSERT row)
- 增量模式的 DELETE 范围计算

**手工 E2E**(在我的 Linux 环境跑)
1. `docker compose -f docker-compose.dev.yml up -d mssql` → 确认 MCM 容器起来,假数据写入
2. 启动前后端 dev,在 Connections 页建 2–3 个连接(本地一些库,或 dameng/gbase)
3. 点扫描 → 看本地 SQLite 里 metadata_tables 有数据
4. 创建 systems,关联连接
5. 资产导出:增量 → 检查 MCM 里行数;清空重插 → 检查目标表记录
6. 依次导出 3 张报表 Excel,打开确认表头/行数
7. 最后跑 `scripts/build.sh`,出 tar.gz

## 14. 里程碑

| # | 阶段 | 产出 |
|---|---|---|
| M1 | Schema + 连接所属类型 | sqlite migration + 连接 CRUD 更新 |
| M2 | 本地元数据仓库 + 扫描 | metadata-warehouse.service + 扫描任务 |
| M3 | MCM 连接封装 + docker 环境 | mcm.ts + docker-compose.dev.yml + 初始化 SQL |
| M4 | 资产表导出至数据库 | monitor-center.service + API + 前端页面 |
| M5 | 三张 Excel 报表 | 三段 SQL + 报表 API + 前端页面 |
| M6 | 菜单整合 + E2E | MONITOR CENTER 菜单 + 手工跑一遍 |
| M7 | 打包 | build.sh 产出 tar.gz |

## 15. 风险与 Open Items

- **SQL Server docker 首次拉取镜像可能较慢**(~1.5 GB),需预热
- **统计处报表 SQL 使用 `#ALL_COLUMN_TJC`**:mssql Node 驱动里临时表默认随 request 结束销毁,需用 `batch()` 或 stored procedure 风格
- **假数据覆盖面**:报表 SQL 条件较多,假数据需尽量触发所有分支;若 E2E 中发现某段报表返回空,补充假数据迭代
- **字段超长**:MCM 目标表 `nvarchar(100)` 可能被某些列名/描述超出,导出时需截断或扩字段。**决策:导出时截断并记日志,不改 DDL。**
- **需求原文 DDL 有笔误**(如 `[nvarchar(100)` 缺右括号):docker 初始化 SQL 里修正为 `[nvarchar](100)`
