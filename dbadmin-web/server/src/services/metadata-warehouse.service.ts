/**
 * 本地元数据仓库读写
 */
import { getDatabase } from '../db/sqlite.js';
import type { MetadataTableRow, MetadataColumnRow } from '../types/index.js';

interface MetadataTableDbRow {
  id: number;
  connection_id: number;
  source_server: string;
  source_database: string;
  table_name: string;
  table_desc: string | null;
  table_type: string | null;
  row_count: number | null;
  data_size_kb: number | null;
  sync_time: string;
}

interface MetadataColumnDbRow {
  id: number;
  table_id: number;
  column_order: number;
  column_name: string;
  column_desc: string | null;
  data_type: string;
  max_length: number | null;
  numeric_precision: number | null;
  numeric_scale: number | null;
  is_nullable: number;
  is_primary_key: number;
}

/**
 * 替换式写入:某连接 + 某表的信息整体覆盖,返回 tableId
 */
export function upsertTable(row: MetadataTableRow): number {
  const db = getDatabase();
  const existing = db.prepare(
    `SELECT id FROM metadata_tables WHERE connection_id = ? AND table_name = ?`
  ).get(row.connectionId, row.tableName) as { id: number } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE metadata_tables SET
        source_server = ?, source_database = ?, table_desc = ?, table_type = ?,
        row_count = ?, data_size_kb = ?, sync_time = ?
      WHERE id = ?
    `).run(
      row.sourceServer, row.sourceDatabase, row.tableDesc || null,
      row.tableType || null, row.rowCount ?? null, row.dataSizeKb ?? null,
      row.syncTime, existing.id
    );
    db.prepare(`DELETE FROM metadata_columns WHERE table_id = ?`).run(existing.id);
    return existing.id;
  }

  const r = db.prepare(`
    INSERT INTO metadata_tables
      (connection_id, source_server, source_database, table_name, table_desc,
       table_type, row_count, data_size_kb, sync_time)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    row.connectionId, row.sourceServer, row.sourceDatabase, row.tableName,
    row.tableDesc || null, row.tableType || null, row.rowCount ?? null,
    row.dataSizeKb ?? null, row.syncTime
  );
  return r.lastInsertRowid as number;
}

export function insertColumns(tableId: number, cols: Omit<MetadataColumnRow, 'id' | 'tableId'>[]): void {
  if (!cols.length) return;
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO metadata_columns
      (table_id, column_order, column_name, column_desc, data_type,
       max_length, numeric_precision, numeric_scale, is_nullable, is_primary_key)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMany = db.transaction((rows: typeof cols) => {
    for (const c of rows) {
      stmt.run(
        tableId, c.columnOrder, c.columnName, c.columnDesc || null,
        c.dataType, c.maxLength ?? null, c.numericPrecision ?? null,
        c.numericScale ?? null, c.isNullable ? 1 : 0, c.isPrimaryKey ? 1 : 0
      );
    }
  });
  insertMany(cols);
}

/**
 * 读取某组 connectionId 的全部表+列
 */
export function readByConnections(connectionIds: number[]): {
  table: MetadataTableRow;
  columns: MetadataColumnRow[];
}[] {
  if (!connectionIds.length) return [];
  const db = getDatabase();
  const placeholders = connectionIds.map(() => '?').join(',');
  const tables = db.prepare(
    `SELECT * FROM metadata_tables WHERE connection_id IN (${placeholders})`
  ).all(...connectionIds) as MetadataTableDbRow[];

  if (!tables.length) return [];

  const tableIds = tables.map(t => t.id);
  const colPlaceholders = tableIds.map(() => '?').join(',');
  const cols = db.prepare(
    `SELECT * FROM metadata_columns WHERE table_id IN (${colPlaceholders}) ORDER BY table_id, column_order`
  ).all(...tableIds) as MetadataColumnDbRow[];

  const colsByTable = new Map<number, MetadataColumnRow[]>();
  for (const c of cols) {
    const list = colsByTable.get(c.table_id) || [];
    list.push({
      id: c.id, tableId: c.table_id, columnOrder: c.column_order,
      columnName: c.column_name, columnDesc: c.column_desc || undefined,
      dataType: c.data_type, maxLength: c.max_length ?? undefined,
      numericPrecision: c.numeric_precision ?? undefined,
      numericScale: c.numeric_scale ?? undefined,
      isNullable: !!c.is_nullable, isPrimaryKey: !!c.is_primary_key,
    });
    colsByTable.set(c.table_id, list);
  }

  return tables.map(t => ({
    table: {
      id: t.id, connectionId: t.connection_id,
      sourceServer: t.source_server, sourceDatabase: t.source_database,
      tableName: t.table_name, tableDesc: t.table_desc || undefined,
      tableType: t.table_type || undefined,
      rowCount: t.row_count ?? undefined, dataSizeKb: t.data_size_kb ?? undefined,
      syncTime: t.sync_time,
    },
    columns: colsByTable.get(t.id) || [],
  }));
}
