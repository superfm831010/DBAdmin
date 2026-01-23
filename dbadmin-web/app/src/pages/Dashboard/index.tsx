import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Card, Statistic, List, Typography, Space, Button } from 'antd';
import {
  DatabaseOutlined,
  AppstoreOutlined,
  TableOutlined,
  ExportOutlined,
  ImportOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { connectionApi, systemApi, exportApi } from '../../services/api';
import type { DatabaseConnection, System, ExportHistory } from '../../types';

const { Title, Text } = Typography;

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    connections: 0,
    systems: 0,
  });
  const [recentExports, setRecentExports] = useState<ExportHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [connRes, sysRes, exportRes] = await Promise.all([
        connectionApi.getAll(),
        systemApi.getAll(),
        exportApi.getHistory(5),
      ]);

      setStats({
        connections: (connRes.data.data as DatabaseConnection[])?.length || 0,
        systems: (sysRes.data.data as System[])?.length || 0,
      });

      setRecentExports((exportRes.data.data as ExportHistory[]) || []);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: '新建连接',
      icon: <DatabaseOutlined style={{ fontSize: 24, color: '#1890ff' }} />,
      onClick: () => navigate('/connections/new'),
    },
    {
      title: '新建系统',
      icon: <AppstoreOutlined style={{ fontSize: 24, color: '#52c41a' }} />,
      onClick: () => navigate('/systems/new'),
    },
    {
      title: '浏览元数据',
      icon: <TableOutlined style={{ fontSize: 24, color: '#722ed1' }} />,
      onClick: () => navigate('/metadata'),
    },
    {
      title: '导出数据',
      icon: <ExportOutlined style={{ fontSize: 24, color: '#fa8c16' }} />,
      onClick: () => navigate('/export'),
    },
    {
      title: '导入数据',
      icon: <ImportOutlined style={{ fontSize: 24, color: '#eb2f96' }} />,
      onClick: () => navigate('/import'),
    },
  ];

  return (
    <div>
      <Title level={4}>仪表盘</Title>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={8} lg={6}>
          <Card hoverable onClick={() => navigate('/connections')}>
            <Statistic
              title="数据库连接"
              value={stats.connections}
              prefix={<DatabaseOutlined />}
              loading={loading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={6}>
          <Card hoverable onClick={() => navigate('/systems')}>
            <Statistic
              title="业务系统"
              value={stats.systems}
              prefix={<AppstoreOutlined />}
              loading={loading}
            />
          </Card>
        </Col>
      </Row>

      {/* 快捷操作 */}
      <Card title="快捷操作" style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]}>
          {quickActions.map(action => (
            <Col key={action.title} xs={12} sm={8} md={6} lg={4}>
              <Card
                hoverable
                size="small"
                style={{ textAlign: 'center' }}
                onClick={action.onClick}
              >
                <Space direction="vertical">
                  {action.icon}
                  <Text>{action.title}</Text>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>

      {/* 最近导出 */}
      <Card
        title="最近导出"
        extra={
          <Button type="link" onClick={() => navigate('/export/history')}>
            查看全部 <RightOutlined />
          </Button>
        }
      >
        <List
          loading={loading}
          dataSource={recentExports}
          locale={{ emptyText: '暂无导出记录' }}
          renderItem={item => (
            <List.Item
              actions={[
                <Button
                  type="link"
                  size="small"
                  href={exportApi.getDownloadUrl(item.fileName!)}
                  target="_blank"
                >
                  下载
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={item.fileName}
                description={
                  <Space>
                    <Text type="secondary">
                      {item.exportType === 'excel' ? 'Excel' : 'Markdown'}
                    </Text>
                    <Text type="secondary">{item.createdAt}</Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
}
