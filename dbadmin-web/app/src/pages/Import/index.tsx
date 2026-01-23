/**
 * 导入中心页面 - Excel 转 SQL 建表脚本
 */
import { useState } from 'react';
import {
  Card, Upload, Button, Space, Select, Table, Typography, message, Input,
  Steps, Result, Collapse, Alert,
} from 'antd';
import {
  UploadOutlined, DownloadOutlined, CopyOutlined, CheckCircleOutlined,
  FileExcelOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { importApi } from '../../services/api';
import type { ParsedTable, ParsedColumn, DbType } from '../../types';
import { DB_TYPE_OPTIONS } from '../../types';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Step } = Steps;
const { Panel } = Collapse;

export default function Import() {
  const [currentStep, setCurrentStep] = useState(0);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [parsing, setParsing] = useState(false);
  const [parsedTables, setParsedTables] = useState<ParsedTable[]>([]);
  const [targetDbType, setTargetDbType] = useState<DbType>('sqlserver');
  const [generating, setGenerating] = useState(false);
  const [generatedScript, setGeneratedScript] = useState('');
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('请先选择 Excel 文件');
      return;
    }

    const file = fileList[0].originFileObj;
    if (!file) {
      message.warning('文件无效');
      return;
    }

    setParsing(true);
    try {
      const response = await importApi.parseExcel(file);
      if (response.data.success) {
        const tables = response.data.data as ParsedTable[];
        if (tables.length === 0) {
          message.warning('未能从 Excel 文件中解析出表结构，请检查文件格式');
          return;
        }
        setParsedTables(tables);
        setCurrentStep(1);
        message.success(`成功解析 ${tables.length} 个表`);
      } else {
        message.error(response.data.message || '解析失败');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '解析 Excel 失败');
    } finally {
      setParsing(false);
    }
  };

  const handleGenerateScript = async () => {
    if (parsedTables.length === 0) {
      message.warning('没有可用的表结构');
      return;
    }

    setGenerating(true);
    try {
      const response = await importApi.generateScript(parsedTables, targetDbType);
      if (response.data.success) {
        setGeneratedScript(response.data.data!.script);
        setCurrentStep(2);
        message.success('脚本生成成功');
      } else {
        message.error(response.data.message || '生成失败');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '生成脚本失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    message.success('已复制到剪贴板');
  };

  const handleDownloadScript = () => {
    const blob = new Blob([generatedScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `create_tables_${targetDbType}_${Date.now()}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setCurrentStep(0);
    setFileList([]);
    setParsedTables([]);
    setGeneratedScript('');
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    try {
      await importApi.downloadTemplate();
      message.success('模板下载成功');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || '模板下载失败');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const columnColumns = [
    { title: '列名', dataIndex: 'columnName', key: 'columnName' },
    { title: '数据类型', dataIndex: 'dataType', key: 'dataType' },
    {
      title: '长度',
      key: 'length',
      render: (_: unknown, record: ParsedColumn) =>
        record.length || record.precision || '-',
    },
    {
      title: '可空',
      dataIndex: 'isNullable',
      key: 'isNullable',
      render: (val: boolean) => (val ? '是' : '否'),
    },
    {
      title: '主键',
      dataIndex: 'isPrimaryKey',
      key: 'isPrimaryKey',
      render: (val: boolean) => (val ? '是' : '否'),
    },
    { title: '描述', dataIndex: 'columnDesc', key: 'columnDesc', ellipsis: true },
  ];

  const renderStep0 = () => (
    <div>
      <Alert
        type="info"
        message="上传 Excel 文件，系统会自动解析表结构。Excel 文件应包含列名、数据类型、长度等信息。"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <div style={{ marginBottom: 16 }}>
        <Button
          icon={<DownloadOutlined />}
          onClick={handleDownloadTemplate}
          loading={downloadingTemplate}
        >
          下载 Excel 模板
        </Button>
      </div>

      <Upload
        accept=".xlsx,.xls"
        maxCount={1}
        fileList={fileList}
        beforeUpload={() => false}
        onChange={({ fileList }) => setFileList(fileList)}
      >
        <Button icon={<UploadOutlined />}>选择 Excel 文件</Button>
      </Upload>

      {fileList.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Button
            type="primary"
            onClick={handleUpload}
            loading={parsing}
            icon={<FileExcelOutlined />}
          >
            解析文件
          </Button>
        </div>
      )}
    </div>
  );

  const renderStep1 = () => (
    <div>
      <Alert
        type="success"
        message={`已成功解析 ${parsedTables.length} 个表结构`}
        showIcon
        style={{ marginBottom: 16 }}
      />

      <div style={{ marginBottom: 16 }}>
        <Text strong>目标数据库类型：</Text>
        <Select
          value={targetDbType}
          onChange={setTargetDbType}
          style={{ width: 200, marginLeft: 8 }}
          options={DB_TYPE_OPTIONS}
        />
      </div>

      <Collapse defaultActiveKey={parsedTables.length <= 3 ? parsedTables.map((_, i) => i.toString()) : []}>
        {parsedTables.map((table, index) => (
          <Panel
            header={
              <Space>
                <span style={{ fontWeight: 500 }}>{table.tableName}</span>
                <span style={{ color: '#999' }}>({table.columns.length} 列)</span>
              </Space>
            }
            key={index.toString()}
          >
            {table.tableDesc && (
              <Paragraph type="secondary">{table.tableDesc}</Paragraph>
            )}
            <Table
              rowKey="columnName"
              columns={columnColumns}
              dataSource={table.columns}
              size="small"
              pagination={false}
            />
          </Panel>
        ))}
      </Collapse>

      <div style={{ marginTop: 16 }}>
        <Space>
          <Button onClick={() => setCurrentStep(0)}>上一步</Button>
          <Button
            type="primary"
            onClick={handleGenerateScript}
            loading={generating}
          >
            生成建表脚本
          </Button>
        </Space>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div>
      <Result
        status="success"
        title="脚本生成成功"
        subTitle={`已生成 ${targetDbType.toUpperCase()} 建表脚本`}
        extra={[
          <Button key="copy" icon={<CopyOutlined />} onClick={handleCopyScript}>
            复制脚本
          </Button>,
          <Button
            key="download"
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleDownloadScript}
          >
            下载脚本
          </Button>,
          <Button key="reset" onClick={handleReset}>
            重新开始
          </Button>,
        ]}
      />

      <Card title="生成的 SQL 脚本" style={{ marginTop: 16 }}>
        <TextArea
          value={generatedScript}
          readOnly
          autoSize={{ minRows: 10, maxRows: 30 }}
          style={{ fontFamily: 'monospace' }}
        />
      </Card>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>导入中心</Title>
        <Text type="secondary">上传 Excel 文件，自动生成建表脚本</Text>
      </div>

      <Card>
        <Steps current={currentStep} style={{ marginBottom: 24 }}>
          <Step title="上传文件" icon={<UploadOutlined />} />
          <Step title="确认结构" icon={<FileExcelOutlined />} />
          <Step title="生成脚本" icon={<CheckCircleOutlined />} />
        </Steps>

        {currentStep === 0 && renderStep0()}
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
      </Card>
    </div>
  );
}
