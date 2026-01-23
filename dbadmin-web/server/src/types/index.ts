/**
 * 数据库连接配置类型
 */
export type DbType = 'sqlserver' | 'oracle' | 'dameng' | 'gbase';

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
  dsn?: string; // GBase ODBC DSN
  options?: Record<string, unknown>;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * 业务系统
 */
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

/**
 * 系统-数据库关联
 */
export interface SystemDatabaseRelation {
  id?: number;
  systemId: number;
  connectionId: number;
  relationType?: string;
  isActive?: boolean;
  createdAt?: string;
}

/**
 * 表信息
 */
export interface TableInfo {
  tableName: string;
  tableSchema?: string;
  tableType?: string; // TABLE / VIEW
  tableDesc?: string;
  rowCount?: number;
  createDate?: string;
}

/**
 * 列信息
 */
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

/**
 * 查询结果
 */
export interface QueryResult {
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  executionTime: number;
}

/**
 * 导出历史
 */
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

/**
 * 导出任务状态
 */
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

/**
 * API 响应格式
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

/**
 * 分页参数
 */
export interface PaginationParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

/**
 * 分页结果
 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 用户信息
 */
export interface User {
  username: string;
  role: string;
}

/**
 * JWT Payload
 */
export interface JwtPayload {
  username: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * 导出请求
 */
export interface ExportRequest {
  connectionIds: number[];
  tableNames?: string[];
  format: 'excel' | 'markdown';
  includeData?: boolean;
}

/**
 * 导入解析结果
 */
export interface ImportParseResult {
  tables: ParsedTable[];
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

/**
 * 脚本生成请求
 */
export interface GenerateScriptRequest {
  tables: ParsedTable[];
  dbType: DbType;
}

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
    tableNames?: string[];  // 不传或空数组表示全选
  }>;
}
