@echo off
title AZMEUS - Compilar Desktop Tauri
echo ===================================================
echo     Compilando AZMEUS Desktop (Tauri)
echo ===================================================

:: Encerrar instancia anterior se estiver aberta
taskkill /f /im AZMEUS.exe >nul 2>nul

:: Garantir toolchain MinGW e Cargo no PATH
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin" (
    set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin;%PATH%"
) else if exist "C:\Users\Faith\AppData\Local\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin" (
    set "PATH=C:\Users\Faith\AppData\Local\Microsoft\WinGet\Packages\BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe\mingw64\bin;%PATH%"
)
if exist "%USERPROFILE%\.cargo\bin" (
    set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
)

:: Mapear drive virtual X: temporario para evitar bug de espacos de caminho no windres
subst X: /d >nul 2>nul
subst X: "%~dp0." >nul 2>nul

cd /d X:\src-tauri
cargo build --release

if %errorlevel% equ 0 (
    echo.
    echo [SUCESSO] AZMEUS.exe compilado com sucesso!
    echo Copiando para raiz do projeto: %~dp0AZMEUS.exe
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
    echo Localizacao: AZMEUS.exe e WebView2Loader.dll

    :: Criar ou atualizar atalho no Desktop
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), 'AZMEUS.lnk')); $sc.TargetPath = '%~dp0AZMEUS.exe'; $sc.WorkingDirectory = '%~dp0.'; $sc.IconLocation = '%~dp0src-tauri\icons\icon.ico'; $sc.Description = 'AZMEUS - Dark Gaming Vault'; $sc.Save()" >nul 2>nul
    echo Atalho na Area de Trabalho: Atualizado com sucesso.
) else (
    echo.
    echo [ERRO] Falha na compilacao.
)

:: Desmapear drive virtual
subst X: /d >nul 2>nul
if "%~1"=="" timeout /t 3
