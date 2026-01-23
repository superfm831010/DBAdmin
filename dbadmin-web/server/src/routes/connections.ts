/**
 * 连接管理路由
 */
import { Router, Request, Response, NextFunction } from 'express';
import * as connectionService from '../services/connection.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import type { ApiResponse, DatabaseConnection, PaginatedResult } from '../types/index.js';

const router = Router();

// 所有路由需要认证
router.use(authMiddleware);

/**
 * GET /api/connections - 获取连接列表
 */
router.get('/', (req: Request, res: Response<ApiResponse<PaginatedResult<DatabaseConnection>>>, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = req.query.keyword as string;

    const result = connectionService.getConnections({ page, pageSize, keyword });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/connections/all - 获取所有连接（不分页）
 */
router.get('/all', (_req: Request, res: Response<ApiResponse<DatabaseConnection[]>>, next: NextFunction) => {
  try {
    const connections = connectionService.getAllConnections();

    res.json({
      success: true,
      data: connections,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/connections/:id - 获取连接详情
 */
router.get('/:id', (req: Request, res: Response<ApiResponse<DatabaseConnection>>, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const connection = connectionService.getConnectionById(id);

    if (!connection) {
      throw new AppError('连接不存在', 404, 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: connection,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 校验并规范化端口号
 */
function validateAndNormalizePort(port: unknown): number | undefined {
  if (port === undefined || port === null || port === '') {
    return undefined;
  }

  const portNum = Number(port);
  if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
    throw new AppError(`无效的端口号: ${port}，端口必须是 1-65535 之间的数字`, 400, 'INVALID_PORT');
  }

  return portNum;
}

/**
 * POST /api/connections - 创建连接
 */
router.post('/', (req: Request, res: Response<ApiResponse<DatabaseConnection>>, next: NextFunction) => {
  try {
    const conn = req.body as DatabaseConnection;

    // 验证必填字段
    if (!conn.name || !conn.type || !conn.host) {
      throw new AppError('名称、类型和主机不能为空', 400, 'INVALID_INPUT');
    }

    // 验证类型
    const validTypes = ['sqlserver', 'oracle', 'dameng', 'gbase'];
    if (!validTypes.includes(conn.type)) {
      throw new AppError(`不支持的数据库类型: ${conn.type}`, 400, 'INVALID_TYPE');
    }

    // 校验并规范化端口号
    conn.port = validateAndNormalizePort(conn.port);

    const created = connectionService.createConnection(conn);

    res.status(201).json({
      success: true,
      data: created,
      message: '连接创建成功',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/connections/:id - 更新连接
 */
router.put('/:id', async (req: Request, res: Response<ApiResponse<DatabaseConnection>>, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const conn = req.body as Partial<DatabaseConnection>;

    // 校验并规范化端口号（如果提供了）
    if (conn.port !== undefined) {
      conn.port = validateAndNormalizePort(conn.port);
    }

    const updated = await connectionService.updateConnection(id, conn);

    if (!updated) {
      throw new AppError('连接不存在', 404, 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: updated,
      message: '连接更新成功',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/connections/:id - 删除连接
 */
router.delete('/:id', (req: Request, res: Response<ApiResponse>, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const success = connectionService.deleteConnection(id);

    if (!success) {
      throw new AppError('连接不存在', 404, 'NOT_FOUND');
    }

    res.json({
      success: true,
      message: '连接删除成功',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/connections/:id/test - 测试连接
 */
router.post('/:id/test', async (req: Request, res: Response<ApiResponse<{ success: boolean; message: string }>>, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const result = await connectionService.testConnectionById(id);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/connections/test - 测试连接（不保存）
 */
router.post('/test', async (req: Request, res: Response<ApiResponse<{ success: boolean; message: string }>>, next: NextFunction) => {
  try {
    const conn = req.body as DatabaseConnection;
    const result = await connectionService.testConnection(conn);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
