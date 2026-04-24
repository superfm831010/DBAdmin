import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form, Input, Select, InputNumber, Button, Card, Space, message, Typography, Divider,
} from 'antd';
import { connectionApi } from '../../services/api';
import type { DatabaseConnection } from '../../types';
import { DB_TYPE_OPTIONS, DEFAULT_PORTS, CATEGORY_OPTIONS } from '../../types';

const { Title } = Typography;
const { TextArea } = Input;

export default function ConnectionForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const isEdit = Boolean(id);

  useEffect(() => {
    if (id) {
      loadConnection(parseInt(id));
    }
  }, [id]);

  const loadConnection = async (connId: number) => {
    try {
      const response = await connectionApi.getById(connId);
      if (response.data.success) {
        const conn = response.data.data as DatabaseConnection;
        form.setFieldsValue({
          name: conn.name,
          displayName: conn.displayName,
          type: conn.type,
          host: conn.host,
          port: conn.port,
          database: conn.database,
          user: conn.user,
          dsn: conn.dsn,
          description: conn.description,
          category: conn.category,
        });
      }
    } catch (error) {
      message.error('加载连接信息失败');
    }
  };

  const handleTypeChange = (type: string) => {
    // 切换数据库类型时，自动填入对应的默认端口
    // 不再检查当前端口是否为空，直接填充对应类型的默认端口
    form.setFieldValue('port', DEFAULT_PORTS[type as keyof typeof DEFAULT_PORTS]);
  };

  const handleTest = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue();
      setTesting(true);

      const response = await connectionApi.testNew(values);
      const result = response.data.data as { success: boolean; message: string };

      if (result.success) {
        message.success('连接成功');
      } else {
        message.error(result.message || '连接失败');
      }
    } catch (error) {
      message.error('测试连接失败');
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (values: DatabaseConnection) => {
    setLoading(true);
    try {
      if (isEdit) {
        await connectionApi.update(parseInt(id!), values);
        message.success('更新成功');
      } else {
        await connectionApi.create(values);
        message.success('创建成功');
      }
      navigate('/connections');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  const dbType = Form.useWatch('type', form);

  return (
    <div>
      <Title level={4}>{isEdit ? '编辑连接' : '新建连接'}</Title>

      <Card style={{ maxWidth: 800 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ type: 'sqlserver', port: 1433 }}
        >
          <Form.Item
            name="name"
            label="连接名称"
            rules={[{ required: true, message: '请输入连接名称' }]}
          >
            <Input placeholder="唯一标识，如 prod_sqlserver" />
          </Form.Item>

          <Form.Item name="displayName" label="显示名称">
            <Input placeholder="友好名称，如 生产环境 SQL Server" />
          </Form.Item>

          <Form.Item
            name="type"
            label="数据库类型"
            rules={[{ required: true, message: '请选择数据库类型' }]}
          >
            <Select options={DB_TYPE_OPTIONS} onChange={handleTypeChange} />
          </Form.Item>

          <Divider>连接信息</Divider>

          {dbType === 'gbase' && (
            <Form.Item
              name="dsn"
              label="ODBC DSN"
              tooltip="如果使用 DSN 方式连接，请填写 DSN 名称"
            >
              <Input placeholder="ODBC 数据源名称（可选）" />
            </Form.Item>
          )}

          <Form.Item
            name="host"
            label="服务器地址"
            rules={[{ required: true, message: '请输入服务器地址' }]}
          >
            <Input placeholder="IP 地址或主机名" />
          </Form.Item>

          <Form.Item name="port" label="端口">
            <InputNumber style={{ width: '100%' }} placeholder="端口号" />
          </Form.Item>

          <Form.Item name="database" label="数据库/Schema">
            <Input placeholder="数据库名称或 Schema" />
          </Form.Item>

          <Form.Item name="user" label="用户名">
            <Input placeholder="数据库用户名" />
          </Form.Item>

          <Form.Item
            name="password"
            label="密码"
            tooltip={isEdit ? '留空表示保持原密码不变' : undefined}
          >
            <Input.Password
              placeholder={isEdit ? '留空表示保持原密码不变' : '数据库密码'}
            />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="连接描述（可选）" />
          </Form.Item>

          <Form.Item name="category" label="所属类型">
            <Select allowClear placeholder="可选" options={CATEGORY_OPTIONS} />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                {isEdit ? '保存' : '创建'}
              </Button>
              <Button onClick={handleTest} loading={testing}>
                测试连接
              </Button>
              <Button onClick={() => navigate('/connections')}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
