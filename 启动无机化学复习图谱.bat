@echo off
chcp 65001 >nul
set "TARGET=%~dp0dist\index.html"
if not exist "%TARGET%" (
  echo 未找到离线单文件：%TARGET%
  echo 请先在项目根目录运行 npm run build。
  pause
  exit /b 1
)
start "" "%TARGET%"
