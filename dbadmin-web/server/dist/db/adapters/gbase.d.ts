/**
 * GBase 数据库适配器（通过 ODBC）
 */
import { BaseAdapter } from './base.js';
import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
export declare class GbaseAdapter extends BaseAdapter {
    private pool;
    constructor(connection: DatabaseConnection);
    private getConnectionString;
    private getPool;
    execute(sql: string): Promise<QueryResult>;
    close(): Promise<void>;
    testConnection(): Promise<boolean>;
    getTables(): Promise<TableInfo[]>;
    getColumns(tableName: string): Promise<ColumnInfo[]>;
    updateTableDesc(tableName: string, desc: string): Promise<void>;
    updateColumnDesc(tableName: string, columnName: string, desc: string): Promise<void>;
    getTableStats(tableName: string): Promise<{
        dataSize: number;
        rowNum: number;
    }>;
}
//# sourceMappingURL=gbase.d.ts.map