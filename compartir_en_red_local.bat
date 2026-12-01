@echo off
chcp 65001 > nul
title QhatuPeru - Modo Red Local (Acceso para el Equipo)
echo ============================================================================
echo   QHATUPERU - MODO COMPARTIDO EN RED LOCAL (BD CENTRALIZADA EN ESTA LAPTOP)
echo ============================================================================
echo.
echo Tu base de datos (PostgreSQL, MySQL y MongoDB) sigue guardandose AQUI.
echo Tus companeros podran entrar desde el navegador usando tu IP local o Tailscale:
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    echo   -^> http://%%a:5173
)
echo.
echo NOTA: Si Windows Firewall pregunta, haz clic en "Permitir acceso" (Redes privadas).
echo ============================================================================
echo.
echo 1. Iniciando Backend FastAPI accesible en red (0.0.0.0:8000)...
start "Backend API (Red Local) - QhatuPeru" cmd /k "cd /d %~dp0backend && python -m uvicorn api:app --host 0.0.0.0 --port 8000 --reload"

ping 127.0.0.1 -n 3 > nul

echo 2. Iniciando Frontend React Vite accesible en red (0.0.0.0:5173)...
start "Frontend React (Red Local) - QhatuPeru" cmd /k "cd /d %~dp0frontend && npm run dev -- --host 0.0.0.0 --port 5173"

echo.
echo Listo! Comparte la URL http://TU_IP:5173 con tus companeros.
pause
