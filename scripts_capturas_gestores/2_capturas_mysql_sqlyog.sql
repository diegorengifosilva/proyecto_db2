-- =============================================================================
-- QHATUPERÚ - SCRIPT DE CAPTURAS PARA SQLYOG (MYSQL / MARIADB 12.0.2)
-- Base de Datos: marketplace_peru_db | Puerto: 3306 | Usuario: root
-- Instrucciones: Seleccione el bloque del capítulo deseado y presione F9.
-- =============================================================================

USE marketplace_peru_db;

-- =============================================================================
-- CAPÍTULO 2: ARQUITECTURA DE DATOS Y TABLAS RELACIONALES (INNODB)
-- =============================================================================
SHOW FULL TABLES;

SELECT 'cliente' AS tabla, COUNT(*) AS filas FROM cliente
UNION ALL SELECT 'vendedor', COUNT(*) FROM vendedor
UNION ALL SELECT 'usuarios', COUNT(*) FROM usuarios
UNION ALL SELECT 'pedido', COUNT(*) FROM pedido
UNION ALL SELECT 'detalle_pedido', COUNT(*) FROM detalle_pedido
UNION ALL SELECT 'pago', COUNT(*) FROM pago
UNION ALL SELECT 'auditoria_transacciones', COUNT(*) FROM auditoria_transacciones;

-- =============================================================================
-- CAPÍTULO 3: FRAGMENTACIÓN HORIZONTAL Y VERTICAL / HÍBRIDA
-- =============================================================================
-- 3.1 Fragmento Horizontal 1: Pedidos de Sede Central (LIMA)
SELECT * FROM v_fragmento_pedido_lima ORDER BY id DESC;

-- 3.2 Fragmento Horizontal 2: Pedidos de Sedes Descentralizadas (PROVINCIAS)
SELECT * FROM v_fragmento_pedido_provincias ORDER BY id DESC;

-- 3.3 Consolidado comparativo entre fragmentos horizontales
SELECT 'NODO_LIMA' AS fragmento, COUNT(*) AS total_pedidos, COALESCE(SUM(total), 0) AS total_soles
FROM v_fragmento_pedido_lima
UNION ALL
SELECT 'NODO_PROVINCIAS', COUNT(*), COALESCE(SUM(total), 0)
FROM v_fragmento_pedido_provincias;

-- 3.4 Fragmentación Vertical (separación operativa vs contacto de clientes)
SELECT * FROM v_cliente_vertical_operativo;
SELECT * FROM v_cliente_vertical_contacto;

-- =============================================================================
-- CAPÍTULO 4: REPLICACIÓN ASINCRÓNICA (BINARY LOG - BINLOG)
-- =============================================================================
-- 4.1 Variables de configuración para replicación Primary-Replica
SHOW VARIABLES LIKE 'server_id';
SHOW VARIABLES LIKE 'log_bin';
SHOW VARIABLES LIKE 'binlog_format';
SHOW VARIABLES LIKE 'sync_binlog';

-- =============================================================================
-- CAPÍTULO 6: PROCEDIMIENTOS ALMACENADOS, TRIGGERS Y VISTAS
-- =============================================================================
-- 6.1 Listar Procedimientos Almacenados y Triggers activos
SHOW PROCEDURE STATUS WHERE Db = 'marketplace_peru_db';
SHOW TRIGGERS FROM marketplace_peru_db;

-- 6.2 Ver código del procedimiento almacenado ACID
SHOW CREATE PROCEDURE sp_registrar_pedido_transaccional_mysql;

-- 6.3 Consultar la vista tributaria y la auditoría disparada por Triggers
SELECT * FROM v_kardex_pedidos ORDER BY pedido_id DESC LIMIT 10;
SELECT * FROM auditoria_transacciones ORDER BY id DESC LIMIT 10;

-- =============================================================================
-- CAPÍTULO 7: CREACIÓN Y ANÁLISIS DE ÍNDICES B-TREE (EXPLAIN)
-- =============================================================================
-- 7.1 Mostrar índices creados en las tablas principales
SHOW INDEX FROM pedido;
SHOW INDEX FROM auditoria_transacciones;
SHOW INDEX FROM usuarios;

-- 7.2 Verificar uso real del índice idx_pedido_region (type = ref, key = idx_pedido_region)
EXPLAIN SELECT * FROM pedido WHERE region = 'LIMA';

-- 7.3 Verificar uso del índice compuesto idx_auditoria_tabla_fecha
EXPLAIN SELECT * FROM auditoria_transacciones
WHERE tabla_afectada = 'pedido'
ORDER BY fecha_evento DESC;

-- =============================================================================
-- CAPÍTULO 8: ADMINISTRACIÓN DE USUARIOS Y PRIVILEGIOS (GRANT)
-- =============================================================================
-- 8.1 Listar los 4 usuarios nativos creados para QhatuPerú
SELECT User, Host, plugin
FROM mysql.user
WHERE User LIKE 'usr_%qhatu'
ORDER BY User;

-- 8.2 Inspeccionar permisos concedidos (Principio de Menor Privilegio)
SHOW GRANTS FOR 'usr_dba_qhatu'@'localhost';
SHOW GRANTS FOR 'usr_vendedor_qhatu'@'localhost';
SHOW GRANTS FOR 'usr_cliente_qhatu'@'localhost';
SHOW GRANTS FOR 'usr_auditor_qhatu'@'localhost';

-- =============================================================================
-- CAPÍTULO 9: COMANDOS DE BACKUP Y RESTAURACIÓN (EJECUTAR EN POWERSHELL/CMD)
-- =============================================================================
-- Backup lógico consistente (sin bloquear lecturas en InnoDB):
--   "C:\Program Files\MariaDB 12.0\bin\mysqldump.exe" -h 127.0.0.1 -P 3306 -u root -p270509 --single-transaction --routines --triggers marketplace_peru_db > backups\backup_mysql_manual.sql
--
-- Restauración desde respaldo:
--   "C:\Program Files\MariaDB 12.0\bin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p270509 marketplace_peru_db < backups\backup_mysql_manual.sql
