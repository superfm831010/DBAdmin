/**
 * 导出服务
 */
import path from 'path';
import fs from 'fs';
import ExcelJS from 'exceljs';
import * as mssqlModule from 'mssql';
import { config } from '../config/index.js';
import { getDatabase } from '../db/sqlite.js';
import { getConnectionById, getConnectionWithPassword } from './connection.service.js';
import { getSystemById, getSystemDatabases } from './system.service.js';
import { getTables, getColumns } from './metadata.service.js';
import { createAdapter } from '../db/adapters/index.js';
import { logger } from '../utils/logger.js';
// 处理 ESM/CJS 兼容性
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sql = mssqlModule.default || mssqlModule;
// ============ 文件名生成工具函数 ============
/**
 * 格式化日期为 YYYYMMDD 格式
 */
function formatDateForFileName() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
}
/**
 * 获取当天的下一个流水号（001-999）
 */
function getNextSequence() {
    const db = getDatabase();
    const today = formatDateForFileName();
    // 尝试获取今天的记录
    const selectStmt = db.prepare('SELECT last_seq FROM export_sequence WHERE export_date = ?');
    const row = selectStmt.get(today);
    let nextSeq;
    if (row) {
        // 更新序号
        nextSeq = row.last_seq + 1;
        const updateStmt = db.prepare('UPDATE export_sequence SET last_seq = ? WHERE export_date = ?');
        updateStmt.run(nextSeq, today);
    }
    else {
        // 插入新记录
        nextSeq = 1;
        const insertStmt = db.prepare('INSERT INTO export_sequence (export_date, last_seq) VALUES (?, ?)');
        insertStmt.run(today, nextSeq);
    }
    return String(nextSeq).padStart(3, '0');
}
/**
 * 清理文件名中的特殊字符
 */
