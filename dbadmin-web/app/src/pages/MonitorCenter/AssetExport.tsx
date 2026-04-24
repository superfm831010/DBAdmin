import { useEffect, useRef, useState } from 'react';
import {
  Card, Form, Select, Radio, Button, Progress, message, Space, Alert, Typography,
} from 'antd';
import { systemApi, monitorCenterApi } from '../../services/api';

const { Title } = Typography;

interface SystemOption { id: number; code: string; name: string }

export default function AssetExport() {
  const [systems, setSystems] = useState<SystemOption[]>([]);
  const [selectedSystems, setSelectedSystems] = useState<number[]>([]);
  const [targetTable, setTargetTable] = useState<'HPHG' | 'HGZS'>('HPHG');
  const [mode, setMode] = useState<'incremental' | 'truncate'>('incremental');
  const [running, setRunning] = useState(false);
  const [taskId, setTaskId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [totalRows, setTotalRows] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    systemApi.getAll().then(res => {
      if (res.data.success) setSystems(res.data.data as SystemOption[]);
    });
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  useEffect(() => {
    if (!taskId) return;
    pollRef.current = setInterval(async () => {
      try {
        const r = await monitorCenterApi.getAssetExportStatus(taskId);
        if (r.data.success && r.data.data) {
          const s = r.data.data;
          setProgress(s.progress);
          setStatus(s.status);
          setTotalRows(s.totalRows);
          setErr(s.errorMessage);
          if (s.status === 'completed' || s.status === 'failed') {
            if (pollRef.current) clearInterval(pollRef.current);
            setRunning(false);
            message[s.status === 'completed' ? 'success' : 'error'](
              s.status === 'completed' ? '导出完成' : '导出失败'
            );
          }
        }
      } catch {
        // ignore transient errors
      }
    }, 1500);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [taskId]);

  const onSubmit = async () => {
    if (!selectedSystems.length) { message.warning('请选择至少一个业务系统'); return; }
    setRunning(true);
    setErr(null);
    setProgress(0);
    setStatus('pending');
    try {
      const r = await monitorCenterApi.startAssetExport({
        systemIds: selectedSystems, targetTable, mode,
      });
      if (!r.data.success || !r.data.data) throw new Error(r.data.error?.message || '启动失败');
      setTaskId(r.data.data.taskId);
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } }; message?: string };
      message.error(err.response?.data?.error?.message || err.message || '启动失败');
      setRunning(false);
    }
  };

  return (
    <div>
      <Title level={4}>资产表导出至数据库</Title>
      <Card>
        <Alert type="info" showIcon style={{ marginBottom: 16 }}
          message="从本地元数据仓库读取所选业务系统关联的连接的全部表/字段元数据,写入 MONITOR_CENTER_MAIN 的目标表。请先在『元数据』页点『扫描元数据』把数据采集到本地仓库。" />
        <Form layout="vertical">
          <Form.Item label="业务系统(多选)" required>
            <Select mode="multiple" value={selectedSystems} onChange={setSelectedSystems}
              placeholder="选择要导出的业务系统"
              options={systems.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
            />
          </Form.Item>
          <Form.Item label="目标表">
            <Radio.Group value={targetTable} onChange={e => setTargetTable(e.target.value)}>
              <Radio value="HPHG">ZCB_TableInfo_HPHG(关级)</Radio>
              <Radio value="HGZS">ZCB_TableInfo_HGZS(署级)</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item label="模式">
            <Radio.Group value={mode} onChange={e => setMode(e.target.value)}>
              <Radio value="incremental">增量(本次涉及 Server+DbName 先 DELETE 再 INSERT)</Radio>
              <Radio value="truncate">清空重插(TRUNCATE + INSERT 整表)</Radio>
            </Radio.Group>
          </Form.Item>
          <Space>
            <Button type="primary" loading={running} onClick={onSubmit}>导出</Button>
          </Space>
        </Form>

        {taskId && (
          <div style={{ marginTop: 24 }}>
            <Progress
              percent={progress}
              status={status === 'failed' ? 'exception' : status === 'completed' ? 'success' : 'active'}
            />
            <div>状态:{status};目标行数:{totalRows}</div>
            {err && <Alert type="error" showIcon message={err} style={{ marginTop: 8 }} />}
          </div>
        )}
      </Card>
    </div>
  );
}
