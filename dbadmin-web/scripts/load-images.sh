#!/bin/bash
# DBAdmin Web 镜像加载脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
VERSION="${VERSION:-1.0.0}"
IMAGE_FILE="${1:-$PROJECT_DIR/images/dbadmin-images-$VERSION.tar.gz}"

echo "=========================================="
echo "  DBAdmin Web 镜像加载脚本"
echo "=========================================="

if [ ! -f "$IMAGE_FILE" ]; then
    echo "错误: 镜像文件不存在: $IMAGE_FILE"
    echo ""
    echo "用法: $0 [镜像文件路径]"
    echo "示例: $0 ./images/dbadmin-images-1.0.0.tar.gz"
    exit 1
fi

echo "加载镜像文件: $IMAGE_FILE"
echo ""

gunzip -c "$IMAGE_FILE" | docker load

echo ""
echo "=========================================="
echo "  加载完成!"
echo "  已加载镜像:"
docker images | grep dbadmin
echo "=========================================="
