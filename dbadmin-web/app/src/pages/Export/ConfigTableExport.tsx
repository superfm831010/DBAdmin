/**
 * 配置表导出组件
 * 左右分栏布局，支持多库多表选择
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card, Button, Space, Checkbox, Input, Tabs, Badge, Spin, message, Modal, Progress, Alert, Empty,
  Typography,
} from 'antd';
import {
  SaveOutlined, ReloadOutlined, ExportOutlined, SearchOutlined,
  CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined,
  LeftOutlined, RightOutlined,
} from '@ant-design/icons';
import { connectionApi, metadataApi, exportApi } from '../../services/api';
import type {
  DatabaseConnection, TableInfo, ExportTaskStatus, ExportToConfigResult,
  ConfigExportScheme,
} from '../../types';
import { DB_TYPE_LABELS } from '../../types';

const { Text } = Typography;

interface ConnectionWithTables extends DatabaseConnection {
  tables: TableInfo[];
  loadingTables: boolean;
  selectedTables: string[];
}

export default function ConfigTableExport() {
  const [loading, setLoading] = useState(false);
  const [connections, setConnections] = useState<ConnectionWithTables[]>([]);
  const [connectionSearch, setConnectionSearch] = useState('');
  const [tableSearch, setTableSearch] = useState('');

  // 选中的连接 ID 列表
  const [selectedConnIds, setSelectedConnIds] = useState<Set<number>>(new Set());

  // 当前激活的 Tab（连接 ID）
  const [activeConnId, setActiveConnId] = useState<number | null>(null);

  // 配置方案
  const [schemeId, setSchemeId] = useState<number | null>(null);
  const [schemeUpdatedAt, setSchemeUpdatedAt] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // 导出任务状态
  const [exporting, setExporting] = useState(false);
  const [taskStatus, setTaskStatus] = useState<ExportTaskStatus | null>(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [configTableResult, setConfigTableResult] = useState<ExportToConfigResult | null>(null);
  const pollingRef = useRef<number | null>(null);

  // Tab 滚动
  const tabsRef = useRef<HTMLDivElement>(null);

  // 加载连接列表
  useEffect(() => {
    loadConnections();
  }, []);

  // 加载保存的配置方案
  useEffect(() => {
    loadConfigScheme();
  }, []);

  const loadConnections = async () => {
    setLoading(true);
    try {
      const resp = await connectionApi.getAll();
      if (resp.data.success) {
        const conns = (resp.data.data as DatabaseConnection[]).map(c => ({
          ...c,
          tables: [],
          loadingTables: false,
          selectedTables: [],
        }));
        setConnections(conns);
      }
    } catch {
      message.error('加载连接列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadConfigScheme = async () => {
    try {
      const resp = await exportApi.getConfigScheme();
      if (resp.data.success && resp.data.data) {
        const { id, config, updatedAt } = resp.data.data;
        if (config) {
          setSchemeId(id);
          setSchemeUpdatedAt(updatedAt);
          applyScheme(config);
        }
      }
    } catch {
      // 没有保存的配置，忽略
    }
  };

  const applyScheme = async (scheme: ConfigExportScheme) => {
    const newSelectedIds = new Set<number>();
    const tableSelections = new Map<number, string[]>();

    for (const conn of scheme.selectedConnections) {
      newSelectedIds.add(conn.connectionId);
      tableSelections.set(conn.connectionId, conn.selectedTables);
    }

    setSelectedConnIds(newSelectedIds);

    // 更新每个连接的选中表
    setConnections(prev => prev.map(c => ({
      ...c,
      selectedTables: tableSelections.get(c.id!) || [],
    })));

    // 设置第一个选中的连接为激活 Tab
    if (newSelectedIds.size > 0) {
      const firstId = Array.from(newSelectedIds)[0];
      setActiveConnId(firstId);

      // 为所有选中的连接加载表列表
      for (const connId of newSelectedIds) {
        loadTablesForConnectionWithSelection(connId, tableSelections.get(connId) || []);
      }
    }

    setHasUnsavedChanges(false);
  };

  // 加载表列表并保留选中状态
  const loadTablesForConnectionWithSelection = async (connId: number, selectedTables: string[]) => {
    setConnections(prev => {
      const conn = prev.find(c => c.id === connId);
      if (!conn || conn.tables.length > 0 || conn.loadingTables) return prev;
      return prev.map(c =>
        c.id === connId ? { ...c, loadingTables: true } : c
      );
    });

    try {
      const resp = await metadataApi.getTables(connId);
      if (resp.data.success) {
        const tables = resp.data.data as TableInfo[];
        setConnections(prev => prev.map(c =>
          c.id === connId ? { ...c, tables, loadingTables: false, selectedTables } : c
        ));
      }
    } catch {
      setConnections(prev => prev.map(c =>
        c.id === connId ? { ...c, loadingTables: false } : c
      ));
    }
  };

  const loadTablesForConnection = async (connId: number) => {
    const conn = connections.find(c => c.id === connId);
    if (!conn || conn.tables.length > 0 || conn.loadingTables) return;

    setConnections(prev => prev.map(c =>
      c.id === connId ? { ...c, loadingTables: true } : c
    ));

    try {
      const resp = await metadataApi.getTables(connId);
      if (resp.data.success) {
        const tables = resp.data.data as TableInfo[];
        setConnections(prev => prev.map(c =>
          c.id === connId ? { ...c, tables, loadingTables: false } : c
        ));
      }
    } catch {
      message.error('加载表列表失败');
      setConnections(prev => prev.map(c =>
        c.id === connId ? { ...c, loadingTables: false } : c
      ));
    }
  };

  // 切换连接选中状态
  const toggleConnectionSelected = (connId: number, checked: boolean) => {
    setSelectedConnIds(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(connId);
        // 加载表列表
        loadTablesForConnection(connId);
        // 如果没有激活的 Tab，设置为当前
        if (!activeConnId || !newSet.has(activeConnId)) {
          setActiveConnId(connId);
        }
      } else {
        newSet.delete(connId);
        // 如果删除的是激活的 Tab，切换到另一个
        if (activeConnId === connId) {
          const remaining = Array.from(newSet);
          setActiveConnId(remaining.length > 0 ? remaining[0] : null);
        }
      }
      return newSet;
    });
    setHasUnsavedChanges(true);
  };

  // 切换表选中状态
  const toggleTableSelected = (connId: number, tableName: string, checked: boolean) => {
    setConnections(prev => prev.map(c => {
      if (c.id !== connId) return c;

      let newSelected: string[];
      if (checked) {
        // 选中：添加到列表
        newSelected = [...c.selectedTables, tableName];
      } else {
        // 取消选中：如果当前是空数组（全选状态），先填充所有表名再移除
        if (c.selectedTables.length === 0) {
          newSelected = c.tables.map(t => t.tableName).filter(t => t !== tableName);
        } else {
          newSelected = c.selectedTables.filter(t => t !== tableName);
        }
      }
      return { ...c, selectedTables: newSelected };
    }));
    setHasUnsavedChanges(true);
  };

  // 全选/取消全选表
  const toggleAllTables = (connId: number, checked: boolean) => {
    setConnections(prev => prev.map(c => {
      if (c.id !== connId) return c;
      const filteredTables = getFilteredTables(c.tables);
      return {
        ...c,
        selectedTables: checked ? filteredTables.map(t => t.tableName) : [],
      };
    }));
    setHasUnsavedChanges(true);
  };

  // 过滤表
  const getFilteredTables = (tables: TableInfo[]) => {
    if (!tableSearch) return tables;
    const search = tableSearch.toLowerCase();
    return tables.filter(t =>
      t.tableName.toLowerCase().includes(search) ||
      (t.tableDesc && t.tableDesc.toLowerCase().includes(search))
    );
  };

  // 过滤连接
  const getFilteredConnections = () => {
    if (!connectionSearch) return connections;
    const search = connectionSearch.toLowerCase();
    return connections.filter(c =>
      c.name.toLowerCase().includes(search) ||
      (c.displayName && c.displayName.toLowerCase().includes(search)) ||
      (c.database && c.database.toLowerCase().includes(search))
    );
  };

  // 保存配置
  const handleSaveScheme = async () => {
    const scheme: ConfigExportScheme = {
      selectedConnections: Array.from(selectedConnIds).map(connId => {
        const conn = connections.find(c => c.id === connId);
        return {
          connectionId: connId,
          connectionName: conn?.name || '',
          dbName: conn?.database || '',
          selectedTables: conn?.selectedTables || [],
        };
      }),
    };

    try {
      const resp = await exportApi.saveConfigScheme(scheme);
      if (resp.data.success) {
        setSchemeId(resp.data.data!.id);
        setSchemeUpdatedAt(new Date().toISOString());
        setHasUnsavedChanges(false);
        message.success('配置已保存');
      }
    } catch {
      message.error('保存配置失败');
    }
  };

  // 重置为上次配置
  const handleResetScheme = () => {
    loadConfigScheme();
    message.info('已重置为上次保存的配置');
  };

  // 轮询任务状态
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  const startPolling = useCallback((taskId: number) => {
    stopPolling();

    const poll = async () => {
      try {
        const resp = await exportApi.getTaskStatus(taskId);
        if (resp.data.success && resp.data.data) {
          const status = resp.data.data;
          setTaskStatus(status);

          if (status.status === 'completed' || status.status === 'failed') {
            stopPolling();
            setExporting(false);

            if (status.status === 'completed' && status.fileName) {
              try {
                const result = JSON.parse(status.fileName) as ExportToConfigResult;
                setConfigTableResult(result);
                message.success(`导出完成：成功 ${result.successCount} 个表，共 ${result.totalRecords} 条记录`);
              } catch {
                message.success('导出完成');
              }
            } else if (status.status === 'failed') {
              message.error(status.errorMessage || '导出失败');
            }
          }
        }
      } catch {
        // 忽略轮询错误
      }
    };

    poll();
    pollingRef.current = window.setInterval(poll, 2000);
  }, [stopPolling]);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  // 开始导出
  const handleExport = async () => {
    if (selectedConnIds.size === 0) {
      message.warning('请选择至少一个数据库连接');
      return;
    }

    setExporting(true);
    setTaskStatus(null);
    setConfigTableResult(null);

    try {
      // 构建 V2 请求
      const connectionsToExport = Array.from(selectedConnIds).map(connId => {
        const conn = connections.find(c => c.id === connId);
        return {
          connectionId: connId,
          tableNames: conn?.selectedTables.length ? conn.selectedTables : undefined,
        };
      });

      const resp = await exportApi.toConfigTableV2(connectionsToExport);
      const taskId = resp.data.data!.taskId;

      setShowProgressModal(true);
      startPolling(taskId);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '创建导出任务失败');
      setExporting(false);
    }
  };

  // 关闭进度弹窗
  const handleCloseModal = () => {
    setShowProgressModal(false);
    setTaskStatus(null);
    setConfigTableResult(null);
    stopPolling();
  };

  // Tab 滚动
  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsRef.current) {
      const scrollAmount = 200;
      tabsRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  // 获取选中的连接列表（用于 Tab 显示）
  const selectedConnections = connections.filter(c => selectedConnIds.has(c.id!));
  const activeConnection = connections.find(c => c.id === activeConnId);
  const filteredConnections = getFilteredConnections();

  // 统计信息
  const getTotalSelectedTables = () => {
    return connections.reduce((sum, c) => {
      if (!selectedConnIds.has(c.id!)) return sum;
      // 如果 selectedTables 为空，表示全选
      return sum + (c.selectedTables.length || c.tables.length);
    }, 0);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      {/* 顶部操作栏 */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Text>
            已选 <strong>{selectedConnIds.size}</strong> 个库，
            共 <strong>{getTotalSelectedTables()}</strong> 张表
          </Text>
          {hasUnsavedChanges && (
            <Badge status="warning" text="有未保存的更改" />
          )}
          {schemeUpdatedAt && !hasUnsavedChanges && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              上次保存: {new Date(schemeUpdatedAt).toLocaleString()}
            </Text>
          )}
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleResetScheme} disabled={!schemeId}>
            重置为上次配置
          </Button>
          <Button icon={<SaveOutlined />} onClick={handleSaveScheme}>
            保存当前配置
          </Button>
          <Button
            type="primary"
            icon={<ExportOutlined />}
            loading={exporting}
            onClick={handleExport}
          >
            开始导出
          </Button>
        </Space>
      </div>

      {/* 主内容区域：左右分栏 */}
      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 280px)', minHeight: 400 }}>
        {/* 左侧：数据库连接列表 */}
        <Card
          title="数据库选择"
          size="small"
          style={{ width: 320, flexShrink: 0 }}
          bodyStyle={{ padding: 0, height: 'calc(100% - 40px)', overflow: 'auto' }}
        >
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0' }}>
            <Input
              placeholder="搜索连接..."
              prefix={<SearchOutlined />}
              value={connectionSearch}
              onChange={e => setConnectionSearch(e.target.value)}
              allowClear
            />
          </div>
          <div style={{ height: 'calc(100% - 48px)', overflow: 'auto' }}>
            {filteredConnections.length === 0 ? (
              <Empty description="暂无数据库连接" style={{ marginTop: 40 }} />
            ) : (
              filteredConnections.map(conn => (
                <div
                  key={conn.id}
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid #f0f0f0',
                    cursor: 'pointer',
                    backgroundColor: activeConnId === conn.id ? '#e6f7ff' : 'transparent',
                  }}
                  onClick={() => {
                    if (selectedConnIds.has(conn.id!)) {
                      setActiveConnId(conn.id!);
                      loadTablesForConnection(conn.id!);
                    }
                  }}
                >
                  <Checkbox
                    checked={selectedConnIds.has(conn.id!)}
                    onChange={e => toggleConnectionSelected(conn.id!, e.target.checked)}
                    onClick={e => e.stopPropagation()}
                  >
                    <div>
                      <div style={{ fontWeight: 500 }}>
                        {conn.displayName || conn.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {DB_TYPE_LABELS[conn.type]} - {conn.database || conn.host}
                      </div>
                    </div>
                  </Checkbox>
                  {selectedConnIds.has(conn.id!) && conn.tables.length > 0 && (
                    <Badge
                      count={`${conn.selectedTables.length || conn.tables.length}/${conn.tables.length}`}
                      style={{ backgroundColor: conn.selectedTables.length ? '#52c41a' : '#1890ff', marginLeft: 8 }}
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        {/* 右侧：表选择区域 */}
        <Card
          title="表选择"
          size="small"
          style={{ flex: 1 }}
          bodyStyle={{ padding: 0, height: 'calc(100% - 40px)', display: 'flex', flexDirection: 'column' }}
          extra={
            activeConnection && (
              <Text type="secondary">
                已选 {activeConnection.selectedTables.length || activeConnection.tables.length} / {activeConnection.tables.length} 张表
              </Text>
            )
          }
        >
          {selectedConnections.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Empty description="请在左侧选择数据库连接" />
            </div>
          ) : (
            <>
              {/* Tab 栏 */}
              <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #f0f0f0', padding: '0 8px' }}>
                {selectedConnections.length > 5 && (
                  <Button
                    type="text"
                    icon={<LeftOutlined />}
                    size="small"
                    onClick={() => scrollTabs('left')}
                  />
                )}
                <div
                  ref={tabsRef}
                  style={{
                    flex: 1,
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Tabs
                    activeKey={String(activeConnId)}
                    onChange={key => {
                      const connId = parseInt(key);
                      setActiveConnId(connId);
                      loadTablesForConnection(connId);
                    }}
                    size="small"
                    tabBarStyle={{ margin: 0 }}
                    items={selectedConnections.map(conn => ({
                      key: String(conn.id),
                      label: (
                        <span>
                          {conn.displayName || conn.name}
                          <Badge
                            count={conn.selectedTables.length || (conn.tables.length > 0 ? '全' : 0)}
                            size="small"
                            style={{
                              marginLeft: 4,
                              backgroundColor: conn.selectedTables.length ? '#52c41a' : '#1890ff',
                            }}
                          />
                        </span>
                      ),
                    }))}
                  />
                </div>
                {selectedConnections.length > 5 && (
                  <Button
                    type="text"
                    icon={<RightOutlined />}
                    size="small"
                    onClick={() => scrollTabs('right')}
                  />
                )}
              </div>

              {/* 表搜索和全选 */}
              {activeConnection && (
                <div style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: 16, alignItems: 'center' }}>
                  <Input
                    placeholder="搜索表名..."
                    prefix={<SearchOutlined />}
                    value={tableSearch}
                    onChange={e => setTableSearch(e.target.value)}
                    allowClear
                    style={{ width: 200 }}
                  />
                  <Checkbox
                    checked={
                      activeConnection.tables.length > 0 &&
                      (activeConnection.selectedTables.length === 0 ||
                        activeConnection.selectedTables.length === getFilteredTables(activeConnection.tables).length)
                    }
                    indeterminate={
                      activeConnection.selectedTables.length > 0 &&
                      activeConnection.selectedTables.length < getFilteredTables(activeConnection.tables).length
                    }
                    onChange={e => toggleAllTables(activeConnId!, e.target.checked)}
                  >
                    全选
                  </Checkbox>
                  <Text type="secondary">
                    (空表示全选)
                  </Text>
                </div>
              )}

              {/* 表列表 */}
              <div style={{ flex: 1, overflow: 'auto', padding: '8px 12px' }}>
                {activeConnection?.loadingTables ? (
                  <div style={{ textAlign: 'center', padding: 40 }}>
                    <Spin />
                    <div style={{ marginTop: 8 }}>加载表列表中...</div>
                  </div>
                ) : activeConnection?.tables.length === 0 ? (
                  <Empty description="暂无表数据" />
                ) : (
                  getFilteredTables(activeConnection?.tables || []).map(table => (
                    <div
                      key={table.tableName}
                      style={{
                        padding: '6px 0',
                        borderBottom: '1px solid #f5f5f5',
                      }}
                    >
                      <Checkbox
                        checked={
                          activeConnection!.selectedTables.length === 0 ||
                          activeConnection!.selectedTables.includes(table.tableName)
                        }
                        onChange={e => toggleTableSelected(activeConnId!, table.tableName, e.target.checked)}
                      >
                        <span style={{ fontWeight: 500 }}>{table.tableName}</span>
                        {table.tableDesc && (
                          <span style={{ marginLeft: 8, color: '#999', fontSize: 12 }}>
                            {table.tableDesc}
                          </span>
                        )}
                      </Checkbox>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* 导出进度弹窗 */}
      <Modal
        title="导出进度"
        open={showProgressModal}
        onCancel={handleCloseModal}
        footer={
          taskStatus?.status === 'completed' ? (
            <Button onClick={handleCloseModal}>关闭</Button>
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
