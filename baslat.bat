@echo off
chcp 65001 >nul
title Sinav Degerlendirme Sistemi - Yonetim Paneli
cd /d "%~dp0"

echo.
echo  Sistem yonetim paneli baslatiliyor...
echo.

docker info >nul 2>&1
if errorlevel 1 (
  echo  Docker Desktop calismiyor. Docker Desktop'i acip tekrar deneyin.
  pause
  exit /b 1
)

docker network inspect sinav-degerlendirme-ag >nul 2>&1
if errorlevel 1 (
  echo  Ana sistem calismiyor ya da agi bulunamadi: sinav-degerlendirme-ag
  echo  Once ana sistemin klasorunde guncelle.bat calistirin, sonra bu dosyayi yeniden acin.
  pause
  exit /b 1
)

docker compose up -d --build
if errorlevel 1 (
  echo  Panel baslatilamadi.
  pause
  exit /b 1
)

echo.
echo  Panel hazir: http://localhost:8081
start http://localhost:8081
timeout /t 3 >nul
