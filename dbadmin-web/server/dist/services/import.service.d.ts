import type { ParsedTable, DbType } from '../types/index.js';
/**
 * 解析 Excel 文件
 */
export declare function parseExcel(filePath: string): Promise<ParsedTable[]>;
/**
 * 生成建表脚本
 */
export declare function generateCreateScript(tables: ParsedTable[], dbType: DbType): string;
/**
 * 获取 Excel 模板
 */
export declare function getExcelTemplate(): string;
//# sourceMappingURL=import.service.d.ts.map