function sanitizeForFileName(name) {
    // 替换文件系统不允许的字符: \ / : * ? " < > |
    return name.replace(/[\\/:*?"<>|]/g, '_').trim();
}
/**
 * 生成系统导出文件名
 * 格式: {系统代码}_{YYYYMMDD}_{序号}.{ext}
 */
function generateSystemExportFileName(system, format) {
    const ext = format === 'excel' ? 'xlsx' : 'md';
    const dateStr = formatDateForFileName();
    const seq = getNextSequence();
    const systemCode = sanitizeForFileName(system.code);
    return `${systemCode}_${dateStr}_${seq}.${ext}`;
}
/**
 * 生成连接导出文件名
 * 单连接: {连接显示名}_{YYYYMMDD}_{序号}.{ext}
 * 多连接: Multi_{数量}DB_{YYYYMMDD}_{序号}.{ext}
 */
function generateConnectionExportFileName(connections, format) {
    const ext = format === 'excel' ? 'xlsx' : 'md';
    const dateStr = formatDateForFileName();
    const seq = getNextSequence();
    if (connections.length === 1) {
        const conn = connections[0];
        const connName = sanitizeForFileName(conn.displayName || conn.name);
        return `${connName}_${dateStr}_${seq}.${ext}`;
    }
    else {
        return `Multi_${connections.length}DB_${dateStr}_${seq}.${ext}`;
    }
}
// ============ 导出功能 ============
/**
 * 导出为 Excel（同步版本，保留兼容）
 */
export async function exportToExcel(connectionIds, tableNames, system) {
    return exportToExcelAsync(connectionIds, tableNames, system);
}
/**
 * 导出为 Excel（异步版本，支持进度回调）
 */
export async function exportToExcelAsync(connectionIds, tableNames, system, onProgress) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'DBAdmin';
    workbook.created = new Date();
    // 收集连接信息用于生成文件名
    const connections = [];
    // 第一遍：统计总表数
    let totalTables = 0;
    const connectionTables = new Map();
    for (const connId of connectionIds) {
        const conn = getConnectionById(connId);
        if (!conn)
            continue;
        connections.push(conn);
        let tables = await getTables(connId);
        if (tableNames && tableNames.length > 0) {
            tables = tables.filter(t => tableNames.includes(t.tableName));
        }
        connectionTables.set(connId, tables);
        totalTables += tables.length;
    }
    // 第二遍：处理并生成进度
    let processedTables = 0;
    for (const connId of connectionIds) {
        const conn = getConnectionById(connId);
        if (!conn)
            continue;
        const tables = connectionTables.get(connId) || [];
        // 为每个连接创建一个工作表
        const sheetName = sanitizeSheetName(conn.displayName || conn.name);
        const sheet = workbook.addWorksheet(sheetName);
        // 添加连接信息
        sheet.addRow(['数据库连接信息']);
        sheet.addRow(['名称', conn.name]);
        sheet.addRow(['类型', conn.type]);
        sheet.addRow(['服务器', conn.host]);
        sheet.addRow(['数据库', conn.database || '-']);
        sheet.addRow([]);
        // 遍历每个表
        for (const table of tables) {
            // 报告进度
            if (onProgress) {
                onProgress(processedTables, totalTables, table.tableName);
            }
            // 表信息
            sheet.addRow([`表名: ${table.tableName}`]);
            sheet.addRow([`描述: ${table.tableDesc || '-'}`]);
            sheet.addRow([`类型: ${table.tableType || 'TABLE'}`]);
            sheet.addRow([]);
            // 列信息标题
            const headerRow = sheet.addRow([
                '序号',
                '列名',
                '数据类型',
                '长度',
                '可空',
                '主键',
                '默认值',
                '描述',
            ]);
            // 设置标题样式
            headerRow.eachCell(cell => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF4472C4' },
                };
                cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
                cell.alignment = { horizontal: 'center' };
            });
            // 获取列信息
            const columns = await getColumns(connId, table.tableName);
            for (const col of columns) {
                sheet.addRow([
                    col.ordinalPosition,
                    col.columnName,
                    formatDataType(col),
                    col.maxLength || '-',
                    col.isNullable ? '是' : '否',
                    col.isPrimaryKey ? '是' : '否',
                    col.defaultValue || '-',
                    col.columnDesc || '-',
                ]);
            }
            sheet.addRow([]);
            sheet.addRow([]);
            processedTables++;
        }
        // 调整列宽
        sheet.columns.forEach(column => {
            column.width = 15;
        });
    }
    // 最终进度
    if (onProgress) {
        onProgress(totalTables, totalTables, '');
    }
    // 生成文件名
    const fileName = system
        ? generateSystemExportFileName(system, 'excel')
        : generateConnectionExportFileName(connections, 'excel');
    const filePath = path.join(config.exportDir, fileName);
    // 保存文件
    await workbook.xlsx.writeFile(filePath);
    return fileName;
}
/**
 * 导出为 Markdown（同步版本，保留兼容）
 */
export async function exportToMarkdown(connectionIds, tableNames, system) {
    return exportToMarkdownAsync(connectionIds, tableNames, system);
}
/**
 * 导出为 Markdown（异步版本，支持进度回调）
 */
