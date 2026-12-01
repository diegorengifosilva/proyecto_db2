-- =============================================================================
-- QHATUPERÚ - SCRIPT DE CAPTURAS PARA PGADMIN 4 (POSTGRESQL 18.4)
-- Base de Datos: marketplace_peru_db | Puerto: 5432 | Usuario: postgres
-- Instrucciones: Seleccione el bloque del capítulo deseado y presione F5.
-- =============================================================================

-- =============================================================================
-- CAPÍTULO 2: ARQUITECTURA DE DATOS Y VERIFICACIÓN DE TABLAS (3FN)
-- =============================================================================
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_type, table_name;

-- Conteo de registros por tabla operativa
SELECT 'cliente' AS tabla, COUNT(*) AS filas FROM cliente
UNION ALL SELECT 'vendedor', COUNT(*) FROM vendedor
UNION ALL SELECT 'usuarios', COUNT(*) FROM usuarios
UNION ALL SELECT 'pedido', COUNT(*) FROM pedido
UNION ALL SELECT 'detalle_pedido', COUNT(*) FROM detalle_pedido
UNION ALL SELECT 'pago', COUNT(*) FROM pago
UNION ALL SELECT 'auditoria_transacciones', COUNT(*) FROM auditoria_transacciones
UNION ALL SELECT 'pedido_fragmentado', COUNT(*) FROM pedido_fragmentado;

-- =============================================================================
-- CAPÍTULO 3: FRAGMENTACIÓN HORIZONTAL FÍSICA (PARTITION BY LIST)
-- =============================================================================
-- 3.1 Demostrar en qué partición física (tabla hija) vive cada pedido
SELECT
    tableoid::regclass AS particion_fisica,
    id AS pedido_id,
    cliente_id,
    region,
    total,
    estado
FROM pedido_fragmentado
ORDER BY particion_fisica, id;

-- 3.2 Resumen consolidado por partición física
SELECT
    tableoid::regclass AS particion_fisica,
    COUNT(*) AS total_pedidos,
    SUM(total) AS monto_total_soles
FROM pedido_fragmentado
GROUP BY tableoid::regclass
ORDER BY particion_fisica;

-- 3.3 Demostrar Partition Pruning (el optimizador solo lee pedido_frag_lima)
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM pedido_fragmentado WHERE region = 'LIMA';

-- =============================================================================
-- CAPÍTULO 4: REPLICACIÓN ASINCRÓNICA (WAL STREAMING REPLICATION)
-- =============================================================================
-- 4.1 Verificar parámetros activos de Write-Ahead Logging (WAL)
SHOW wal_level;
SHOW max_wal_senders;
SHOW synchronous_commit;

-- 4.2 Vista del sistema para monitorear réplicas conectadas y posición LSN actual
SELECT
    pg_current_wal_lsn() AS lsn_actual_primario,
    pg_is_in_recovery() AS es_replica;

SELECT * FROM pg_stat_replication;

-- =============================================================================
-- CAPÍTULO 6: PROCEDIMIENTOS ALMACENADOS, FUNCIONES (UDF) Y TRIGGERS
-- =============================================================================
-- 6.1 Probar Funciones Definidas por el Usuario (UDFs peruanas)
SELECT * FROM fn_calcular_igv_peruano(4899.00);
SELECT
    '20601234567' AS ruc_valido_empresa,
    fn_validar_ruc_peru('20601234567') AS resultado_valido,
    '99999' AS ruc_invalido,
    fn_validar_ruc_peru('99999') AS resultado_invalido;

-- 6.2 Listar Funciones, Procedimientos y Triggers instalados en la BD
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_type, routine_name;

SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- 6.3 Ver vista tributaria v_kardex_pedidos y bitácora generada por Triggers
SELECT * FROM v_kardex_pedidos ORDER BY pedido_id DESC LIMIT 10;
SELECT * FROM auditoria_transacciones ORDER BY id DESC LIMIT 10;

-- =============================================================================
-- CAPÍTULO 7: CREACIÓN Y VERIFICACIÓN DE ÍNDICES B-TREE (EXPLAIN ANALYZE)
-- =============================================================================
-- 7.1 Listar todos los índices B-Tree creados en el esquema public
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 7.2 Plan de ejecución natural (Cost-Based Optimizer)
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM pedido WHERE cliente_id = 1;

-- 7.3 Demostración explícita de Index Scan usando idx_pedido_cliente (para captura)
SET enable_seqscan = OFF;
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM pedido WHERE cliente_id = 1;
SET enable_seqscan = ON;

-- =============================================================================
-- CAPÍTULO 8: ADMINISTRACIÓN DE USUARIOS Y ROLES NATIVOS (DCL / RBAC)
-- =============================================================================
-- 8.1 Listar usuarios con LOGIN y sus roles asignados
SELECT
    r.rolname AS usuario_o_rol,
    r.rolcanlogin AS puede_iniciar_sesion,
    ARRAY_AGG(m.rolname) AS pertenece_al_rol
FROM pg_roles r
LEFT JOIN pg_auth_members am ON r.oid = am.member
LEFT JOIN pg_roles m ON am.roleid = m.oid
WHERE r.rolname LIKE 'usr_%qhatu' OR r.rolname LIKE 'rol_%'
GROUP BY r.rolname, r.rolcanlogin
ORDER BY r.rolcanlogin DESC, r.rolname;

-- 8.2 Matriz de privilegios GRANT sobre tablas y vistas
SELECT grantee, table_name, STRING_AGG(privilege_type, ', ' ORDER BY privilege_type) AS privilegios
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND (grantee LIKE 'rol_%' OR grantee LIKE 'usr_%')
GROUP BY grantee, table_name
ORDER BY grantee, table_name;

-- =============================================================================
-- CAPÍTULO 9: COMANDOS DE BACKUP Y RESTAURACIÓN (EJECUTAR EN POWERSHELL/CMD)
-- =============================================================================
-- Backup lógico completo (formato SQL plano UTF-8):
--   "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -h 127.0.0.1 -p 5432 -U postgres -d marketplace_peru_db -f backups\backup_pg_manual.sql
--
-- Restauración desde respaldo:
--   "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d marketplace_peru_db -f backups\backup_pg_manual.sql
