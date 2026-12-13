@echo off
cd /d "%~dp0"
set "NAV_ADB=adb"
if exist "platform-tools\adb.exe" set "NAV_ADB=%~dp0platform-tools\adb.exe"
"%NAV_ADB%" version >nul 2>nul
if errorlevel 1 (
 echo Install official Android SDK Platform Tools, then put adb on PATH
 echo or extract platform-tools into this folder. Read docs\PHONE_SETUP.md.
 pause
 exit /b 1
)
"%NAV_ADB%" get-state
if errorlevel 1 (
 echo Connect and unlock your own Android phone, enable USB debugging,
 echo and authorize only your trusted laptop. Then run this file again.
 pause
 exit /b 1
)
"%NAV_ADB%" reverse tcp:8084 tcp:8084
if errorlevel 1 (
 pause
 exit /b 1
)
"%NAV_ADB%" shell am start -a android.intent.action.VIEW -d http://localhost:8084
echo On the phone, use standalone navigation or open the full pairing address from the laptop.
pause
