/**
 * 配置方案服务
 * 管理配置表导出方案的保存和加载
 */
import { getDatabase } from '../db/sqlite.js';
import { logger } from '../utils/logger.js';
import type { ConfigExportScheme } from '../types/index.js';

interface SchemeRow {
  id: number;
  name: string;
  config: string;
  updated_at: string;
  created_at: string;
}

/**
 * 获取配置方案（默认获取 default 方案）
 */
export function getConfigScheme(name = 'default'): {
  id: number | null;
  config: ConfigExportScheme | null;
  updatedAt: string | null;
} {
  const db = getDatabase();

  try {
    const stmt = db.prepare(`
      SELECT id, name, config, updated_at
      FROM config_export_scheme
      WHERE name = ?
      ORDER BY updated_at DESC
      LIMIT 1
    `);

    const row = stmt.get(name) as SchemeRow | undefined;

    if (!row) {
      return { id: null, config: null, updatedAt: null };
    }

    const config = JSON.parse(row.config) as ConfigExportScheme;

    return {
      id: row.id,
      config,
      updatedAt: row.updated_at,
    };
  } catch (error) {
    logger.error('[SchemeService] 获取配置方案失败', error);
    return { id: null, config: null, updatedAt: null };
  }
}

/**
 * 保存配置方案（覆盖已有的同名方案）
 */
export function saveConfigScheme(config: ConfigExportScheme, name = 'default'): { success: boolean; id: number } {
  const db = getDatabase();

  try {
    const configJson = JSON.stringify(config);
    const now = new Date().toISOString();

    // 检查是否已存在
    const existingStmt = db.prepare('SELECT id FROM config_export_scheme WHERE name = ?');
    const existing = existingStmt.get(name) as { id: number } | undefined;

    let id: number;

    if (existing) {
      // 更新
      const updateStmt = db.prepare(`
        UPDATE config_export_scheme
        SET config = ?, updated_at = ?
        WHERE name = ?
      `);
      updateStmt.run(configJson, now, name);
      id = existing.id;
      logger.info(`[SchemeService] 更新配置方案: ${name}, id=${id}`);
    } else {
      // 插入
      const insertStmt = db.prepare(`
        INSERT INTO config_export_scheme (name, config, updated_at, created_at)
        VALUES (?, ?, ?, ?)
      `);
      const result = insertStmt.run(name, configJson, now, now);
      id = result.lastInsertRowid as number;
      logger.info(`[SchemeService] 创建配置方案: ${name}, id=${id}`);
    }

    return { success: true, id };
  } catch (error) {
    logger.error('[SchemeService] 保存配置方案失败', error);
    throw error;
  }
}

/**
 * 删除配置方案
 */
export function deleteConfigScheme(name: string): boolean {
  const db = getDatabase();

  try {
    const stmt = db.prepare('DELETE FROM config_export_scheme WHERE name = ?');
    const result = stmt.run(name);

    logger.info(`[SchemeService] 删除配置方案: ${name}, affected=${result.changes}`);
    return result.changes > 0;
  } catch (error) {
    logger.error('[SchemeService] 删除配置方案失败', error);
    return false;
  }
}