export async function exportToMarkdownAsync(connectionIds, tableNames, system, onProgress) {
    let markdown = '# 数据库结构文档\n\n';
    markdown += `生成时间: ${new Date().toLocaleString()}\n\n`;
    // 收集连接信息用于生成文件名
    const connections = [];
    // 第一遍：统计总表数
    let totalTables = 0;
    const connectionTables = new Map();
    for (const connId of connectionIds) {
        const conn = getConnectionById(connId);
        if (!conn)
            continue;
        connections.push(conn);
        let tables = await getTables(connId);
        if (tableNames && tableNames.length > 0) {
            tables = tables.filter(t => tableNames.includes(t.tableName));
        }
        connectionTables.set(connId, tables);
        totalTables += tables.length;
    }
    // 第二遍：处理并生成进度
    let processedTables = 0;
    for (const connId of connectionIds) {
        const conn = getConnectionById(connId);
        if (!conn)
            continue;
        const tables = connectionTables.get(connId) || [];
        markdown += `## ${conn.displayName || conn.name}\n\n`;
        markdown += `- **类型**: ${conn.type}\n`;
        markdown += `- **服务器**: ${conn.host}\n`;
        markdown += `- **数据库**: ${conn.database || '-'}\n\n`;
        for (const table of tables) {
            // 报告进度
            if (onProgress) {
                onProgress(processedTables, totalTables, table.tableName);
            }
            markdown += `### ${table.tableName}\n\n`;
            if (table.tableDesc) {
                markdown += `${table.tableDesc}\n\n`;
            }
            // 获取列信息
            const columns = await getColumns(connId, table.tableName);
            markdown += '| 序号 | 列名 | 数据类型 | 可空 | 主键 | 描述 |\n';
            markdown += '|------|------|----------|------|------|------|\n';
            for (const col of columns) {
                markdown += `| ${col.ordinalPosition} `;
                markdown += `| ${col.columnName} `;
                markdown += `| ${formatDataType(col)} `;
                markdown += `| ${col.isNullable ? '是' : '否'} `;
                markdown += `| ${col.isPrimaryKey ? '是' : '否'} `;
                markdown += `| ${col.columnDesc || '-'} |\n`;
            }
            markdown += '\n';
            processedTables++;
        }
    }
    // 最终进度
    if (onProgress) {
        onProgress(totalTables, totalTables, '');
    }
    // 生成文件名
    const fileName = system
        ? generateSystemExportFileName(system, 'markdown')
        : generateConnectionExportFileName(connections, 'markdown');
    const filePath = path.join(config.exportDir, fileName);
    // 保存文件
    fs.writeFileSync(filePath, markdown, 'utf-8');
    return fileName;
}
/**
 * 批量导出系统所有数据库
 */
export async function exportSystemDatabases(systemId, format) {
    const system = getSystemById(systemId);
    if (!system) {
        throw new Error('系统不存在');
    }
    const databases = getSystemDatabases(systemId);
    if (databases.length === 0) {
        throw new Error('该系统没有关联的数据库');
    }
    const connectionIds = databases.map(db => db.id);
    if (format === 'excel') {
        return exportToExcel(connectionIds, undefined, system);
    }
    else {
        return exportToMarkdown(connectionIds, undefined, system);
    }
}
/**
 * 获取导出历史
 */
export function getExportHistory(limit = 50) {
    const db = getDatabase();
    const stmt = db.prepare(`
    SELECT * FROM export_history
    ORDER BY created_at DESC
    LIMIT ?
  `);
    const rows = stmt.all(limit);
    return rows.map(row => ({
        id: row.id,
        exportType: row.export_type,
        connectionIds: row.connection_ids,
        systemId: row.system_id || undefined,
        fileName: row.file_name || undefined,
        status: row.status || undefined,
        createdAt: row.created_at,
    }));
}
/**
 * 记录导出历史
 */
function recordExportHistory(exportType, connectionIds, systemId, fileName) {
    const db = getDatabase();
    const stmt = db.prepare(`
    INSERT INTO export_history (export_type, connection_ids, system_id, file_name, status)
    VALUES (?, ?, ?, ?, 'completed')
  `);
    stmt.run(exportType, JSON.stringify(connectionIds), systemId, fileName);
}
/**
 * 格式化数据类型
 */
function formatDataType(col) {
    let type = col.dataType;
    if (col.maxLength && col.maxLength > 0) {
        type += `(${col.maxLength})`;
    }
    else if (col.numericPrecision) {
        if (col.numericScale) {
            type += `(${col.numericPrecision},${col.numericScale})`;
        }
        else {
            type += `(${col.numericPrecision})`;
        }
    }
    return type;
}
/**
 * 清理工作表名称
 */
