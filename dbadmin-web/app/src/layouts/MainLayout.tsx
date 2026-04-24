import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Dropdown, Avatar, Space, Button, theme } from 'antd';
import {
  DatabaseOutlined,
  AppstoreOutlined,
  TableOutlined,
  ExportOutlined,
  ImportOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HomeOutlined,
  DashboardOutlined,
  FileExcelOutlined,
  CloudUploadOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../stores/auth';
import { authApi } from '../services/api';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <HomeOutlined />, label: '首页' },
  { key: '/connections', icon: <DatabaseOutlined />, label: '连接管理' },
  { key: '/systems', icon: <AppstoreOutlined />, label: '系统管理' },
  { key: '/metadata', icon: <TableOutlined />, label: '元数据浏览' },
  { key: '/export', icon: <ExportOutlined />, label: '导出中心' },
  { key: '/import', icon: <ImportOutlined />, label: '导入中心' },
  {
    key: '/monitor-center',
    icon: <DashboardOutlined />,
    label: 'MONITOR CENTER',
    children: [
      { key: '/monitor-center/asset-export', icon: <CloudUploadOutlined />, label: '资产表导出至数据库' },
      { key: '/monitor-center/report-tjc', icon: <FileExcelOutlined />, label: '统计处报表' },
      { key: '/monitor-center/report-positive', icon: <FileExcelOutlined />, label: '正面清单报表' },
      { key: '/monitor-center/report-non-positive', icon: <FileExcelOutlined />, label: '非正面清单报表' },
    ],
  },
  { key: '/settings', icon: <SettingOutlined />, label: '系统设置' },
];

// 扁平化以支持 getSelectedKey / navigate 的 key 点击事件
function flattenMenuKeys(items: typeof menuItems): string[] {
  const result: string[] = [];
  for (const it of items) {
    result.push(it.key);
    if ('children' in it && Array.isArray(it.children)) {
      for (const c of it.children) result.push(c.key);
    }
  }
  return result;
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { token } = theme.useToken();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // 忽略错误
    }
    logout();
    navigate('/login');
  };

  const userMenu = {
    items: [
      {
        key: 'profile',
        icon: <UserOutlined />,
        label: user?.username,
        disabled: true,
      },
      { type: 'divider' as const },
      {
        key: 'settings',
        icon: <SettingOutlined />,
        label: '系统设置',
        onClick: () => navigate('/settings'),
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
      },
    ],
  };

  // 获取当前选中的菜单项(含子菜单)
  const getSelectedKey = () => {
    const path = location.pathname;
    const allKeys = flattenMenuKeys(menuItems);
    // 精确匹配优先
    if (allKeys.includes(path)) return path;
    // 前缀匹配(深的优先:按 key 长度倒序)
    const sorted = [...allKeys].filter(k => k !== '/').sort((a, b) => b.length - a.length);
    const prefixMatch = sorted.find(k => path.startsWith(k));
    return prefixMatch || '/';
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: collapsed ? 16 : 20,
            fontWeight: 'bold',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {collapsed ? 'DB' : 'DBAdmin'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: token.colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 1,
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16 }}
          />

          <Dropdown menu={userMenu} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} />
              <span>{user?.username}</span>
            </Space>
          </Dropdown>
        </Header>

        <Content
          style={{
            margin: 24,
            padding: 24,
            background: token.colorBgContainer,
            borderRadius: token.borderRadiusLG,
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
