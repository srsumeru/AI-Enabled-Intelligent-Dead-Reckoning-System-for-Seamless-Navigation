@echo off
cd /d "%~dp0"
node tests\core.test.cjs
if errorlevel 1 exit /b 1
node tests\campus.test.cjs
if errorlevel 1 exit /b 1
node tests\worker.test.cjs
if errorlevel 1 exit /b 1
node tests\ui-state.test.cjs
if errorlevel 1 exit /b 1
set INTELLINAV_TEST_CAMPUS=1
node tests\ui-state.test.cjs
set INTELLINAV_TEST_CAMPUS=
if errorlevel 1 exit /b 1
python tests\server_test.py
pause
