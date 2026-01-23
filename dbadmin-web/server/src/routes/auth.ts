/**
 * 认证路由
 */
import { Router, Request, Response, NextFunction } from 'express';
import { validateUser, generateToken, changePassword } from '../services/auth.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import type { ApiResponse, User } from '../types/index.js';

const router = Router();

/**
 * POST /api/auth/login - 用户登录
 */
router.post('/login', (req: Request, res: Response<ApiResponse<{ token: string; user: User }>>, next: NextFunction) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new AppError('用户名和密码不能为空', 400, 'INVALID_INPUT');
    }

    const user = validateUser(username, password);

    if (!user) {
      throw new AppError('用户名或密码错误', 401, 'INVALID_CREDENTIALS');
    }

    const token = generateToken(user);

    res.json({
      success: true,
      data: { token, user },
      message: '登录成功',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout - 用户登出
 */
router.post('/logout', authMiddleware, (_req: Request, res: Response<ApiResponse>) => {
  // JWT 无状态，登出只需客户端清除 token
  res.json({
    success: true,
    message: '登出成功',
  });
});

/**
 * GET /api/auth/profile - 获取当前用户信息
 */
router.get('/profile', authMiddleware, (req: Request, res: Response<ApiResponse<User>>) => {
  const user = req.user!;

  res.json({
    success: true,
    data: {
      username: user.username,
      role: user.role,
    },
  });
});

/**
 * PUT /api/auth/password - 修改密码
 */
router.put('/password', authMiddleware, (req: Request, res: Response<ApiResponse>, next: NextFunction) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      throw new AppError('旧密码和新密码不能为空', 400, 'INVALID_INPUT');
    }

    if (newPassword.length < 6) {
      throw new AppError('新密码长度不能少于6位', 400, 'INVALID_INPUT');
    }

    const success = changePassword(oldPassword, newPassword);

    if (!success) {
      throw new AppError('旧密码错误', 400, 'INVALID_PASSWORD');
    }

    res.json({
      success: true,
      message: '密码修改成功',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
