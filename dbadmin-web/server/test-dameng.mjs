// 测试达梦连接
import dm from 'dmdb';

const host = '127.0.0.1';
const port = 5236;
const user = 'SYSDBA';
const password = 'SYSDBA001';

const connectString = `dm://${user}:${password}@${host}:${port}`;
console.log('连接字符串:', connectString.replace(password, '***'));

try {
  const pool = await dm.createPool({
    connectString,
    poolMin: 1,
    poolMax: 5,
  });
  console.log('连接池创建成功');

  const conn = await pool.getConnection();
  console.log('获取连接成功');

  const result = await conn.execute('SELECT 1 FROM DUAL');
  console.log('查询结果:', result);

  await conn.close();
  await pool.close();
  console.log('测试完成');
} catch (error) {
  console.error('连接失败:', error);
}
