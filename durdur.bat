@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Yonetim paneli durduruluyor (ana sistem calismaya devam eder)...
docker compose stop
timeout /t 3 >nul
