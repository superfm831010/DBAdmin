/**
 * 导入服务
 */
import path from 'path';
import fs from 'fs';
import ExcelJS from 'exceljs';
import { config } from '../config/index.js';
import type { ParsedTable, ParsedColumn, DbType } from '../types/index.js';

/**
 * 解析 Excel 文件
 */
export async function parseExcel(filePath: string): Promise<ParsedTable[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const tables: ParsedTable[] = [];

  workbook.eachSheet(sheet => {
    // 尝试解析每个工作表为一个表定义
    const table = parseSheet(sheet);
    if (table) {
      tables.push(table);
    }
  });

  return tables;
}

/**
 * 解析工作表
 */
function parseSheet(sheet: ExcelJS.Worksheet): ParsedTable | null {
  const rows: ExcelJS.Row[] = [];
  sheet.eachRow(row => rows.push(row));

  if (rows.length < 2) return null;

  // 尝试查找表头行
  let headerRowIndex = -1;
  const expectedHeaders = ['列名', '字段名', 'column', 'name', '字段'];

  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const row = rows[i];
    const firstCell = row.getCell(1).value?.toString().toLowerCase() || '';
    if (expectedHeaders.some(h => firstCell.includes(h.toLowerCase()))) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    // 假设第一行是表头
    headerRowIndex = 0;
  }

  // 解析表头，确定列映射
  const headerRow = rows[headerRowIndex];
  const columnMapping = parseHeader(headerRow);

  if (!columnMapping.columnName) {
    return null;
  }

  // 获取表名（从工作表名或第一个数据行上方）
  let tableName = sheet.name;
  if (headerRowIndex > 0) {
    const possibleNameRow = rows[headerRowIndex - 1];
    const possibleName = possibleNameRow?.getCell(1).value?.toString();
    if (possibleName && !possibleName.includes(':')) {
      tableName = possibleName;
    }
  }

  // 解析数据行
  const columns: ParsedColumn[] = [];
  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const column = parseColumnRow(row, columnMapping);
    if (column) {
      columns.push(column);
    }
  }

  if (columns.length === 0) {
    return null;
  }

  return {
    tableName: sanitizeIdentifier(tableName),
    columns,
  };
}

/**
 * 解析表头，返回列映射
 */
function parseHeader(row: ExcelJS.Row): ColumnMapping {
  const mapping: ColumnMapping = {};

  row.eachCell((cell, colNumber) => {
    const value = cell.value?.toString().toLowerCase() || '';

    if (value.includes('列名') || value.includes('字段名') || value === 'column' || value === 'name') {
      mapping.columnName = colNumber;
    } else if (value.includes('类型') || value === 'type' || value === 'datatype') {
      mapping.dataType = colNumber;
    } else if (value.includes('长度') || value === 'length' || value === 'size') {
      mapping.length = colNumber;
    } else if (value.includes('精度') || value === 'precision') {
      mapping.precision = colNumber;
    } else if (value.includes('小数') || value === 'scale') {
      mapping.scale = colNumber;
    } else if (value.includes('可空') || value === 'nullable' || value === 'null') {
      mapping.nullable = colNumber;
    } else if (value.includes('主键') || value === 'pk' || value === 'primary') {
      mapping.primaryKey = colNumber;
    } else if (value.includes('默认') || value === 'default') {
      mapping.defaultValue = colNumber;
    } else if (value.includes('描述') || value.includes('说明') || value === 'description' || value === 'comment') {
      mapping.description = colNumber;
    }
  });

  return mapping;
}

/**
 * 解析列定义行
 */
