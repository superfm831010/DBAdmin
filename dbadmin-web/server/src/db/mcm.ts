/**
 * MONITOR_CENTER_MAIN 内置 SQL Server 连接池
 */
import mssql from 'mssql';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let pool: mssql.ConnectionPool | null = null;
let connecting: Promise<mssql.ConnectionPool> | null = null;

export class McmUnreachableError extends Error {
  code = 'MCM_UNREACHABLE' as const;
  constructor(reason: string) {
    super(`MCM 连接失败: ${reason}。请检查 MCM_HOST / MCM_USER / MCM_PASSWORD 等环境变量。`);
    this.name = 'McmUnreachableError';
  }
}

function assertConfigured() {
  const c = config.mcm;
  if (!c.host || !c.user || !c.password) {
    throw new McmUnreachableError('MCM_HOST/MCM_USER/MCM_PASSWORD 未配置');
  }
}

export async function getMcmPool(): Promise<mssql.ConnectionPool> {
  if (pool?.connected) return pool;
  if (connecting) return connecting;

  assertConfigured();

  connecting = (async () => {
    try {
      const c = config.mcm;
      const p = new mssql.ConnectionPool({
        server: c.host,
        port: c.port,
        database: c.database,
        user: c.user,
        password: c.password,
        requestTimeout: c.requestTimeout,
        options: {
          encrypt: c.encrypt,
          trustServerCertificate: c.trustServerCertificate,
          cryptoCredentialsDetails: {
            minVersion: 'TLSv1',
          },
        },
      });
      await p.connect();
      p.on('error', (err) => {
        logger.error('MCM pool error', err);
        pool = null;
      });
      pool = p;
      return p;
    } catch (e) {
      pool = null;
      const msg = e instanceof Error ? e.message : String(e);
      throw new McmUnreachableError(msg);
    } finally {
      connecting = null;
    }
  })();
  return connecting;
}

export async function closeMcmPool(): Promise<void> {
  if (pool) {
    await pool.close();
    pool = null;
  }
}
