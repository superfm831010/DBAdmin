/**
 * 模块类型声明
 */

// Oracle 数据库驱动
declare module 'oracledb' {
  interface Connection {
    execute(sql: string, binds?: unknown[], options?: unknown): Promise<{ rows?: unknown[][]; metaData?: { name: string }[] }>;
    close(): Promise<void>;
  }

  interface Pool {
    getConnection(): Promise<Connection>;
    close(drainTime?: number): Promise<void>;
  }

  interface CreatePoolOptions {
    user: string;
    password: string;
    connectString: string;
    poolMin?: number;
    poolMax?: number;
    poolIncrement?: number;
  }

  function createPool(options: CreatePoolOptions): Promise<Pool>;
  const OUT_FORMAT_OBJECT: number;
  const BIND_OUT: number;
}

// 达梦数据库驱动
declare module 'dmdb' {
  interface Connection {
    execute(sql: string): Promise<{ rows?: unknown[][] }>;
    close(): Promise<void>;
  }

  interface Pool {
    getConnection(): Promise<Connection>;
    close(): Promise<void>;
  }

  interface CreatePoolOptions {
    connectString: string;
    poolMin?: number;
    poolMax?: number;
  }

  function createPool(options: CreatePoolOptions): Promise<Pool>;
}

// GBase ODBC 驱动
declare module 'odbc' {
  interface Connection {
    query(sql: string): Promise<{ columns?: { name: string }[]; length: number } & unknown[]>;
    close(): Promise<void>;
  }

  function pool(connectionString: string): Promise<{
    query(sql: string): Promise<{ columns?: { name: string }[]; length: number } & unknown[]>;
    close(): Promise<void>;
  }>;
}