function parseColumnRow(row: ExcelJS.Row, mapping: ColumnMapping): ParsedColumn | null {
  const columnName = row.getCell(mapping.columnName || 1).value?.toString();
  if (!columnName || columnName.trim() === '') {
    return null;
  }

  const dataType = mapping.dataType
    ? row.getCell(mapping.dataType).value?.toString() || 'VARCHAR'
    : 'VARCHAR';

  const length = mapping.length
    ? parseInt(row.getCell(mapping.length).value?.toString() || '0', 10)
    : undefined;

  const precision = mapping.precision
    ? parseInt(row.getCell(mapping.precision).value?.toString() || '0', 10)
    : undefined;

  const scale = mapping.scale
    ? parseInt(row.getCell(mapping.scale).value?.toString() || '0', 10)
    : undefined;

  const nullableStr = mapping.nullable
    ? row.getCell(mapping.nullable).value?.toString().toLowerCase() || ''
    : '';
  const isNullable = !nullableStr.includes('否') && !nullableStr.includes('no') && !nullableStr.includes('not');

  const pkStr = mapping.primaryKey
    ? row.getCell(mapping.primaryKey).value?.toString().toLowerCase() || ''
    : '';
  const isPrimaryKey = pkStr.includes('是') || pkStr.includes('yes') || pkStr === 'pk' || pkStr === '1';

  const defaultValue = mapping.defaultValue
    ? row.getCell(mapping.defaultValue).value?.toString()
    : undefined;

  const description = mapping.description
    ? row.getCell(mapping.description).value?.toString()
    : undefined;

  return {
    columnName: sanitizeIdentifier(columnName),
    dataType: dataType.toUpperCase(),
    length: length || undefined,
    precision: precision || undefined,
    scale: scale || undefined,
    isNullable,
    isPrimaryKey,
    defaultValue: defaultValue || undefined,
    columnDesc: description || undefined,
  };
}

/**
 * 生成建表脚本
 */
export function generateCreateScript(tables: ParsedTable[], dbType: DbType): string {
  const scripts: string[] = [];

  for (const table of tables) {
    scripts.push(generateTableScript(table, dbType));
  }

  return scripts.join('\n\n');
}

/**
 * 生成单表脚本
 */
