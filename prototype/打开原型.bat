@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 AIUI 复习原型...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
pause
