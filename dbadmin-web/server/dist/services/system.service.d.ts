import type { System, DatabaseConnection, PaginationParams, PaginatedResult } from '../types/index.js';
/**
 * 获取系统列表
 */
export declare function getSystems(params?: PaginationParams): PaginatedResult<System>;
/**
 * 获取所有系统（不分页）
 */
export declare function getAllSystems(): System[];
/**
 * 获取系统详情（包含关联数据库）
 */
export declare function getSystemById(id: number): System | null;
/**
 * 获取系统关联的数据库
 */
export declare function getSystemDatabases(systemId: number): DatabaseConnection[];
/**
 * 创建系统
 */
export declare function createSystem(system: System): System;
/**
 * 更新系统
 */
export declare function updateSystem(id: number, system: Partial<System>): System | null;
/**
 * 删除系统（软删除）
 */
export declare function deleteSystem(id: number): boolean;
/**
 * 更新系统-数据库关联
 */
export declare function updateSystemDatabases(systemId: number, connectionIds: number[]): void;
/**
 * 获取系统关联的数据库 ID 列表
 */
export declare function getSystemDatabaseIds(systemId: number): number[];
//# sourceMappingURL=system.service.d.ts.map