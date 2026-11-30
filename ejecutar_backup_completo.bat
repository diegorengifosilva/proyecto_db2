@echo off
chcp 65001 > nul
echo ===============================================================================
echo      QHATUPERÚ - PLAN DE RESPALDO Y RECUPERACIÓN ANTE DESASTRES (BD II)
echo ===============================================================================
echo Generando copias de seguridad lógicas de alta disponibilidad...
echo.

python -c "import sys; sys.path.append('backend'); from database.backup_service import ejecutar_backup; print('[MySQL]', ejecutar_backup('mysql')['mensaje']); print('[PostgreSQL]', ejecutar_backup('postgresql')['mensaje']);"

echo.
echo ===============================================================================
echo Copias generadas en la carpeta: backups\
echo ===============================================================================
pause
