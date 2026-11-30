@echo off
title Backend API - Marketplace Peruano BD II
echo ============================================================
echo   INICIANDO BACKEND API (FASTAPI) - BASE DE DATOS II
echo ============================================================
echo Puerto: 8000
echo Swagger UI: http://127.0.0.1:8000/docs
echo ============================================================
cd /d "%~dp0"
python -m uvicorn api:app --host 127.0.0.1 --port 8000 --reload
pause

