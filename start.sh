#!/bin/bash
# QTTQ — 一键启动脚本 (Git Bash / WSL / Linux)

set -e

echo "═══════════════════════════════════════"
echo "  QTTQ — 沉浸式个人网站"
echo "  本地存储 · 零网络依赖"
echo "═══════════════════════════════════════"
echo ""

cd "$(dirname "$0")"

# 检查 pnpm
if ! command -v pnpm &>/dev/null; then
    echo "[错误] 未检测到 pnpm，请先安装："
    echo "  npm install -g pnpm"
    exit 1
fi

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "[提示] 首次运行，正在安装依赖..."
    pnpm install
    echo ""
fi

# 检查环境变量
if [ ! -f ".env.local" ]; then
    echo "[警告] 未找到 .env.local"
    echo "  将使用默认 JWT 密钥，生产环境请创建 .env.local："
    echo "  JWT_SECRET=你的随机密钥"
    echo ""
fi

echo "[启动] 开发服务器（0.0.0.0:3000）"
echo "[地址] http://localhost:3000"
echo "[停止] 按 Ctrl+C"
echo ""

pnpm dev
