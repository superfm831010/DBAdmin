import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Table, Typography, Space, Tag, Button, Descriptions, Input, message, Spin,
} from 'antd';
import {
  ArrowLeftOutlined, EditOutlined, CheckOutlined, CloseOutlined, KeyOutlined,
} from '@ant-design/icons';
import { metadataApi, connectionApi } from '../../services/api';
import type { TableInfo, ColumnInfo, DatabaseConnection } from '../../types';
import { DB_TYPE_LABELS } from '../../types';

const { Title, Text } = Typography;

export default function TableDetail() {
  const { connId, tableName } = useParams<{ connId: string; tableName: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [connection, setConnection] = useState<DatabaseConnection | null>(null);
  const [table, setTable] = useState<TableInfo | null>(null);
  const [columns, setColumns] = useState<ColumnInfo[]>([]);
  const [editingTableDesc, setEditingTableDesc] = useState(false);
  const [tableDescValue, setTableDescValue] = useState('');
  const [editingColumn, setEditingColumn] = useState<string | null>(null);
  const [columnDescValue, setColumnDescValue] = useState('');

  useEffect(() => {
    if (connId && tableName) {
      loadData();
    }
  }, [connId, tableName]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [connRes, tableRes] = await Promise.all([
        connectionApi.getById(parseInt(connId!)),
        metadataApi.getTableDetail(parseInt(connId!), tableName!),
      ]);

      if (connRes.data.success) {
        setConnection(connRes.data.data as DatabaseConnection);
      }

      if (tableRes.data.success) {
        const data = tableRes.data.data as { table: TableInfo; columns: ColumnInfo[] };
        setTable(data.table);
        setColumns(data.columns);
        setTableDescValue(data.table.tableDesc || '');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTableDesc = async () => {
    try {
      await metadataApi.updateTableDesc(parseInt(connId!), tableName!, tableDescValue);
      message.success('表描述更新成功');
      setEditingTableDesc(false);
      setTable(prev => prev ? { ...prev, tableDesc: tableDescValue } : null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '更新失败');
    }
  };

  const handleSaveColumnDesc = async (columnName: string) => {
    try {
      await metadataApi.updateColumnDesc(parseInt(connId!), tableName!, columnName, columnDescValue);
      message.success('列描述更新成功');
      setEditingColumn(null);
      setColumns(prev =>
        prev.map(col =>
          col.columnName === columnName ? { ...col, columnDesc: columnDescValue } : col
        )
      );
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { message?: string } } } };
      message.error(err.response?.data?.error?.message || '更新失败');
    }
  };

  const formatDataType = (col: ColumnInfo) => {
    let type = col.dataType;
    if (col.maxLength && col.maxLength > 0) {
      type += `(${col.maxLength})`;
    } else if (col.numericPrecision) {
      if (col.numericScale) {
        type += `(${col.numericPrecision},${col.numericScale})`;
      } else {
        type += `(${col.numericPrecision})`;
      }
    }
    return type;
  };

  const tableColumns = [
    {
      title: '序号',
      dataIndex: 'ordinalPosition',
      key: 'ordinalPosition',
      width: 60,
    },
    {
      title: '列名',
      dataIndex: 'columnName',
      key: 'columnName',
      render: (text: string, record: ColumnInfo) => (
        <Space>
          {record.isPrimaryKey && <KeyOutlined style={{ color: '#faad14' }} />}
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: '数据类型',
      key: 'dataType',
      render: (_: unknown, record: ColumnInfo) => (
        <Tag>{formatDataType(record)}</Tag>
      ),
    },
    {
      title: '可空',
      dataIndex: 'isNullable',
      key: 'isNullable',
      width: 80,
      render: (value: boolean) => (
        <Tag color={value ? 'default' : 'red'}>{value ? '是' : '否'}</Tag>
      ),
    },
    {
      title: '主键',
      dataIndex: 'isPrimaryKey',
      key: 'isPrimaryKey',
      width: 80,
      render: (value: boolean) => (value ? <Tag color="gold">是</Tag> : '-'),
    },
    {
      title: '默认值',
      dataIndex: 'defaultValue',
      key: 'defaultValue',
      width: 150,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '描述',
      dataIndex: 'columnDesc',
      key: 'columnDesc',
      render: (text: string, record: ColumnInfo) => {
        if (editingColumn === record.columnName) {
          return (
            <Space>
              <Input
                value={columnDescValue}
                onChange={e => setColumnDescValue(e.target.value)}
                size="small"
                style={{ width: 200 }}
              />
              <Button
                type="text"
                size="small"
                icon={<CheckOutlined />}
                onClick={() => handleSaveColumnDesc(record.columnName)}
              />
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined />}
                onClick={() => setEditingColumn(null)}
              />
            </Space>
          );
        }
        return (
          <Space>
            <span>{text || <Text type="secondary">-</Text>}</span>
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                setEditingColumn(record.columnName);
                setColumnDescValue(text || '');
              }}
            />
          </Space>
        );
      },
    },
  ];

  if (loading) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/metadata/${connId}`)}>
          返回列表
        </Button>
      </Space>

      <Title level={4}>{tableName}</Title>

      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={2}>
          <Descriptions.Item label="数据库连接">
            <Space>
              {connection?.displayName || connection?.name}
              <Tag>{connection && DB_TYPE_LABELS[connection.type]}</Tag>
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="表类型">
            <Tag color={table?.tableType === 'VIEW' ? 'purple' : 'blue'}>
              {table?.tableType === 'VIEW' ? '视图' : '表'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Schema">{table?.tableSchema || '-'}</Descriptions.Item>
          <Descriptions.Item label="表描述">
            {editingTableDesc ? (
              <Space>
                <Input
                  value={tableDescValue}
                  onChange={e => setTableDescValue(e.target.value)}
                  style={{ width: 300 }}
                />
                <Button type="text" icon={<CheckOutlined />} onClick={handleSaveTableDesc} />
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  onClick={() => {
                    setEditingTableDesc(false);
                    setTableDescValue(table?.tableDesc || '');
                  }}
                />
              </Space>
            ) : (
              <Space>
                <span>{table?.tableDesc || <Text type="secondary">-</Text>}</span>
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditingTableDesc(true)}
                />
              </Space>
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={`列信息 (${columns.length})`}>
        <Table
          rowKey="columnName"
          columns={tableColumns}
          dataSource={columns}
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
}
