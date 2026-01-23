import type { DatabaseConnection, PaginationParams, PaginatedResult } from '../types/index.js';
/**
 * 获取连接列表
 */
export declare function getConnections(params?: PaginationParams): PaginatedResult<DatabaseConnection>;
/**
 * 获取所有连接（不分页）
 */
export declare function getAllConnections(): DatabaseConnection[];
/**
 * 获取连接详情
 */
export declare function getConnectionById(id: number): DatabaseConnection | null;
/**
 * 创建连接
 */
export declare function createConnection(conn: DatabaseConnection): DatabaseConnection;
/**
 * 更新连接
 */
export declare function updateConnection(id: number, conn: Partial<DatabaseConnection>): Promise<DatabaseConnection | null>;
/**
 * 删除连接（软删除）
 */
export declare function deleteConnection(id: number): boolean;
/**
 * 测试连接
 */
export declare function testConnection(conn: DatabaseConnection): Promise<{
    success: boolean;
    message: string;
}>;
/**
 * 测试连接（通过 ID）
 */
export declare function testConnectionById(id: number): Promise<{
    success: boolean;
    message: string;
}>;
/**
 * 获取包含密码的连接（内部使用）
 */
export declare function getConnectionWithPassword(id: number): DatabaseConnection | null;
//# sourceMappingURL=connection.service.d.ts.map