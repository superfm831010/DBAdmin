/**
 * 系统管理服务
 */
import { getDatabase } from '../db/sqlite.js';
import { getAllConnections } from './connection.service.js';
import type { System, SystemDatabaseRelation, DatabaseConnection, PaginationParams, PaginatedResult } from '../types/index.js';

/**
 * 获取系统列表
 */
export function getSystems(params?: PaginationParams): PaginatedResult<System> {
  const db = getDatabase();
  const page = params?.page || 1;
  const pageSize = params?.pageSize || 20;
  const keyword = params?.keyword || '';
  const offset = (page - 1) * pageSize;

  let whereClause = 'WHERE is_active = 1';
  const queryParams: unknown[] = [];

  if (keyword) {
    whereClause += ' AND (code LIKE ? OR name LIKE ? OR department LIKE ?)';
    const likeKeyword = `%${keyword}%`;
    queryParams.push(likeKeyword, likeKeyword, likeKeyword);
  }

  // 获取总数
  const countStmt = db.prepare(`SELECT COUNT(*) as total FROM systems ${whereClause}`);
  const countResult = countStmt.get(...queryParams) as { total: number };
  const total = countResult.total;

  // 获取分页数据
  const dataStmt = db.prepare(`
    SELECT * FROM systems
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `);
  const rows = dataStmt.all(...queryParams, pageSize, offset) as SystemRow[];

  const items = rows.map(mapRowToSystem);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * 获取所有系统（不分页）
 */
export function getAllSystems(): System[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM systems WHERE is_active = 1 ORDER BY name');
  const rows = stmt.all() as SystemRow[];
  return rows.map(mapRowToSystem);
}

/**
 * 获取系统详情（包含关联数据库）
 */
export function getSystemById(id: number): System | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM systems WHERE id = ?');
  const row = stmt.get(id) as SystemRow | undefined;

  if (!row) return null;

  const system = mapRowToSystem(row);

  // 获取关联的数据库
  system.databases = getSystemDatabases(id);

  return system;
}

/**
 * 获取系统关联的数据库
 */
export function getSystemDatabases(systemId: number): DatabaseConnection[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT c.* FROM db_connections c
    JOIN system_database_relations r ON c.id = r.connection_id
    WHERE r.system_id = ? AND r.is_active = 1 AND c.is_active = 1
    ORDER BY c.name
  `);
  const rows = stmt.all(systemId);

  return rows.map((row: unknown) => {
    const r = row as {
      id: number;
      name: string;
      display_name: string | null;
      db_type: string;
      host: string;
      port: number | null;
      database_name: string | null;
      username: string | null;
      dsn: string | null;
      options: string | null;
      description: string | null;
    };
    return {
      id: r.id,
      name: r.name,
      displayName: r.display_name || undefined,
      type: r.db_type as DatabaseConnection['type'],
      host: r.host,
      port: r.port || undefined,
      database: r.database_name || undefined,
      user: r.username || undefined,
      dsn: r.dsn || undefined,
      options: r.options ? JSON.parse(r.options) : undefined,
      description: r.description || undefined,
    };
  });
}

/**
 * 创建系统
 */
export function createSystem(system: System): System {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO systems (code, name, description, department, is_active)
    VALUES (?, ?, ?, ?, 1)
  `);

  const result = stmt.run(
    system.code,
    system.name,
    system.description || null,
    system.department || null
  );

  return {
    ...system,
    id: result.lastInsertRowid as number,
  };
}

/**
 * 更新系统
 */
export function updateSystem(id: number, system: Partial<System>): System | null {
  const db = getDatabase();
  const existing = getSystemById(id);

  if (!existing) return null;

  const stmt = db.prepare(`
    UPDATE systems SET
      code = ?,
      name = ?,
      description = ?,
      department = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  stmt.run(
    system.code ?? existing.code,
    system.name ?? existing.name,
    system.description ?? existing.description,
    system.department ?? existing.department,
    id
  );

  return getSystemById(id);
}

/**
 * 删除系统（软删除）
 */
export function deleteSystem(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('UPDATE systems SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 更新系统-数据库关联
 */
export function updateSystemDatabases(systemId: number, connectionIds: number[]): void {
  const db = getDatabase();

  // 开始事务
  const transaction = db.transaction(() => {
    // 删除现有关联
    db.prepare('DELETE FROM system_database_relations WHERE system_id = ?').run(systemId);

    // 插入新关联
    const insertStmt = db.prepare(`
      INSERT INTO system_database_relations (system_id, connection_id, relation_type, is_active)
      VALUES (?, ?, 'primary', 1)
    `);

    for (const connId of connectionIds) {
      insertStmt.run(systemId, connId);
    }
  });

  transaction();
}

/**
 * 获取系统关联的数据库 ID 列表
 */
export function getSystemDatabaseIds(systemId: number): number[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT connection_id FROM system_database_relations
    WHERE system_id = ? AND is_active = 1
  `);
  const rows = stmt.all(systemId) as { connection_id: number }[];
  return rows.map(r => r.connection_id);
}

// 数据库行类型
interface SystemRow {
  id: number;
  code: string;
  name: string;
  description: string | null;
  department: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

/**
 * 映射数据库行到系统对象
 */
function mapRowToSystem(row: SystemRow): System {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description || undefined,
    department: row.department || undefined,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
