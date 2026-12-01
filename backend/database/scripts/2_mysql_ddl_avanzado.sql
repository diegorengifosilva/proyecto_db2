-- =============================================================================
-- UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II (100000SI46)
-- UNIDAD 1: BASES DE DATOS RELACIONALES (MYSQL 9.4 / INNODB)
-- Script DDL: Tablas, Triggers, Procedimientos Almacenados, Vistas y Seguridad.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `marketplace_peru_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `marketplace_peru_db`;

-- 1. TABLAS RELACIONALES
CREATE TABLE IF NOT EXISTS cliente (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    telefono VARCHAR(25),
    region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vendedor (
    id INT AUTO_INCREMENT PRIMARY KEY,
    razon_social VARCHAR(180) NOT NULL,
    ruc CHAR(11) UNIQUE NOT NULL,
    categoria VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario VARCHAR(60) UNIQUE NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    administrador TINYINT(1) NOT NULL DEFAULT 0, -- 1 = Administrador (DBA), 0 = Cliente
    activo TINYINT(1) NOT NULL DEFAULT 1,
    cliente_id INT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso DATETIME NULL,
    CONSTRAINT fk_usuario_cliente FOREIGN KEY (cliente_id) REFERENCES cliente(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NOT NULL,
    usuario_id INT NULL,
    region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(12, 2) NOT NULL,
    estado VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE',
    CONSTRAINT fk_pedido_cliente FOREIGN KEY (cliente_id) REFERENCES cliente(id) ON DELETE RESTRICT,
    CONSTRAINT fk_pedido_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS detalle_pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id_str VARCHAR(64) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id) REFERENCES pedido(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pago (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    metodo VARCHAR(50) NOT NULL,
    monto DECIMAL(12, 2) NOT NULL,
    fecha_pago DATETIME DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(40) NOT NULL,
    CONSTRAINT fk_pago_pedido FOREIGN KEY (pedido_id) REFERENCES pedido(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- TABLA DE AUDITORÍA
CREATE TABLE IF NOT EXISTS auditoria_transacciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tabla_afectada VARCHAR(50) NOT NULL,
    accion VARCHAR(20) NOT NULL,
    registro_id INT NOT NULL,
    fecha_evento DATETIME DEFAULT CURRENT_TIMESTAMP,
    usuario_db VARCHAR(60) NOT NULL,
    detalle TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. DISPARADORES / TRIGGERS DE AUDITORÍA (MySQL)

DELIMITER $$

DROP TRIGGER IF EXISTS trg_auditar_nuevo_pedido_mysql$$
CREATE TRIGGER trg_auditar_nuevo_pedido_mysql
AFTER INSERT ON pedido
FOR EACH ROW
BEGIN
    INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, usuario_db, detalle)
    VALUES (
        'pedido',
        'INSERT',
        NEW.id,
        USER(),
        CONCAT('Nuevo pedido registrado por valor de S/ ', NEW.total, ' para cliente ID ', NEW.cliente_id, ' [Región: ', NEW.region, ']')
    );
END$$

DROP TRIGGER IF EXISTS trg_auditar_nuevo_pago_mysql$$
CREATE TRIGGER trg_auditar_nuevo_pago_mysql
AFTER INSERT ON pago
FOR EACH ROW
BEGIN
    INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, usuario_db, detalle)
    VALUES (
        'pago',
        'INSERT',
        NEW.id,
        USER(),
        CONCAT('Pago registrado vía ', NEW.metodo, ' por monto de S/ ', NEW.monto, ' para Pedido ID ', NEW.pedido_id)
    );
END$$

DROP TRIGGER IF EXISTS trg_auditar_cambio_usuario_mysql$$
CREATE TRIGGER trg_auditar_cambio_usuario_mysql
AFTER UPDATE ON usuarios
FOR EACH ROW
BEGIN
    IF OLD.administrador <> NEW.administrador OR OLD.activo <> NEW.activo THEN
        INSERT INTO auditoria_transacciones (tabla_afectada, accion, registro_id, usuario_db, detalle)
        VALUES (
            'usuarios',
            'UPDATE',
            NEW.id,
            USER(),
            CONCAT('Cambio RBAC en @', NEW.usuario, ': administrador=', OLD.administrador, '->', NEW.administrador, ' | activo=', OLD.activo, '->', NEW.activo)
        );
    END IF;
END$$

-- 3. PROCEDIMIENTO ALMACENADO CON CONTROL TRANSACCIONAL (MySQL)

DROP PROCEDURE IF EXISTS sp_registrar_pedido_transaccional_mysql$$
CREATE PROCEDURE sp_registrar_pedido_transaccional_mysql(
    IN p_cliente_id INT,
    IN p_region VARCHAR(60),
    IN p_total DECIMAL(12, 2),
    IN p_metodo_pago VARCHAR(50),
    OUT p_pedido_id INT,
    OUT p_pago_id INT,
    OUT p_codigo_estado INT,
    OUT p_mensaje VARCHAR(255)
)
BEGIN
    -- Manejo de Excepciones: Rollback automático si ocurre error SQL
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_codigo_estado = -1;
        SET p_mensaje = 'Error en la transacción SQL. Se aplicó ROLLBACK estricto.';
    END;

    START TRANSACTION;

    -- Validar que el cliente exista
    IF NOT EXISTS (SELECT 1 FROM cliente WHERE id = p_cliente_id) THEN
        ROLLBACK;
        SET p_codigo_estado = -2;
        SET p_mensaje = 'El cliente especificado no existe.';
    ELSE
        -- 1. Insertar Pedido
        INSERT INTO pedido (cliente_id, region, total, estado)
        VALUES (p_cliente_id, p_region, p_total, 'PAGADO');
        SET p_pedido_id = LAST_INSERT_ID();

        -- 2. Insertar Pago
        INSERT INTO pago (pedido_id, metodo, monto, estado)
        VALUES (p_pedido_id, p_metodo_pago, p_total, 'COMPLETADO');
        SET p_pago_id = LAST_INSERT_ID();

        COMMIT;
        SET p_codigo_estado = 0;
        SET p_mensaje = CONCAT('Transacción completada exitosamente. Pedido #', p_pedido_id);
    END IF;
END$$

DELIMITER ;

-- 4. VISTA DE CONSULTA Y GOBERNANZA
CREATE OR REPLACE VIEW v_kardex_pedidos AS
SELECT 
    p.id AS pedido_id,
    p.fecha AS fecha_pedido,
    p.region,
    c.nombre AS cliente_nombre,
    c.email AS cliente_email,
    p.total AS total_soles,
    ROUND(p.total / 1.18, 2) AS subtotal_sin_igv,
    ROUND(p.total - (p.total / 1.18), 2) AS igv_18_porciento,
    pg.metodo AS metodo_pago,
    pg.estado AS estado_pago,
    COUNT(dp.id) AS total_items_comprados
FROM pedido p
JOIN cliente c ON p.cliente_id = c.id
LEFT JOIN pago pg ON pg.pedido_id = p.id
LEFT JOIN detalle_pedido dp ON dp.pedido_id = p.id
GROUP BY p.id, p.fecha, p.region, c.nombre, c.email, p.total, pg.metodo, pg.estado;

