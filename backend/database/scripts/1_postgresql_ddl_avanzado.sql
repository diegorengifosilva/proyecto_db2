-- =============================================================================
-- UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II (100000SI46)
-- UNIDAD 1: BASES DE DATOS RELACIONALES AVANZADAS (POSTGRESQL 18)
-- Script DDL: Tablas, Funciones (UDF), Triggers, Procedimientos Almacenados,
-- Vistas de Negocio y Administración de Seguridad/Roles.
-- =============================================================================

-- 1. CREACIÓN DE BASE DE DATOS
-- CREATE DATABASE marketplace_peru_db ENCODING 'UTF8';
-- \c marketplace_peru_db;

-- 2. TABLAS RELACIONALES BASE
CREATE TABLE IF NOT EXISTS cliente (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    telefono VARCHAR(25),
    region VARCHAR(60) NOT NULL DEFAULT 'LIMA', -- Para soporte de Fragmentación Horizontal (Unidad 2)
    fecha_registro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendedor (
    id SERIAL PRIMARY KEY,
    razon_social VARCHAR(180) NOT NULL,
    ruc CHAR(11) UNIQUE NOT NULL,
    categoria VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    usuario VARCHAR(60) UNIQUE NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    administrador BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE (1) = DBA/Admin, FALSE (0) = Cliente
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    cliente_id INT NULL REFERENCES cliente(id) ON DELETE SET NULL,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMP WITH TIME ZONE NULL
);

CREATE TABLE IF NOT EXISTS pedido (
    id SERIAL PRIMARY KEY,
    cliente_id INT NOT NULL REFERENCES cliente(id) ON DELETE RESTRICT,
    usuario_id INT NULL REFERENCES usuarios(id) ON DELETE SET NULL, -- Trazabilidad de quien registró el pedido
    region VARCHAR(60) NOT NULL DEFAULT 'LIMA', -- Fragmentación Horizontal
    fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    estado VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE'
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
    id SERIAL PRIMARY KEY,
    pedido_id INT NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
    producto_id_str VARCHAR(64) NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(12, 2) NOT NULL CHECK (precio_unitario >= 0)
);

CREATE TABLE IF NOT EXISTS pago (
    id SERIAL PRIMARY KEY,
    pedido_id INT NOT NULL REFERENCES pedido(id) ON DELETE RESTRICT,
    metodo VARCHAR(50) NOT NULL,
    monto NUMERIC(12, 2) NOT NULL CHECK (monto >= 0),
    fecha_pago TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(40) NOT NULL
);

-- TABLA DE AUDITORÍA (Gobernanza y Disparadores / Triggers)
CREATE TABLE IF NOT EXISTS auditoria_transacciones (
    id SERIAL PRIMARY KEY,
    tabla_afectada VARCHAR(50) NOT NULL,
    accion VARCHAR(20) NOT NULL,
    registro_id INT NOT NULL,
    fecha_evento TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    usuario_db VARCHAR(60) NOT NULL DEFAULT CURRENT_USER,
    detalle TEXT NOT NULL
);

-- 3. FUNCIONES DEFINIDAS POR EL USUARIO (UDF en PL/pgSQL)

-- UDF 1: Cálculo Tributario Peruano (IGV 18%)
CREATE OR REPLACE FUNCTION fn_calcular_igv_peruano(p_total NUMERIC)
RETURNS TABLE (base_imponible NUMERIC, igv_18 NUMERIC) AS $$
BEGIN
    base_imponible := ROUND(p_total / 1.18, 2);
    igv_18 := ROUND(p_total - (p_total / 1.18), 2);
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- UDF 2: Validación Algorítmica de RUC Peruano (11 dígitos, empieza en 10, 15, 17 o 20)
CREATE OR REPLACE FUNCTION fn_validar_ruc_peru(p_ruc VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
    IF LENGTH(p_ruc) <> 11 THEN
        RETURN FALSE;
    END IF;
    IF p_ruc !~ '^[0-9]+$' THEN
        RETURN FALSE;
    END IF;
    IF SUBSTRING(p_ruc FROM 1 FOR 2) NOT IN ('10', '15', '17', '20') THEN
        RETURN FALSE;
    END IF;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 4. DISPARADORES / TRIGGERS DE AUDITORÍA AUTOMÁTICA

-- Función disparadora para auditoría de nuevos pedidos
CREATE OR REPLACE FUNCTION fn_trg_auditoria_pedidos()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, detalle)
    VALUES (
        'pedido',
        TG_OP,
        NEW.id,
        FORMAT('Nuevo pedido registrado por valor de S/ %s para el cliente ID %s [Región: %s]', NEW.total, NEW.cliente_id, NEW.region)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auditar_nuevo_pedido ON pedido;
CREATE TRIGGER trg_auditar_nuevo_pedido
AFTER INSERT ON pedido
FOR EACH ROW
EXECUTE FUNCTION fn_trg_auditoria_pedidos();

-- Función disparadora para auditoría de pagos procesados
CREATE OR REPLACE FUNCTION fn_trg_auditoria_pagos()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, detalle)
    VALUES (
        'pago',
        TG_OP,
        NEW.id,
        FORMAT('Pago registrado vía %s por monto de S/ %s para Pedido ID %s [Estado: %s]', NEW.metodo, NEW.monto, NEW.pedido_id, NEW.estado)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auditar_nuevo_pago ON pago;
CREATE TRIGGER trg_auditar_nuevo_pago
AFTER INSERT ON pago
FOR EACH ROW
EXECUTE FUNCTION fn_trg_auditoria_pagos();

-- Función disparadora para auditoría de cambios de permisos RBAC en usuarios
CREATE OR REPLACE FUNCTION fn_trg_auditoria_usuarios()
RETURNS TRIGGER AS $$
BEGIN
    IF (OLD.administrador IS DISTINCT FROM NEW.administrador) OR (OLD.activo IS DISTINCT FROM NEW.activo) THEN
        INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, detalle)
        VALUES (
            'usuarios',
            TG_OP,
            NEW.id,
            FORMAT('Cambio RBAC en @%s: administrador=%s->%s | activo=%s->%s',
                   NEW.usuario, OLD.administrador, NEW.administrador, OLD.activo, NEW.activo)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auditar_cambio_usuario ON usuarios;
CREATE TRIGGER trg_auditar_cambio_usuario
AFTER UPDATE ON usuarios
FOR EACH ROW
EXECUTE FUNCTION fn_trg_auditoria_usuarios();

-- 5. PROCEDIMIENTOS ALMACENADOS (Stored Procedures en PL/pgSQL)

-- Procedimiento con manejo de excepciones y control transaccional
CREATE OR REPLACE PROCEDURE sp_registrar_pedido_transaccional(
    IN p_cliente_id INT,
    IN p_region VARCHAR(60),
    IN p_total NUMERIC,
    IN p_metodo_pago VARCHAR(50),
    OUT p_pedido_id INT,
    OUT p_pago_id INT,
    OUT p_mensaje VARCHAR
) AS $$
BEGIN
    -- Validar existencia de cliente
    IF NOT EXISTS (SELECT 1 FROM cliente WHERE id = p_cliente_id) THEN
        RAISE EXCEPTION 'Cliente con ID % no encontrado.', p_cliente_id;
    END IF;

    -- Validar monto
    IF p_total <= 0 THEN
        RAISE EXCEPTION 'El total del pedido debe ser mayor a cero.';
    END IF;

    -- 1. Inserción de Cabecera
    INSERT INTO pedido (cliente_id, region, total, estado)
    VALUES (p_cliente_id, p_region, p_total, 'PAGADO')
    RETURNING id INTO p_pedido_id;

    -- 2. Inserción de Pago
    INSERT INTO pago (pedido_id, metodo, monto, estado)
    VALUES (p_pedido_id, p_metodo_pago, p_total, 'COMPLETADO')
    RETURNING id INTO p_pago_id;

    p_mensaje := FORMAT('Transacción exitosa. Pedido #%s y Pago #%s procesados.', p_pedido_id, p_pago_id);
EXCEPTION
    WHEN OTHERS THEN
        p_mensaje := FORMAT('Error en transacción: %s', SQLERRM);
        RAISE;
END;
$$ LANGUAGE plpgsql;

-- 6. VISTAS RELACIONALES (Reportabilidad y Análisis)

CREATE OR REPLACE VIEW v_kardex_pedidos AS
SELECT 
    p.id AS pedido_id,
    p.fecha AS fecha_pedido,
    p.region,
    c.nombre AS cliente_nombre,
    c.email AS cliente_email,
    p.total AS total_soles,
    (SELECT base_imponible FROM fn_calcular_igv_peruano(p.total)) AS subtotal_sin_igv,
    (SELECT igv_18 FROM fn_calcular_igv_peruano(p.total)) AS igv_18_porciento,
    pg.metodo AS metodo_pago,
    pg.estado AS estado_pago,
    COUNT(dp.id) AS total_items_comprados
FROM pedido p
JOIN cliente c ON p.cliente_id = c.id
LEFT JOIN pago pg ON pg.pedido_id = p.id
LEFT JOIN detalle_pedido dp ON dp.pedido_id = p.id
GROUP BY p.id, p.fecha, p.region, c.nombre, c.email, p.total, pg.metodo, pg.estado;

-- 7. ADMINISTRACIÓN DE SEGURIDAD Y 3 ROLES NATIVOS RBAC (Semana 3 y 6 del Sílabo)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_dba_admin') THEN
        CREATE ROLE rol_dba_admin;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_vendedor_catalogo') THEN
        CREATE ROLE rol_vendedor_catalogo;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_cliente_compras') THEN
        CREATE ROLE rol_cliente_compras;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_auditor_seguridad') THEN
        CREATE ROLE rol_auditor_seguridad;
    END IF;
END $$;

-- Concesión de privilegios según Principio de Menor Privilegio (Least Privilege)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO rol_dba_admin;
GRANT SELECT ON vendedor, v_kardex_pedidos TO rol_vendedor_catalogo;
GRANT SELECT, INSERT ON pedido, detalle_pedido, pago TO rol_cliente_compras;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO rol_cliente_compras;
GRANT SELECT ON auditoria_transacciones, v_kardex_pedidos TO rol_auditor_seguridad;

