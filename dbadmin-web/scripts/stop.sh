#!/bin/bash
# DBAdmin Web 停止脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "=========================================="
echo "  DBAdmin Web 停止脚本"
echo "=========================================="

cd "$PROJECT_DIR"

echo "停止服务..."
docker-compose down

echo ""
echo "服务已停止"
