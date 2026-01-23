#!/bin/bash
# DBAdmin Web 开发环境启动脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "=========================================="
echo "  DBAdmin Web 开发环境"
echo "=========================================="

cd "$PROJECT_DIR"

# 创建 .env 文件（如果不存在）
if [ ! -f .env ]; then
    cp .env.example .env
    echo "已创建 .env 文件，请根据需要修改配置"
fi

# 安装依赖
echo ""
echo "[1/3] 安装后端依赖..."
cd server && npm install && cd ..

echo ""
echo "[2/3] 安装前端依赖..."
cd app && npm install && cd ..

# 启动开发服务器
echo ""
echo "[3/3] 启动开发服务器..."
echo ""
echo "后端服务将在 http://localhost:3001 启动"
echo "前端服务将在 http://localhost:5173 启动"
echo ""
echo "使用 Ctrl+C 停止服务"
echo ""

# 使用 concurrently 或 并行启动
if command -v npx &> /dev/null; then
    # 在后台启动后端
    cd server && npm run dev &
    SERVER_PID=$!
    cd ..

    # 在前台启动前端
    cd app && npm run dev

    # 当前端退出时，停止后端
    kill $SERVER_PID 2>/dev/null
else
    echo "请手动在两个终端中分别启动:"
    echo "  终端1: cd server && npm run dev"
    echo "  终端2: cd app && npm run dev"
fi
