/**
 * 导出任务管理器
 * 负责异步任务的创建、执行和状态管理
 */
import { getDatabase } from '../db/sqlite.js';
import { exportToExcelAsync, exportToMarkdownAsync, exportToConfigTableAsync, exportToConfigTableV2Async } from './export.service.js';
import { getSystemById, getSystemDatabases } from './system.service.js';
// 内存任务队列
const taskQueue = [];
let isProcessing = false;
/**
 * 创建导出任务
 */
export function createExportTask(exportType, connectionIds, tableNames, systemId) {
    const db = getDatabase();
    // 获取系统信息（如果有）
    let system;
    if (systemId) {
        system = getSystemById(systemId) || undefined;
    }
    // 创建任务记录
    const stmt = db.prepare(`
    INSERT INTO export_history (
      export_type, connection_ids, system_id, status, progress, total_tables, created_at
    ) VALUES (?, ?, ?, 'pending', 0, 0, datetime('now', 'localtime'))
  `);
    const result = stmt.run(exportType, JSON.stringify(connectionIds), systemId || null);
    const taskId = result.lastInsertRowid;
    // 加入任务队列
    taskQueue.push({
        taskId,
        exportType,
        connectionIds,
        tableNames,
        system,
    });
    // 启动队列处理
    processQueue();
    return taskId;
}
/**
 * 创建系统导出任务
 */
export function createSystemExportTask(systemId, format) {
    const system = getSystemById(systemId);
    if (!system) {
        throw new Error('系统不存在');
    }
    const databases = getSystemDatabases(systemId);
    if (databases.length === 0) {
        throw new Error('该系统没有关联的数据库');
    }
    const connectionIds = databases.map(db => db.id);
    return createExportTask(format, connectionIds, undefined, systemId);
}
/**
 * 创建配置表导出 V2 任务（支持每个连接指定不同的表）
 */
export function createConfigExportV2Task(connections) {
    const db = getDatabase();
    const connectionIds = connections.map(c => c.connectionId);
    // 创建任务记录
    const stmt = db.prepare(`
    INSERT INTO export_history (
      export_type, connection_ids, status, progress, total_tables, created_at
    ) VALUES (?, ?, 'pending', 0, 0, datetime('now', 'localtime'))
  `);
    const result = stmt.run('configTable', JSON.stringify(connectionIds));
    const taskId = result.lastInsertRowid;
    // 加入任务队列
    taskQueue.push({
        taskId,
        exportType: 'configTableV2',
        connectionIds,
        connectionsConfig: connections,
    });
    // 启动队列处理
    processQueue();
    return taskId;
}
/**
 * 处理任务队列（串行）
 */
async function processQueue() {
    if (isProcessing || taskQueue.length === 0) {
        return;
    }
    isProcessing = true;
    while (taskQueue.length > 0) {
        const task = taskQueue.shift();
        await executeTask(task);
    }
    isProcessing = false;
}
/**
 * 执行单个导出任务
 */
async function executeTask(task) {
    const db = getDatabase();
    try {
        // 更新状态为 running
        db.prepare(`
      UPDATE export_history
      SET status = 'running', started_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(task.taskId);
        // 进度回调函数
        const onProgress = (progress, total, currentTable) => {
            db.prepare(`
        UPDATE export_history
        SET progress = ?, total_tables = ?, current_table = ?
        WHERE id = ?
      `).run(progress, total, currentTable, task.taskId);
        };
        // 执行导出
        let fileName = null;
        let configTableResult = null;
        if (task.exportType === 'excel') {
            fileName = await exportToExcelAsync(task.connectionIds, task.tableNames, task.system, onProgress);
        }
        else if (task.exportType === 'markdown') {
            fileName = await exportToMarkdownAsync(task.connectionIds, task.tableNames, task.system, onProgress);
        }
        else if (task.exportType === 'configTable') {
            configTableResult = await exportToConfigTableAsync(task.connectionIds, task.tableNames, onProgress);
        }
        else if (task.exportType === 'configTableV2' && task.connectionsConfig) {
            configTableResult = await exportToConfigTableV2Async(task.connectionsConfig, onProgress);
        }
        // 更新状态为 completed
        if ((task.exportType === 'configTable' || task.exportType === 'configTableV2') && configTableResult) {
            // 对于配置表导出，存储结果摘要
            const resultSummary = JSON.stringify({
                successCount: configTableResult.successCount,
                failCount: configTableResult.failCount,
                totalRecords: configTableResult.totalRecords,
                failures: configTableResult.failures,
            });
            db.prepare(`
        UPDATE export_history
        SET status = 'completed', file_name = ?, completed_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(resultSummary, task.taskId);
        }
        else {
            db.prepare(`
        UPDATE export_history
        SET status = 'completed', file_name = ?, completed_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(fileName, task.taskId);
        }
    }
    catch (error) {
        // 更新状态为 failed
        const errorMessage = error instanceof Error ? error.message : String(error);
        db.prepare(`
      UPDATE export_history
      SET status = 'failed', error_message = ?, completed_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(errorMessage, task.taskId);
    }
}
/**
 * 获取任务状态
 */
export function getTaskStatus(taskId) {
    const db = getDatabase();
    const row = db.prepare(`
    SELECT
      id, status, progress, total_tables, current_table,
      file_name, error_message, created_at, started_at, completed_at
    FROM export_history
    WHERE id = ?
  `).get(taskId);
    if (!row) {
        return null;
    }
    return {
        id: row.id,
        status: row.status,
        progress: row.progress || 0,
        totalTables: row.total_tables || 0,
        currentTable: row.current_table || null,
        fileName: row.file_name || null,
        errorMessage: row.error_message || null,
        createdAt: row.created_at,
        startedAt: row.started_at || null,
        completedAt: row.completed_at || null,
    };
}
//# sourceMappingURL=task.manager.js.map