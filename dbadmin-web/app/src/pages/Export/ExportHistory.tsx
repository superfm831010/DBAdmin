/**
 * 导出历史页面
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Card, Table, Button, Tag, Space, Typography, message, Empty, Progress,
} from 'antd';
import {
  ArrowLeftOutlined, DownloadOutlined, FileExcelOutlined, FileMarkdownOutlined,
  LoadingOutlined, SyncOutlined,
} from '@ant-design/icons';
import { exportApi, connectionApi } from '../../services/api';
import type { ExportHistory, DatabaseConnection } from '../../types';
import dayjs from 'dayjs';

const { Title } = Typography;

export default function ExportHistoryPage() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ExportHistory[]>([]);
  const [connections, setConnections] = useState<Map<number, DatabaseConnection>>(new Map());
  const autoRefreshRef = useRef<number | null>(null);

  // 检查是否有进行中的任务
  const hasRunningTasks = useCallback(() => {
    return data.some(item => item.status === 'pending' || item.status === 'running');
  }, [data]);

  // 启动自动刷新
  const startAutoRefresh = useCallback(() => {
    if (autoRefreshRef.current) return;
    autoRefreshRef.current = window.setInterval(() => {
      loadDataSilent();
    }, 3000);
  }, []);

  // 停止自动刷新
  const stopAutoRefresh = useCallback(() => {
    if (autoRefreshRef.current) {
      clearInterval(autoRefreshRef.current);
      autoRefreshRef.current = null;
    }
  }, []);

  // 静默加载（不显示 loading 状态）
  const loadDataSilent = async () => {
    try {
      const historyResp = await exportApi.getHistory(100);
      if (historyResp.data.success) {
        setData(historyResp.data.data as ExportHistory[]);
      }
    } catch (error) {
      console.error('刷新数据失败:', error);
    }
  };

  useEffect(() => {
    loadData();
    return () => stopAutoRefresh();
  }, [stopAutoRefresh]);

  // 当数据变化时，检查是否需要自动刷新
  useEffect(() => {
    if (hasRunningTasks()) {
      startAutoRefresh();
    } else {
      stopAutoRefresh();
    }
  }, [data, hasRunningTasks, startAutoRefresh, stopAutoRefresh]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [historyResp, connResp] = await Promise.all([
        exportApi.getHistory(100),
        connectionApi.getAll(),
      ]);

      if (historyResp.data.success) {
        setData(historyResp.data.data as ExportHistory[]);
      }

      if (connResp.data.success) {
        const connList = connResp.data.data as DatabaseConnection[];
        const connMap = new Map<number, DatabaseConnection>();
        connList.forEach(conn => {
          if (conn.id) connMap.set(conn.id, conn);
        });
        setConnections(connMap);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getConnectionNames = (connectionIds: string): string => {
    try {
      const ids = JSON.parse(connectionIds) as number[];
      return ids
        .map(id => {
          const conn = connections.get(id);
          return conn ? (conn.displayName || conn.name) : `#${id}`;
        })
        .join(', ');
    } catch {
      return connectionIds;
    }
  };

  const handleDownload = (fileName?: string) => {
    if (!fileName) {
      message.warning('文件不存在');
      return;
    }
    const url = exportApi.getDownloadUrl(fileName);
    window.open(url, '_blank');
  };

  const columns = [
    {
      title: '导出时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (text: string) => dayjs(text).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '导出格式',
      dataIndex: 'exportType',
      key: 'exportType',
      width: 120,
      render: (type: string) => (
        <Tag
          icon={type === 'excel' ? <FileExcelOutlined /> : <FileMarkdownOutlined />}
          color={type === 'excel' ? 'green' : 'blue'}
        >
          {type === 'excel' ? 'Excel' : 'Markdown'}
        </Tag>
      ),
    },
    {
      title: '数据库连接',
      dataIndex: 'connectionIds',
      key: 'connectionIds',
      ellipsis: true,
      render: (text: string) => getConnectionNames(text),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 180,
      render: (status: string, record: ExportHistory) => {
        if (status === 'pending') {
          return (
            <Tag icon={<LoadingOutlined spin />} color="default">
              等待中
            </Tag>
          );
        }
        if (status === 'running') {
          const percent = record.totalTables && record.totalTables > 0
            ? Math.round((record.progress || 0) / record.totalTables * 100)
            : 0;
          return (
            <div style={{ minWidth: 120 }}>
              <Tag icon={<SyncOutlined spin />} color="processing">
                导出中
              </Tag>
              <Progress
                percent={percent}
                size="small"
                status="active"
                style={{ marginTop: 4 }}
              />
              {record.currentTable && (
                <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>
                  {record.currentTable}
                </div>
              )}
            </div>
          );
        }
        if (status === 'completed') {
          return <Tag color="success">成功</Tag>;
        }
        if (status === 'failed') {
          return (
            <Tag color="error" title={record.errorMessage || ''}>
              失败
            </Tag>
          );
        }
        return <Tag>{status}</Tag>;
      },
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: ExportHistory) => (
        <Button
          type="link"
          icon={<DownloadOutlined />}
          onClick={() => handleDownload(record.fileName)}
          disabled={!record.fileName || record.status !== 'completed'}
        >
          下载
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space>
          <Link to="/export">
            <Button icon={<ArrowLeftOutlined />}>返回导出中心</Button>
          </Link>
          <Title level={4} style={{ margin: 0 }}>导出历史</Title>
        </Space>
        <Button onClick={loadData} loading={loading}>刷新</Button>
      </div>

      <Card>
        {data.length > 0 ? (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={data}
            loading={loading}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: total => `共 ${total} 条`,
            }}
          />
        ) : (
          <Empty description="暂无导出记录" />
        )}
      </Card>
    </div>
  );
}
