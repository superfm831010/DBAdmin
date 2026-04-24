/**
 * 元数据仓库行 → MCM 宽表行的映射
 */
import type { MetadataTableRow, MetadataColumnRow, AssetRow } from '../types/index.js';

export function buildColTypeDesc(c: MetadataColumnRow): string {
  const dt = (c.dataType || '').toLowerCase();
  const isNumeric = dt === 'numeric' || dt === 'decimal';
  if (isNumeric && c.numericPrecision != null) {
    const scale = c.numericScale ?? 0;
    return `${c.dataType}(${c.numericPrecision},${scale})`;
  }
  if (c.maxLength != null && c.maxLength > 0) {
    return `${c.dataType}(${c.maxLength})`;
  }
  return c.dataType;
}

function truncate(s: string | undefined | null, n: number): string | null {
  if (s == null) return null;
  return s.length > n ? s.slice(0, n) : s;
}

export function toAssetRows(t: MetadataTableRow, cols: MetadataColumnRow[]): AssetRow[] {
  return cols.map(c => ({
    Server: truncate(t.sourceServer, 200) ?? '',
    DbName: truncate(t.sourceDatabase, 100) ?? '',
    TableName: truncate(t.tableName, 100) ?? '',
    TableDesc: truncate(t.tableDesc, 100),
    ColName: truncate(c.columnName, 100) ?? '',
    ColDesc: truncate(c.columnDesc, 200),
    DataSize: t.dataSizeKb ?? null,
    RowNum: t.rowCount ?? null,
    ColType: truncate(c.dataType, 100) ?? '',
    ColTypeDesc: truncate(buildColTypeDesc(c), 100) ?? '',
    ColLength: c.maxLength ?? null,
    ColScale: c.numericScale ?? null,
  }));
}
