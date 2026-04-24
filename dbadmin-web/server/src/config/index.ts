import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// 加载环境变量
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  // 服务配置
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),

  // 认证配置
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default-jwt-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  // 加密配置
  crypto: {
    key: process.env.CRYPTO_KEY || 'default-32-char-crypto-key!!!!',
  },

  // 数据目录
  dataDir: process.env.DATA_DIR || path.resolve(__dirname, '../../data'),
  exportDir: process.env.EXPORT_DIR || path.resolve(__dirname, '../../exports'),
  logDir: process.env.LOG_DIR || path.resolve(__dirname, '../../logs'),

  // 数据库文件路径
  get dbPath() {
    return path.join(this.dataDir, 'dbadmin.db');
  },

  // 日志级别
  logLevel: process.env.LOG_LEVEL || 'info',

  // 导出到配置表的目标数据库连接字符串
  tableExportConnStr: process.env.TABLE_EXPORT_CONN_STR || '',

  // MONITOR_CENTER_MAIN(MCM)内置连接(env 注入)
  mcm: {
    host: process.env.MCM_HOST || '',
    port: parseInt(process.env.MCM_PORT || '1433', 10),
    database: process.env.MCM_DATABASE || 'MONITOR_CENTER_MAIN',
    user: process.env.MCM_USER || '',
    password: process.env.MCM_PASSWORD || '',
    encrypt: (process.env.MCM_ENCRYPT || 'false') === 'true',
    trustServerCertificate: (process.env.MCM_TRUST_SERVER_CERT || 'true') === 'true',
    requestTimeout: parseInt(process.env.MCM_REQUEST_TIMEOUT_MS || '60000', 10),
  },
};

// 确保目录存在
import fs from 'fs';
[config.dataDir, config.exportDir, config.logDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});
