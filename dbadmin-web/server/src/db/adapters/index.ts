/**
 * 数据库适配器工厂
 */
import type { DatabaseConnection } from '../../types/index.js';
import type { BaseAdapter } from './base.js';
import { SqlServerAdapter } from './sqlserver.js';
import { OracleAdapter } from './oracle.js';
import { DamengAdapter } from './dameng.js';
import { GbaseAdapter } from './gbase.js';
import { logger } from '../../utils/logger.js';
import { DEFAULT_PORTS, getNormalizedPort } from './constants.js';

// 适配器缓存
const adapterCache = new Map<string, BaseAdapter>();

/**
 * 生成规范化的缓存键
 * 确保端口号始终使用数字类型，空端口使用默认值
 */
function getNormalizedCacheKey(connection: DatabaseConnection): string {
  const normalizedPort = getNormalizedPort(connection.type, connection.port);
  return `${connection.type}:${connection.host}:${normalizedPort}:${connection.database || ''}:${connection.user || ''}`;
}

/**
 * 创建数据库适配器
 */
export function createAdapter(connection: DatabaseConnection): BaseAdapter {
  const cacheKey = getNormalizedCacheKey(connection);

  // 检查缓存
  const cached = adapterCache.get(cacheKey);
  if (cached) {
    logger.debug('使用缓存的适配器:', cacheKey);
    return cached;
  }

  logger.info('创建新的数据库适配器:', { type: connection.type, host: connection.host, cacheKey });

  let adapter: BaseAdapter;

  switch (connection.type) {
    case 'sqlserver':
      adapter = new SqlServerAdapter(connection);
      break;
    case 'oracle':
      adapter = new OracleAdapter(connection);
      break;
    case 'dameng':
      adapter = new DamengAdapter(connection);
      break;
    case 'gbase':
      adapter = new GbaseAdapter(connection);
      break;
    default:
      throw new Error(`不支持的数据库类型: ${connection.type}`);
  }

  // 缓存适配器
  adapterCache.set(cacheKey, adapter);
  return adapter;
}

/**
 * 关闭所有适配器
 */
export async function closeAllAdapters(): Promise<void> {
  for (const adapter of adapterCache.values()) {
    try {
      await adapter.close();
    } catch (error) {
      console.error('关闭适配器失败:', error);
    }
  }
  adapterCache.clear();
}

/**
 * 从缓存中移除适配器
 */
export async function removeAdapter(connection: DatabaseConnection): Promise<void> {
  const cacheKey = getNormalizedCacheKey(connection);
  const adapter = adapterCache.get(cacheKey);
  if (adapter) {
    try {
      await adapter.close();
      logger.debug('关闭并移除适配器缓存:', cacheKey);
    } catch (error) {
      logger.error('关闭适配器失败:', error);
    }
    adapterCache.delete(cacheKey);
  }
}

/**
 * 使适配器缓存失效
 * 用于连接配置更新后清除可能的旧缓存
 */
export async function invalidateAdapterCache(connection: DatabaseConnection): Promise<void> {
  // 尝试移除所有可能匹配的缓存键（包括空端口和默认端口的情况）
  const keysToRemove: string[] = [];
  const baseKey = `${connection.type}:${connection.host}:`;

  for (const key of adapterCache.keys()) {
    if (key.startsWith(baseKey)) {
      // 检查数据库和用户是否匹配
      const parts = key.split(':');
      const keyDatabase = parts[3] || '';
      const keyUser = parts[4] || '';
      const connDatabase = connection.database || '';
      const connUser = connection.user || '';

      if (keyDatabase === connDatabase && keyUser === connUser) {
        keysToRemove.push(key);
      }
    }
  }

  for (const key of keysToRemove) {
    const adapter = adapterCache.get(key);
    if (adapter) {
      try {
        await adapter.close();
        logger.info('缓存失效，关闭适配器:', key);
      } catch (error) {
        logger.error('关闭适配器失败:', error);
      }
      adapterCache.delete(key);
    }
  }
}

export { BaseAdapter } from './base.js';
export { SqlServerAdapter } from './sqlserver.js';
export { OracleAdapter } from './oracle.js';
export { DamengAdapter } from './dameng.js';
export { GbaseAdapter } from './gbase.js';
export { DEFAULT_PORTS, getNormalizedPort } from './constants.js';
