@echo off
title Pruebas Academicas CLI - Base de Datos II
echo ============================================================
echo   DEMOSTRACION ACADEMICA AUTOMATIZADA - BASE DE DATOS II
echo ============================================================
cd /d "%~dp0backend"
python main.py --auto
echo.
echo Presione una tecla para abrir el menu interactivo...
pause > nul
python main.py --menu
pause

