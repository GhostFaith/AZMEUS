@echo off
title AZMEUS - Build Tauri Desktop
echo ===================================================
echo     Building AZMEUS Desktop (Tauri)
echo ===================================================

:: Kill previous instance if running
taskkill /f /im AZMEUS.exe >nul 2>nul

:: Compile JS bundle and prepare isolated dist/ before Cargo build
pushd "%~dp0"
node scripts/build-js.js
popd
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build-js.js failed.
    if "%~1"=="" pause
    exit /b 1
)

:: Ensure MinGW and Cargo toolchain are on PATH
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin" (
    set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin;%PATH%"
)
if exist "%USERPROFILE%\.cargo\bin" (
    set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
)

:: Map temporary virtual drive X: to avoid windres path-space bug
subst X: /d >nul 2>nul
subst X: "%~dp0." >nul 2>nul

cd /d X:\src-tauri
cargo build --release --features tauri/custom-protocol

if %errorlevel% equ 0 (
    echo.
    echo [SUCCESS] AZMEUS.exe compiled successfully!
    echo Copying to project root: %~dp0AZMEUS.exe
    copy /y "X:\src-tauri\target\release\AZMEUS.exe" "X:\AZMEUS.exe" >nul
    if exist "X:\src-tauri\target\release\WebView2Loader.dll" (
        copy /y "X:\src-tauri\target\release\WebView2Loader.dll" "X:\WebView2Loader.dll" >nul
        if exist "%LOCALAPPDATA%\Microsoft\WindowsApps" (
            copy /y "X:\src-tauri\target\release\WebView2Loader.dll" "%LOCALAPPDATA%\Microsoft\WindowsApps\WebView2Loader.dll" >nul 2>nul
        )
        if exist "%USERPROFILE%\.cargo\bin" (
            copy /y "X:\src-tauri\target\release\WebView2Loader.dll" "%USERPROFILE%\.cargo\bin\WebView2Loader.dll" >nul 2>nul
        )
    )
    echo Location: AZMEUS.exe and WebView2Loader.dll

    :: Create or update Desktop shortcut
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), 'AZMEUS.lnk')); $sc.TargetPath = '%~dp0AZMEUS.exe'; $sc.WorkingDirectory = '%~dp0.'; $sc.IconLocation = '%~dp0src-tauri\icons\icon.ico'; $sc.Description = 'AZMEUS - Dark Gaming Vault'; $sc.Save()" >nul 2>nul
    echo Desktop shortcut: Updated successfully.
) else (
    echo.
    echo [ERROR] Build failed.
)

:: Unmap virtual drive
subst X: /d >nul 2>nul
if "%~1"=="" timeout /t 3
