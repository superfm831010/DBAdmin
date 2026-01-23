/**
 * 元数据服务
 */
import { createAdapter } from '../db/adapters/index.js';
import { getConnectionWithPassword } from './connection.service.js';
import type { TableInfo, ColumnInfo, DatabaseConnection } from '../types/index.js';

/**
 * 获取连接的适配器
 */
async function getAdapterForConnection(connectionId: number) {
  const conn = getConnectionWithPassword(connectionId);
  if (!conn) {
    throw new Error('连接不存在');
  }
  return createAdapter(conn);
}

/**
 * 获取表列表
 */
export async function getTables(connectionId: number, keyword?: string): Promise<TableInfo[]> {
  const adapter = await getAdapterForConnection(connectionId);
  let tables = await adapter.getTables();

  // 关键字过滤
  if (keyword) {
    const lowerKeyword = keyword.toLowerCase();
    tables = tables.filter(
      t =>
        t.tableName.toLowerCase().includes(lowerKeyword) ||
        (t.tableDesc && t.tableDesc.toLowerCase().includes(lowerKeyword))
    );
  }

  return tables;
}

/**
 * 获取表详情（含列信息）
 */
export async function getTableDetail(
  connectionId: number,
  tableName: string
): Promise<{ table: TableInfo; columns: ColumnInfo[] }> {
  const adapter = await getAdapterForConnection(connectionId);

  // 获取表信息
  const tables = await adapter.getTables();
  const table = tables.find(t => t.tableName === tableName);

  if (!table) {
    throw new Error(`表 ${tableName} 不存在`);
  }

  // 获取列信息
  const columns = await adapter.getColumns(tableName);

  return { table, columns };
}

/**
 * 获取列信息
 */
export async function getColumns(connectionId: number, tableName: string): Promise<ColumnInfo[]> {
  const adapter = await getAdapterForConnection(connectionId);
  return adapter.getColumns(tableName);
}

/**
 * 更新表描述
 */
export async function updateTableDescription(
  connectionId: number,
  tableName: string,
  description: string
): Promise<void> {
  const adapter = await getAdapterForConnection(connectionId);
  await adapter.updateTableDesc(tableName, description);
}

/**
 * 更新列描述
 */
export async function updateColumnDescription(
  connectionId: number,
  tableName: string,
  columnName: string,
  description: string
): Promise<void> {
  const adapter = await getAdapterForConnection(connectionId);
  await adapter.updateColumnDesc(tableName, columnName, description);
}

/**
 * 执行自定义 SQL（只读查询）
 */
export async function executeQuery(connectionId: number, sql: string) {
  // 简单的安全检查：只允许 SELECT 语句
  const trimmedSql = sql.trim().toUpperCase();
  if (!trimmedSql.startsWith('SELECT')) {
    throw new Error('只允许执行 SELECT 查询');
  }

  const adapter = await getAdapterForConnection(connectionId);
  return adapter.execute(sql);
}

/**
 * 获取多个表的元数据
 */
export async function getMultipleTablesMetadata(
  connectionId: number,
  tableNames: string[]
): Promise<Array<{ table: TableInfo; columns: ColumnInfo[] }>> {
  const results: Array<{ table: TableInfo; columns: ColumnInfo[] }> = [];

  for (const tableName of tableNames) {
    try {
      const detail = await getTableDetail(connectionId, tableName);
      results.push(detail);
    } catch (error) {
      console.error(`获取表 ${tableName} 元数据失败:`, error);
    }
  }

  return results;
}

/**
 * 获取连接的所有表元数据
 */
export async function getAllTablesMetadata(
  connectionId: number
): Promise<Array<{ table: TableInfo; columns: ColumnInfo[] }>> {
  const tables = await getTables(connectionId);
  const tableNames = tables.map(t => t.tableName);
  return getMultipleTablesMetadata(connectionId, tableNames);
}
