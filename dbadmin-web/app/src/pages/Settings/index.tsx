/**
 * 系统设置页面
 */
import { useState } from 'react';
import {
  Card, Form, Input, Button, Typography, message, Space, Divider, Descriptions,
  Alert,
} from 'antd';
import {
  LockOutlined, UserOutlined, InfoCircleOutlined,
} from '@ant-design/icons';
import { authApi } from '../../services/api';
import { useAuthStore } from '../../stores/auth';

const { Title, Text } = Typography;

export default function Settings() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const user = useAuthStore(state => state.user);

  const handleChangePassword = async (values: { oldPassword: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的新密码不一致');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.changePassword(values.oldPassword, values.newPassword);
      if (response.data.success) {
        message.success('密码修改成功');
        form.resetFields();
      } else {
        message.error(response.data.message || '密码修改失败');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '密码修改失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>系统设置</Title>
      </div>

      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <Card title={<><UserOutlined /> 用户信息</>}>
          <Descriptions column={1}>
            <Descriptions.Item label="用户名">{user?.username || '-'}</Descriptions.Item>
            <Descriptions.Item label="角色">{user?.role === 'admin' ? '管理员' : '普通用户'}</Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title={<><LockOutlined /> 修改密码</>}>
          <Alert
            type="info"
            message="密码要求：至少 6 位字符"
            showIcon
            style={{ marginBottom: 16 }}
          />

          <Form
            form={form}
            layout="vertical"
            onFinish={handleChangePassword}
            style={{ maxWidth: 400 }}
          >
            <Form.Item
              name="oldPassword"
              label="旧密码"
              rules={[{ required: true, message: '请输入旧密码' }]}
            >
              <Input.Password placeholder="请输入旧密码" />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="新密码"
              rules={[
                { required: true, message: '请输入新密码' },
                { min: 6, message: '密码长度不能少于 6 位' },
              ]}
            >
              <Input.Password placeholder="请输入新密码" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              rules={[
                { required: true, message: '请确认新密码' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('两次输入的密码不一致'));
                  },
                }),
              ]}
            >
              <Input.Password placeholder="请再次输入新密码" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading}>
                修改密码
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <Card title={<><InfoCircleOutlined /> 系统信息</>}>
          <Descriptions column={1}>
            <Descriptions.Item label="系统名称">DBAdmin Web</Descriptions.Item>
            <Descriptions.Item label="版本">1.0.0</Descriptions.Item>
            <Descriptions.Item label="说明">数据库管理工具 - 支持 SQL Server、Oracle、达梦、GBase</Descriptions.Item>
          </Descriptions>

          <Divider />

          <div>
            <Text strong>功能说明：</Text>
            <ul style={{ marginTop: 8, paddingLeft: 20 }}>
              <li>连接管理：添加、编辑、删除数据库连接</li>
              <li>系统管理：管理业务系统与数据库的关联</li>
              <li>元数据浏览：查看表结构、字段信息</li>
              <li>导出功能：导出表结构为 Excel 或 Markdown</li>
              <li>导入功能：从 Excel 生成建表脚本</li>
            </ul>
          </div>
        </Card>
      </Space>
    </div>
  );
}
