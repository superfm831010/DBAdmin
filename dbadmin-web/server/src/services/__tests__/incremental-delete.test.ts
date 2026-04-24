import { describe, it, expect } from 'vitest';
import { buildIncrementalDeleteSql } from '../incremental-delete.js';
import type { AssetRow } from '../../types/index.js';

function row(server: string, db: string): AssetRow {
  return {
    Server: server, DbName: db, TableName: 't', TableDesc: null,
    ColName: 'c', ColDesc: null, DataSize: null, RowNum: null,
    ColType: 'int', ColTypeDesc: 'int', ColLength: null, ColScale: null,
  };
}

describe('buildIncrementalDeleteSql', () => {
  it('按 Server+DbName 去重生成 DELETE', () => {
    const rows = [
      row('10.0.0.1', 'BG_DB'),
      row('10.0.0.1', 'BG_DB'),
      row('10.0.0.2', 'CY_DB'),
    ];
    const result = buildIncrementalDeleteSql('HPHG', rows);
    expect(result).not.toBeNull();
    const { sql, params } = result!;
    expect(sql).toContain('DELETE FROM [dbo].[ZCB_TableInfo_HPHG]');
    expect(sql.split('OR').length - 1).toBe(1);
    expect(params).toEqual(['10.0.0.1', 'BG_DB', '10.0.0.2', 'CY_DB']);
  });

  it('空 rows 返回 null', () => {
    expect(buildIncrementalDeleteSql('HGZS', [])).toBeNull();
  });

  it('目标表名注入 HGZS', () => {
    const res = buildIncrementalDeleteSql('HGZS', [row('a', 'b')]);
    expect(res!.sql).toContain('ZCB_TableInfo_HGZS');
  });
});
