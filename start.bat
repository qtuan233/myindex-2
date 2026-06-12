@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════
echo   QTTQ — 沉浸式个人网站
echo   本地存储 · 零网络依赖
echo ═══════════════════════════════════════
echo.

cd /d "%~dp0"

:: 检查 pnpm
where pnpm >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 pnpm，请先安装：
    echo   npm install -g pnpm
    pause
    exit /b 1
)

:: 检查依赖
if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    pnpm install
    echo.
)

:: 检查 .env.local
if not exist ".env.local" (
    echo [警告] 未找到 .env.local
    echo   将使用默认 JWT 密钥，生产环境请创建 .env.local：
    echo   JWT_SECRET=你的随机密钥
    echo.
)

echo [启动] 开发服务器（0.0.0.0:3000）
echo [地址] http://localhost:3000
echo [停止] 按 Ctrl+C 或直接关闭此窗口
echo.

pnpm dev

pause
