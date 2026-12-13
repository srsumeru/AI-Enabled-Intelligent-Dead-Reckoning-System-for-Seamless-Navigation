@echo off
cd /d "%~dp0"
where javac >nul 2>nul
if errorlevel 1 (
 echo Install a full JDK 17+ to rebuild. The included JAR runs without compiling.
 pause
 exit /b 1
)
if not exist build mkdir build
javac -encoding UTF-8 --release 17 -d build src\main\java\Nav3Server.java
if errorlevel 1 exit /b 1
jar --create --file IntelliNav_V3.jar --main-class Nav3Server -C build .
pause
