/**
 * MONITOR CENTER 路由:资产表导出 + 三张报表
 */
import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import { createAssetExportTask } from '../services/task.manager.js';
import { generateReportExcel, type ReportKey } from '../services/monitor-center.service.js';
import { getDatabase } from '../db/sqlite.js';
import type { AssetExportRequest } from '../types/index.js';

const router = Router();
router.use(authMiddleware);

/**
 * POST /api/monitor-center/assets/export - 启动资产表导出(异步)
 */
router.post('/assets/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as AssetExportRequest;
    if (!Array.isArray(body.systemIds) || body.systemIds.length === 0) {
      throw new AppError('systemIds 不能为空', 400);
    }
    if (body.targetTable !== 'HPHG' && body.targetTable !== 'HGZS') {
      throw new AppError('targetTable 必须是 HPHG 或 HGZS', 400);
    }
    if (body.mode !== 'incremental' && body.mode !== 'truncate') {
      throw new AppError('mode 必须是 incremental 或 truncate', 400);
    }
    const taskId = createAssetExportTask(body);
    res.json({ success: true, data: { taskId } });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/monitor-center/assets/export/:taskId - 查询进度
 */
router.get('/assets/export/:taskId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const taskId = parseInt(req.params.taskId, 10);
    const db = getDatabase();
    const row = db.prepare(
      `SELECT id, status, progress, total_tables, error_message, file_name, created_at
       FROM export_history WHERE id = ? AND export_type = 'asset_to_db'`
    ).get(taskId) as {
      id: number; status: string; progress: number | null;
      total_tables: number | null; error_message: string | null;
      file_name: string | null; created_at: string;
    } | undefined;
    if (!row) throw new AppError('任务不存在', 404);
    res.json({
      success: true,
      data: {
        taskId: row.id,
        status: row.status,
        progress: row.progress ?? 0,
        totalRows: row.total_tables ?? 0,
        errorMessage: row.error_message || null,
        fileName: row.file_name || null,
        createdAt: row.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 报表下载
 */
const REPORT_ROUTES: Array<{ path: string; key: ReportKey }> = [
  { path: '/reports/tjc',          key: 'tjc' },
  { path: '/reports/positive',     key: 'positive' },
  { path: '/reports/non-positive', key: 'non_positive' },
];

for (const { path, key } of REPORT_ROUTES) {
  router.get(path, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const { buffer, fileName } = await generateReportExcel(key);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
      );
      res.send(buffer);
    } catch (error) {
      const e = error as { code?: string; message?: string };
      if (e.code === 'MCM_UNREACHABLE') {
        return res.status(503).json({
          success: false,
          error: { code: 'MCM_UNREACHABLE', message: e.message || 'MCM 连接失败' },
        });
      }
      next(error);
    }
  });
}

export default router;
