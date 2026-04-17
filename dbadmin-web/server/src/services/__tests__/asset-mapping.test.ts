import { describe, it, expect } from 'vitest';
import { toAssetRows, buildColTypeDesc } from '../asset-mapping.js';
import type { MetadataTableRow, MetadataColumnRow } from '../../types/index.js';

describe('buildColTypeDesc', () => {
  it('拼 data_type(max_length) 当有长度', () => {
    expect(buildColTypeDesc({ dataType: 'nvarchar', maxLength: 200 } as MetadataColumnRow))
      .toBe('nvarchar(200)');
  });
  it('拼 data_type(precision,scale) 当是 numeric/decimal', () => {
    expect(buildColTypeDesc({ dataType: 'numeric', numericPrecision: 18, numericScale: 2 } as MetadataColumnRow))
      .toBe('numeric(18,2)');
  });
  it('退化为 data_type 当无长度/精度', () => {
    expect(buildColTypeDesc({ dataType: 'int' } as MetadataColumnRow))
      .toBe('int');
  });
});

describe('toAssetRows', () => {
  it('一个 table + 3 列扁平化成 3 行,表级字段重复', () => {
    const t: MetadataTableRow = {
      id: 1, connectionId: 1, sourceServer: '10.0.0.1', sourceDatabase: 'BG_DB',
      tableName: 'T_DECL', tableDesc: '报关单', rowCount: 100, dataSizeKb: 5000,
      syncTime: '2026-04-17T00:00:00Z',
    };
    const cols: MetadataColumnRow[] = [
      { id: 1, tableId: 1, columnOrder: 1, columnName: 'id', dataType: 'bigint',
        isNullable: false, isPrimaryKey: true },
      { id: 2, tableId: 1, columnOrder: 2, columnName: 'name', columnDesc: '名称',
        dataType: 'nvarchar', maxLength: 200, isNullable: true, isPrimaryKey: false },
      { id: 3, tableId: 1, columnOrder: 3, columnName: 'amt', dataType: 'numeric',
        numericPrecision: 18, numericScale: 2, isNullable: true, isPrimaryKey: false },
    ];
    const rows = toAssetRows(t, cols);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      Server: '10.0.0.1', DbName: 'BG_DB', TableName: 'T_DECL', TableDesc: '报关单',
      ColName: 'id', ColType: 'bigint', ColTypeDesc: 'bigint',
      DataSize: 5000, RowNum: 100,
    });
    expect(rows[1].ColTypeDesc).toBe('nvarchar(200)');
    expect(rows[2].ColTypeDesc).toBe('numeric(18,2)');
  });

  it('空列数组返回空数组', () => {
    const t = { connectionId: 1, sourceServer: 'x', sourceDatabase: 'y',
      tableName: 'z', syncTime: '' } as MetadataTableRow;
    expect(toAssetRows(t, [])).toEqual([]);
  });
});
