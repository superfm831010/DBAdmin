import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Form, Input, Button, Card, Space, message, Typography, Transfer, Divider } from 'antd';
import type { TransferProps } from 'antd';
import { systemApi, connectionApi } from '../../services/api';
import type { System, DatabaseConnection } from '../../types';

const { Title } = Typography;
const { TextArea } = Input;

interface TransferItem {
  key: string;
  title: string;
  description: string;
}

export default function SystemForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [allConnections, setAllConnections] = useState<DatabaseConnection[]>([]);
  const [selectedConnIds, setSelectedConnIds] = useState<string[]>([]);
  const isEdit = Boolean(id);

  useEffect(() => {
    loadConnections();
    if (id) {
      loadSystem(parseInt(id));
    }
  }, [id]);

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

  const loadSystem = async (sysId: number) => {
    try {
      const response = await systemApi.getById(sysId);
      if (response.data.success) {
        const system = response.data.data as System;
        form.setFieldsValue(system);
        if (system.databases && system.databases.length > 0) {
          setSelectedConnIds(system.databases.map(db => String(db.id)));
        }
      }
    } catch (error) {
      message.error('加载系统信息失败');
    }
  };

  const handleSubmit = async (values: System) => {
    setLoading(true);
    try {
      let systemId: number;
      if (isEdit) {
        await systemApi.update(parseInt(id!), values);
        systemId = parseInt(id!);
        message.success('更新成功');
      } else {
        const response = await systemApi.create(values);
        systemId = (response.data.data as System).id!;
        message.success('创建成功');
      }

      // 更新关联数据库
      if (selectedConnIds.length > 0 || isEdit) {
        await systemApi.updateDatabases(systemId, selectedConnIds.map(id => parseInt(id)));
      }

      navigate('/systems');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  // Transfer 数据源
  const transferDataSource: TransferItem[] = allConnections.map(conn => ({
    key: String(conn.id),
    title: conn.displayName || conn.name,
    description: `${conn.type.toUpperCase()} - ${conn.host}`,
  }));

  const handleTransferChange: TransferProps['onChange'] = (newTargetKeys) => {
    setSelectedConnIds(newTargetKeys as string[]);
  };

  return (
    <div>
      <Title level={4}>{isEdit ? '编辑系统' : '新建系统'}</Title>

      <Card style={{ maxWidth: 800 }}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="code"
            label="系统代码"
            rules={[{ required: true, message: '请输入系统代码' }]}
          >
            <Input placeholder="唯一标识，如 CRM, ERP" disabled={isEdit} />
          </Form.Item>

          <Form.Item
            name="name"
            label="系统名称"
            rules={[{ required: true, message: '请输入系统名称' }]}
          >
            <Input placeholder="系统名称" />
          </Form.Item>

          <Form.Item name="department" label="所属部门">
            <Input placeholder="所属部门（可选）" />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="系统描述（可选）" />
          </Form.Item>

          <Divider orientation="left">关联数据库（可选）</Divider>

          <Form.Item>
            <Transfer
              dataSource={transferDataSource}
              titles={['可用数据库', '已选数据库']}
              targetKeys={selectedConnIds}
              onChange={handleTransferChange}
              render={item => `${item.title} (${item.description})`}
              listStyle={{
                width: 300,
                height: 300,
              }}
              showSearch
              filterOption={(inputValue, item) =>
                item.title.toLowerCase().includes(inputValue.toLowerCase()) ||
                item.description.toLowerCase().includes(inputValue.toLowerCase())
              }
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                {isEdit ? '保存' : '创建'}
              </Button>
              <Button onClick={() => navigate('/systems')}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
