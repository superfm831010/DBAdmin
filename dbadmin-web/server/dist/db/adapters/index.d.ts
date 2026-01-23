/**
 * 数据库适配器工厂
 */
import type { DatabaseConnection } from '../../types/index.js';
import type { BaseAdapter } from './base.js';
/**
 * 创建数据库适配器
 */
export declare function createAdapter(connection: DatabaseConnection): BaseAdapter;
/**
 * 关闭所有适配器
 */
export declare function closeAllAdapters(): Promise<void>;
/**
 * 从缓存中移除适配器
 */
export declare function removeAdapter(connection: DatabaseConnection): Promise<void>;
/**
 * 使适配器缓存失效
 * 用于连接配置更新后清除可能的旧缓存
 */
export declare function invalidateAdapterCache(connection: DatabaseConnection): Promise<void>;
export { BaseAdapter } from './base.js';
export { SqlServerAdapter } from './sqlserver.js';
export { OracleAdapter } from './oracle.js';
export { DamengAdapter } from './dameng.js';
export { GbaseAdapter } from './gbase.js';
export { DEFAULT_PORTS, getNormalizedPort } from './constants.js';
//# sourceMappingURL=index.d.ts.map