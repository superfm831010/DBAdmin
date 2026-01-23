import type { DatabaseConnection, QueryResult, TableInfo, ColumnInfo } from '../../types/index.js';
/**
 * 数据库适配器基类
 */
export declare abstract class BaseAdapter {
    protected connection: DatabaseConnection;
    protected isConnected: boolean;
    constructor(connection: DatabaseConnection);
    /**
     * 格式化查询结果
     */
    protected formatResult(rows: Record<string, unknown>[]): QueryResult;
    /**
     * 执行 SQL 查询
     */
    abstract execute(sql: string): Promise<QueryResult>;
    /**
     * 关闭连接
     */
    abstract close(): Promise<void>;
    /**
     * 测试连接
     */
    abstract testConnection(): Promise<boolean>;
    /**
     * 获取表列表
     */
    abstract getTables(): Promise<TableInfo[]>;
    /**
     * 获取列信息
     */
    abstract getColumns(tableName: string): Promise<ColumnInfo[]>;
    /**
     * 更新表描述
     */
    abstract updateTableDesc(tableName: string, desc: string): Promise<void>;
    /**
     * 更新列描述
     */
    abstract updateColumnDesc(tableName: string, columnName: string, desc: string): Promise<void>;
    /**
     * 获取表统计信息（数据大小和行数）
     */
    abstract getTableStats(tableName: string): Promise<{
        dataSize: number;
        rowNum: number;
    }>;
}
/**
 * 数据库适配器接口
 */
export interface DatabaseAdapter extends BaseAdapter {
}
//# sourceMappingURL=base.d.ts.map