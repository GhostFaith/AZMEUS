@echo off
setlocal
title AZMEUS Launcher (Tauri Desktop)
echo ===================================================
echo     Iniciando AZMEUS Desktop (Tauri)
echo ===================================================

:: Verificar se o servidor na porta 3000 ja esta respondendo
netstat -ano | findstr ":3000 " >nul
if %errorlevel% neq 0 (
    echo [AZMEUS] Iniciando servidor backend...
    start "AZMEUS Backend" /B node server.js
    ping 127.0.0.1 -n 3 >nul
) else (
    echo [AZMEUS] Servidor backend ja esta ativo na porta 3000.
)

:: Executar a aplicacao desktop nativa
if exist "%~dp0AZMEUS.exe" (
    echo [AZMEUS] Abrindo AZMEUS...
    start "" "%~dp0AZMEUS.exe"
) else if exist "%~dp0src-tauri\target\debug\AZMEUS.exe" (
    echo [AZMEUS] Abrindo janela nativa do AZMEUS...
    start "" "%~dp0src-tauri\target\debug\AZMEUS.exe"
) else if exist "%~dp0src-tauri\target\debug\GameLinker.exe" (
    echo [AZMEUS] Abrindo janela nativa...
    start "" "%~dp0src-tauri\target\debug\GameLinker.exe"
) else (
    echo [AZMEUS] Binario nativo nao encontrado. Abrindo no navegador...
    start http://localhost:3000
)

endlocal
