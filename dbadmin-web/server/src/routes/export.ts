/**
 * 导出路由
 */
import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import * as exportService from '../services/export.service.js';
import * as taskManager from '../services/task.manager.js';
import * as schemeService from '../services/scheme.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import { config } from '../config/index.js';
import type { ApiResponse, ExportHistory, ExportTaskStatus, ConfigExportScheme, ConfigExportV2Request } from '../types/index.js';

const router = Router();

// 所有路由需要认证
router.use(authMiddleware);

/**
 * POST /api/export/excel - 导出 Excel（异步任务模式）
 */
router.post('/excel', async (req: Request, res: Response<ApiResponse<{ taskId: number }>>, next: NextFunction) => {
  try {
    const { connectionIds, tableNames } = req.body as {
      connectionIds: number[];
      tableNames?: string[];
    };

    if (!connectionIds || connectionIds.length === 0) {
      throw new AppError('请选择至少一个数据库连接', 400, 'INVALID_INPUT');
    }

    const taskId = taskManager.createExportTask('excel', connectionIds, tableNames);

    res.json({
      success: true,
      data: { taskId },
      message: '导出任务已创建',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/export/markdown - 导出 Markdown（异步任务模式）
 */
router.post('/markdown', async (req: Request, res: Response<ApiResponse<{ taskId: number }>>, next: NextFunction) => {
  try {
    const { connectionIds, tableNames } = req.body as {
      connectionIds: number[];
      tableNames?: string[];
    };

    if (!connectionIds || connectionIds.length === 0) {
      throw new AppError('请选择至少一个数据库连接', 400, 'INVALID_INPUT');
    }

    const taskId = taskManager.createExportTask('markdown', connectionIds, tableNames);

    res.json({
      success: true,
      data: { taskId },
      message: '导出任务已创建',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/export/to-config-table - 导出到配置表（异步任务模式）
 */
router.post('/to-config-table', async (req: Request, res: Response<ApiResponse<{ taskId: number }>>, next: NextFunction) => {
  try {
    const { connectionIds, tableNames } = req.body as {
      connectionIds: number[];
      tableNames?: string[];
    };

    if (!connectionIds || connectionIds.length === 0) {
      throw new AppError('请选择至少一个数据库连接', 400, 'INVALID_INPUT');
    }

    const taskId = taskManager.createExportTask('configTable', connectionIds, tableNames);

    res.json({
      success: true,
      data: { taskId },
      message: '导出任务已创建',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/export/config-scheme - 获取保存的配置方案
 */
router.get('/config-scheme', (req: Request, res: Response<ApiResponse<{
  id: number | null;
  config: ConfigExportScheme | null;
  updatedAt: string | null;
}>>, next: NextFunction) => {
  try {
    const name = (req.query.name as string) || 'default';
    const result = schemeService.getConfigScheme(name);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/export/config-scheme - 保存/更新配置方案
 */
router.post('/config-scheme', (req: Request, res: Response<ApiResponse<{ success: boolean; id: number }>>, next: NextFunction) => {
  try {
    const { config: schemeConfig, name = 'default' } = req.body as { config: ConfigExportScheme; name?: string };

    if (!schemeConfig || !schemeConfig.selectedConnections) {
      throw new AppError('配置数据无效', 400, 'INVALID_INPUT');
    }

    const result = schemeService.saveConfigScheme(schemeConfig, name);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/export/to-config-table-v2 - 执行多库多表配置导出（V2 版本）
 */
router.post('/to-config-table-v2', async (req: Request, res: Response<ApiResponse<{ taskId: number }>>, next: NextFunction) => {
  try {
    const { connections } = req.body as ConfigExportV2Request;

    if (!connections || connections.length === 0) {
      throw new AppError('请选择至少一个数据库连接', 400, 'INVALID_INPUT');
    }

    const taskId = taskManager.createConfigExportV2Task(connections);

    res.json({
      success: true,
      data: { taskId },
      message: '导出任务已创建',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/export/system/:id - 批量导出系统所有库（异步任务模式）
 */
router.post('/system/:id', async (req: Request, res: Response<ApiResponse<{ taskId: number }>>, next: NextFunction) => {
  try {
    const systemId = parseInt(req.params.id);
    const { format } = req.body as { format: 'excel' | 'markdown' };

    if (!format || !['excel', 'markdown'].includes(format)) {
      throw new AppError('请指定导出格式 (excel/markdown)', 400, 'INVALID_INPUT');
    }

    const taskId = taskManager.createSystemExportTask(systemId, format);

    res.json({
      success: true,
      data: { taskId },
      message: '导出任务已创建',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/export/task/:id - 查询任务状态
 */
router.get('/task/:id', (req: Request, res: Response<ApiResponse<ExportTaskStatus>>, next: NextFunction) => {
  try {
    const taskId = parseInt(req.params.id);

    if (isNaN(taskId)) {
      throw new AppError('无效的任务 ID', 400, 'INVALID_INPUT');
    }

    const status = taskManager.getTaskStatus(taskId);

    if (!status) {
      throw new AppError('任务不存在', 404, 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/export/history - 获取导出历史
 */
router.get('/history', (req: Request, res: Response<ApiResponse<ExportHistory[]>>, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const history = exportService.getExportHistory(limit);

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/export/download/:file - 下载文件
 */
router.get('/download/:file', (req: Request, res: Response, next: NextFunction) => {
  try {
    const fileName = req.params.file;

    // 安全检查：防止路径遍历
    if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
      throw new AppError('非法文件名', 400, 'INVALID_INPUT');
    }

    const filePath = path.join(config.exportDir, fileName);

    res.download(filePath, fileName, err => {
      if (err) {
        if (!res.headersSent) {
          next(new AppError('文件不存在或下载失败', 404, 'NOT_FOUND'));
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
