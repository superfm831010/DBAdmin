# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目背景

DBAdmin 是一个数据库管理工具，原为 .NET Framework 2.0 Windows Forms 桌面应用。现需重构为 Web 版本。

**原系统功能**：
- 数据库连接管理（SQL Server / Oracle）
- Excel 转 SQL 建表脚本生成
- 数据库结构文档导出（Word/Excel）
- 表/字段中文描述管理

**重构目标**：
- 转换为 Web 应用
- 扩展支持国产数据库：达梦（DM）、GBase

## 原代码架构

```
DBAdmin/DBAdmin/
├── DBAdmin.sln              # 解决方案文件
├── DBAdmin/                 # 主程序项目
│   ├── Program.cs           # 入口点
│   ├── Menu.cs              # MDI 主窗体
│   ├── DBConfig.cs          # 数据库配置管理（工厂模式）
│   ├── LoginForm.cs         # SQL Server 登录
│   ├── OracleLogin.cs       # Oracle 登录
│   ├── DBConnAdmin.cs       # 连接管理窗体
│   ├── ExcelToDBScript.cs   # Excel 转脚本
│   ├── DBToFile.cs          # 数据库导出
│   ├── ThreadDBToFile.cs    # 导出线程处理
│   └── App.config           # 应用配置
├── DbObjects/               # 数据访问层
│   ├── IDbObject.cs         # 数据库接口定义
│   ├── DbObject.cs          # SQL Server 实现
│   ├── Oracle/DbObject.cs   # Oracle 实现
│   ├── TableInfo.cs         # 表信息实体
│   └── ColumnInfo.cs        # 列信息实体
├── Helper/                  # 工具库
│   ├── DBHelper.cs          # 数据库辅助
│   ├── ExcelHelper.cs       # Excel 操作封装
│   ├── WorkSheetHelper.cs   # 工作表操作
│   └── StrHelper.cs         # 字符串转换
└── Dll/                     # 第三方依赖
    ├── Oracle.DataAccess.dll
    └── Excel.dll
```

## 核心设计模式

### IDbObject 接口（策略模式）
定义统一的数据库操作接口，支持多数据库实现：
```csharp
interface IDbObject {
    string DbType { get; }
    List<string> GetDBList();
    List<string> GetTables();
    List<TableInfo> GetTablesInfo();
    List<ColumnInfo> GetColumnInfoList(string tableName);
}
```

### DbConfig 工厂类
根据数据库类型创建对应的 IDbObject 实现：
- `DbConfig.GetDbObject(connString)` - 返回 SQL Server 或 Oracle 实现

### 数据实体
- **TableInfo**: TabName, TabUser, TabType, TabDate, TabDesc
- **ColumnInfo**: ColumnName, TypeName, Length, IsPK, IsIdentity, cisNull, DefaultVal, DeText

## 配置存储

数据库连接配置保存在 `DbSetting.config` XML 文件中：
```xml
<DBServer>
  <DbType>SQL2005</DbType>
  <Server>IP地址</Server>
  <ConnectStr>连接字符串</ConnectStr>
  <DbName>数据库名</DbName>
  <ConnectSimple>false</ConnectSimple>
</DBServer>
```

## 重构注意事项

1. **数据库抽象层可复用**：IDbObject 接口设计良好，可直接移植到 Web 后端
2. **Office 依赖需替换**：原系统使用 COM Interop，Web 版需使用服务端库（如 EPPlus、OpenXML）
3. **多线程逻辑需调整**：ThreadDBToFile 的 UI 线程回调需改为异步 API
4. **配置存储需迁移**：从 XML 文件迁移到数据库或配置服务

## 建库脚本

参考 `建库脚本/table.sql`，包含系统-数据库关系映射表结构。

---

## 多数据库支持（重构要求）

重构后需支持以下数据库类型，参考实现见 `/home/superfm/projects/guanxinops` 项目。

### 支持的数据库类型

| 数据库 | 驱动 | 默认端口 | 参考适配器 |
|--------|------|----------|------------|
| SQL Server | mssql | 1433 | `guanxinops/server/src/db/adapters/sqlserver.ts` |
| Oracle | oracledb | 1521 | `guanxinops/server/src/db/adapters/oracle.ts` |
| 达梦（DM）| dmdb | 5236 | `guanxinops/server/src/db/adapters/dameng.ts` |
| GBase | odbc | 5258 | `guanxinops/server/src/db/adapters/gbase.ts` |
| MySQL | mysql2 | 3306 | `guanxinops/server/src/db/adapters/mysql.ts` |

### 适配器基类接口

