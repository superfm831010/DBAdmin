import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Select, Table, Input, Space, Tag, Typography, Empty, message,
} from 'antd';
import { TableOutlined, EyeOutlined, SearchOutlined } from '@ant-design/icons';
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
      <Title level={4}>元数据浏览</Title>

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
