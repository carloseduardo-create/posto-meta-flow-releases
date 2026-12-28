@echo off

setlocal EnableExtensions

cd /d "%~dp0"

title Gerar instalador - Posto Meta Flow

set "LOG=%~dp0GERACAO-INSTALADOR.log"

> "%LOG%" echo ==== GERACAO DO INSTALADOR POSTO META FLOW ====

>> "%LOG%" echo Data: %date% %time%

>> "%LOG%" echo Pasta: %CD%



rem Configuracao necessaria para o frontend Base44.

set "VITE_BASE44_APP_ID=6a22aa98f249ce09d655d5d5"

set "VITE_BASE44_APP_BASE_URL=https://antique-posto-meta-flow.base44.app"



rem Baixar Electron diretamente dos assets oficiais no GitHub, evitando o mirror que expirou.

set "ELECTRON_MIRROR=https://github.com/electron/electron/releases/download/"

set "npm_config_fetch_retries=5"

set "npm_config_fetch_timeout=300000"

set "npm_config_fetch_retry_mintimeout=20000"

set "npm_config_fetch_retry_maxtimeout=120000"



echo.

echo ================================================

echo   POSTO META FLOW - GERAR INSTALADOR WINDOWS

echo ================================================

echo.

where node >nul 2>nul

if errorlevel 1 (

 echo ERRO: Node.js nao encontrado.

 >> "%LOG%" echo ERRO: Node.js nao encontrado.

 goto :falha

)

where npm >nul 2>nul

if errorlevel 1 (

 echo ERRO: npm nao encontrado.

 >> "%LOG%" echo ERRO: npm nao encontrado.

 goto :falha

)

node --version >> "%LOG%" 2>&1

call npm --version >> "%LOG%" 2>&1

>> "%LOG%" echo VITE_BASE44_APP_ID configurado.

>> "%LOG%" echo ELECTRON_MIRROR=%ELECTRON_MIRROR%

>> "%LOG%" echo Windows executable signing/editing disabled to avoid winCodeSign symlink privilege requirement.



echo [1/3] Instalando dependencias...

call npm install --no-audit --no-fund >> "%LOG%" 2>&1

if errorlevel 1 (

 echo ERRO durante npm install. Consulte o log.

 goto :falha

)



echo.

echo [2/3] Gerando instalador Windows x64...

call npm run dist >> "%LOG%" 2>&1

if errorlevel 1 (

 echo ERRO durante a geracao do instalador. Consulte o log.

 goto :falha

)



echo.

echo [3/3] Verificando arquivo gerado...

if not exist "%~dp0release\Posto-Meta-Flow-Setup-1.6.0.exe" (

 echo AVISO: EXE esperado nao localizado.

 >> "%LOG%" echo AVISO: EXE esperado nao localizado.

 goto :falha

)

>> "%LOG%" echo SUCESSO: release\Posto-Meta-Flow-Setup-1.6.0.exe

echo.

echo INSTALADOR GERADO COM SUCESSO!

echo Arquivo: %~dp0release\Posto-Meta-Flow-Setup-1.6.0.exe

echo.

echo Mantenha a versao antiga instalada ate validar esta versao.

echo Seus dados locais devem ser preservados.

goto :fim



:falha

echo.

echo O processo nao foi concluido. O log foi salvo em:

echo %LOG%



:fim

echo.

pause

endlocal

