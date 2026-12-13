@echo off
cd /d "%~dp0"
where java >nul 2>nul
if errorlevel 1 (
 echo Install Java 17 or newer first. Java 21 is recommended.
 pause
 exit /b 1
)
echo Open http://localhost:8084 in your browser. Keep this window open.
if exist IntelliNav_V3.jar (
 java --add-modules jdk.httpserver -jar IntelliNav_V3.jar %*
) else (
 java --add-modules jdk.httpserver src\main\java\Nav3Server.java %*
)
if errorlevel 1 pause
