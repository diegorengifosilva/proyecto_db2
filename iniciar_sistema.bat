@echo off
title Sistema Completo - Marketplace Peruano BD II (UTP)
echo ============================================================
echo   LANZADOR DEL SISTEMA E-COMMERCE POLIGLOTA - BD II (UTP)
echo ============================================================
echo 1. Iniciando Servidor Backend API (FastAPI en puerto 8000)...
start "Backend API - Marketplace BD II" cmd /k "cd /d %~dp0backend && python -m uvicorn api:app --host 127.0.0.1 --port 8000 --reload"

rem Espera segura compatible con Windows
ping 127.0.0.1 -n 3 > nul

echo 2. Iniciando Servidor Frontend (Vite en puerto 5173)...
start "Frontend React - Marketplace BD II" cmd /k "cd /d %~dp0frontend && npm run dev"

echo ============================================================
echo   SISTEMA EJECUTANDOSE CON EXITO
echo ============================================================
echo Frontend Web: http://localhost:5173
echo Backend API Docs: http://127.0.0.1:8000/docs
echo ============================================================
pause
