#!/bin/bash
# DBAdmin Web 部署脚本
# 包含：移除容器、移除镜像、导入镜像、启动服务

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# 从 .env 文件加载配置（如果存在）
ENV_FILE="$PROJECT_DIR/.env"
if [ -f "$ENV_FILE" ]; then
    echo "从 $ENV_FILE 加载配置..."
    set -a
    source "$ENV_FILE"
    set +a
fi

# 默认配置（.env 文件中的值优先）
export VERSION="${VERSION:-1.0.0}"
export FRONTEND_PORT="${FRONTEND_PORT:-8580}"
export SERVER_PORT="${SERVER_PORT:-3580}"
export ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
# 重要：使用固定密钥，不要随机生成，否则无法解密已存储的数据
export JWT_SECRET="${JWT_SECRET:-your-jwt-secret-key-change-in-production}"
export CRYPTO_KEY="${CRYPTO_KEY:-your-32-char-encryption-key!!!!!}"

# 镜像文件路径
IMAGE_FILE="${IMAGE_FILE:-$PROJECT_DIR/images/dbadmin-images-$VERSION.tar.gz}"

echo "=========================================="
echo "  DBAdmin Web 部署脚本"
echo "=========================================="
echo "  版本: $VERSION"
echo "  前端端口: $FRONTEND_PORT"
echo "  后端端口: $SERVER_PORT"
echo "  管理员用户: $ADMIN_USERNAME"
echo "  镜像文件: $IMAGE_FILE"
echo "=========================================="

cd "$PROJECT_DIR"

# 创建持久化目录并设置权限
echo ""
echo "创建持久化目录..."
mkdir -p data exports logs
chmod 777 data exports logs
echo "  data/    - SQLite 数据库"
echo "  exports/ - 导出文件"
echo "  logs/    - 日志文件"

# [1/5] 停止并移除已存在的容器
echo ""
echo "[1/5] 停止并移除已存在的容器..."
docker-compose down --remove-orphans 2>/dev/null || true

# [2/5] 移除旧镜像
echo ""
echo "[2/5] 移除旧镜像..."
docker rmi dbadmin-server:$VERSION 2>/dev/null || echo "  镜像 dbadmin-server:$VERSION 不存在，跳过"
docker rmi dbadmin-frontend:$VERSION 2>/dev/null || echo "  镜像 dbadmin-frontend:$VERSION 不存在，跳过"

# [3/5] 导入镜像
echo ""
echo "[3/5] 导入镜像..."
if [ -f "$IMAGE_FILE" ]; then
    echo "  从 $IMAGE_FILE 导入..."
    gunzip -c "$IMAGE_FILE" | docker load
    echo "  镜像导入完成"
else
    echo "  错误: 镜像文件不存在: $IMAGE_FILE"
    echo "  请先运行 ./scripts/build.sh 构建并导出镜像"
    exit 1
fi

# 验证镜像
echo ""
echo "  验证镜像..."
if ! docker image inspect dbadmin-server:$VERSION > /dev/null 2>&1; then
    echo "  错误: 镜像 dbadmin-server:$VERSION 导入失败"
    exit 1
fi
if ! docker image inspect dbadmin-frontend:$VERSION > /dev/null 2>&1; then
    echo "  错误: 镜像 dbadmin-frontend:$VERSION 导入失败"
    exit 1
fi
echo "  镜像验证通过"

# [4/5] 启动服务
echo ""
echo "[4/5] 启动服务..."
docker-compose up -d

# 等待服务启动
echo ""
echo "等待服务启动..."
sleep 5

# 检查服务状态
echo ""
echo "检查服务状态..."
docker-compose ps

# [5/5] 健康检查
echo ""
echo "[5/5] 执行健康检查..."
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -s http://localhost:$SERVER_PORT/api/health > /dev/null 2>&1; then
        echo "  后端服务健康检查通过!"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "  等待后端服务启动... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 2
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo "  警告: 后端服务健康检查超时，请检查日志"
    docker-compose logs server
fi

echo ""
echo "=========================================="
echo "  部署完成!"
echo "  访问地址: http://localhost:$FRONTEND_PORT"
echo "  API 地址: http://localhost:$SERVER_PORT"
echo "  默认账号: $ADMIN_USERNAME / $ADMIN_PASSWORD"
echo "=========================================="