```typescript
// guanxinops/server/src/db/adapters/base.ts
export interface DatabaseAdapter {
  execute(sql: string): Promise<QueryResult>;
  close(): Promise<void>;
  testConnection(): Promise<boolean>;
}
```

### 达梦数据库（DM）连接

**驱动安装**：
```bash
npm install dmdb@1.0.45146
```

**连接字符串格式**：
```
dm://username:password@host:port[?schema=database]
```

**配置示例**：
```json
{
  "name": "DM_KJGLPT",
  "type": "dameng",
  "host": "10.56.207.127",
  "port": 5236,
  "user": "KJGLPT",
  "password": "password",
  "database": "SCHEMA_NAME"
}
```

**关键代码**（参考 `guanxinops/server/src/db/adapters/dameng.ts`）：
```typescript
const dm = require('dmdb');
const connectString = `dm://${user}:${password}@${host}:${port}?schema=${database}`;
const pool = await dm.createPool({
  connectString,
  poolMin: 1,
  poolMax: 10
});
```

### GBase 数据库连接

**驱动安装**：
```bash
npm install odbc@2.4.0
```

**系统依赖**：需要安装 GBase ODBC 驱动，参考 `guanxinops/scripts/gbase-odbc-offline/README.md`

**ODBC 驱动离线安装步骤**：
1. 下载驱动：`./download-drivers.sh`
2. 传输到内网服务器
3. 安装：`sudo ./install-gbase-odbc.sh`
4. 配置 `/etc/odbc.ini` 添加数据源
5. 测试：`isql -v gbase_dsn_name`

**配置示例（直连）**：
```json
{
  "name": "gbase_resultdata",
  "type": "gbase",
  "host": "10.56.207.133",
  "port": 5258,
  "database": "resultdata",
  "user": "yxk",
  "password": "password"
}
```

**配置示例（DSN 方式）**：
```json
{
  "name": "gbase_via_dsn",
  "type": "gbase",
  "dsn": "gbase_middata",
  "user": "yxk",
  "password": "password"
}
```

**关键代码**（参考 `guanxinops/server/src/db/adapters/gbase.ts`）：
```typescript
const odbc = require('odbc');
// 直连方式
const connStr = `DRIVER={GBase ODBC DRIVER};SERVER=${host};PORT=${port};DATABASE=${database};UID=${user};PWD=${password}`;
// DSN 方式
const connStr = `DSN=${dsn};UID=${user};PWD=${password}`;
const pool = await odbc.pool(connStr);
```

### Oracle 数据库连接

**驱动安装**：
```bash
npm install oracledb@6.0.0
```

**连接字符串格式**：
```
host:port/database
```

**配置示例**：
```json
{
  "name": "ORACLE_DB",
  "type": "oracle",
  "host": "10.6.2.218",
  "port": 1521,
  "database": "ORCL",
  "user": "USERNAME",
  "password": "password"
}
```

### SQL Server 连接

**驱动安装**：
```bash
npm install mssql@10.0.0
```

**配置示例**：
```json
{
  "name": "SQLSERVER_DB",
  "type": "sqlserver",
  "host": "10.6.2.197",
  "port": 1433,
  "database": "DB_NAME",
  "user": "username",
  "password": "password",
  "options": {
    "encrypt": true,
    "trustServerCertificate": true
  }
}
```

**注意**：Node.js 18+ 连接旧版 SQL Server 需要配置 TLS：
```typescript
options: {
  cryptoCredentialsDetails: {
    minVersion: 'TLSv1',
    ciphers: 'DEFAULT:@SECLEVEL=0'
  }
}
```

### 数据库配置文件格式

参考 `guanxinops/server/src/config/databases.json`：

```json
{
  "connections": [
    {
      "name": "连接名称",
      "type": "sqlserver | oracle | dameng | gbase | mysql",
      "host": "IP地址",
      "port": 端口号,
      "database": "数据库名",
      "user": "用户名",
      "password": "密码",
      "dsn": "DSN名称（GBase可选）",
      "options": {}
    }
  ]
}
```

### 参考项目结构

```
guanxinops/server/src/
├── db/adapters/
│   ├── base.ts          # 适配器基类
│   ├── sqlserver.ts     # SQL Server
│   ├── oracle.ts        # Oracle
│   ├── dameng.ts        # 达梦
│   ├── gbase.ts         # GBase
│   └── mysql.ts         # MySQL
├── services/
│   └── executor.ts      # SQL 执行引擎（工厂模式）
├── config/
│   └── databases.json   # 数据库配置
└── types/
    └── index.ts         # 类型定义
```


## 其他要求
- 修复完用scripts/build.sh脚本打包正式环境镜像
