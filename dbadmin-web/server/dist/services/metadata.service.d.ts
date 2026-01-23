import type { TableInfo, ColumnInfo } from '../types/index.js';
/**
 * 获取表列表
 */
export declare function getTables(connectionId: number, keyword?: string): Promise<TableInfo[]>;
/**
 * 获取表详情（含列信息）
 */
export declare function getTableDetail(connectionId: number, tableName: string): Promise<{
    table: TableInfo;
    columns: ColumnInfo[];
}>;
/**
 * 获取列信息
 */
export declare function getColumns(connectionId: number, tableName: string): Promise<ColumnInfo[]>;
/**
 * 更新表描述
 */
export declare function updateTableDescription(connectionId: number, tableName: string, description: string): Promise<void>;
/**
 * 更新列描述
 */
export declare function updateColumnDescription(connectionId: number, tableName: string, columnName: string, description: string): Promise<void>;
/**
 * 执行自定义 SQL（只读查询）
 */
export declare function executeQuery(connectionId: number, sql: string): Promise<import("../types/index.js").QueryResult>;
/**
 * 获取多个表的元数据
 */
export declare function getMultipleTablesMetadata(connectionId: number, tableNames: string[]): Promise<Array<{
    table: TableInfo;
    columns: ColumnInfo[];
}>>;
/**
 * 获取连接的所有表元数据
 */
export declare function getAllTablesMetadata(connectionId: number): Promise<Array<{
    table: TableInfo;
    columns: ColumnInfo[];
}>>;
//# sourceMappingURL=metadata.service.d.ts.map