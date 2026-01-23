/**
 * 日志工具 - 同时输出到控制台和文件
 */
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';

// 日志目录
const LOG_DIR = config.logDir || path.join(process.cwd(), 'logs');

// 确保日志目录存在
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// 获取当前日期字符串
function getDateString(): string {
  return new Date().toISOString().split('T')[0];
}

// 获取时间戳字符串
function getTimestamp(): string {
  return new Date().toISOString();
}

// 写入日志文件
function writeToFile(level: string, message: string, ...args: unknown[]): void {
  const dateStr = getDateString();
  const logFile = path.join(LOG_DIR, `app-${dateStr}.log`);

  const formattedArgs = args.map(arg =>
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');

  const logLine = `[${getTimestamp()}] [${level}] ${message} ${formattedArgs}\n`;

  fs.appendFileSync(logFile, logLine);
}

// 日志级别
type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

const LOG_LEVELS: Record<LogLevel, number> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

// 当前日志级别
const currentLevel = LOG_LEVELS[(config.logLevel?.toUpperCase() as LogLevel) || 'INFO'] || LOG_LEVELS.INFO;

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= currentLevel;
}

export const logger = {
  debug(message: string, ...args: unknown[]): void {
    if (shouldLog('DEBUG')) {
      console.log(`[DEBUG] ${message}`, ...args);
      writeToFile('DEBUG', message, ...args);
    }
  },

  info(message: string, ...args: unknown[]): void {
    if (shouldLog('INFO')) {
      console.log(`[INFO] ${message}`, ...args);
      writeToFile('INFO', message, ...args);
    }
  },

  warn(message: string, ...args: unknown[]): void {
    if (shouldLog('WARN')) {
      console.warn(`[WARN] ${message}`, ...args);
      writeToFile('WARN', message, ...args);
    }
  },

  error(message: string, ...args: unknown[]): void {
    if (shouldLog('ERROR')) {
      console.error(`[ERROR] ${message}`, ...args);
      writeToFile('ERROR', message, ...args);
    }
  },

  // SQL 日志专用
  sql(info: { original?: string; processed?: string; database?: string; error?: string }): void {
    const level = info.error ? 'ERROR' : 'DEBUG';
    if (shouldLog(level as LogLevel)) {
      const logMsg = info.error
        ? `[SQL Error] DB: ${info.database} | Error: ${info.error}`
        : `[SQL] DB: ${info.database} | Query: ${info.processed || info.original}`;

      if (info.error) {
        console.error(logMsg);
      } else {
        console.log(logMsg);
      }
      writeToFile(level, logMsg);
    }
  }
};

export default logger;
