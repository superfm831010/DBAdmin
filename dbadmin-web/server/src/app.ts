import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config/index.js';
import { errorHandler } from './middleware/error.js';
import { initDatabase } from './db/sqlite.js';

// 路由
import authRoutes from './routes/auth.js';
import connectionRoutes from './routes/connections.js';
import systemRoutes from './routes/systems.js';
import metadataRoutes from './routes/metadata.js';
import exportRoutes from './routes/export.js';
import importRoutes from './routes/import.js';
import monitorCenterRoutes from './routes/monitor-center.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 中间件
app.use(helmet());
app.use(cors());
app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件（导出文件下载）
app.use('/exports', express.static(config.exportDir));

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/systems', systemRoutes);
app.use('/api/metadata', metadataRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/import', importRoutes);
app.use('/api/monitor-center', monitorCenterRoutes);

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 错误处理
app.use(errorHandler);

// 启动服务器
async function start() {
  try {
    // 初始化数据库
    await initDatabase();
    console.log('Database initialized');

    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
      console.log(`Environment: ${config.nodeEnv}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
