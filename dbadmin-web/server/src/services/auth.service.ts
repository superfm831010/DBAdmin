/**
 * 认证服务
 */
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config/index.js';
import type { User, JwtPayload } from '../types/index.js';

/**
 * 验证用户登录
 */
export function validateUser(username: string, password: string): User | null {
  // 从环境变量获取管理员账户
  if (username === config.admin.username && password === config.admin.password) {
    return {
      username: config.admin.username,
      role: 'admin',
    };
  }
  return null;
}

/**
 * 生成 JWT Token
 */
export function generateToken(user: User): string {
  const payload: JwtPayload = {
    username: user.username,
    role: user.role,
  };

  // expiresIn 需要 StringValue 类型，使用 as 进行转换
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * 验证 JWT Token
 */
export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, config.jwt.secret) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * 修改密码（更新环境变量）
 * 注意：这只在当前进程有效，实际生产环境需要修改 .env 文件
 */
export function changePassword(oldPassword: string, newPassword: string): boolean {
  if (oldPassword !== config.admin.password) {
    return false;
  }

  // 更新内存中的配置
  config.admin.password = newPassword;

  // 注意：实际生产环境需要持久化到 .env 文件
  // 这里只在运行时生效
  process.env.ADMIN_PASSWORD = newPassword;

  return true;
}

/**
 * 哈希密码（用于存储）
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * 验证密码哈希
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