function sanitizeSheetName(name) {
    // Excel 工作表名最长 31 字符，不能包含 : \ / ? * [ ]
    return name.replace(/[:\\/?*\[\]]/g, '_').slice(0, 31);
}
// ============ 导出到配置表功能 ============
/**
 * 解析连接字符串
 * 格式: Data Source=IP;Initial Catalog=DBName;User Id=user;Password=pwd
 */
function parseConnectionString(connStr) {
    if (!connStr)
        return null;
    const parts = {};
    connStr.split(';').forEach(part => {
        const [key, ...valueParts] = part.split('=');
        if (key && valueParts.length > 0) {
            parts[key.trim().toLowerCase()] = valueParts.join('=').trim();
        }
    });
    const server = parts['data source'] || parts['server'];
    const database = parts['initial catalog'] || parts['database'];
    const user = parts['user id'] || parts['uid'] || parts['user'];
    const password = parts['password'] || parts['pwd'];
    if (!server || !database)
        return null;
    return {
        server,
        database,
        user,
        password,
        options: {
            encrypt: true,
            trustServerCertificate: true,
            cryptoCredentialsDetails: {
                minVersion: 'TLSv1',
                ciphers: 'DEFAULT:@SECLEVEL=0'
            },
        },
        connectionTimeout: 30000,
        requestTimeout: 60000,
    };
}
/**
 * 导出到配置表（异步版本，支持进度回调）
 */
export async function exportToConfigTableAsync(connectionIds, tableNames, onProgress) {
    const result = {
        successCount: 0,
        failCount: 0,
        totalRecords: 0,
        failures: [],
    };
    // 检查环境变量配置
    if (!config.tableExportConnStr) {
        throw new Error('导出目标数据库未配置，请在 .env 中设置 TABLE_EXPORT_CONN_STR');
    }
    const targetConfig = parseConnectionString(config.tableExportConnStr);
    if (!targetConfig) {
        throw new Error('导出目标数据库连接字符串格式错误');
    }
    logger.info('[导出到配置表] 开始导出', {
        connectionIds,
        tableNames,
        targetServer: targetConfig.server,
        targetDatabase: targetConfig.database,
    });
    let targetPool = null;
    try {
        // 连接目标数据库
        targetPool = new sql.ConnectionPool(targetConfig);
        await targetPool.connect();
        logger.info('[导出到配置表] 已连接目标数据库');
        // 清空目标表
        await targetPool.request().query('DELETE FROM ZCB_TableInfo');
        logger.info('[导出到配置表] 已清空目标表');
        // 第一遍：统计总表数
        let totalTables = 0;
        const connectionTables = new Map();
        for (const connId of connectionIds) {
            const conn = getConnectionById(connId);
            if (!conn)
                continue;
            let tables = await getTables(connId);
            if (tableNames && tableNames.length > 0) {
                tables = tables.filter(t => tableNames.includes(t.tableName));
            }
            connectionTables.set(connId, tables);
            totalTables += tables.length;
        }
        // 第二遍：处理并插入数据
        let processedTables = 0;
        for (const connId of connectionIds) {
            const conn = getConnectionWithPassword(connId);
            if (!conn)
                continue;
            const tables = connectionTables.get(connId) || [];
            const adapter = createAdapter(conn);
            for (const table of tables) {
                // 报告进度
                if (onProgress) {
                    onProgress(processedTables, totalTables, table.tableName);
                }
                try {
                    // 获取表统计信息
                    const stats = await adapter.getTableStats(table.tableName);
                    // 获取列信息
                    const columns = await getColumns(connId, table.tableName);
                    // 批量插入记录
                    for (const col of columns) {
                        try {
                            const request = targetPool.request();
                            // 使用参数化查询防止 SQL 注入
                            request.input('Server', sql.NVarChar(200), conn.host);
                            request.input('DbName', sql.NVarChar(100), conn.database || '');
                            request.input('TableName', sql.NVarChar(100), table.tableName);
                            request.input('TableDesc', sql.NVarChar(100), table.tableDesc || '');
                            request.input('ColName', sql.NVarChar(100), col.columnName);
                            request.input('ColDesc', sql.NVarChar(200), col.columnDesc || '');
                            request.input('DataSize', sql.Numeric(18, 2), stats.dataSize);
                            request.input('RowNum', sql.Numeric(18, 0), stats.rowNum);
                            request.input('ColType', sql.NVarChar(100), col.dataType);
                            request.input('ColTypeDesc', sql.NVarChar(100), col.dataType);
                            request.input('ColLength', sql.Numeric(18, 0), col.maxLength || col.numericPrecision || 0);
                            request.input('ColScale', sql.Numeric(18, 0), col.numericScale || 0);
                            await request.query(`
                INSERT INTO ZCB_TableInfo (
                  Server, DbName, TableName, TableDesc, ColName, ColDesc,
                  DataSize, RowNum, ColType, ColTypeDesc, ColLength, ColScale
                ) VALUES (
                  @Server, @DbName, @TableName, @TableDesc, @ColName, @ColDesc,
                  @DataSize, @RowNum, @ColType, @ColTypeDesc, @ColLength, @ColScale
                )
              `);
                            result.totalRecords++;
                        }
                        catch (colError) {
                            const err = colError;
                            logger.warn(`[导出到配置表] 插入列记录失败: ${table.tableName}.${col.columnName}`, err.message);
                        }
                    }
                    result.successCount++;
                }
                catch (tableError) {
                    const err = tableError;
                    result.failCount++;
                    result.failures.push({
                        server: conn.host,
                        dbName: conn.database || '',
                        tableName: table.tableName,
                        error: err.message,
                    });
                    logger.warn(`[导出到配置表] 处理表失败: ${table.tableName}`, err.message);
                }
                processedTables++;
            }
        }
        // 最终进度
        if (onProgress) {
            onProgress(totalTables, totalTables, '');
        }
        logger.info('[导出到配置表] 导出完成', {
            successCount: result.successCount,
            failCount: result.failCount,
            totalRecords: result.totalRecords,
        });
        return result;
    }
    catch (error) {
        const err = error;
        logger.error('[导出到配置表] 导出失败', err.message);
        throw err;
    }
    finally {
        if (targetPool) {
            try {
                await targetPool.close();
            }
            catch {
                // 忽略关闭错误
            }
        }
    }
}
/**
 * 导出到配置表（同步版本，保留兼容）
 */
