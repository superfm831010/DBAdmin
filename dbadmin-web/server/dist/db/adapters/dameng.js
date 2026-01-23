/**
 * 达梦数据库适配器
 */
import { BaseAdapter } from './base.js';
import iconv from 'iconv-lite';
import { logger } from '../../utils/logger.js';
import { DEFAULT_PORTS } from './constants.js';
/**
 * 修复编码问题的中文字符串
 * 达梦 dmdb 驱动返回的字符串可能存在编码问题
 *
 * 乱码模式分析: "涓氬姟璁㈠崟琛�" -> "业务订单表"
 * UTF-8 编码的中文字节被错误地当作 GBK 解析了
 * 解决方案: 将字符串编码回 GBK 字节，再用 UTF-8 解码
 */
function fixEncoding(value) {
    if (typeof value === 'string' && value.length > 0) {
        // 检查是否只包含 ASCII，如果是则不需要转换
        if (/^[\x00-\x7f]*$/.test(value)) {
            return value;
        }
        try {
            // 将字符串编码为 GBK 字节
            const gbkBytes = iconv.encode(value, 'gbk');
            // 用 UTF-8 解码
            const decoded = gbkBytes.toString('utf8');
            // 验证解码后是有效的中文（允许末尾有替换字符）
            if (/[\u4e00-\u9fa5]/.test(decoded)) {
                // 去除末尾可能的乱码字符
                return decoded.replace(/[\ufffd?]+$/, '');
            }
        }
        catch {
            // 忽略错误
        }
        return value;
    }
    return value;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let dmModule = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDmDb() {
    if (!dmModule) {
        try {
            dmModule = await import('dmdb');
            if (dmModule.default) {
                dmModule = dmModule.default;
            }
        }
        catch {
            throw new Error('达梦驱动未安装，请安装 dmdb 包');
        }
    }
    return dmModule;
}
export class DamengAdapter extends BaseAdapter {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pool = null;
    constructor(connection) {
        super(connection);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getPool() {
        if (this.pool) {
            return this.pool;
        }
        const dm = await getDmDb();
        const user = this.connection.user || '';
        const password = this.connection.password || '';
        const host = this.connection.host;
        // 确保端口号为数字类型，空值使用默认端口
        const port = Number(this.connection.port) || DEFAULT_PORTS.dameng;
        const database = this.connection.database || '';
        // URL 编码用户名和密码（处理特殊字符）
        const encodedUser = encodeURIComponent(user);
        const encodedPassword = encodeURIComponent(password);
        // 达梦连接字符串格式，添加字符集设置
        // localCode: 0=GBK, 1=UTF-8, 2=EUC-KR
        let connectString = `dm://${encodedUser}:${encodedPassword}@${host}:${port}`;
        const params = [];
        if (database) {
            params.push(`schema=${database}`);
        }
        params.push('localCode=0'); // GBK 编码（达梦默认）
        if (params.length > 0) {
            connectString += '?' + params.join('&');
        }
        logger.info('达梦数据库连接中...', { host, port, database, user });
        try {
            const pool = await dm.createPool({
                connectString,
                poolMin: 1,
                poolMax: 10,
            });
            this.pool = pool;
            this.isConnected = true;
            logger.info('达梦数据库连接池创建成功', { host, port, database });
            return pool;
        }
        catch (error) {
            const err = error;
            logger.error('达梦数据库连接池创建失败', { host, port, database, error: err.message });
            throw new Error(`达梦数据库连接失败: ${err.message}`);
        }
    }
    async execute(sql) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let connection = null;
        const startTime = Date.now();
        try {
            const pool = await this.getPool();
            connection = await pool.getConnection();
            const result = await connection.execute(sql);
            // 达梦返回格式可能不同，需要适配
            let rows = [];
            if (result && result.rows) {
                const columns = result.metaData?.map((m) => m.name) || [];
                rows = result.rows.map((row) => {
                    const obj = {};
                    columns.forEach((col, i) => {
                        // 修复可能的编码问题
                        obj[col] = fixEncoding(row[i]);
                    });
                    return obj;
                });
            }
            const queryResult = this.formatResult(rows);
            queryResult.executionTime = Date.now() - startTime;
            return queryResult;
        }
        catch (error) {
            const err = error;
            throw new Error(`达梦查询失败: ${err.message}`);
        }
        finally {
            if (connection) {
                try {
                    await connection.close();
                }
                catch {
                    // 忽略关闭错误
                }
            }
        }
    }
    async close() {
        if (this.pool) {
            await this.pool.close();
            this.pool = null;
            this.isConnected = false;
        }
    }
    async testConnection() {
        const { host, port, database, user } = this.connection;
        logger.info('测试达梦数据库连接...', { host, port, database, user });
        try {
            await this.execute('SELECT 1 FROM DUAL');
            logger.info('达梦数据库连接测试成功', { host, port, database });
            return true;
        }
        catch (error) {
            const err = error;
            logger.error('达梦数据库连接测试失败', { host, port, database, error: err.message });
            // 抛出详细错误，而非仅返回 false
            throw new Error(`达梦数据库连接测试失败: ${err.message}`);
        }
    }
    async getTables() {
        const { host, port, database } = this.connection;
        logger.debug('获取达梦数据库表列表...', { host, port, database });
        // 使用 ALL_TABLES 查询指定 schema 的表
        // 如果配置了 database（schema），则按 OWNER 过滤；否则使用当前用户
        const ownerFilter = database ? `'${database}'` : 'USER';
        const sql = `
      SELECT
        t.TABLE_NAME as "tableName",
        t.OWNER as "tableSchema",
        'TABLE' as "tableType",
        c.COMMENTS as "tableDesc"
      FROM ALL_TABLES t
      LEFT JOIN ALL_TAB_COMMENTS c ON t.OWNER = c.OWNER AND t.TABLE_NAME = c.TABLE_NAME
      WHERE t.OWNER = ${ownerFilter}
      UNION ALL
      SELECT
        v.VIEW_NAME as "tableName",
        v.OWNER as "tableSchema",
        'VIEW' as "tableType",
        c.COMMENTS as "tableDesc"
      FROM ALL_VIEWS v
      LEFT JOIN ALL_TAB_COMMENTS c ON v.OWNER = c.OWNER AND v.VIEW_NAME = c.TABLE_NAME
      WHERE v.OWNER = ${ownerFilter}
      ORDER BY 1
    `;
        try {
            const result = await this.execute(sql);
            const tables = result.rows.map(row => ({
                tableName: row[0],
                tableSchema: row[1],
                tableType: row[2],
                tableDesc: row[3] || '',
            }));
            logger.info('获取达梦数据库表列表成功', { host, database, tableCount: tables.length });
            return tables;
        }
        catch (error) {
            const err = error;
            logger.error('获取达梦数据库表列表失败', { host, database, error: err.message });
            throw error;
        }
    }
    async getColumns(tableName) {
        const { database } = this.connection;
        // 使用 ALL_* 视图查询指定 schema 的列信息
        const ownerFilter = database ? `'${database}'` : 'USER';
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
        JOIN ALL_CONS_COLUMNS acc ON ac.OWNER = acc.OWNER AND ac.CONSTRAINT_NAME = acc.CONSTRAINT_NAME
        WHERE ac.CONSTRAINT_TYPE = 'P' AND ac.OWNER = ${ownerFilter}
      ) pk ON c.OWNER = pk.OWNER AND c.TABLE_NAME = pk.TABLE_NAME AND c.COLUMN_NAME = pk.COLUMN_NAME
      LEFT JOIN ALL_COL_COMMENTS cc
        ON c.OWNER = cc.OWNER AND c.TABLE_NAME = cc.TABLE_NAME AND c.COLUMN_NAME = cc.COLUMN_NAME
      WHERE c.TABLE_NAME = '${tableName}' AND c.OWNER = ${ownerFilter}
      ORDER BY c.COLUMN_ID
    `;
        const result = await this.execute(sql);
        return result.rows.map(row => ({
            columnName: row[0],
            dataType: row[1],
            maxLength: row[2],
            numericPrecision: row[3],
            numericScale: row[4],
            isNullable: Boolean(row[5]),
            isPrimaryKey: Boolean(row[6]),
            isIdentity: Boolean(row[7]),
            defaultValue: row[8],
            columnDesc: row[9] || '',
            ordinalPosition: row[10],
        }));
    }
    async updateTableDesc(tableName, desc) {
        const { database } = this.connection;
        const escapedDesc = desc.replace(/'/g, "''");
        const fullTableName = database ? `${database}.${tableName}` : tableName;
        await this.execute(`COMMENT ON TABLE ${fullTableName} IS '${escapedDesc}'`);
    }
    async updateColumnDesc(tableName, columnName, desc) {
        const { database } = this.connection;
        const escapedDesc = desc.replace(/'/g, "''");
        const fullTableName = database ? `${database}.${tableName}` : tableName;
        await this.execute(`COMMENT ON COLUMN ${fullTableName}.${columnName} IS '${escapedDesc}'`);
    }
    async getTableStats(tableName) {
        try {
            const { database } = this.connection;
            const ownerFilter = database ? `'${database}'` : 'USER';
            // 达梦类似 Oracle，使用系统表获取大小和行数
            const sql = `
        SELECT
          NVL((SELECT SUM(s.BYTES) / 1024 FROM ALL_SEGMENTS s WHERE s.SEGMENT_NAME = '${tableName}' AND s.OWNER = ${ownerFilter}), 0) AS "dataSize",
          NVL(t.NUM_ROWS, 0) AS "rowNum"
        FROM ALL_TABLES t
        WHERE t.TABLE_NAME = '${tableName}' AND t.OWNER = ${ownerFilter}
      `;
            const result = await this.execute(sql);
            if (result.rows.length > 0) {
                return {
                    dataSize: parseFloat(result.rows[0][0]) || 0,
                    rowNum: parseInt(result.rows[0][1], 10) || 0,
                };
            }
            return { dataSize: 0, rowNum: 0 };
        }
        catch (error) {
            logger.warn(`[达梦] 获取表统计信息失败: ${tableName}`, error);
            return { dataSize: 0, rowNum: 0 };
        }
    }
}
//# sourceMappingURL=dameng.js.map