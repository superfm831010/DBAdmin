#!/bin/bash
# DBAdmin Web 镜像导出脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
VERSION="${VERSION:-1.0.0}"
OUTPUT_DIR="${OUTPUT_DIR:-$PROJECT_DIR/images}"

echo "=========================================="
echo "  DBAdmin Web 镜像导出脚本"
echo "  版本: $VERSION"
echo "=========================================="

# 创建输出目录
mkdir -p "$OUTPUT_DIR"

# 导出镜像
echo ""
echo "导出镜像..."
docker save dbadmin-server:$VERSION dbadmin-frontend:$VERSION | gzip > "$OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz"

echo ""
echo "=========================================="
echo "  导出完成!"
echo "  文件: $OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz"
echo "  大小: $(du -h "$OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz" | cut -f1)"
echo "=========================================="
