/**
 * 数据库适配器常量
 */
export declare const DEFAULT_PORTS: Record<string, number>;
/**
 * 获取规范化的端口号
 * 如果端口为空，使用数据库类型的默认端口
 */
export declare function getNormalizedPort(type: string, port: number | undefined | null): number;
//# sourceMappingURL=constants.d.ts.map