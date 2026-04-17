import { Button, Card, message, Space, Typography, Alert } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { monitorCenterApi } from '../../services/api';

const { Title } = Typography;

interface Props {
  title: string;
  description: string;
  reportKey: 'tjc' | 'positive' | 'non-positive';
}

export default function ReportPage({ title, description, reportKey }: Props) {
  const [loading, setLoading] = useState(false);

  const onDownload = async () => {
    setLoading(true);
    try {
      await monitorCenterApi.downloadReport(reportKey);
      message.success('下载完成');
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } }; message?: string };
      message.error(err.response?.data?.error?.message || err.message || '生成失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Title level={4}>{title}</Title>
      <Card>
        <Alert type="info" showIcon style={{ marginBottom: 16 }} message={description} />
        <Space>
          <Button type="primary" icon={<DownloadOutlined />} loading={loading} onClick={onDownload}>
            导出 Excel
          </Button>
        </Space>
      </Card>
    </div>
  );
}
