/**
 * SQL Server 数据库适配器
 * 参考 guanxinops 项目实现
 */
import * as mssqlModule from 'mssql';
import type mssql from 'mssql';
import { BaseAdapter } from './base.js';
import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
import logger from '../../utils/logger.js';

// 处理 ESM/CJS 兼容性：mssql 可能以 default 导出或命名空间导出
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sql: typeof mssql = (mssqlModule as any).default || mssqlModule;

// 启动时记录 mssql 模块信息
logger.info('[SQL Server] mssql 模块加载完成', {
  hasDefault: !!(mssqlModule as any).default,
  hasConnectionPool: !!sql.ConnectionPool,
  hasConnect: !!sql.connect
});

export class SqlServerAdapter extends BaseAdapter {
  private pool: mssql.ConnectionPool | null = null;

  constructor(connection: DatabaseConnection) {
    super(connection);
  }

  /**
   * 获取连接池
   */
  private async getPool(): Promise<mssql.ConnectionPool> {
    if (this.pool && this.pool.connected) {
      return this.pool;
    }

    const host = this.connection.host || 'localhost';
    const port = this.connection.port || 1433;
    const database = this.connection.database;

    logger.info(`[SQL Server] 正在连接: ${host}:${port}/${database}`);

    // 用户可通过 options.encrypt 控制是否加密，默认启用
    // 配合 --openssl-legacy-provider 和 cryptoCredentialsDetails 配置兼容旧版 SQL Server
    const userOptions = (this.connection.options || {}) as Record<string, unknown>;
    const enableEncrypt = userOptions.encrypt !== false;  // 默认 true

    logger.info(`[SQL Server] 加密模式: ${enableEncrypt ? '启用' : '禁用'}`);

    const config: mssql.config = {
      server: host,
      port: port,
      database: database,
      user: this.connection.user,
      password: this.connection.password,
      options: {
        // 默认禁用加密，兼容 SQL Server 2014 等旧版本
        // 如需加密，在连接配置的 options 中设置 encrypt: true
        encrypt: enableEncrypt,
        trustServerCertificate: true,
        // 兼容旧版 SQL Server TLS 配置（Node.js 18+ OpenSSL 3）
        cryptoCredentialsDetails: {
          minVersion: 'TLSv1',
          ciphers: 'DEFAULT:@SECLEVEL=0'
        },
        ...userOptions
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
      },
      connectionTimeout: 30000,
      requestTimeout: 60000
    };

    try {
      // 使用实例级连接池
      this.pool = new sql.ConnectionPool(config);
      await this.pool.connect();
      this.isConnected = true;

      // 设置默认 schema 为 dbo
      const schema = userOptions.schema as string || 'dbo';
      try {
        await this.pool.request().query(
          `IF SCHEMA_ID('${schema}') IS NOT NULL ` +
          `EXEC('ALTER USER [' + CURRENT_USER + '] WITH DEFAULT_SCHEMA = ${schema}')`
        );
      } catch {
        // 忽略权限不足等错误
      }

      logger.info(`[SQL Server] 已连接: ${host}:${port}/${database}`);
      return this.pool;
    } catch (error) {
      const err = error as Error;
      logger.error(`[SQL Server] 连接失败: ${err.message}`);
      logger.error(`[SQL Server] 错误堆栈:`, err.stack);
      throw error;
    }
  }

