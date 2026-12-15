@echo off
chcp 65001 >nul
cd /d "%~dp0"

REM Doc phien ban tu 1 nguon duy nhat: version.json
for /f "usebackq delims=" %%V in (`powershell -NoProfile -Command "(Get-Content -Raw 'version.json' | ConvertFrom-Json).version"`) do set "APP_VER=%%V"
if "%APP_VER%"=="" set "APP_VER=v9.0.0"
title Day ma nguon %APP_VER% len GitHub (giat-ui-ngoc-tri — Auto-Loader)

REM Kiem tra khop phien ban giua version.json, sw.js, index.html va portal.html truoc khi day
powershell -NoProfile -Command "$v=(Get-Content -Raw 'version.json'|ConvertFrom-Json).version; $sw=Get-Content -Raw 'sw.js'; $idx=Get-Content -Raw 'index.html'; $pt=Get-Content -Raw 'portal.html'; if ($sw -notmatch [regex]::Escape($v) -or $idx -notmatch [regex]::Escape($v) -or $pt -notmatch [regex]::Escape($v)) { Write-Host '[LOI] Lech so phien ban giua version.json / sw.js / index.html / portal.html!' -ForegroundColor Red; exit 1 } else { Write-Host ('[OK] Khop phien ban 4/4 tep: ' + $v) -ForegroundColor Green }"
if errorlevel 1 (
  pause
  exit /b 1
)

where git >nul 2>nul
if errorlevel 1 (
  echo [THONG BAO] May tinh chua cai Git. Dang mo trang tai file truc tiep len GitHub...
  start "" "https://github.com/ngocduy200199-max/giat-ui-ngoc-tri/upload/main"
  pause
  exit /b 0
)

echo Dang dong bo an toan ban %APP_VER% (Auto-Loader + Dual PWA) len https://github.com/ngocduy200199-max/giat-ui-ngoc-tri ...
if not exist ".git" (
  git init
  git branch -M main
  git remote add origin https://github.com/ngocduy200199-max/giat-ui-ngoc-tri.git
) else (
  git remote set-url origin https://github.com/ngocduy200199-max/giat-ui-ngoc-tri.git 2>nul
)

echo Dang tai lich su & bao toan file dong bo shop-sync.json moi nhat tren GitHub...
git fetch origin main
if errorlevel 1 (
  echo [CANH BAO] Khong ket noi duoc GitHub. Kiem tra mang/quyen dang nhap Git roi thu lai!
  pause
  exit /b 1
)

REM Luon keo ban shop-sync.json moi nhat tu Cloud de khong bao gio lay file cu de nguoc len Cloud
git checkout origin/main -- shop-sync.json 2>nul

REM Giu lich su commit bang soft reset ve origin/main (khong xoa lich su, khong can --force)
git reset --soft origin/main 2>nul

git add index.html portal.html manifest.json manifest-admin.json sw.js version.json .nojekyll _headers vercel.json icons/
if exist shop-sync.json git add shop-sync.json
git commit -m "Deploy Tiem Giat Ui Ngoc Tri Auto-Loader %APP_VER%"
git push -u origin main
if errorlevel 1 (
  echo [LOI] Day len GitHub that bai. Vui long kiem tra ket noi mang hoac dang nhap Git!
  pause
  exit /b 1
)

echo.
echo [HOAN TAT] Web & App Auto-Loader %APP_VER% se tu cap nhat sau ~30 giay tai:
echo - App Nhan vien: https://giat-ui-ngoc-tri.pages.dev/
echo - App Admin    : https://giat-ui-ngoc-tri.pages.dev/?mode=admin
echo (Tu ban nay tro di, ban co the nap file .ZIP truc tiep trong Admin ma khong can chay lai file .bat!)
pause
