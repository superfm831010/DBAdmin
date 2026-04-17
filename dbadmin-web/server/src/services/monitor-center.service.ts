/**
 * MONITOR CENTER:资产表导出 + 报表生成
 */
import mssql from 'mssql';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';
import { getMcmPool } from '../db/mcm.js';
import { readByConnections } from './metadata-warehouse.service.js';
import { getSystemDatabases } from './system.service.js';
import { toAssetRows } from './asset-mapping.js';
import { buildIncrementalDeleteSql } from './incremental-delete.js';
import { logger } from '../utils/logger.js';
import type {
  AssetExportRequest, AssetRow,
} from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPORTS_DIR = path.resolve(__dirname, '../db/mcm/reports');

export interface AssetExportProgressUpdater {
  setTotal(rows: number): void;
  advance(rows: number): void;
  setError(msg: string): void;
}

/**
 * 资产表导出至 MCM(异步任务主体)
 */
export async function runAssetExport(
  req: AssetExportRequest,
  progress: AssetExportProgressUpdater
): Promise<{ inserted: number }> {
  // 1. 通过 systems 收集 connectionIds
  const connIdSet = new Set<number>();
  for (const sid of req.systemIds) {
    const dbs = getSystemDatabases(sid);
    for (const d of dbs) if (d.id != null) connIdSet.add(d.id);
  }
  const connectionIds = [...connIdSet];

  // 2. 读本地元数据仓库
  const dataset = readByConnections(connectionIds);

  // 3. 扁平化成 AssetRow
  const allRows: AssetRow[] = [];
  for (const { table, columns } of dataset) {
    allRows.push(...toAssetRows(table, columns));
  }

  progress.setTotal(allRows.length);

  if (allRows.length === 0) {
    return { inserted: 0 };
  }

  const table = req.targetTable === 'HPHG' ? 'ZCB_TableInfo_HPHG' : 'ZCB_TableInfo_HGZS';
  const pool = await getMcmPool();
  const transaction = new mssql.Transaction(pool);
  await transaction.begin();

  try {
    // 4. 清理
    if (req.mode === 'truncate') {
      await new mssql.Request(transaction).query(`TRUNCATE TABLE [dbo].[${table}]`);
    } else {
      const del = buildIncrementalDeleteSql(req.targetTable, allRows);
      if (del) {
        const r = new mssql.Request(transaction);
        let idx = 0;
        const namedSql = del.sql.replace(/\?/g, () => {
          const n = `p${idx}`;
          r.input(n, mssql.NVarChar, del.params[idx]);
          idx++;
          return `@${n}`;
        });
        await r.query(namedSql);
      }
    }

    // 5. 批量插入
    const tvp = buildBulkTable(table, allRows);
    const bulkReq = new mssql.Request(transaction);
    await bulkReq.bulk(tvp);
    progress.advance(allRows.length);

    await transaction.commit();
    return { inserted: allRows.length };
  } catch (e) {
    try { await transaction.rollback(); } catch { /* ignore */ }
    const msg = e instanceof Error ? e.message : String(e);
    progress.setError(msg);
    throw e;
  }
}

function buildBulkTable(tableName: string, rows: AssetRow[]): mssql.Table {
  const t = new mssql.Table(tableName);
  t.create = false;
  t.columns.add('Server', mssql.NVarChar(200), { nullable: true });
  t.columns.add('DbName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('TableName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('TableDesc', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColName', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColDesc', mssql.NVarChar(200), { nullable: true });
  t.columns.add('DataSize', mssql.Numeric(18, 2), { nullable: true });
  t.columns.add('RowNum', mssql.Numeric(18, 0), { nullable: true });
  t.columns.add('ColType', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColTypeDesc', mssql.NVarChar(100), { nullable: true });
  t.columns.add('ColLength', mssql.Numeric(18, 0), { nullable: true });
  t.columns.add('ColScale', mssql.Numeric(18, 0), { nullable: true });
  for (const r of rows) {
    t.rows.add(
      r.Server, r.DbName, r.TableName, r.TableDesc,
      r.ColName, r.ColDesc, r.DataSize, r.RowNum,
      r.ColType, r.ColTypeDesc, r.ColLength, r.ColScale
    );
  }
  return t;
}

// === 报表生成 ===

export type ReportKey = 'tjc' | 'positive' | 'non_positive';

const REPORT_FILE_MAP: Record<ReportKey, string> = {
  tjc: 'tjc.sql',
  positive: 'positive.sql',
  non_positive: 'non_positive.sql',
};

const REPORT_NAME_MAP: Record<ReportKey, string> = {
  tjc: '统计处报表',
  positive: '正面清单报表',
  non_positive: '非正面清单报表',
};

export async function generateReportExcel(key: ReportKey): Promise<{
  buffer: Buffer;
  fileName: string;
}> {
  const sqlPath = path.join(REPORTS_DIR, REPORT_FILE_MAP[key]);
  const sqlText = await fs.readFile(sqlPath, 'utf-8');

  const pool = await getMcmPool();
  const request = pool.request();
  // batch() 支持多语句(tjc 含 CREATE TABLE + INSERT + SELECT)
  const result = await request.batch(sqlText);

  // 最后一条 SELECT 的结果在 recordsets 的最后一个元素
  const recordsets = (result.recordsets ?? []) as Record<string, unknown>[][];
  const lastSet = recordsets.length > 0 ? recordsets[recordsets.length - 1] : [];

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(REPORT_NAME_MAP[key]);

  if (lastSet.length > 0) {
    const headers = Object.keys(lastSet[0]);
    sheet.addRow(headers);
    for (const row of lastSet) {
      sheet.addRow(headers.map(h => {
        const v = row[h];
        if (v instanceof Date) return v.toISOString();
        if (typeof v === 'bigint') return v.toString();
        return v as string | number | null | undefined;
      }));
    }
  } else {
    sheet.addRow(['(无数据)']);
  }

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const stamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
  const fileName = `${REPORT_NAME_MAP[key]}_${stamp}.xlsx`;
  logger.info(`Generated report ${key}, rows=${lastSet.length}`);
  return { buffer, fileName };
}
