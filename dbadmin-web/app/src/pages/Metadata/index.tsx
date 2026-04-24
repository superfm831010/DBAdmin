import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Select, Table, Input, Space, Tag, Typography, Empty, message,
  Button, Modal, Progress, Alert,
} from 'antd';
import { TableOutlined, EyeOutlined, SearchOutlined, SyncOutlined } from '@ant-design/icons';
import { connectionApi, metadataApi } from '../../services/api';
import type { DatabaseConnection, TableInfo } from '../../types';
import { DB_TYPE_LABELS } from '../../types';

const { Title, Text } = Typography;

export default function Metadata() {
  const { connId } = useParams<{ connId: string }>();
  const navigate = useNavigate();
  const [connections, setConnections] = useState<DatabaseConnection[]>([]);
  const [selectedConnId, setSelectedConnId] = useState<number | null>(
    connId ? parseInt(connId) : null
  );
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  // 元数据扫描相关
  const [scanOpen, setScanOpen] = useState(false);
  const [scanConnIds, setScanConnIds] = useState<number[]>([]);
  const [scanTaskId, setScanTaskId] = useState<number | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [scanTotal, setScanTotal] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadConnections();
  }, []);

  useEffect(() => {
    if (selectedConnId) {
      loadTables();
    }
  }, [selectedConnId]);

  const loadConnections = async () => {
    try {
      const response = await connectionApi.getAll();
      if (response.data.success) {
        setConnections(response.data.data as DatabaseConnection[]);
      }
    } catch (error) {
      message.error('加载连接列表失败');
    }
  };

  const loadTables = async () => {
    if (!selectedConnId) return;
    setLoading(true);
    try {
      const response = await metadataApi.getTables(selectedConnId, keyword);
      if (response.data.success) {
        setTables(response.data.data as TableInfo[]);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '加载表列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectionChange = (value: number) => {
    setSelectedConnId(value);
    setTables([]);
    navigate(`/metadata/${value}`);
  };

  const handleSearch = () => {
    loadTables();
  };

  const stopPoll = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const startScan = async () => {
    if (!scanConnIds.length) { message.warning('请选择至少一个连接'); return; }
    try {
      const response = await metadataApi.startScan(scanConnIds);
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error?.message || '启动失败');
      }
      const taskId = response.data.data.taskId;
      setScanTaskId(taskId);
      setScanProgress(0);
      setScanStatus('pending');
      setScanTotal(0);
      setScanError(null);
      stopPoll();
      pollRef.current = setInterval(async () => {
        try {
          const r = await metadataApi.getScanStatus(taskId);
          if (r.data.success && r.data.data) {
            const s = r.data.data;
            setScanProgress(s.progress);
            setScanStatus(s.status);
            setScanTotal(s.totalTables);
            setScanError(s.errorMessage);
            if (s.status === 'completed' || s.status === 'failed') {
              stopPoll();
              message[s.status === 'failed' ? 'error' : 'success'](
                s.status === 'failed' ? '扫描失败' : `扫描完成(${s.totalTables} 表)`
              );
            }
          }
        } catch {
          // ignore transient errors
        }
      }, 1500);
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '启动扫描失败');
    }
  };

  useEffect(() => () => stopPoll(), []);

  const columns = [
    {
      title: '表名',
      dataIndex: 'tableName',
      key: 'tableName',
      render: (text: string, record: TableInfo) => (
        <Space>
          <TableOutlined style={{ color: record.tableType === 'VIEW' ? '#722ed1' : '#1890ff' }} />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'tableType',
      key: 'tableType',
      width: 100,
      render: (type: string) => (
        <Tag color={type === 'VIEW' ? 'purple' : 'blue'}>
          {type === 'VIEW' ? '视图' : '表'}
        </Tag>
      ),
    },
    {
      title: 'Schema',
      dataIndex: 'tableSchema',
      key: 'tableSchema',
      width: 150,
      render: (text: string) => text || '-',
    },
    {
      title: '描述',
      dataIndex: 'tableDesc',
      key: 'tableDesc',
      ellipsis: true,
      render: (text: string) => text || <Text type="secondary">-</Text>,
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: TableInfo) => (
        <a onClick={() => navigate(`/metadata/${selectedConnId}/${record.tableName}`)}>
          <EyeOutlined /> 查看
        </a>
      ),
    },
  ];

  const selectedConn = connections.find(c => c.id === selectedConnId);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>元数据浏览</Title>
        <Button type="primary" icon={<SyncOutlined />} onClick={() => setScanOpen(true)}>
          扫描元数据
        </Button>
      </div>

      <Modal
        title="扫描元数据到本地仓库"
        open={scanOpen}
        onOk={startScan}
        onCancel={() => setScanOpen(false)}
        okText="开始扫描"
        cancelText="关闭"
        width={600}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="扫描所选连接的全部表/字段元数据并缓存到本地,供后续 MONITOR CENTER 资产导出使用。"
        />
        <Select
          mode="multiple"
          style={{ width: '100%' }}
          placeholder="选择要扫描的连接(可多选)"
          options={connections.map(c => ({
            value: c.id!,
            label: `${c.displayName || c.name} (${DB_TYPE_LABELS[c.type]})`,
          }))}
          value={scanConnIds}
          onChange={setScanConnIds}
        />
        {scanTaskId && (
          <div style={{ marginTop: 16 }}>
            <Progress percent={scanProgress} status={scanStatus === 'failed' ? 'exception' : scanStatus === 'completed' ? 'success' : 'active'} />
            <Space direction="vertical" size={4}>
              <span>状态:{scanStatus};预计总表数:{scanTotal}</span>
              {scanError && <Alert type="warning" showIcon message="扫描过程中有错误" description={scanError} />}
            </Space>
          </div>
        )}
      </Modal>

      <Card style={{ marginBottom: 16 }}>
        <Space size="large">
          <Space>
            <Text>选择数据库连接:</Text>
            <Select
              style={{ width: 300 }}
              placeholder="请选择数据库连接"
              value={selectedConnId}
              onChange={handleConnectionChange}
              showSearch
              optionFilterProp="label"
              options={connections.map(conn => ({
                value: conn.id,
                label: (
                  <Space>
                    <span>{conn.displayName || conn.name}</span>
                    <Tag>{DB_TYPE_LABELS[conn.type]}</Tag>
                  </Space>
                ),
              }))}
            />
          </Space>

          {selectedConnId && (
            <Space>
              <Input
                placeholder="搜索表名或描述..."
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                onPressEnter={handleSearch}
                style={{ width: 250 }}
                prefix={<SearchOutlined />}
              />
              <a onClick={handleSearch}>搜索</a>
            </Space>
          )}
        </Space>
      </Card>

      {selectedConnId ? (
        <Card
          title={
            <Space>
              <span>表列表</span>
              {selectedConn && (
                <Text type="secondary">
                  {selectedConn.displayName || selectedConn.name} - {selectedConn.host}
                </Text>
              )}
            </Space>
          }
        >
          <Table
            rowKey="tableName"
            columns={columns}
            dataSource={tables}
            loading={loading}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: total => `共 ${total} 个表/视图`,
            }}
          />
        </Card>
      ) : (
        <Card>
          <Empty description="请先选择数据库连接" />
        </Card>
      )}
    </div>
  );
}
