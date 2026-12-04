@echo off
chcp 65001 > nul
set "DEST=%~dp0dist_site"

if exist "%DEST%" rmdir /s /q "%DEST%"
mkdir "%DEST%"

copy /y "%~dp0index.html" "%DEST%\" > nul
copy /y "%~dp0goleiro_paredao.html" "%DEST%\" > nul
copy /y "%~dp0goleiro_movimentacao.html" "%DEST%\" > nul
copy /y "%~dp0goleiro_posicao_defesa.html" "%DEST%\" > nul
copy /y "%~dp0defesa_sete_metros.html" "%DEST%\" > nul
copy /y "%~dp0pose_tracker.js" "%DEST%\" > nul
copy /y "%~dp0ranking_system.js" "%DEST%\" > nul
copy /y "%~dp0sound_system.js" "%DEST%\" > nul

echo.
echo ========================================================
echo  Pasta "dist_site" gerada com sucesso!
echo  Contem APENAS os 8 arquivos para subir no seu site.
echo ========================================================
dir /b "%DEST%"
echo.
pause
