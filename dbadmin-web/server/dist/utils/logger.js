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
function getDateString() {
    return new Date().toISOString().split('T')[0];
}
// 获取时间戳字符串
function getTimestamp() {
    return new Date().toISOString();
}
// 写入日志文件
function writeToFile(level, message, ...args) {
    const dateStr = getDateString();
    const logFile = path.join(LOG_DIR, `app-${dateStr}.log`);
    const formattedArgs = args.map(arg => typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)).join(' ');
    const logLine = `[${getTimestamp()}] [${level}] ${message} ${formattedArgs}\n`;
    fs.appendFileSync(logFile, logLine);
}
const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};
// 当前日志级别
const currentLevel = LOG_LEVELS[config.logLevel?.toUpperCase() || 'INFO'] || LOG_LEVELS.INFO;
function shouldLog(level) {
    return LOG_LEVELS[level] >= currentLevel;
}
export const logger = {
    debug(message, ...args) {
        if (shouldLog('DEBUG')) {
            console.log(`[DEBUG] ${message}`, ...args);
            writeToFile('DEBUG', message, ...args);
        }
    },
    info(message, ...args) {
        if (shouldLog('INFO')) {
            console.log(`[INFO] ${message}`, ...args);
            writeToFile('INFO', message, ...args);
        }
    },
    warn(message, ...args) {
        if (shouldLog('WARN')) {
            console.warn(`[WARN] ${message}`, ...args);
            writeToFile('WARN', message, ...args);
        }
    },
    error(message, ...args) {
        if (shouldLog('ERROR')) {
            console.error(`[ERROR] ${message}`, ...args);
            writeToFile('ERROR', message, ...args);
        }
    },
    // SQL 日志专用
    sql(info) {
        const level = info.error ? 'ERROR' : 'DEBUG';
        if (shouldLog(level)) {
            const logMsg = info.error
                ? `[SQL Error] DB: ${info.database} | Error: ${info.error}`
                : `[SQL] DB: ${info.database} | Query: ${info.processed || info.original}`;
            if (info.error) {
                console.error(logMsg);
            }
            else {
                console.log(logMsg);
            }
            writeToFile(level, logMsg);
        }
    }
};
export default logger;
//# sourceMappingURL=logger.js.map