  async execute(sqlQuery: string): Promise<QueryResult> {
    const startTime = Date.now();
    try {
      const pool = await this.getPool();
      const result = await pool.request().query(sqlQuery);
      const rows = result.recordset || [];
      const queryResult = this.formatResult(rows as Record<string, unknown>[]);
      queryResult.executionTime = Date.now() - startTime;
      return queryResult;
    } catch (error) {
      const err = error as Error;
      logger.error(`[SQL Server] 查询失败: ${err.message}`);
      logger.sql({ database: this.connection.database, error: err.message });
      throw new Error(`SQL Server 查询失败: ${err.message}`);
    }
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
      this.isConnected = false;
      logger.info(`[SQL Server] 连接已关闭: ${this.connection.host}/${this.connection.database}`);
    }
  }

  async testConnection(): Promise<boolean> {
    logger.info(`[SQL Server] 测试连接: ${this.connection.host}:${this.connection.port || 1433}/${this.connection.database}`);
    try {
      await this.execute('SELECT 1 AS test');
      logger.info(`[SQL Server] 连接测试成功`);
      return true;
    } catch (error) {
      const err = error as Error;
      logger.error(`[SQL Server] 连接测试失败: ${err.message}`);
      throw new Error(`SQL Server 连接失败: ${err.message}`);
    }
  }

  async getTables(): Promise<TableInfo[]> {
    const sqlQuery = `
      SELECT
        t.TABLE_NAME as tableName,
        t.TABLE_SCHEMA as tableSchema,
        t.TABLE_TYPE as tableType,
        CAST(ep.value AS NVARCHAR(MAX)) as tableDesc
      FROM INFORMATION_SCHEMA.TABLES t
      LEFT JOIN sys.tables st ON st.name = t.TABLE_NAME
      LEFT JOIN sys.extended_properties ep
        ON ep.major_id = st.object_id
        AND ep.minor_id = 0
        AND ep.name = 'MS_Description'
      WHERE t.TABLE_CATALOG = DB_NAME()
      ORDER BY t.TABLE_SCHEMA, t.TABLE_NAME
    `;

    const result = await this.execute(sqlQuery);
    return result.rows.map(row => ({
      tableName: row[0] as string,
      tableSchema: row[1] as string,
      tableType: row[2] === 'BASE TABLE' ? 'TABLE' : 'VIEW',
      tableDesc: row[3] as string || '',
    }));
  }

  async getColumns(tableName: string): Promise<ColumnInfo[]> {
    const sqlQuery = `
      SELECT
        c.COLUMN_NAME as columnName,
        c.DATA_TYPE as dataType,
        c.CHARACTER_MAXIMUM_LENGTH as maxLength,
        c.NUMERIC_PRECISION as numericPrecision,
        c.NUMERIC_SCALE as numericScale,
        CASE WHEN c.IS_NULLABLE = 'YES' THEN 1 ELSE 0 END as isNullable,
        CASE WHEN pk.COLUMN_NAME IS NOT NULL THEN 1 ELSE 0 END as isPrimaryKey,
        CASE WHEN COLUMNPROPERTY(OBJECT_ID(c.TABLE_SCHEMA + '.' + c.TABLE_NAME), c.COLUMN_NAME, 'IsIdentity') = 1 THEN 1 ELSE 0 END as isIdentity,
        c.COLUMN_DEFAULT as defaultValue,
        CAST(ep.value AS NVARCHAR(MAX)) as columnDesc,
        c.ORDINAL_POSITION as ordinalPosition
      FROM INFORMATION_SCHEMA.COLUMNS c
      LEFT JOIN (
        SELECT ku.TABLE_NAME, ku.COLUMN_NAME
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
        JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku
          ON tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
        WHERE tc.CONSTRAINT_TYPE = 'PRIMARY KEY'
      ) pk ON c.TABLE_NAME = pk.TABLE_NAME AND c.COLUMN_NAME = pk.COLUMN_NAME
      LEFT JOIN sys.columns sc
        ON sc.object_id = OBJECT_ID(c.TABLE_SCHEMA + '.' + c.TABLE_NAME)
        AND sc.name = c.COLUMN_NAME
      LEFT JOIN sys.extended_properties ep
        ON ep.major_id = sc.object_id
        AND ep.minor_id = sc.column_id
        AND ep.name = 'MS_Description'
      WHERE c.TABLE_NAME = '${tableName}'
      ORDER BY c.ORDINAL_POSITION
    `;

    const result = await this.execute(sqlQuery);
    return result.rows.map(row => ({
      columnName: row[0] as string,
      dataType: row[1] as string,
      maxLength: row[2] as number | undefined,
      numericPrecision: row[3] as number | undefined,
      numericScale: row[4] as number | undefined,
      isNullable: Boolean(row[5]),
      isPrimaryKey: Boolean(row[6]),
      isIdentity: Boolean(row[7]),
      defaultValue: row[8] as string | undefined,
      columnDesc: row[9] as string || '',
      ordinalPosition: row[10] as number,
    }));
  }

  async updateTableDesc(tableName: string, desc: string): Promise<void> {
    const checkSql = `
      SELECT COUNT(*) as cnt FROM sys.extended_properties ep
      JOIN sys.tables t ON ep.major_id = t.object_id
      WHERE t.name = '${tableName}' AND ep.minor_id = 0 AND ep.name = 'MS_Description'
    `;
    const checkResult = await this.execute(checkSql);
    const exists = (checkResult.rows[0]?.[0] as number) > 0;

    if (exists) {
      await this.execute(`
        EXEC sp_updateextendedproperty
          @name = N'MS_Description',
          @value = N'${desc}',
          @level0type = N'SCHEMA', @level0name = 'dbo',
          @level1type = N'TABLE', @level1name = '${tableName}'
      `);
    } else {
      await this.execute(`
        EXEC sp_addextendedproperty
          @name = N'MS_Description',
          @value = N'${desc}',
          @level0type = N'SCHEMA', @level0name = 'dbo',
          @level1type = N'TABLE', @level1name = '${tableName}'
      `);
    }
  }

  async updateColumnDesc(tableName: string, columnName: string, desc: string): Promise<void> {
    const checkSql = `
      SELECT COUNT(*) as cnt FROM sys.extended_properties ep
      JOIN sys.tables t ON ep.major_id = t.object_id
      JOIN sys.columns c ON ep.major_id = c.object_id AND ep.minor_id = c.column_id
      WHERE t.name = '${tableName}' AND c.name = '${columnName}' AND ep.name = 'MS_Description'
    `;
    const checkResult = await this.execute(checkSql);
    const exists = (checkResult.rows[0]?.[0] as number) > 0;

    if (exists) {
      await this.execute(`
        EXEC sp_updateextendedproperty
          @name = N'MS_Description',
          @value = N'${desc}',
          @level0type = N'SCHEMA', @level0name = 'dbo',
          @level1type = N'TABLE', @level1name = '${tableName}',
          @level2type = N'COLUMN', @level2name = '${columnName}'
      `);
    } else {
      await this.execute(`
        EXEC sp_addextendedproperty
          @name = N'MS_Description',
          @value = N'${desc}',
          @level0type = N'SCHEMA', @level0name = 'dbo',
          @level1type = N'TABLE', @level1name = '${tableName}',
          @level2type = N'COLUMN', @level2name = '${columnName}'
      `);
    }
  }

  async getTableStats(tableName: string): Promise<{ dataSize: number; rowNum: number }> {
    try {
      // 使用 sys.dm_db_partition_stats 获取表大小和行数
      const sql = `
        SELECT
          COALESCE(SUM(ps.reserved_page_count) * 8.0, 0) AS dataSize,
          COALESCE(SUM(ps.row_count), 0) AS rowNum
        FROM sys.dm_db_partition_stats ps
        JOIN sys.objects o ON ps.object_id = o.object_id
        WHERE o.name = '${tableName}' AND o.type = 'U'
        GROUP BY o.name
      `;

      const result = await this.execute(sql);

      if (result.rows.length > 0) {
        return {
          dataSize: parseFloat(result.rows[0][0] as string) || 0,
          rowNum: parseInt(result.rows[0][1] as string, 10) || 0,
        };
      }

      return { dataSize: 0, rowNum: 0 };
    } catch (error) {
      logger.warn(`[SQL Server] 获取表统计信息失败: ${tableName}`, error);
      return { dataSize: 0, rowNum: 0 };
    }
  }
}
