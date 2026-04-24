import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Button, Space, Input, Card, Tag, Popconfirm, message, Typography,
  Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, LinkOutlined, SearchOutlined,
} from '@ant-design/icons';
import { connectionApi } from '../../services/api';
import type { DatabaseConnection, PaginatedResult } from '../../types';
import { DB_TYPE_LABELS, CATEGORY_LABELS } from '../../types';

const { Title } = Typography;

export default function Connections() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DatabaseConnection[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [testingId, setTestingId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, [pagination.current, pagination.pageSize]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await connectionApi.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword,
      });
      if (response.data.success) {
        const result = response.data.data as PaginatedResult<DatabaseConnection>;
        setData(result.items);
        setPagination(prev => ({ ...prev, total: result.total }));
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }));
    loadData();
  };

  const handleDelete = async (id: number) => {
    try {
      await connectionApi.delete(id);
      message.success('删除成功');
      loadData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleTest = async (id: number) => {
    setTestingId(id);
    try {
      const response = await connectionApi.test(id);
      const result = response.data.data as { success: boolean; message: string };
      if (result.success) {
        message.success('连接成功');
      } else {
        message.error(result.message || '连接失败');
      }
    } catch (error) {
      message.error('测试连接失败');
    } finally {
      setTestingId(null);
    }
  };

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: DatabaseConnection) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 500 }}>{record.displayName || text}</span>
          <span style={{ fontSize: 12, color: '#999' }}>{text}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: string) => <Tag color="blue">{DB_TYPE_LABELS[type as keyof typeof DB_TYPE_LABELS]}</Tag>,
    },
    {
      title: '服务器',
      key: 'server',
      render: (_: unknown, record: DatabaseConnection) => (
        <span>{record.host}:{record.port || '-'}</span>
      ),
    },
    {
      title: '数据库',
      dataIndex: 'database',
      key: 'database',
      render: (text: string) => text || '-',
    },
    {
      title: '所属类型',
      dataIndex: 'category',
      key: 'category',
      width: 140,
      render: (value: string) =>
        value ? <Tag color="geekblue">{CATEGORY_LABELS[value as keyof typeof CATEGORY_LABELS] || value}</Tag> : '-',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: unknown, record: DatabaseConnection) => (
        <Space>
          <Tooltip title="测试连接">
            <Button
              type="text"
              icon={<LinkOutlined />}
              loading={testingId === record.id}
              onClick={() => handleTest(record.id!)}
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => navigate(`/connections/${record.id}/edit`)}
            />
          </Tooltip>
          <Popconfirm
            title="确定删除此连接?"
            onConfirm={() => handleDelete(record.id!)}
          >
            <Tooltip title="删除">
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>连接管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/connections/new')}>
          新建连接
        </Button>
      </div>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Input
              placeholder="搜索名称、主机..."
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 300 }}
              prefix={<SearchOutlined />}
            />
            <Button onClick={handleSearch}>搜索</Button>
          </Space>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: total => `共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({ ...prev, current: page, pageSize }));
            },
          }}
        />
      </Card>
    </div>
  );
}
