/**
 * API 服务
 */
import axios from 'axios';
import type { ApiResponse, ExportTaskStatus, ConfigExportScheme, ConfigExportV2Request } from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 添加 token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Token 过期或无效
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// 认证 API
export const authApi = {
  login: (username: string, password: string) =>
    api.post<ApiResponse<{ token: string; user: { username: string; role: string } }>>('/auth/login', { username, password }),

  logout: () => api.post<ApiResponse>('/auth/logout'),

  getProfile: () => api.get<ApiResponse<{ username: string; role: string }>>('/auth/profile'),

  changePassword: (oldPassword: string, newPassword: string) =>
    api.put<ApiResponse>('/auth/password', { oldPassword, newPassword }),
};

// 连接管理 API
export const connectionApi = {
  getList: (params?: { page?: number; pageSize?: number; keyword?: string }) =>
    api.get<ApiResponse>('/connections', { params }),

  getAll: () => api.get<ApiResponse>('/connections/all'),

  getById: (id: number) => api.get<ApiResponse>(`/connections/${id}`),

  create: (data: unknown) => api.post<ApiResponse>('/connections', data),

  update: (id: number, data: unknown) => api.put<ApiResponse>(`/connections/${id}`, data),

  delete: (id: number) => api.delete<ApiResponse>(`/connections/${id}`),

  test: (id: number) => api.post<ApiResponse>(`/connections/${id}/test`),

  testNew: (data: unknown) => api.post<ApiResponse>('/connections/test', data),
};

// 系统管理 API
export const systemApi = {
  getList: (params?: { page?: number; pageSize?: number; keyword?: string }) =>
    api.get<ApiResponse>('/systems', { params }),

  getAll: () => api.get<ApiResponse>('/systems/all'),

  getById: (id: number) => api.get<ApiResponse>(`/systems/${id}`),

  getDatabases: (id: number) => api.get<ApiResponse>(`/systems/${id}/databases`),

  create: (data: unknown) => api.post<ApiResponse>('/systems', data),

  update: (id: number, data: unknown) => api.put<ApiResponse>(`/systems/${id}`, data),

  delete: (id: number) => api.delete<ApiResponse>(`/systems/${id}`),

  updateDatabases: (id: number, connectionIds: number[]) =>
    api.put<ApiResponse>(`/systems/${id}/databases`, { connectionIds }),
};

// 元数据 API
export const metadataApi = {
  getTables: (connId: number, keyword?: string) =>
    api.get<ApiResponse>(`/metadata/${connId}/tables`, { params: { keyword } }),

  getTableDetail: (connId: number, tableName: string) =>
    api.get<ApiResponse>(`/metadata/${connId}/tables/${tableName}`),

  getColumns: (connId: number, tableName: string) =>
    api.get<ApiResponse>(`/metadata/${connId}/tables/${tableName}/columns`),

  updateTableDesc: (connId: number, tableName: string, description: string) =>
    api.put<ApiResponse>(`/metadata/${connId}/tables/${tableName}/desc`, { description }),

  updateColumnDesc: (connId: number, tableName: string, columnName: string, description: string) =>
    api.put<ApiResponse>(`/metadata/${connId}/columns/${tableName}/${columnName}/desc`, { description }),

  executeQuery: (connId: number, sql: string) =>
    api.post<ApiResponse>(`/metadata/${connId}/query`, { sql }),

  startScan: (connectionIds: number[]) =>
    api.post<ApiResponse<{ taskId: number }>>('/metadata/scan', { connectionIds }),

  getScanStatus: (taskId: number) =>
    api.get<ApiResponse<{
      taskId: number; status: string; progress: number;
      totalTables: number; errorMessage: string | null;
      fileName: string | null; createdAt: string;
    }>>(`/metadata/scan/${taskId}`),
};

// 导出 API
export const exportApi = {
  toExcel: (connectionIds: number[], tableNames?: string[]) =>
    api.post<ApiResponse<{ taskId: number }>>('/export/excel', { connectionIds, tableNames }),

  toMarkdown: (connectionIds: number[], tableNames?: string[]) =>
    api.post<ApiResponse<{ taskId: number }>>('/export/markdown', { connectionIds, tableNames }),

  toConfigTable: (connectionIds: number[], tableNames?: string[]) =>
    api.post<ApiResponse<{ taskId: number }>>('/export/to-config-table', { connectionIds, tableNames }),

  toConfigTableV2: (connections: ConfigExportV2Request['connections']) =>
    api.post<ApiResponse<{ taskId: number }>>('/export/to-config-table-v2', { connections }),

  exportSystem: (systemId: number, format: 'excel' | 'markdown') =>
    api.post<ApiResponse<{ taskId: number }>>(`/export/system/${systemId}`, { format }),

  getTaskStatus: (taskId: number) =>
    api.get<ApiResponse<ExportTaskStatus>>(`/export/task/${taskId}`),

  getHistory: (limit?: number) =>
    api.get<ApiResponse>('/export/history', { params: { limit } }),

  getDownloadUrl: (fileName: string) => `/exports/${fileName}`,

  // 配置方案 API
  getConfigScheme: (name = 'default') =>
    api.get<ApiResponse<{ id: number | null; config: ConfigExportScheme | null; updatedAt: string | null }>>('/export/config-scheme', { params: { name } }),

  saveConfigScheme: (config: ConfigExportScheme, name = 'default') =>
    api.post<ApiResponse<{ success: boolean; id: number }>>('/export/config-scheme', { config, name }),
};

// MONITOR CENTER API
export const monitorCenterApi = {
  startAssetExport: (payload: {
    systemIds: number[];
    targetTable: 'HPHG' | 'HGZS';
    mode: 'incremental' | 'truncate';
  }) =>
    api.post<ApiResponse<{ taskId: number }>>('/monitor-center/assets/export', payload),

  getAssetExportStatus: (taskId: number) =>
    api.get<ApiResponse<{
      taskId: number; status: string; progress: number;
      totalRows: number; errorMessage: string | null;
      fileName: string | null; createdAt: string;
    }>>(`/monitor-center/assets/export/${taskId}`),

  downloadReport: async (key: 'tjc' | 'positive' | 'non-positive') => {
    const response = await api.get(`/monitor-center/reports/${key}`, {
      responseType: 'blob',
    });
    const disposition = (response.headers['content-disposition'] as string | undefined) || '';
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    const filename = match ? decodeURIComponent(match[1]) : `report-${key}.xlsx`;
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

// 导入 API
export const importApi = {
  parseExcel: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<ApiResponse>('/import/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  generateScript: (tables: unknown[], dbType: string) =>
    api.post<ApiResponse<{ script: string }>>('/import/generate-script', { tables, dbType }),

  downloadTemplate: async () => {
    const response = await api.get('/import/template', {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'table_structure_template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
