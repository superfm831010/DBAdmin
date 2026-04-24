/**
 * 数据库连接管理服务
 */
import { getDatabase } from '../db/sqlite.js';
import { createAdapter, removeAdapter, invalidateAdapterCache, getNormalizedPort } from '../db/adapters/index.js';
import { encrypt, decrypt, isEncrypted } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';
import type { DatabaseConnection, PaginationParams, PaginatedResult, ConnectionCategory } from '../types/index.js';

/**
 * 获取连接列表
 */
export function getConnections(params?: PaginationParams): PaginatedResult<DatabaseConnection> {
  const db = getDatabase();
  const page = params?.page || 1;
  const pageSize = params?.pageSize || 20;
  const keyword = params?.keyword || '';
  const offset = (page - 1) * pageSize;

  let whereClause = 'WHERE is_active = 1';
  const queryParams: unknown[] = [];

  if (keyword) {
    whereClause += ' AND (name LIKE ? OR display_name LIKE ? OR host LIKE ?)';
    const likeKeyword = `%${keyword}%`;
    queryParams.push(likeKeyword, likeKeyword, likeKeyword);
  }

  // 获取总数
  const countStmt = db.prepare(`SELECT COUNT(*) as total FROM db_connections ${whereClause}`);
  const countResult = countStmt.get(...queryParams) as { total: number };
  const total = countResult.total;

  // 获取分页数据
  const dataStmt = db.prepare(`
    SELECT * FROM db_connections
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `);
  const rows = dataStmt.all(...queryParams, pageSize, offset) as DatabaseConnectionRow[];

  const items = rows.map(row => mapRowToConnection(row));

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * 获取所有连接（不分页）
 */
export function getAllConnections(): DatabaseConnection[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM db_connections WHERE is_active = 1 ORDER BY name');
  const rows = stmt.all() as DatabaseConnectionRow[];
  return rows.map(row => mapRowToConnection(row));
}

/**
 * 获取连接详情
 */
export function getConnectionById(id: number): DatabaseConnection | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM db_connections WHERE id = ?');
  const row = stmt.get(id) as DatabaseConnectionRow | undefined;

  if (!row) return null;
  return mapRowToConnection(row);
}

/**
 * 创建连接
 */
