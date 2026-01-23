# DBAdmin Server Dockerfile
# 多阶段构建：支持达梦、GBase、Oracle、SQL Server 数据库驱动

# ============================================
# 阶段 1: 构建阶段
# ============================================
FROM node:20-slim AS builder

# 安装系统依赖（用于原生模块编译和 ODBC）
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    unixodbc \
    unixodbc-dev \
    bzip2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装所有生产依赖（包括可选依赖 dmdb 和 odbc）
# 注意：移除了 --omit=optional 以确保达梦和 GBase 驱动被安装
RUN npm ci --only=production && \
    npm cache clean --force

# ============================================
# 阶段 2: 最终运行镜像
# ============================================
FROM node:20-slim

# 安装运行时依赖
RUN apt-get update && apt-get install -y \
    unixodbc \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 从 builder 复制 node_modules
COPY --from=builder /app/node_modules ./node_modules

# 复制构建产物
COPY dist/ ./dist/

# 复制 GBase ODBC 驱动配置和库文件
# 注意：需要在构建前准备好 odbc-drivers 目录
COPY odbc-drivers/ /usr/lib/gbase/
COPY odbc-drivers/odbcinst.ini /etc/odbcinst.ini

# 设置 ODBC 驱动权限和更新动态链接器缓存
RUN chmod 755 /usr/lib/gbase/*.so 2>/dev/null || true && \
    ldconfig

# 创建数据目录
RUN mkdir -p /app/data /app/exports /app/logs

# 设置权限
RUN chown -R node:node /app

USER node

# 暴露端口
EXPOSE 3001

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))" || exit 1

# 启动命令
# --openssl-legacy-provider: Node.js 17+ 与达梦 dmdb 驱动兼容性参数
CMD ["node", "--openssl-legacy-provider", "dist/app.js"]
