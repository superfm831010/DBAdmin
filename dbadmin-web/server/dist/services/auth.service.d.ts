import type { User, JwtPayload } from '../types/index.js';
/**
 * 验证用户登录
 */
export declare function validateUser(username: string, password: string): User | null;
/**
 * 生成 JWT Token
 */
export declare function generateToken(user: User): string;
/**
 * 验证 JWT Token
 */
export declare function verifyToken(token: string): JwtPayload | null;
/**
 * 修改密码（更新环境变量）
 * 注意：这只在当前进程有效，实际生产环境需要修改 .env 文件
 */
export declare function changePassword(oldPassword: string, newPassword: string): boolean;
/**
 * 哈希密码（用于存储）
 */
export declare function hashPassword(password: string): Promise<string>;
/**
 * 验证密码哈希
 */
export declare function verifyPassword(password: string, hash: string): Promise<boolean>;
//# sourceMappingURL=auth.service.d.ts.map