export function createConnection(conn: DatabaseConnection): DatabaseConnection {
  const db = getDatabase();

  // 加密密码
  const encryptedPassword = conn.password ? encrypt(conn.password) : '';

  const stmt = db.prepare(`
    INSERT INTO db_connections
    (name, display_name, db_type, host, port, database_name, username, password, dsn, options, description, category, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const result = stmt.run(
    conn.name,
    conn.displayName || conn.name,
    conn.type,
    conn.host,
    conn.port || null,
    conn.database || null,
    conn.user || null,
    encryptedPassword,
    conn.dsn || null,
    conn.options ? JSON.stringify(conn.options) : null,
    conn.description || null,
    conn.category || null
  );

  return {
    ...conn,
    id: result.lastInsertRowid as number,
    password: undefined, // 不返回密码
  };
}

/**
 * 更新连接
 */
export async function updateConnection(id: number, conn: Partial<DatabaseConnection>): Promise<DatabaseConnection | null> {
  const db = getDatabase();
  const existing = getConnectionById(id);

  if (!existing) return null;

  // 使旧的适配器缓存失效
  const existingWithPassword = getConnectionWithPassword(id);
  if (existingWithPassword) {
    logger.info('更新连接配置，清除适配器缓存', { id, name: existing.name });
    await invalidateAdapterCache(existingWithPassword);
  }

  // 如果提供了新密码（非空字符串），则加密更新；否则保持原密码
  // 注意：空字符串表示用户没有修改密码，而不是要清空密码
  let encryptedPassword: string | null;
  if (conn.password && conn.password.trim() !== '') {
    encryptedPassword = encrypt(conn.password);
    logger.debug('更新连接密码', { id, name: existing.name });
  } else {
    // 从数据库获取原加密密码
    encryptedPassword = getEncryptedPassword(id);
  }

  const stmt = db.prepare(`
    UPDATE db_connections SET
      name = ?,
      display_name = ?,
      db_type = ?,
      host = ?,
      port = ?,
      database_name = ?,
      username = ?,
      password = ?,
      dsn = ?,
      options = ?,
      description = ?,
      category = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  stmt.run(
    conn.name ?? existing.name,
    conn.displayName ?? existing.displayName,
    conn.type ?? existing.type,
    conn.host ?? existing.host,
    conn.port ?? existing.port,
    conn.database ?? existing.database,
    conn.user ?? existing.user,
    encryptedPassword,
    conn.dsn ?? existing.dsn,
    conn.options ? JSON.stringify(conn.options) : (existing.options ? JSON.stringify(existing.options) : null),
    conn.description ?? existing.description,
    conn.category ?? existing.category ?? null,
    id
  );

  return getConnectionById(id);
}

/**
 * 删除连接（软删除）
 */
export function deleteConnection(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('UPDATE db_connections SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 测试连接
 */
export async function testConnection(conn: DatabaseConnection): Promise<{ success: boolean; message: string }> {
  // 规范化端口号
  const normalizedPort = getNormalizedPort(conn.type, conn.port);

  logger.info('测试数据库连接', {
    type: conn.type,
    host: conn.host,
    port: normalizedPort,
    database: conn.database,
    user: conn.user,
  });

  try {
    // 解密密码（如果已加密）
    let password = conn.password || '';
    if (password && isEncrypted(password)) {
      password = decrypt(password);
    }

    const adapter = createAdapter({
      ...conn,
      port: normalizedPort,
      password,
    });

    const success = await adapter.testConnection();

    if (success) {
      logger.info('数据库连接测试成功', { type: conn.type, host: conn.host, port: normalizedPort });
      return { success: true, message: '连接成功' };
    } else {
      logger.warn('数据库连接测试失败（无详细错误）', { type: conn.type, host: conn.host, port: normalizedPort });
      return { success: false, message: '连接失败' };
    }
  } catch (error) {
    const err = error as Error;
    logger.error('数据库连接测试异常', {
      type: conn.type,
      host: conn.host,
      port: normalizedPort,
      error: err.message,
    });
    return { success: false, message: err.message };
  }
}

/**
 * 测试连接（通过 ID）
 */
export async function testConnectionById(id: number): Promise<{ success: boolean; message: string }> {
  const conn = getConnectionById(id);
  if (!conn) {
    return { success: false, message: '连接不存在' };
  }

  // 获取包含密码的完整连接信息
  const fullConn = getConnectionWithPassword(id);
  if (!fullConn) {
    return { success: false, message: '获取连接信息失败' };
  }

  return testConnection(fullConn);
}

/**
 * 获取包含密码的连接（内部使用）
 */
export function getConnectionWithPassword(id: number): DatabaseConnection | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM db_connections WHERE id = ?');
  const row = stmt.get(id) as DatabaseConnectionRow | undefined;

  if (!row) return null;

  return mapRowToConnection(row, true);
}

/**
 * 获取连接的加密密码（内部使用，用于更新时保持原密码）
 */
function getEncryptedPassword(id: number): string | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT password FROM db_connections WHERE id = ?');
  const row = stmt.get(id) as { password: string | null } | undefined;
  return row?.password ?? null;
}

// 数据库行类型
interface DatabaseConnectionRow {
  id: number;
  name: string;
  display_name: string | null;
  db_type: string;
  host: string;
  port: number | null;
  database_name: string | null;
  username: string | null;
  password: string | null;
  dsn: string | null;
  options: string | null;
  description: string | null;
  category: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

/**
 * 映射数据库行到连接对象
 */
function mapRowToConnection(row: DatabaseConnectionRow, includePassword = false): DatabaseConnection {
  let password: string | undefined;
  if (includePassword && row.password) {
    try {
      password = isEncrypted(row.password) ? decrypt(row.password) : row.password;
    } catch {
      password = row.password;
    }
  }

  return {
    id: row.id,
    name: row.name,
    displayName: row.display_name || undefined,
    type: row.db_type as DatabaseConnection['type'],
    host: row.host,
    port: row.port || undefined,
    database: row.database_name || undefined,
    user: row.username || undefined,
    password,
    dsn: row.dsn || undefined,
    options: row.options ? JSON.parse(row.options) : undefined,
    description: row.description || undefined,
    category: (row.category || undefined) as ConnectionCategory | undefined,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
