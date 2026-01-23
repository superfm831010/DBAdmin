/**
 * 导出中心页面
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Card, Button, Space, Select, Transfer, Radio, message, Typography, Spin, Divider,
  Tabs, Alert, Modal, Progress,
} from 'antd';
import {
  DownloadOutlined, FileExcelOutlined, FileMarkdownOutlined, HistoryOutlined,
  DatabaseOutlined, AppstoreOutlined, CheckCircleOutlined, CloseCircleOutlined,
  LoadingOutlined, CloudUploadOutlined,
} from '@ant-design/icons';
import { connectionApi, systemApi, exportApi, metadataApi } from '../../services/api';
import type { DatabaseConnection, System, TableInfo, ExportTaskStatus, ExportToConfigResult } from '../../types';
import { DB_TYPE_LABELS } from '../../types';
import ConfigTableExport from './ConfigTableExport';

const { Title, Text } = Typography;
const { Option } = Select;

type ExportMode = 'single' | 'system' | 'configTable';
type ExportFormat = 'excel' | 'markdown';

export default function Export() {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [connections, setConnections] = useState<DatabaseConnection[]>([]);
  const [systems, setSystems] = useState<System[]>([]);

  // 单库导出状态
  const [selectedConnIds, setSelectedConnIds] = useState<number[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);

  // 系统导出状态
  const [selectedSystemId, setSelectedSystemId] = useState<number | null>(null);

  // 通用状态
  const [exportMode, setExportMode] = useState<ExportMode>('single');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('excel');

  // 异步任务状态
  const [_currentTaskId, setCurrentTaskId] = useState<number | null>(null);
  const [taskStatus, setTaskStatus] = useState<ExportTaskStatus | null>(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [configTableResult, setConfigTableResult] = useState<ExportToConfigResult | null>(null);
  const pollingRef = useRef<number | null>(null);

  // 清理轮询
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  // 轮询任务状态
  const startPolling = useCallback((taskId: number, isConfigTable = false) => {
    stopPolling();

    const poll = async () => {
      try {
        const resp = await exportApi.getTaskStatus(taskId);
        if (resp.data.success && resp.data.data) {
          const status = resp.data.data;
          setTaskStatus(status);

          // 任务完成或失败时停止轮询
          if (status.status === 'completed' || status.status === 'failed') {
            stopPolling();
            setExporting(false);

            if (status.status === 'completed') {
              if (isConfigTable && status.fileName) {
                // 解析配置表导出结果
                try {
                  const result = JSON.parse(status.fileName) as ExportToConfigResult;
                  setConfigTableResult(result);
                  message.success(`导出完成：成功 ${result.successCount} 个表，共 ${result.totalRecords} 条记录`);
                } catch {
                  message.success('导出完成');
                }
              } else if (status.fileName) {
                message.success('导出完成');
              }
            } else if (status.status === 'failed') {
              message.error(status.errorMessage || '导出失败');
            }
          }
        }
      } catch (error) {
        console.error('轮询任务状态失败:', error);
      }
    };

    // 立即执行一次
    poll();
    // 每 2 秒轮询一次
    pollingRef.current = window.setInterval(poll, 2000);
  }, [stopPolling]);

  // 组件卸载时清理轮询
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedConnIds.length === 1) {
      loadTables(selectedConnIds[0]);
    } else {
      setTables([]);
      setSelectedTables([]);
    }
  }, [selectedConnIds]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [connResp, sysResp] = await Promise.all([
        connectionApi.getAll(),
        systemApi.getAll(),
      ]);

      if (connResp.data.success) {
        setConnections(connResp.data.data as DatabaseConnection[]);
      }
      if (sysResp.data.success) {
        setSystems(sysResp.data.data as System[]);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadTables = async (connId: number) => {
    setLoadingTables(true);
    try {
      const response = await metadataApi.getTables(connId);
      if (response.data.success) {
        const tableList = response.data.data as TableInfo[];
        setTables(tableList);
        if (tableList.length === 0) {
          message.warning('未找到任何表，请检查数据库用户权限');
        }
      } else {
        message.error(response.data.message || '加载表列表失败');
      }
    } catch (error) {
      message.error('加载表列表失败');
    } finally {
      setLoadingTables(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setTaskStatus(null);
    setConfigTableResult(null);

    try {
      let taskId: number;

      if (exportMode === 'single') {
        if (selectedConnIds.length === 0) {
          message.warning('请选择至少一个数据库连接');
          setExporting(false);
          return;
        }

        const tableNames = selectedTables.length > 0 ? selectedTables : undefined;

        if (exportFormat === 'excel') {
          const resp = await exportApi.toExcel(selectedConnIds, tableNames);
          taskId = resp.data.data!.taskId;
        } else {
          const resp = await exportApi.toMarkdown(selectedConnIds, tableNames);
          taskId = resp.data.data!.taskId;
        }
      } else if (exportMode === 'system') {
        if (!selectedSystemId) {
          message.warning('请选择一个业务系统');
          setExporting(false);
          return;
        }

        const resp = await exportApi.exportSystem(selectedSystemId, exportFormat);
        taskId = resp.data.data!.taskId;
      } else {
        // configTable mode 由 ConfigTableExport 组件处理
        setExporting(false);
        return;
      }

      // 设置任务 ID 并显示进度弹窗
      setCurrentTaskId(taskId);
      setShowProgressModal(true);

      // 开始轮询任务状态
      startPolling(taskId, false);

    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '创建导出任务失败');
      setExporting(false);
    }
  };

  // 下载文件
  const handleDownload = () => {
    if (taskStatus?.fileName) {
      const downloadUrl = exportApi.getDownloadUrl(taskStatus.fileName);
      window.open(downloadUrl, '_blank');
    }
  };

  // 关闭进度弹窗
  const handleCloseModal = () => {
    setShowProgressModal(false);
    setCurrentTaskId(null);
    setTaskStatus(null);
    setConfigTableResult(null);
    stopPolling();
  };

  const tabItems = [
    {
      key: 'single',
      label: (
        <span>
          <DatabaseOutlined /> 单库导出
        </span>
      ),
      children: (
        <div>
          <div style={{ marginBottom: 16 }}>
            <Text strong>选择数据库连接：</Text>
            <Select
              mode="multiple"
              placeholder="选择要导出的数据库连接"
              style={{ width: '100%', marginTop: 8 }}
              value={selectedConnIds}
              onChange={setSelectedConnIds}
              optionFilterProp="children"
            >
              {connections.map(conn => (
                <Option key={conn.id} value={conn.id}>
                  {conn.displayName || conn.name} ({DB_TYPE_LABELS[conn.type]})
                </Option>
              ))}
            </Select>
          </div>

          {selectedConnIds.length === 1 && (
            <div style={{ marginBottom: 16 }}>
              <Text strong>选择要导出的表（可选，不选则导出全部）：</Text>
              <Spin spinning={loadingTables}>
                <Transfer
                  dataSource={tables.map(t => ({
                    key: t.tableName,
                    title: t.tableName,
                    description: t.tableDesc || '',
                  }))}
                  targetKeys={selectedTables}
                  onChange={keys => setSelectedTables(keys as string[])}
                  render={item => (
                    <span title={item.description}>
                      {item.title}
                    </span>
                  )}
                  titles={['可选表', '已选表']}
                  listStyle={{ width: 300, height: 300 }}
                  showSearch
                  filterOption={(inputValue, option) =>
                    option.title!.toLowerCase().includes(inputValue.toLowerCase())
                  }
                  style={{ marginTop: 8 }}
                />
              </Spin>
            </div>
          )}

          {selectedConnIds.length > 1 && (
            <Alert
              type="info"
              message="已选择多个数据库连接，将导出所有选中连接的全部表"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}
        </div>
      ),
    },
    {
      key: 'system',
      label: (
        <span>
          <AppstoreOutlined /> 批量导出（按系统）
        </span>
      ),
      children: (
        <div>
          <div style={{ marginBottom: 16 }}>
            <Text strong>选择业务系统：</Text>
            <Select
              placeholder="选择要导出的业务系统"
              style={{ width: '100%', marginTop: 8 }}
              value={selectedSystemId}
              onChange={setSelectedSystemId}
              optionFilterProp="children"
            >
              {systems.map(sys => (
                <Option key={sys.id} value={sys.id}>
                  {sys.name} ({sys.code})
                </Option>
              ))}
            </Select>
          </div>

          {selectedSystemId && (
            <Alert
              type="info"
              message="将导出该系统关联的所有数据库的全部表结构"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}
        </div>
      ),
    },
    {
      key: 'configTable',
      label: (
        <span>
          <CloudUploadOutlined /> 配置表导出
        </span>
      ),
      children: <ConfigTableExport />,
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>导出中心</Title>
        <Link to="/export/history">
          <Button icon={<HistoryOutlined />}>导出历史</Button>
        </Link>
      </div>

      <Card>
        <Tabs
          activeKey={exportMode}
          onChange={key => setExportMode(key as ExportMode)}
          items={tabItems}
        />

        {exportMode !== 'configTable' && (
          <>
            <Divider />

            <div style={{ marginBottom: 16 }}>
              <Text strong>导出格式：</Text>
              <Radio.Group
                value={exportFormat}
                onChange={e => setExportFormat(e.target.value)}
                style={{ marginLeft: 16 }}
              >
                <Radio.Button value="excel">
                  <FileExcelOutlined /> Excel (.xlsx)
                </Radio.Button>
                <Radio.Button value="markdown">
                  <FileMarkdownOutlined /> Markdown (.md)
                </Radio.Button>
              </Radio.Group>
            </div>

            <Space>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                loading={exporting}
                onClick={handleExport}
                size="large"
              >
                开始导出
              </Button>
            </Space>
          </>
        )}
      </Card>

      {/* 导出进度弹窗 */}
      <Modal
        title="导出进度"
        open={showProgressModal}
        onCancel={handleCloseModal}
        footer={
          taskStatus?.status === 'completed' ? (
            <Space>
              <Button onClick={handleCloseModal}>关闭</Button>
              {!configTableResult && taskStatus.fileName && (
                <Button type="primary" icon={<DownloadOutlined />} onClick={handleDownload}>
                  下载文件
                </Button>
              )}
            </Space>
          ) : taskStatus?.status === 'failed' ? (
            <Button onClick={handleCloseModal}>关闭</Button>
          ) : null
        }
        closable={taskStatus?.status === 'completed' || taskStatus?.status === 'failed'}
        maskClosable={false}
        width={configTableResult?.failures?.length ? 600 : 416}
      >
        {taskStatus ? (
          <div>
            {/* 状态图标和文字 */}
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              {taskStatus.status === 'pending' && (
                <>
                  <LoadingOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                  <div style={{ marginTop: 16 }}>等待执行...</div>
                </>
              )}
              {taskStatus.status === 'running' && (
                <>
                  <LoadingOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                  <div style={{ marginTop: 16 }}>正在导出...</div>
                </>
              )}
              {taskStatus.status === 'completed' && (
                <>
                  <CheckCircleOutlined style={{ fontSize: 48, color: '#52c41a' }} />
                  <div style={{ marginTop: 16 }}>导出完成</div>
                </>
              )}
              {taskStatus.status === 'failed' && (
                <>
                  <CloseCircleOutlined style={{ fontSize: 48, color: '#ff4d4f' }} />
                  <div style={{ marginTop: 16 }}>导出失败</div>
                </>
              )}
            </div>

            {/* 进度条 */}
            {(taskStatus.status === 'running' || taskStatus.status === 'completed') && taskStatus.totalTables > 0 && (
              <div style={{ marginBottom: 16 }}>
                <Progress
                  percent={Math.round((taskStatus.progress / taskStatus.totalTables) * 100)}
                  status={taskStatus.status === 'completed' ? 'success' : 'active'}
                />
                <div style={{ textAlign: 'center', marginTop: 8, color: '#666' }}>
                  {taskStatus.progress} / {taskStatus.totalTables} 表
                </div>
              </div>
            )}

            {/* 当前处理的表 */}
            {taskStatus.status === 'running' && taskStatus.currentTable && (
              <div style={{ textAlign: 'center', color: '#999' }}>
                正在处理: {taskStatus.currentTable}
              </div>
            )}

            {/* 错误信息 */}
            {taskStatus.status === 'failed' && taskStatus.errorMessage && (
              <Alert type="error" message={taskStatus.errorMessage} style={{ marginTop: 16 }} />
            )}

            {/* 配置表导出结果 */}
            {taskStatus.status === 'completed' && configTableResult && (
              <div style={{ marginTop: 16 }}>
                <Alert
                  type={configTableResult.failCount > 0 ? 'warning' : 'success'}
                  message={
                    <div>
                      <div>成功导出 <strong>{configTableResult.successCount}</strong> 个表</div>
                      <div>共 <strong>{configTableResult.totalRecords}</strong> 条记录</div>
                      {configTableResult.failCount > 0 && (
                        <div style={{ color: '#ff4d4f' }}>失败 <strong>{configTableResult.failCount}</strong> 个表</div>
                      )}
                    </div>
                  }
                  style={{ marginBottom: 16 }}
                />
                {configTableResult.failures && configTableResult.failures.length > 0 && (
                  <div style={{ maxHeight: 200, overflow: 'auto' }}>
                    <Text strong>失败详情：</Text>
                    {configTableResult.failures.map((f, idx) => (
                      <div key={idx} style={{ padding: '4px 0', fontSize: 12, color: '#666' }}>
                        [{f.server}/{f.dbName}/{f.tableName}]: {f.error}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 文件名（非配置表导出时显示） */}
            {taskStatus.status === 'completed' && !configTableResult && taskStatus.fileName && (
              <div style={{ textAlign: 'center', marginTop: 16, color: '#666' }}>
                文件: {taskStatus.fileName}
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin />
          </div>
        )}
      </Modal>
    </div>
  );
}
