import type { ConfigExportScheme } from '../types/index.js';
/**
 * 获取配置方案（默认获取 default 方案）
 */
export declare function getConfigScheme(name?: string): {
    id: number | null;
    config: ConfigExportScheme | null;
    updatedAt: string | null;
};
/**
 * 保存配置方案（覆盖已有的同名方案）
 */
export declare function saveConfigScheme(config: ConfigExportScheme, name?: string): {
    success: boolean;
    id: number;
};
/**
 * 删除配置方案
 */
export declare function deleteConfigScheme(name: string): boolean;
//# sourceMappingURL=scheme.service.d.ts.map