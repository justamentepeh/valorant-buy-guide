@echo off
chcp 65001 >nul
echo Baixando e otimizando as artes oficiais que faltam (VALORANT-API)...
echo Para baixar tudo de novo: BAIXAR_IMAGENS.bat -Force
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\baixar-imagens.ps1" %*
pause
