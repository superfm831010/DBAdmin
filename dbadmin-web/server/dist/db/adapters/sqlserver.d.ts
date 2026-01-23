import { BaseAdapter } from './base.js';
import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
export declare class SqlServerAdapter extends BaseAdapter {
    private pool;
    constructor(connection: DatabaseConnection);
    /**
     * 获取连接池
     */
    private getPool;
    execute(sqlQuery: string): Promise<QueryResult>;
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
//# sourceMappingURL=sqlserver.d.ts.map