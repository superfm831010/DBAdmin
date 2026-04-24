/**
 * 按 (Server, DbName) 去重生成增量 DELETE SQL
 */
import type { AssetRow, AssetExportTargetTable } from '../types/index.js';

export function buildIncrementalDeleteSql(
  targetTable: AssetExportTargetTable,
  rows: AssetRow[]
): { sql: string; params: string[] } | null {
  if (!rows.length) return null;

  const seen = new Set<string>();
  const uniq: { server: string; db: string }[] = [];
  for (const r of rows) {
    const key = `${r.Server}||${r.DbName}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniq.push({ server: r.Server, db: r.DbName });
    }
  }

  const table = targetTable === 'HPHG' ? 'ZCB_TableInfo_HPHG' : 'ZCB_TableInfo_HGZS';
  const clauses = uniq.map(() => `([Server] = ? AND [DbName] = ?)`);
  const params: string[] = [];
  for (const k of uniq) params.push(k.server, k.db);
  const sql = `DELETE FROM [dbo].[${table}] WHERE ${clauses.join(' OR ')}`;
  return { sql, params };
}