function generateTableScript(table: ParsedTable, dbType: DbType): string {
  const lines: string[] = [];

  // 表注释
  if (table.tableDesc) {
    lines.push(`-- ${table.tableDesc}`);
  }

  lines.push(`CREATE TABLE ${table.tableName} (`);

  const columnDefs: string[] = [];
  const primaryKeys: string[] = [];

  for (const col of table.columns) {
    const colDef = generateColumnDef(col, dbType);
    columnDefs.push(`  ${colDef}`);

    if (col.isPrimaryKey) {
      primaryKeys.push(col.columnName);
    }
  }

  // 添加主键约束
  if (primaryKeys.length > 0) {
    columnDefs.push(`  PRIMARY KEY (${primaryKeys.join(', ')})`);
  }

  lines.push(columnDefs.join(',\n'));
  lines.push(');');

  // 添加表注释（Oracle/达梦）
  if (table.tableDesc && (dbType === 'oracle' || dbType === 'dameng')) {
    lines.push(`COMMENT ON TABLE ${table.tableName} IS '${escapeQuote(table.tableDesc)}';`);
  }

  // 添加列注释（Oracle/达梦）
  if (dbType === 'oracle' || dbType === 'dameng') {
    for (const col of table.columns) {
      if (col.columnDesc) {
        lines.push(`COMMENT ON COLUMN ${table.tableName}.${col.columnName} IS '${escapeQuote(col.columnDesc)}';`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * 生成列定义
 */
function generateColumnDef(col: ParsedColumn, dbType: DbType): string {
  let def = col.columnName + ' ';

  // 数据类型转换
  def += convertDataType(col, dbType);

  // 可空
  if (!col.isNullable) {
    def += ' NOT NULL';
  }

  // 默认值
  if (col.defaultValue) {
    def += ` DEFAULT ${col.defaultValue}`;
  }

  // SQL Server 列注释（内联）
  if (col.columnDesc && dbType === 'sqlserver') {
    // SQL Server 使用扩展属性，这里只添加注释
    def += ` -- ${col.columnDesc}`;
  }

  return def;
}

/**
 * 转换数据类型
 */
function convertDataType(col: ParsedColumn, dbType: DbType): string {
  const type = col.dataType.toUpperCase();

  // 类型映射
  const typeMap: Record<string, Record<DbType, string>> = {
    VARCHAR: {
      sqlserver: 'NVARCHAR',
      oracle: 'VARCHAR2',
      dameng: 'VARCHAR',
      gbase: 'VARCHAR',
    },
    CHAR: {
      sqlserver: 'NCHAR',
      oracle: 'CHAR',
      dameng: 'CHAR',
      gbase: 'CHAR',
    },
    INT: {
      sqlserver: 'INT',
      oracle: 'NUMBER',
      dameng: 'INT',
      gbase: 'INT',
    },
    INTEGER: {
      sqlserver: 'INT',
      oracle: 'NUMBER',
      dameng: 'INTEGER',
      gbase: 'INTEGER',
    },
    BIGINT: {
      sqlserver: 'BIGINT',
      oracle: 'NUMBER',
      dameng: 'BIGINT',
      gbase: 'BIGINT',
    },
    DECIMAL: {
      sqlserver: 'DECIMAL',
      oracle: 'NUMBER',
      dameng: 'DECIMAL',
      gbase: 'DECIMAL',
    },
    NUMERIC: {
      sqlserver: 'NUMERIC',
      oracle: 'NUMBER',
      dameng: 'NUMERIC',
      gbase: 'NUMERIC',
    },
    DATETIME: {
      sqlserver: 'DATETIME',
      oracle: 'DATE',
      dameng: 'DATETIME',
      gbase: 'DATETIME',
    },
    DATE: {
      sqlserver: 'DATE',
      oracle: 'DATE',
      dameng: 'DATE',
      gbase: 'DATE',
    },
    TEXT: {
      sqlserver: 'NVARCHAR(MAX)',
      oracle: 'CLOB',
      dameng: 'TEXT',
      gbase: 'TEXT',
    },
    CLOB: {
      sqlserver: 'NVARCHAR(MAX)',
      oracle: 'CLOB',
      dameng: 'CLOB',
      gbase: 'TEXT',
    },
  };

  let mappedType = typeMap[type]?.[dbType] || type;

  // 添加长度/精度
  if (col.length && !mappedType.includes('(')) {
    if (type.includes('CHAR') || type.includes('VARCHAR') || type === 'NVARCHAR') {
      mappedType += `(${col.length})`;
    }
  }

  if (col.precision) {
    if (type.includes('DECIMAL') || type.includes('NUMERIC') || type === 'NUMBER') {
      if (col.scale) {
        mappedType += `(${col.precision},${col.scale})`;
      } else {
        mappedType += `(${col.precision})`;
      }
    }
  }

  return mappedType;
}

/**
 * 清理标识符
 */
function sanitizeIdentifier(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, '_').slice(0, 128);
}

/**
 * 转义单引号
 */
function escapeQuote(str: string): string {
  return str.replace(/'/g, "''");
}

/**
 * 获取 Excel 模板
 */
export function getExcelTemplate(): string {
  const templatePath = path.join(config.dataDir, 'template.xlsx');

  // 如果模板不存在，创建一个
  if (!fs.existsSync(templatePath)) {
    createExcelTemplate(templatePath);
  }

  return templatePath;
}

/**
 * 创建 Excel 模板
 */
async function createExcelTemplate(filePath: string): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('表结构模板');

  // 添加表头
  const headerRow = sheet.addRow([
    '列名',
    '数据类型',
    '长度',
    '精度',
    '小数位',
    '可空',
    '主键',
    '默认值',
    '描述',
  ]);

  // 设置表头样式
  headerRow.eachCell(cell => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
    cell.alignment = { horizontal: 'center' };
  });

  // 添加示例数据
  sheet.addRow(['id', 'INT', '', '', '', '否', '是', '', '主键ID']);
  sheet.addRow(['name', 'VARCHAR', '100', '', '', '否', '否', '', '名称']);
  sheet.addRow(['amount', 'DECIMAL', '', '18', '2', '是', '否', '0', '金额']);
  sheet.addRow(['create_time', 'DATETIME', '', '', '', '否', '否', 'GETDATE()', '创建时间']);

  // 调整列宽
  sheet.columns = [
    { width: 15 },
    { width: 12 },
    { width: 8 },
    { width: 8 },
    { width: 8 },
    { width: 8 },
    { width: 8 },
    { width: 15 },
    { width: 30 },
  ];

  await workbook.xlsx.writeFile(filePath);
}

interface ColumnMapping {
  columnName?: number;
  dataType?: number;
  length?: number;
  precision?: number;
  scale?: number;
  nullable?: number;
  primaryKey?: number;
  defaultValue?: number;
  description?: number;
}
