import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Descriptions, Button, Space, Typography, Transfer, message, Spin, Tag, Divider,
} from 'antd';
import { EditOutlined, ExportOutlined, DatabaseOutlined } from '@ant-design/icons';
import { systemApi, connectionApi, exportApi } from '../../services/api';
import type { System, DatabaseConnection } from '../../types';
import { DB_TYPE_LABELS } from '../../types';

const { Title } = Typography;

export default function SystemDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [system, setSystem] = useState<System | null>(null);
  const [allConnections, setAllConnections] = useState<DatabaseConnection[]>([]);
  const [targetKeys, setTargetKeys] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (id) {
      loadData(parseInt(id));
    }
  }, [id]);

  const loadData = async (sysId: number) => {
    setLoading(true);
    try {
      const [sysRes, connRes] = await Promise.all([
        systemApi.getById(sysId),
        connectionApi.getAll(),
      ]);

      if (sysRes.data.success) {
        const sys = sysRes.data.data as System;
        setSystem(sys);
        setTargetKeys(sys.databases?.map(db => db.id!.toString()) || []);
      }

      if (connRes.data.success) {
        setAllConnections(connRes.data.data as DatabaseConnection[]);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleTransferChange = (nextTargetKeys: React.Key[]) => {
    setTargetKeys(nextTargetKeys.map(k => String(k)));
  };

  const handleSaveRelations = async () => {
    setSaving(true);
    try {
      await systemApi.updateDatabases(parseInt(id!), targetKeys.map(k => parseInt(k)));
      message.success('关联更新成功');
      loadData(parseInt(id!));
    } catch (error) {
      message.error('更新失败');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (format: 'excel' | 'markdown') => {
    setExporting(true);
    try {
      const response = await exportApi.exportSystem(parseInt(id!), format);
      if (response.data.success && response.data.data) {
        const { taskId } = response.data.data;
        message.success(`导出任务已创建 (ID: ${taskId})，请在导出历史中查看进度`);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '创建导出任务失败');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  if (!system) {
    return <div>系统不存在</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>{system.name}</Title>
        <Space>
          <Button icon={<EditOutlined />} onClick={() => navigate(`/systems/${id}/edit`)}>
            编辑
          </Button>
          <Button
            icon={<ExportOutlined />}
            loading={exporting}
            onClick={() => handleExport('excel')}
          >
            导出 Excel
          </Button>
        </Space>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <Descriptions column={2}>
          <Descriptions.Item label="系统代码">{system.code}</Descriptions.Item>
          <Descriptions.Item label="系统名称">{system.name}</Descriptions.Item>
          <Descriptions.Item label="所属部门">{system.department || '-'}</Descriptions.Item>
          <Descriptions.Item label="关联数据库">
            <Tag icon={<DatabaseOutlined />} color="blue">
              {system.databases?.length || 0} 个
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="描述" span={2}>
            {system.description || '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="关联数据库管理">
        <Transfer
          dataSource={allConnections.map(conn => ({
            key: conn.id!.toString(),
            title: conn.displayName || conn.name,
            description: `${DB_TYPE_LABELS[conn.type]} - ${conn.host}`,
          }))}
          titles={['可用数据库', '已关联数据库']}
          targetKeys={targetKeys}
          onChange={handleTransferChange}
          render={item => (
            <span>
              {item.title}
              <span style={{ color: '#999', fontSize: 12, marginLeft: 8 }}>
                {item.description}
              </span>
            </span>
          )}
          listStyle={{ width: 350, height: 400 }}
          showSearch
          filterOption={(inputValue, option) =>
            option.title?.toLowerCase().includes(inputValue.toLowerCase()) ||
            option.description?.toLowerCase().includes(inputValue.toLowerCase())
          }
        />

        <Divider />

        <Space>
          <Button type="primary" loading={saving} onClick={handleSaveRelations}>
            保存关联
          </Button>
          <Button onClick={() => navigate('/systems')}>返回列表</Button>
        </Space>
      </Card>
    </div>
  );
}
