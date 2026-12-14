@echo off
chcp 65001 >nul
title Cai dat App Tiem Giat Ui Ngoc Tri tren Windows
echo ============================================================
echo   CAI DAT APP TIEM GIAT UI NGOC TRI TREN WINDOWS
echo   (Mo cua so App doc lap, dong bo iPhone / iPad / Web)
echo ============================================================
echo.
set "APP_URL=https://giat-ui-ngoc-tri.pages.dev/"
echo Dang cai dat App ket noi toi: %APP_URL%

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if "%BROWSER%"=="" if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if "%BROWSER%"=="" if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"

if "%BROWSER%"=="" (
  echo Khong tim thay Microsoft Edge hoac Google Chrome. Dang mo bang trinh duyet mac dinh...
  start "" "%APP_URL%"
  pause
  exit /b 0
)

set "ICON_PATH=%~dp0icons\favicon.ico"
set "WORK_DIR=%~dp0"
set "BROWSER_PATH=%BROWSER%"

REM Su dung Environment::GetFolderPath('Desktop') de ho tro ca Windows bat OneDrive Desktop Backup & ten user co dau nhay
powershell -NoProfile -Command "$desktop=[Environment]::GetFolderPath('Desktop'); $shortcut=Join-Path $desktop 'Giat Ui Ngoc Tri.lnk'; $ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut($shortcut); $s.TargetPath=$env:BROWSER_PATH; $s.Arguments='--app=' + $env:APP_URL; $s.WorkingDirectory=$env:WORK_DIR; if (Test-Path $env:ICON_PATH) { $s.IconLocation=$env:ICON_PATH }; $s.Save(); Write-Host ('Da tao shortcut tai: ' + $shortcut)"

echo.
echo [THANH CONG] Da tao bieu tuong "Giat Ui Ngoc Tri" ngoai Desktop!
echo Dang mo ung dung...
start "" "%BROWSER%" --app=%APP_URL%
pause
