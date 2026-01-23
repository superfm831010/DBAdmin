import type { ExportHistory, System, ExportToConfigResult } from '../types/index.js';
export type ProgressCallback = (progress: number, total: number, currentTable: string) => void;
/**
 * 导出为 Excel（同步版本，保留兼容）
 */
export declare function exportToExcel(connectionIds: number[], tableNames?: string[], system?: System): Promise<string>;
/**
 * 导出为 Excel（异步版本，支持进度回调）
 */
export declare function exportToExcelAsync(connectionIds: number[], tableNames?: string[], system?: System, onProgress?: ProgressCallback): Promise<string>;
/**
 * 导出为 Markdown（同步版本，保留兼容）
 */
export declare function exportToMarkdown(connectionIds: number[], tableNames?: string[], system?: System): Promise<string>;
/**
 * 导出为 Markdown（异步版本，支持进度回调）
 */
export declare function exportToMarkdownAsync(connectionIds: number[], tableNames?: string[], system?: System, onProgress?: ProgressCallback): Promise<string>;
/**
 * 批量导出系统所有数据库
 */
export declare function exportSystemDatabases(systemId: number, format: 'excel' | 'markdown'): Promise<string>;
/**
 * 获取导出历史
 */
export declare function getExportHistory(limit?: number): ExportHistory[];
/**
 * 导出到配置表（异步版本，支持进度回调）
 */
export declare function exportToConfigTableAsync(connectionIds: number[], tableNames?: string[], onProgress?: ProgressCallback): Promise<ExportToConfigResult>;
/**
 * 导出到配置表（同步版本，保留兼容）
 */
export declare function exportToConfigTable(connectionIds: number[], tableNames?: string[]): Promise<ExportToConfigResult>;
/**
 * 配置表导出 V2（每个连接可指定不同的表）
 */
export declare function exportToConfigTableV2Async(connections: Array<{
    connectionId: number;
    tableNames?: string[];
}>, onProgress?: ProgressCallback): Promise<ExportToConfigResult>;
//# sourceMappingURL=export.service.d.ts.map