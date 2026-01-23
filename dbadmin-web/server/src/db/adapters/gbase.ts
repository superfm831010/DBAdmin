/**
 * GBase 数据库适配器（通过 ODBC）
 */
import { BaseAdapter } from './base.js';
import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
import { logger } from '../../utils/logger.js';
import { DEFAULT_PORTS } from './constants.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let odbcModule: any = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getOdbc(): Promise<any> {
  if (!odbcModule) {
    try {
      odbcModule = await import('odbc');
      if (odbcModule.default) {
        odbcModule = odbcModule.default;
      }
    } catch {
      throw new Error('ODBC 驱动未安装，请安装 odbc 包');
    }
  }
  return odbcModule;
}

export class GbaseAdapter extends BaseAdapter {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private pool: any = null;

  constructor(connection: DatabaseConnection) {
    super(connection);
  }

  private getConnectionString(): string {
    // DSN 方式
    if (this.connection.dsn) {
      return `DSN=${this.connection.dsn};UID=${this.connection.user || ''};PWD=${this.connection.password || ''}`;
    }

    // 直连方式
    const host = this.connection.host;
    // 确保端口号为数字类型，空值使用默认端口
    const port = Number(this.connection.port) || DEFAULT_PORTS.gbase;
    const database = this.connection.database || '';
    const user = this.connection.user || '';
    const password = this.connection.password || '';

    return `DRIVER={GBase ODBC DRIVER};SERVER=${host};PORT=${port};DATABASE=${database};UID=${user};PWD=${password}`;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async getPool(): Promise<any> {
    if (this.pool) {
      return this.pool;
    }

    const odbc = await getOdbc();
    const connectionString = this.getConnectionString();

    const { host, port, database, user, dsn } = this.connection;
    const normalizedPort = Number(port) || DEFAULT_PORTS.gbase;

    logger.info('GBase 数据库连接中...', { host, port: normalizedPort, database, user, dsn });

    try {
      this.pool = await odbc.pool(connectionString);
      this.isConnected = true;
      logger.info('GBase 数据库连接池创建成功', { host, port: normalizedPort, database });
      return this.pool;
    } catch (error) {
      const err = error as Error;
      logger.error('GBase 数据库连接池创建失败', { host, port: normalizedPort, database, error: err.message });
      throw new Error(`GBase 数据库连接失败: ${err.message}`);
    }
  }

  async execute(sql: string): Promise<QueryResult> {
    const startTime = Date.now();

    try {
      const pool = await this.getPool();
      const result = await pool.query(sql);

      // ODBC 返回数组格式
      const rows = Array.isArray(result) ? result : [];
      const queryResult = this.formatResult(rows as Record<string, unknown>[]);
      queryResult.executionTime = Date.now() - startTime;
      return queryResult;
    } catch (error) {
      const err = error as Error;
      throw new Error(`GBase 查询失败: ${err.message}`);
    }
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
      this.isConnected = false;
    }
  }

  async testConnection(): Promise<boolean> {
    const { host, port, database, user, dsn } = this.connection;
    const normalizedPort = Number(port) || DEFAULT_PORTS.gbase;
    logger.info('测试 GBase 数据库连接...', { host, port: normalizedPort, database, user, dsn });

    try {
      await this.execute('SELECT 1');
      logger.info('GBase 数据库连接测试成功', { host, port: normalizedPort, database });
      return true;
    } catch (error) {
      const err = error as Error;
      logger.error('GBase 数据库连接测试失败', { host, port: normalizedPort, database, error: err.message });
      // 抛出详细错误，而非仅返回 false
      throw new Error(`GBase 数据库连接测试失败: ${err.message}`);
    }
  }

  async getTables(): Promise<TableInfo[]> {
    // GBase 8a 兼容 MySQL 语法
    const sql = `
      SELECT
        TABLE_NAME as tableName,
        TABLE_SCHEMA as tableSchema,
        TABLE_TYPE as tableType,
        TABLE_COMMENT as tableDesc
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
      ORDER BY TABLE_NAME
    `;

    const result = await this.execute(sql);
    return result.rows.map(row => ({
      tableName: row[0] as string,
      tableSchema: row[1] as string,
      tableType: (row[2] as string) === 'BASE TABLE' ? 'TABLE' : 'VIEW',
      tableDesc: row[3] as string || '',
    }));
  }

  async getColumns(tableName: string): Promise<ColumnInfo[]> {
    const sql = `
      SELECT
        COLUMN_NAME as columnName,
        DATA_TYPE as dataType,
        CHARACTER_MAXIMUM_LENGTH as maxLength,
        NUMERIC_PRECISION as numericPrecision,
        NUMERIC_SCALE as numericScale,
        CASE WHEN IS_NULLABLE = 'YES' THEN 1 ELSE 0 END as isNullable,
        CASE WHEN COLUMN_KEY = 'PRI' THEN 1 ELSE 0 END as isPrimaryKey,
        CASE WHEN EXTRA LIKE '%auto_increment%' THEN 1 ELSE 0 END as isIdentity,
        COLUMN_DEFAULT as defaultValue,
        COLUMN_COMMENT as columnDesc,
        ORDINAL_POSITION as ordinalPosition
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}'
      ORDER BY ORDINAL_POSITION
    `;

    const result = await this.execute(sql);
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
    const escapedDesc = desc.replace(/'/g, "''");
    await this.execute(`ALTER TABLE ${tableName} COMMENT '${escapedDesc}'`);
  }

  async updateColumnDesc(tableName: string, columnName: string, desc: string): Promise<void> {
    // GBase 需要重新定义列来修改注释，这里简化处理
    // 实际使用时可能需要获取列的完整定义
    const escapedDesc = desc.replace(/'/g, "''");
    // 注意：这是简化实现，实际可能需要获取列类型等信息
    console.warn(`GBase 列注释修改需要完整列定义，当前操作可能不完整: ${tableName}.${columnName} = ${escapedDesc}`);
  }

  async getTableStats(tableName: string): Promise<{ dataSize: number; rowNum: number }> {
    try {
      // GBase 8a 兼容 MySQL 语法，使用 INFORMATION_SCHEMA.TABLES 获取统计
      const sql = `
        SELECT
          COALESCE(DATA_LENGTH + INDEX_LENGTH, 0) / 1024 AS dataSize,
          COALESCE(TABLE_ROWS, 0) AS rowNum
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}'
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
      logger.warn(`[GBase] 获取表统计信息失败: ${tableName}`, error);
      return { dataSize: 0, rowNum: 0 };
    }
  }
}
