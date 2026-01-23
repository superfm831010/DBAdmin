/**
 * 数据库适配器常量
 */

// 默认端口映射
export const DEFAULT_PORTS: Record<string, number> = {
  sqlserver: 1433,
  oracle: 1521,
  dameng: 5236,
  gbase: 5258,
};

/**
 * 获取规范化的端口号
 * 如果端口为空，使用数据库类型的默认端口
 */
export function getNormalizedPort(type: string, port: number | undefined | null): number {
  if (port !== undefined && port !== null) {
    return Number(port);
  }
  return DEFAULT_PORTS[type] || 0;
}
