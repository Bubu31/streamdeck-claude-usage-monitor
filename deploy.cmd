@echo off
echo === Deploying Claude Usage Monitor ===

REM Configuration
set PLUGIN_NAME=com.claude.usage-monitor.sdPlugin
set SOURCE_DIR=%~dp0%PLUGIN_NAME%
set DEST_DIR=%APPDATA%\Elgato\StreamDeck\Plugins\%PLUGIN_NAME%

echo.
echo [1/4] Closing Stream Deck...
taskkill /f /im "StreamDeck.exe" 2>nul
ping -n 3 127.0.0.1 >nul

echo [2/4] Removing old plugin...
if exist "%DEST_DIR%" (
    rmdir /s /q "%DEST_DIR%"
    echo      Old plugin removed.
) else (
    echo      No existing plugin found.
)

echo [3/4] Copying new plugin...
xcopy /e /i /y "%SOURCE_DIR%" "%DEST_DIR%" >nul
echo      Plugin copied.

echo [4/4] Starting Stream Deck...
start "" "C:\Program Files\Elgato\StreamDeck\StreamDeck.exe"

echo.
echo === Deployment complete! ===
