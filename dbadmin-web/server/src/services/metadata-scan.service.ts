/**
 * 元数据扫描任务主体
 */
import { createAdapter } from '../db/adapters/index.js';
import { getConnectionWithPassword } from './connection.service.js';
import { upsertTable, insertColumns } from './metadata-warehouse.service.js';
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
  let scannedTables = 0;

  // 先估总表数
  let totalTables = 0;
  for (const connId of connectionIds) {
    try {
      const conn = getConnectionWithPassword(connId);
      if (!conn) { errors.push(`连接 ${connId} 不存在`); continue; }
      const adapter = await createAdapter(conn);
      const tables = await adapter.getTables();
      totalTables += tables.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`连接 ${connId} 枚举表失败: ${msg}`);
    }
  }
  progress.setTotal(totalTables);

  // 实际扫描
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
            dataSizeKb: undefined,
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
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          errors.push(`连接 ${connId} 表 ${t.tableName} 扫描失败: ${msg}`);
          logger.error('scan table error', { connId, table: t.tableName, err: msg });
          progress.increment();
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`连接 ${connId} 扫描失败: ${msg}`);
    }
  }

  return { scannedTables, errors };
}
