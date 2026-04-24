#!/bin/bash
# DBAdmin Web 构建脚本
# 支持达梦、GBase、Oracle、SQL Server 数据库驱动

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

ENV_FILE="$PROJECT_DIR/.env"
if [ -z "${VERSION:-}" ] && [ -f "$ENV_FILE" ]; then
    VERSION="$(grep -E '^VERSION=' "$ENV_FILE" | tail -n1 | cut -d= -f2- | tr -d '\r' | tr -d '"')"
fi
VERSION="${VERSION:-1.0.0}"

# GBase ODBC 驱动源路径（可通过环境变量覆盖）
GBASE_DRIVER_SOURCE="${GBASE_DRIVER_SOURCE:-/home/superfm/projects/guanxinops/scripts/gbase-odbc-offline/drivers/GBaseODBC-9.5.0.3-centos8-x86_64.tar.bz2}"

echo "=========================================="
echo "  DBAdmin Web 构建脚本"
echo "  版本: $VERSION"
echo "=========================================="

cd "$PROJECT_DIR"

# 准备 GBase ODBC 驱动
prepare_gbase_driver() {
    local DRIVER_DIR="server/odbc-drivers"

    echo ""
    echo "[1/5] 检查 GBase ODBC 驱动..."

    # 创建目录
    mkdir -p "$DRIVER_DIR"

    # 检查驱动文件是否存在
    if [ ! -f "$DRIVER_DIR/libgsodbc8.so" ]; then
        echo "  驱动文件不存在，尝试从源解压..."

        if [ -f "$GBASE_DRIVER_SOURCE" ]; then
            echo "  解压 GBase ODBC 驱动..."
            local TEMP_DIR=$(mktemp -d)
            tar -xjf "$GBASE_DRIVER_SOURCE" -C "$TEMP_DIR"

            # 查找并复制 .so 文件
            find "$TEMP_DIR" -name "libgsodbc8.so" -exec cp {} "$DRIVER_DIR/libgsodbc8.so" \;

            if [ ! -f "$DRIVER_DIR/libgsodbc8.so" ]; then
                # 尝试其他命名模式
                find "$TEMP_DIR" -name "libgsodbc*.so" | head -1 | xargs -I {} cp {} "$DRIVER_DIR/libgsodbc8.so"
            fi

            rm -rf "$TEMP_DIR"
            echo "  驱动解压完成"
        else
            echo "  警告: 未找到 GBase ODBC 驱动源文件: $GBASE_DRIVER_SOURCE"
            echo "  如需 GBase 支持，请手动将 libgsodbc8.so 放入 $DRIVER_DIR/"
        fi
    else
        echo "  驱动文件已存在"
    fi

    # 检查 odbcinst.ini
    if [ ! -f "$DRIVER_DIR/odbcinst.ini" ]; then
        echo "  创建 ODBC 配置文件..."
        cat > "$DRIVER_DIR/odbcinst.ini" << 'EOF'
[ODBC Drivers]
GBase ODBC DRIVER = Installed

[GBase ODBC DRIVER]
Description = GBase 8a ODBC Driver
Driver = /usr/lib/gbase/libgsodbc8.so
Setup = /usr/lib/gbase/libgsodbc8.so
UsageCount = 1
DontDLClose = 1
Threading = 0
FileUsage = 1
EOF
    fi

    # 显示驱动目录内容
    echo "  驱动目录内容:"
    ls -la "$DRIVER_DIR/" | sed 's/^/    /'
}

# 镜像导出目录
OUTPUT_DIR="${OUTPUT_DIR:-$PROJECT_DIR/images}"

# 执行驱动准备
prepare_gbase_driver

# 构建后端
echo ""
echo "[2/6] 构建后端..."
cd server
npm ci
npm run build
cd ..

# 构建前端
echo ""
echo "[3/6] 构建前端..."
cd app
npm ci
npm run build
cd ..

# 构建 Docker 镜像 - 后端
echo ""
echo "[4/6] 构建后端 Docker 镜像..."
docker build -t dbadmin-server:$VERSION -f server/Dockerfile server/

# 构建 Docker 镜像 - 前端
echo ""
echo "[5/6] 构建前端 Docker 镜像..."
docker build -t dbadmin-frontend:$VERSION -f app/Dockerfile app/

# 导出镜像
echo ""
echo "[6/6] 导出镜像..."
mkdir -p "$OUTPUT_DIR"
docker save dbadmin-server:$VERSION dbadmin-frontend:$VERSION | gzip > "$OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz"

echo ""
echo "=========================================="
echo "  构建完成!"
echo ""
echo "  镜像列表:"
echo "    - dbadmin-server:$VERSION"
echo "    - dbadmin-frontend:$VERSION"
echo ""
echo "  导出文件:"
echo "    $OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz"
echo "    大小: $(du -h "$OUTPUT_DIR/dbadmin-images-$VERSION.tar.gz" | cut -f1)"
echo ""
echo "  数据库支持:"
echo "    - SQL Server (mssql)"
echo "    - Oracle (oracledb, thin 模式)"
echo "    - 达梦 (dmdb)"
echo "    - GBase (odbc)"
echo ""
echo "  下一步:"
echo "    ./scripts/deploy.sh       # 本地部署服务"
echo "    # 或将导出文件复制到内网服务器后执行:"
echo "    ./scripts/load-images.sh  # 加载镜像"
echo "    ./scripts/deploy.sh       # 部署服务"
echo "=========================================="
