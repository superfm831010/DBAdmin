/**
 * Oracle 数据库适配器
 */
import { BaseAdapter } from './base.js';
import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
import { logger } from '../../utils/logger.js';
import { DEFAULT_PORTS } from './constants.js';

type OracleModule = typeof import('oracledb');
let oracleModule: OracleModule | null = null;

async function getOracleDb(): Promise<OracleModule> {
  if (!oracleModule) {
    try {
      const imported = await import('oracledb');
      const mod = imported as unknown as { default?: OracleModule };
      oracleModule = (mod.default || imported) as OracleModule;
    } catch {
      throw new Error('Oracle 驱动未安装，请安装 oracledb 包');
    }
  }
  return oracleModule;
}

export class OracleAdapter extends BaseAdapter {
  private pool: import('oracledb').Pool | null = null;

  constructor(connection: DatabaseConnection) {
    super(connection);
  }

  private async getPool(): Promise<import('oracledb').Pool> {
    if (this.pool) {
      return this.pool;
    }

    const db = await getOracleDb();

    const host = this.connection.host;
    // 确保端口号为数字类型，空值使用默认端口
    const port = Number(this.connection.port) || DEFAULT_PORTS.oracle;
    const database = this.connection.database || '';
    const user = this.connection.user || '';

    const connectString = database
      ? `${host}:${port}/${database}`
      : `${host}:${port}`;

    logger.info('Oracle 数据库连接中...', { host, port, database, user });

    try {
      const pool = await db.createPool({
        user,
        password: this.connection.password || '',
        connectString,
        poolMin: 0,
        poolMax: 10,
        poolIncrement: 1,
      });

      this.pool = pool;
      this.isConnected = true;
      logger.info('Oracle 数据库连接池创建成功', { host, port, database });
      return pool;
    } catch (error) {
      const err = error as Error;
      logger.error('Oracle 数据库连接池创建失败', { host, port, database, error: err.message });
      throw new Error(`Oracle 数据库连接失败: ${err.message}`);
    }
  }

  async execute(sql: string): Promise<QueryResult> {
    let connection: import('oracledb').Connection | null = null;
    const startTime = Date.now();

    try {
      const pool = await this.getPool();
      const db = await getOracleDb();

      connection = await pool.getConnection();

      const result = await connection.execute(sql, [], {
        outFormat: db.OUT_FORMAT_OBJECT,
        maxRows: 10000,
      });

      const rows = (result.rows || []) as unknown as Record<string, unknown>[];
      const queryResult = this.formatResult(rows);
      queryResult.executionTime = Date.now() - startTime;
      return queryResult;
    } catch (error) {
      const err = error as Error;
      throw new Error(`Oracle 查询失败: ${err.message}`);
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch {
          // 忽略关闭错误
        }
      }
    }
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close(0);
      this.pool = null;
      this.isConnected = false;
    }
  }

  async testConnection(): Promise<boolean> {
    const { host, port, database, user } = this.connection;
    logger.info('测试 Oracle 数据库连接...', { host, port, database, user });

    try {
      await this.execute('SELECT 1 FROM DUAL');
      logger.info('Oracle 数据库连接测试成功', { host, port, database });
      return true;
    } catch (error) {
      const err = error as Error;
      logger.error('Oracle 数据库连接测试失败', { host, port, database, error: err.message });
      // 抛出详细错误，而非仅返回 false
      throw new Error(`Oracle 数据库连接测试失败: ${err.message}`);
    }
  }

  async getTables(): Promise<TableInfo[]> {
    const sql = `
      SELECT
        t.TABLE_NAME as "tableName",
        t.OWNER as "tableSchema",
        'TABLE' as "tableType",
        c.COMMENTS as "tableDesc"
      FROM ALL_TABLES t
      LEFT JOIN ALL_TAB_COMMENTS c
        ON t.OWNER = c.OWNER AND t.TABLE_NAME = c.TABLE_NAME
      WHERE t.OWNER = USER
      UNION ALL
      SELECT
        v.VIEW_NAME as "tableName",
        v.OWNER as "tableSchema",
        'VIEW' as "tableType",
        c.COMMENTS as "tableDesc"
      FROM ALL_VIEWS v
      LEFT JOIN ALL_TAB_COMMENTS c
        ON v.OWNER = c.OWNER AND v.VIEW_NAME = c.TABLE_NAME
      WHERE v.OWNER = USER
      ORDER BY "tableName"
    `;

    const result = await this.execute(sql);
    return result.rows.map(row => ({
      tableName: row[0] as string,
      tableSchema: row[1] as string,
      tableType: row[2] as string,
      tableDesc: row[3] as string || '',
    }));
  }

  async getColumns(tableName: string): Promise<ColumnInfo[]> {
    const sql = `
      SELECT
        c.COLUMN_NAME as "columnName",
        c.DATA_TYPE as "dataType",
        c.DATA_LENGTH as "maxLength",
        c.DATA_PRECISION as "numericPrecision",
        c.DATA_SCALE as "numericScale",
        CASE WHEN c.NULLABLE = 'Y' THEN 1 ELSE 0 END as "isNullable",
        CASE WHEN pk.COLUMN_NAME IS NOT NULL THEN 1 ELSE 0 END as "isPrimaryKey",
        0 as "isIdentity",
        c.DATA_DEFAULT as "defaultValue",
        cc.COMMENTS as "columnDesc",
        c.COLUMN_ID as "ordinalPosition"
      FROM ALL_TAB_COLUMNS c
      LEFT JOIN (
        SELECT acc.OWNER, acc.TABLE_NAME, acc.COLUMN_NAME
        FROM ALL_CONSTRAINTS ac
        JOIN ALL_CONS_COLUMNS acc ON ac.CONSTRAINT_NAME = acc.CONSTRAINT_NAME
        WHERE ac.CONSTRAINT_TYPE = 'P' AND ac.OWNER = USER
      ) pk ON c.OWNER = pk.OWNER AND c.TABLE_NAME = pk.TABLE_NAME AND c.COLUMN_NAME = pk.COLUMN_NAME
      LEFT JOIN ALL_COL_COMMENTS cc
        ON c.OWNER = cc.OWNER AND c.TABLE_NAME = cc.TABLE_NAME AND c.COLUMN_NAME = cc.COLUMN_NAME
      WHERE c.TABLE_NAME = '${tableName}' AND c.OWNER = USER
      ORDER BY c.COLUMN_ID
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
    await this.execute(`COMMENT ON TABLE ${tableName} IS '${escapedDesc}'`);
  }

  async updateColumnDesc(tableName: string, columnName: string, desc: string): Promise<void> {
    const escapedDesc = desc.replace(/'/g, "''");
    await this.execute(`COMMENT ON COLUMN ${tableName}.${columnName} IS '${escapedDesc}'`);
  }

  async getTableStats(tableName: string): Promise<{ dataSize: number; rowNum: number }> {
    try {
      // 使用 USER_SEGMENTS 获取表大小，USER_TABLES 获取行数
      const sql = `
        SELECT
          NVL((SELECT SUM(s.BYTES) / 1024 FROM USER_SEGMENTS s WHERE s.SEGMENT_NAME = '${tableName}'), 0) AS "dataSize",
          NVL(t.NUM_ROWS, 0) AS "rowNum"
        FROM USER_TABLES t
        WHERE t.TABLE_NAME = '${tableName}'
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
      logger.warn(`[Oracle] 获取表统计信息失败: ${tableName}`, error);
      return { dataSize: 0, rowNum: 0 };
    }
  }
}