export async function exportToConfigTable(connectionIds, tableNames) {
    return exportToConfigTableAsync(connectionIds, tableNames);
}
/**
 * 配置表导出 V2（每个连接可指定不同的表）
 */
export async function exportToConfigTableV2Async(connections, onProgress) {
    const result = {
        successCount: 0,
        failCount: 0,
        totalRecords: 0,
        failures: [],
    };
    // 检查环境变量配置
    if (!config.tableExportConnStr) {
        throw new Error('导出目标数据库未配置，请在 .env 中设置 TABLE_EXPORT_CONN_STR');
    }
    const targetConfig = parseConnectionString(config.tableExportConnStr);
    if (!targetConfig) {
        throw new Error('导出目标数据库连接字符串格式错误');
    }
    logger.info('[导出到配置表V2] 开始导出', {
        connections: connections.map(c => ({ connectionId: c.connectionId, tableCount: c.tableNames?.length })),
        targetServer: targetConfig.server,
        targetDatabase: targetConfig.database,
    });
    let targetPool = null;
    try {
        // 连接目标数据库
        targetPool = new sql.ConnectionPool(targetConfig);
        await targetPool.connect();
        logger.info('[导出到配置表V2] 已连接目标数据库');
        // 清空目标表
        await targetPool.request().query('DELETE FROM ZCB_TableInfo');
        logger.info('[导出到配置表V2] 已清空目标表');
        // 第一遍：统计总表数
        let totalTables = 0;
        const connectionTables = new Map();
        for (const connConfig of connections) {
            const conn = getConnectionById(connConfig.connectionId);
            if (!conn)
                continue;
            let tables = await getTables(connConfig.connectionId);
            if (connConfig.tableNames && connConfig.tableNames.length > 0) {
                tables = tables.filter(t => connConfig.tableNames.includes(t.tableName));
            }
            connectionTables.set(connConfig.connectionId, tables);
            totalTables += tables.length;
        }
        // 第二遍：处理并插入数据
        let processedTables = 0;
        for (const connConfig of connections) {
            const conn = getConnectionWithPassword(connConfig.connectionId);
            if (!conn)
                continue;
            const tables = connectionTables.get(connConfig.connectionId) || [];
            const adapter = createAdapter(conn);
            for (const table of tables) {
                // 报告进度
                if (onProgress) {
                    onProgress(processedTables, totalTables, table.tableName);
                }
                try {
                    // 获取表统计信息
                    const stats = await adapter.getTableStats(table.tableName);
                    // 获取列信息
                    const columns = await getColumns(connConfig.connectionId, table.tableName);
                    // 批量插入记录
                    for (const col of columns) {
                        try {
                            const request = targetPool.request();
                            // 使用参数化查询防止 SQL 注入
                            request.input('Server', sql.NVarChar(200), conn.host);
                            request.input('DbName', sql.NVarChar(100), conn.database || '');
                            request.input('TableName', sql.NVarChar(100), table.tableName);
                            request.input('TableDesc', sql.NVarChar(100), table.tableDesc || '');
                            request.input('ColName', sql.NVarChar(100), col.columnName);
                            request.input('ColDesc', sql.NVarChar(200), col.columnDesc || '');
                            request.input('DataSize', sql.Numeric(18, 2), stats.dataSize);
                            request.input('RowNum', sql.Numeric(18, 0), stats.rowNum);
                            request.input('ColType', sql.NVarChar(100), col.dataType);
                            request.input('ColTypeDesc', sql.NVarChar(100), col.dataType);
                            request.input('ColLength', sql.Numeric(18, 0), col.maxLength || col.numericPrecision || 0);
                            request.input('ColScale', sql.Numeric(18, 0), col.numericScale || 0);
                            await request.query(`
                INSERT INTO ZCB_TableInfo (
                  Server, DbName, TableName, TableDesc, ColName, ColDesc,
                  DataSize, RowNum, ColType, ColTypeDesc, ColLength, ColScale
                ) VALUES (
                  @Server, @DbName, @TableName, @TableDesc, @ColName, @ColDesc,
                  @DataSize, @RowNum, @ColType, @ColTypeDesc, @ColLength, @ColScale
                )
              `);
                            result.totalRecords++;
                        }
                        catch (colError) {
                            const err = colError;
                            logger.warn(`[导出到配置表V2] 插入列记录失败: ${table.tableName}.${col.columnName}`, err.message);
                        }
                    }
                    result.successCount++;
                }
                catch (tableError) {
                    const err = tableError;
                    result.failCount++;
                    result.failures.push({
                        server: conn.host,
                        dbName: conn.database || '',
                        tableName: table.tableName,
                        error: err.message,
                    });
                    logger.warn(`[导出到配置表V2] 处理表失败: ${table.tableName}`, err.message);
                }
                processedTables++;
            }
        }
        // 最终进度
        if (onProgress) {
            onProgress(totalTables, totalTables, '');
        }
        logger.info('[导出到配置表V2] 导出完成', {
            successCount: result.successCount,
            failCount: result.failCount,
            totalRecords: result.totalRecords,
        });
        return result;
    }
    catch (error) {
        const err = error;
        logger.error('[导出到配置表V2] 导出失败', err.message);
        throw err;
    }
    finally {
        if (targetPool) {
            try {
                await targetPool.close();
            }
            catch {
                // 忽略关闭错误
            }
        }
    }
}
//# sourceMappingURL=export.service.js.map