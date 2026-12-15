@echo off
chcp 65001 >nul
title Cai dat App Tiem Giat Ui Ngoc Tri tren Windows (Dual PWA)
echo ============================================================
echo   CAI DAT APP TIEM GIAT UI NGOC TRI TREN WINDOWS
echo   1. App Nhan vien (Giat Ui Ngoc Tri)
echo   2. App Quan tri rieng (Giat Ui Admin - ?mode=admin)
echo   3. Cai ca 2 bieu tuong ra Desktop (Khuyen dung cho Chu tiem)
echo ============================================================
echo.
set /p CHOICE="Chon 1, 2 hoac 3 (mac dinh 3): "
if "%CHOICE%"=="" set "CHOICE=3"

set "STAFF_URL=https://giat-ui-ngoc-tri.pages.dev/"
set "ADMIN_URL=https://giat-ui-ngoc-tri.pages.dev/?mode=admin"

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if "%BROWSER%"=="" if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if "%BROWSER%"=="" if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"

if "%BROWSER%"=="" (
  echo Khong tim thay Microsoft Edge hoac Google Chrome. Dang mo bang trinh duyet mac dinh...
  start "" "%STAFF_URL%"
  pause
  exit /b 0
)

set "ICON_PATH=%~dp0icons\favicon.ico"
set "WORK_DIR=%~dp0"
set "BROWSER_PATH=%BROWSER%"

if "%CHOICE%"=="1" goto :INSTALL_STAFF
if "%CHOICE%"=="2" goto :INSTALL_ADMIN

:INSTALL_BOTH
powershell -NoProfile -Command "$desktop=[Environment]::GetFolderPath('Desktop'); $ws=New-Object -ComObject WScript.Shell; foreach($item in @(@{n='Giat Ui Ngoc Tri.lnk';u=$env:STAFF_URL},@{n='Giat Ui Admin.lnk';u=$env:ADMIN_URL})) { $s=$ws.CreateShortcut((Join-Path $desktop $item.n)); $s.TargetPath=$env:BROWSER_PATH; $s.Arguments='--app=' + $item.u; $s.WorkingDirectory=$env:WORK_DIR; if (Test-Path $env:ICON_PATH) { $s.IconLocation=$env:ICON_PATH }; $s.Save(); Write-Host ('Da tao shortcut: ' + $item.n) }"
start "" "%BROWSER%" --app=%ADMIN_URL%
goto :DONE

:INSTALL_STAFF
powershell -NoProfile -Command "$desktop=[Environment]::GetFolderPath('Desktop'); $ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut((Join-Path $desktop 'Giat Ui Ngoc Tri.lnk')); $s.TargetPath=$env:BROWSER_PATH; $s.Arguments='--app=' + $env:STAFF_URL; $s.WorkingDirectory=$env:WORK_DIR; if (Test-Path $env:ICON_PATH) { $s.IconLocation=$env:ICON_PATH }; $s.Save(); Write-Host 'Da tao shortcut: Giat Ui Ngoc Tri.lnk'"
start "" "%BROWSER%" --app=%STAFF_URL%
goto :DONE

:INSTALL_ADMIN
powershell -NoProfile -Command "$desktop=[Environment]::GetFolderPath('Desktop'); $ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut((Join-Path $desktop 'Giat Ui Admin.lnk')); $s.TargetPath=$env:BROWSER_PATH; $s.Arguments='--app=' + $env:ADMIN_URL; $s.WorkingDirectory=$env:WORK_DIR; if (Test-Path $env:ICON_PATH) { $s.IconLocation=$env:ICON_PATH }; $s.Save(); Write-Host 'Da tao shortcut: Giat Ui Admin.lnk'"
start "" "%BROWSER%" --app=%ADMIN_URL%
goto :DONE

:DONE
echo.
echo [THANH CONG] Hoan tat cai dat App ngoai Desktop!
pause
