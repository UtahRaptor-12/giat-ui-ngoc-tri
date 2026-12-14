@echo off
chcp 65001 >nul
title Day ma nguon v8.8.10 len GitHub (giat-ui-ngoc-tri)
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 (
  echo [THONG BAO] May tinh chua cai Git. Dang mo trang tai file truc tiep len GitHub...
  start "" "https://github.com/ngocduy200199-max/giat-ui-ngoc-tri/upload/main"
  pause
  exit /b 0
)
echo Dang day Web & App v8.8.10 len https://github.com/ngocduy200199-max/giat-ui-ngoc-tri ...
git init
git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/ngocduy200199-max/giat-ui-ngoc-tri.git
echo Dang bao toan file dong bo shop-sync.json tren GitHub (neu co)...
git fetch origin main 2>nul
if not exist shop-sync.json (
  git checkout origin/main -- shop-sync.json 2>nul
)
git add index.html manifest.json sw.js version.json .nojekyll _headers vercel.json icons/
if exist shop-sync.json git add shop-sync.json
git commit -m "Deploy Tiem Giat Ui Ngoc Tri PWA v8.8.10"
git push -u origin main --force
echo.
echo [HOAN TAT] Web & App cua ban se tu cap nhat sau ~30 giay tai:
echo https://giat-ui-ngoc-tri.pages.dev/
pause
