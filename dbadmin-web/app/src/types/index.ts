/**
 * 前端类型定义
 */

export type DbType = 'sqlserver' | 'oracle' | 'dameng' | 'gbase';

export type ConnectionCategory =
  | 'zongshu_xiafa'
  | 'wuliu_xiafa'
  | 'guanji_yingyong'
  | 'jiu_yuding'
  | 'heps_xin_yuding';

export const CATEGORY_OPTIONS: { value: ConnectionCategory; label: string }[] = [
  { value: 'zongshu_xiafa',   label: '总署下发库' },
  { value: 'wuliu_xiafa',     label: '物流下发库' },
  { value: 'guanji_yingyong', label: '关级应用数据库' },
  { value: 'jiu_yuding',      label: '旧预定数据库' },
  { value: 'heps_xin_yuding', label: 'HEPS新预定数据库' },
];

export const CATEGORY_LABELS: Record<ConnectionCategory, string> =
  Object.fromEntries(CATEGORY_OPTIONS.map(o => [o.value, o.label])) as Record<ConnectionCategory, string>;

export interface DatabaseConnection {
  id?: number;
  name: string;
  displayName?: string;
  type: DbType;
  host: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  dsn?: string;
  options?: Record<string, unknown>;
  description?: string;
  category?: ConnectionCategory;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface System {
  id?: number;
  code: string;
  name: string;
  description?: string;
  department?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  databases?: DatabaseConnection[];
}

export interface TableInfo {
  tableName: string;
  tableSchema?: string;
  tableType?: string;
  tableDesc?: string;
  rowCount?: number;
  createDate?: string;
}

export interface ColumnInfo {
  columnName: string;
  dataType: string;
  maxLength?: number;
  numericPrecision?: number;
  numericScale?: number;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isIdentity: boolean;
  defaultValue?: string;
  columnDesc?: string;
  ordinalPosition: number;
}

export interface ExportHistory {
  id?: number;
  exportType: 'excel' | 'markdown';
  connectionIds: string;
  systemId?: number;
  fileName?: string;
  status?: string;
  progress?: number;
  totalTables?: number;
  currentTable?: string;
  errorMessage?: string;
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface ExportTaskStatus {
  id: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  totalTables: number;
  currentTable: string | null;
  fileName: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface User {
  username: string;
  role: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ParsedTable {
  tableName: string;
  tableDesc?: string;
  columns: ParsedColumn[];
}

export interface ParsedColumn {
  columnName: string;
  dataType: string;
  length?: number;
  precision?: number;
  scale?: number;
  isNullable: boolean;
  isPrimaryKey: boolean;
  defaultValue?: string;
  columnDesc?: string;
}

export const DB_TYPE_OPTIONS = [
  { label: 'SQL Server', value: 'sqlserver' },
  { label: 'Oracle', value: 'oracle' },
  { label: '达梦 (DM)', value: 'dameng' },
  { label: 'GBase', value: 'gbase' },
];

export const DB_TYPE_LABELS: Record<DbType, string> = {
  sqlserver: 'SQL Server',
  oracle: 'Oracle',
  dameng: '达梦 (DM)',
  gbase: 'GBase',
};

export const DEFAULT_PORTS: Record<DbType, number> = {
  sqlserver: 1433,
  oracle: 1521,
  dameng: 5236,
  gbase: 5258,
};

/**
 * 导出格式类型
 */
export type ExportFormat = 'excel' | 'markdown' | 'configTable';

/**
 * 导出到配置表结果
 */
export interface ExportToConfigResult {
  successCount: number;
  failCount: number;
  totalRecords: number;
  failures: Array<{
    server: string;
    dbName: string;
    tableName: string;
    error: string;
  }>;
}

/**
 * 配置表导出方案 - 选中的连接及其表
 */
export interface ConfigExportSchemeConnection {
  connectionId: number;
  connectionName: string;
  dbName: string;
  selectedTables: string[];  // 空数组表示全选
}

/**
 * 配置表导出方案
 */
export interface ConfigExportScheme {
  selectedConnections: ConfigExportSchemeConnection[];
}

/**
 * 配置表导出 V2 请求
 */
export interface ConfigExportV2Request {
  connections: Array<{
    connectionId: number;
    tableNames?: string[];
  }>;
}
