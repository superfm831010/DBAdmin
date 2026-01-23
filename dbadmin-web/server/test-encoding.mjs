import iconv from 'iconv-lite';

// 测试乱码字符串
const garbled = "涓氬姟璁㈠崟琛�";
console.log("原始乱码:", garbled);
console.log("原始乱码长度:", garbled.length);
console.log("原始乱码字节:");
for (let i = 0; i < garbled.length; i++) {
  console.log(`  [${i}] '${garbled[i]}' = U+${garbled.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')}`);
}

// 方案1: GBK 编码后 UTF-8 解码
console.log("\n=== 方案1: GBK -> UTF-8 ===");
try {
  const gbkBytes = iconv.encode(garbled, 'gbk');
  console.log("GBK 字节:", gbkBytes.toString('hex'));
  const decoded1 = gbkBytes.toString('utf8');
  console.log("UTF-8 解码:", decoded1);
} catch (e) {
  console.log("错误:", e.message);
}

// 方案2: 直接用 binary 编码获取字节
console.log("\n=== 方案2: Binary -> UTF-8 ===");
try {
  const binaryBytes = Buffer.from(garbled, 'binary');
  console.log("Binary 字节:", binaryBytes.toString('hex'));
  const decoded2 = binaryBytes.toString('utf8');
  console.log("UTF-8 解码:", decoded2);
} catch (e) {
  console.log("错误:", e.message);
}

// 方案3: Latin-1 编码后 UTF-8 解码
console.log("\n=== 方案3: Latin-1 -> UTF-8 ===");
try {
  const latin1Bytes = iconv.encode(garbled, 'latin1');
  console.log("Latin-1 字节:", latin1Bytes.toString('hex'));
  const decoded3 = latin1Bytes.toString('utf8');
  console.log("UTF-8 解码:", decoded3);
} catch (e) {
  console.log("错误:", e.message);
}

// 期望结果
console.log("\n=== 期望结果 ===");
const expected = "业务订单表";
console.log("期望:", expected);
const utf8Bytes = Buffer.from(expected, 'utf8');
console.log("UTF-8 字节:", utf8Bytes.toString('hex'));
