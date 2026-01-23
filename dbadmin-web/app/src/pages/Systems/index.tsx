import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Button, Space, Input, Card, Tag, Popconfirm, message, Typography, Tooltip,
  Modal, Transfer,
} from 'antd';
import type { TransferProps } from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, SearchOutlined,
  DatabaseOutlined, LinkOutlined,
} from '@ant-design/icons';
import { systemApi, connectionApi } from '../../services/api';
import type { System, PaginatedResult, DatabaseConnection } from '../../types';

interface TransferItem {
  key: string;
  title: string;
  description: string;
}

const { Title } = Typography;

export default function Systems() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<System[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [keyword, setKeyword] = useState('');

  // 关联数据库 Modal 状态
  const [modalVisible, setModalVisible] = useState(false);
  const [currentSystem, setCurrentSystem] = useState<System | null>(null);
  const [allConnections, setAllConnections] = useState<DatabaseConnection[]>([]);
  const [targetKeys, setTargetKeys] = useState<string[]>([]);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [pagination.current, pagination.pageSize]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await systemApi.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword,
      });
      if (response.data.success) {
        const result = response.data.data as PaginatedResult<System>;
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
      await systemApi.delete(id);
      message.success('删除成功');
      loadData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 加载所有数据库连接
  const loadConnections = async () => {
    try {
      const response = await connectionApi.getAll();
      if (response.data.success) {
        setAllConnections(response.data.data as DatabaseConnection[]);
      }
    } catch (error) {
      message.error('加载数据库连接列表失败');
    }
  };

  // 打开关联数据库 Modal
  const openLinkModal = async (system: System) => {
    setCurrentSystem(system);
    setModalVisible(true);

    // 加载连接列表
    if (allConnections.length === 0) {
      await loadConnections();
    }

    // 设置已关联的数据库
    if (system.databases && system.databases.length > 0) {
      setTargetKeys(system.databases.map(db => String(db.id)));
    } else {
      setTargetKeys([]);
    }
  };

  // 保存关联数据库
  const handleSaveLinks = async () => {
    if (!currentSystem) return;

    setModalLoading(true);
    try {
      await systemApi.updateDatabases(currentSystem.id!, targetKeys.map(id => parseInt(id)));
      message.success('关联数据库更新成功');
      setModalVisible(false);
      loadData();
    } catch (error) {
      message.error('更新失败');
    } finally {
      setModalLoading(false);
    }
  };

  // Transfer 数据源
  const transferDataSource: TransferItem[] = allConnections.map(conn => ({
    key: String(conn.id),
    title: conn.displayName || conn.name,
    description: `${conn.type.toUpperCase()} - ${conn.host}`,
  }));

  const handleTransferChange: TransferProps['onChange'] = (newTargetKeys) => {
    setTargetKeys(newTargetKeys as string[]);
  };

  const columns = [
    {
      title: '系统代码',
      dataIndex: 'code',
      key: 'code',
      width: 150,
    },
    {
      title: '系统名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      render: (text: string) => text || '-',
    },
    {
      title: '关联数据库',
      key: 'databases',
      render: (_: unknown, record: System) => {
        const count = record.databases?.length || 0;
        return (
          <Tag icon={<DatabaseOutlined />} color={count > 0 ? 'blue' : 'default'}>
            {count} 个
          </Tag>
        );
      },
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
      width: 220,
      render: (_: unknown, record: System) => (
        <Space>
          <Tooltip title="查看详情">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/systems/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="关联数据库">
            <Button
              type="text"
              icon={<LinkOutlined />}
              onClick={() => openLinkModal(record)}
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => navigate(`/systems/${record.id}/edit`)}
            />
          </Tooltip>
          <Popconfirm
            title="确定删除此系统?"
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
        <Title level={4} style={{ margin: 0 }}>系统管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/systems/new')}>
          新建系统
        </Button>
      </div>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Input
              placeholder="搜索代码、名称、部门..."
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

      {/* 关联数据库 Modal */}
      <Modal
        title={`关联数据库 - ${currentSystem?.name || ''}`}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSaveLinks}
        confirmLoading={modalLoading}
        width={700}
        okText="保存"
        cancelText="取消"
      >
        <Transfer
          dataSource={transferDataSource}
          titles={['可用数据库', '已关联']}
          targetKeys={targetKeys}
          onChange={handleTransferChange}
          render={item => `${item.title} (${item.description})`}
          listStyle={{
            width: 280,
            height: 300,
          }}
          showSearch
          filterOption={(inputValue, item) =>
            item.title.toLowerCase().includes(inputValue.toLowerCase()) ||
            item.description.toLowerCase().includes(inputValue.toLowerCase())
          }
        />
      </Modal>
    </div>
  );
}
