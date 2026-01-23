# Node.js 连接 SQL Server 2014 经验指南

> 本文档总结了使用 Node.js 18+/20+ 连接 SQL Server 2014 等旧版本时遇到的问题及解决方案。

## 问题背景

在内网环境中使用 Node.js 20 + mssql 驱动连接 SQL Server 2014 时，遇到多个兼容性问题：

- Node.js 18+ 使用 OpenSSL 3，与旧版 SQL Server 的 TLS 实现不兼容
- ES 模块 (ESM) 与 CommonJS (CJS) 的导入方式差异
- SQL Server 加密要求与客户端配置不匹配

## 遇到的问题及解决方案

### 问题一：`mssql.connect is not a function`

**错误信息**：
```
SQL Server 查询失败: mssql.connect is not a function
```

**根本原因**：
ES 模块动态导入 (`import()`) 返回的是**模块命名空间对象**，而非默认导出。

```typescript
// 错误方式
const mssql = await import('mssql');  // 返回 { default: ..., ... }
await mssql.connect(config);           // ❌ connect 不在命名空间上

// 正确方式
const module = await import('mssql');
const mssql = module.default || module;  // ✅ 获取默认导出
```

**解决方案**：使用命名空间导入 + 类型导入的方式处理 ESM/CJS 兼容：

```typescript
import * as mssqlModule from 'mssql';
import type mssql from 'mssql';

// 处理 ESM/CJS 兼容性
const sql: typeof mssql = (mssqlModule as any).default || mssqlModule;
```

---

### 问题二：`Unsupported state or unable to authenticate data`

**错误信息**：
```
Unsupported state or unable to authenticate data
```

**根本原因**：
Node.js 18+ 默认使用 OpenSSL 3，其 TLS 实现与 SQL Server 2014 的旧版 TLS 不兼容。OpenSSL 3 默认禁用了一些被认为不安全的加密算法和协议版本。

**解决方案**：配置 `cryptoCredentialsDetails` 降低 TLS 安全级别：

```typescript
const config: mssql.config = {
  // ... 其他配置
  options: {
    encrypt: true,
    trustServerCertificate: true,
    // 关键配置：兼容旧版 SQL Server TLS
    cryptoCredentialsDetails: {
      minVersion: 'TLSv1',            // 允许 TLSv1（SQL Server 2014 可能只支持 TLSv1）
      ciphers: 'DEFAULT:@SECLEVEL=0'  // 降低安全级别以支持旧算法
    }
  }
};
```

---

### 问题三：`Server requires encryption`

**错误信息**：
```
Server requires encryption, set 'encrypt' config option to true
```

**根本原因**：
SQL Server 配置要求加密连接，但客户端配置中 `encrypt` 设为 `false`。

**解决方案**：启用加密并信任服务器证书：

```typescript
options: {
  encrypt: true,                  // 启用加密
  trustServerCertificate: true    // 信任自签名证书（内网环境）
}
```

---

## 完整配置示例

### SQL Server 适配器核心代码

```typescript
import * as mssqlModule from 'mssql';
import type mssql from 'mssql';

// 处理 ESM/CJS 兼容性
const sql: typeof mssql = (mssqlModule as any).default || mssqlModule;

export class SqlServerAdapter {
  private pool: mssql.ConnectionPool | null = null;

  async getPool(): Promise<mssql.ConnectionPool> {
    if (this.pool?.connected) {
      return this.pool;
    }

    const config: mssql.config = {
      server: 'your-server-ip',
      port: 1433,
      database: 'your-database',
      user: 'your-username',
      password: 'your-password',
      options: {
        // 启用加密（SQL Server 2014 要求）
        encrypt: true,
        // 信任自签名证书（内网环境）
        trustServerCertificate: true,
        // 兼容旧版 SQL Server TLS 配置（Node.js 18+ / OpenSSL 3）
        cryptoCredentialsDetails: {
          minVersion: 'TLSv1',
          ciphers: 'DEFAULT:@SECLEVEL=0'
        }
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
      },
      connectionTimeout: 30000,
      requestTimeout: 60000
    };

    // 使用实例级连接池（推荐）
    this.pool = new sql.ConnectionPool(config);
    await this.pool.connect();
    return this.pool;
  }

  async execute(sqlQuery: string): Promise<any> {
    const pool = await this.getPool();
    const result = await pool.request().query(sqlQuery);
    return result.recordset;
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
    }
  }
}
```

### 连接配置 JSON 示例

```json
{
  "name": "SQLSERVER_2014",
  "type": "sqlserver",
  "host": "10.6.2.197",
  "port": 1433,
  "database": "your_database",
  "user": "your_username",
  "password": "your_password",
  "options": {
    "encrypt": true,
    "trustServerCertificate": true
  }
}
```

---

## 关键配置说明

| 配置项 | 值 | 说明 |
|--------|-----|------|
| `encrypt` | `true` | SQL Server 2014 通常要求加密连接 |
| `trustServerCertificate` | `true` | 内网环境信任自签名证书 |
| `cryptoCredentialsDetails.minVersion` | `'TLSv1'` | 允许 TLSv1 协议（旧版 SQL Server 需要） |
| `cryptoCredentialsDetails.ciphers` | `'DEFAULT:@SECLEVEL=0'` | 降低 OpenSSL 3 安全级别 |

---

## 连接池最佳实践

### 使用实例级连接池

```typescript
// ✅ 推荐：实例级连接池
this.pool = new sql.ConnectionPool(config);
await this.pool.connect();

// ❌ 不推荐：全局连接
await sql.connect(config);  // 全局共享，可能导致并发问题
```

### 连接池参数建议

```typescript
pool: {
  max: 10,                    // 最大连接数
  min: 0,                     // 最小连接数（0 表示按需创建）
  idleTimeoutMillis: 30000    // 空闲连接超时（30秒）
}
```

---

## 适用场景

- **Node.js 版本**：18.x / 20.x / 22.x（使用 OpenSSL 3）
- **SQL Server 版本**：2014 及更早版本
- **网络环境**：内网部署、自签名证书
- **mssql 驱动版本**：10.x+

---

## 故障排查

### 检查清单

1. **确认 SQL Server 端口可达**
   ```bash
   telnet <server-ip> 1433
   ```

2. **确认 SQL Server 启用了 TCP/IP**
   - SQL Server Configuration Manager → SQL Server Network Configuration → Protocols

3. **确认防火墙规则**
   - 放行 1433 端口

4. **检查 SQL Server 日志**
   - 查看 SQL Server Management Studio → Management → SQL Server Logs

### 常见错误对照表

| 错误信息 | 可能原因 | 解决方案 |
|----------|----------|----------|
| `mssql.connect is not a function` | ESM/CJS 导入不兼容 | 使用 `module.default \|\| module` |
| `Unsupported state or unable to authenticate data` | TLS 版本不兼容 | 配置 `cryptoCredentialsDetails` |
| `Server requires encryption` | 未启用加密 | 设置 `encrypt: true` |
| `Login failed for user` | 用户名密码错误 | 检查凭据 |
| `Connection timeout` | 网络不通或端口未开放 | 检查网络和防火墙 |

---

## 参考资料

- [mssql npm 包文档](https://www.npmjs.com/package/mssql)
- [Node.js TLS 配置](https://nodejs.org/api/tls.html#tlscreatesecurecontextoptions)
- [OpenSSL 3 变更说明](https://www.openssl.org/docs/man3.0/man7/migration_guide.html)

---

## 更新记录

| 日期 | 内容 |
|------|------|
| 2025-01-22 | 初始版本，记录 SQL Server 2014 连接问题修复经验 |
