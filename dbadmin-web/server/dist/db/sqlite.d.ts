import Database from 'better-sqlite3';
/**
 * 获取数据库连接
 */
export declare function getDatabase(): Database.Database;
/**
 * 初始化数据库表结构
 */
export declare function initDatabase(): Promise<void>;
/**
 * 关闭数据库连接
 */
export declare function closeDatabase(): void;
//# sourceMappingURL=sqlite.d.ts.map