import type { ExportTaskStatus, ExportFormat } from '../types/index.js';
interface ConnectionExportConfig {
    connectionId: number;
    tableNames?: string[];
}
/**
 * 创建导出任务
 */
export declare function createExportTask(exportType: ExportFormat, connectionIds: number[], tableNames?: string[], systemId?: number): number;
/**
 * 创建系统导出任务
 */
export declare function createSystemExportTask(systemId: number, format: 'excel' | 'markdown'): number;
/**
 * 创建配置表导出 V2 任务（支持每个连接指定不同的表）
 */
export declare function createConfigExportV2Task(connections: ConnectionExportConfig[]): number;
/**
 * 获取任务状态
 */
export declare function getTaskStatus(taskId: number): ExportTaskStatus | null;
export {};
//# sourceMappingURL=task.manager.d.ts.map