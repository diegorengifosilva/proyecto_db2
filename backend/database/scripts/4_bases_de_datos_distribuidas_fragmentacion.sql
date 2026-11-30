-- =============================================================================
-- UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II (100000SI46)
-- UNIDAD 2: BASES DE DATOS DISTRIBUIDAS
-- Tema: Fragmentación Horizontal y Vertical, Procesamiento de Consultas
-- Distribuidas y Protocolo Two-Phase Commit (2PC).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. FRAGMENTACIÓN HORIZONTAL (Por Localización Geográfica / Región)
-- Justificación: Distribuir la carga de pedidos entre sedes (Lima vs Provincias).
-- -----------------------------------------------------------------------------

-- Fragmento 1: Pedidos Sede Central (Lima Metropolitana y Callao)
CREATE TABLE IF NOT EXISTS fragmento_pedidos_lima (
    id INT,
    cliente_id INT NOT NULL,
    region VARCHAR(60) NOT NULL CHECK (region = 'LIMA'),
    fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    total NUMERIC(12, 2) NOT NULL,
    estado VARCHAR(40) NOT NULL,
    PRIMARY KEY (id, region)
);

-- Fragmento 2: Pedidos Sedes Descentralizadas (Arequipa, Trujillo, Cusco, Piura)
CREATE TABLE IF NOT EXISTS fragmento_pedidos_provincias (
    id INT,
    cliente_id INT NOT NULL,
    region VARCHAR(60) NOT NULL CHECK (region <> 'LIMA'),
    fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    total NUMERIC(12, 2) NOT NULL,
    estado VARCHAR(40) NOT NULL,
    PRIMARY KEY (id, region)
);

-- RECONSTRUCCIÓN DE LA RELACIÓN GLOBAL MEDIANTE VISTA DISTRIBUIDA (UNION ALL):
CREATE OR REPLACE VIEW v_pedidos_global_distribuido AS
SELECT * FROM fragmento_pedidos_lima
UNION ALL
SELECT * FROM fragmento_pedidos_provincias;

-- -----------------------------------------------------------------------------
-- 2. FRAGMENTACIÓN VERTICAL (Por Seguridad y Confidencialidad)
-- Justificación: Aislar datos operativos de datos sensibles de pagos.
-- -----------------------------------------------------------------------------

-- Fragmento Vertical A: Datos Operativos y Logísticos del Cliente
CREATE TABLE IF NOT EXISTS fragmento_cliente_operativo (
    id INT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    region VARCHAR(60) NOT NULL
);

-- Fragmento Vertical B: Datos Financieros y de Riesgo Crediticio del Cliente
CREATE TABLE IF NOT EXISTS fragmento_cliente_financiero (
    id INT PRIMARY KEY, -- Clave primaria requerida para el Join de reconstrucción
    telefono_contacto VARCHAR(25),
    score_crediticio INT DEFAULT 750,
    limite_credito_soles NUMERIC(12, 2) DEFAULT 5000.00,
    cuenta_bancaria_asociada VARCHAR(40)
);

-- RECONSTRUCCIÓN GLOBAL (NATURAL JOIN SOBRE CLAVE PRIMARIA):
CREATE OR REPLACE VIEW v_cliente_global_reconstruido AS
SELECT 
    o.id,
    o.nombre,
    o.email,
    o.region,
    f.telefono_contacto,
    f.score_crediticio,
    f.limite_credito_soles
FROM fragmento_cliente_operativo o
JOIN fragmento_cliente_financiero f ON o.id = f.id;

-- -----------------------------------------------------------------------------
-- 3. PROTOCOLO TWO-PHASE COMMIT (2PC) - TRANSACCIONES DISTRIBUIDAS
-- -----------------------------------------------------------------------------
-- FASE 1: PREPARE (Preparación)
--   Coordinador -> Nodo Relacional (Postgres/MySQL): "PREPARE TRANSACTION 'tx_distribuida_101';"
--   Coordinador -> Nodo NoSQL (MongoDB): "Votar reserva de stock atómico"
--   Ambos nodos responden: VOTE_COMMIT o VOTE_ABORT
--
-- FASE 2: COMMIT / ROLLBACK GLOBAL
--   Si ambos votaron Sí: "COMMIT PREPARED 'tx_distribuida_101';"
--   Si alguno votó No:   "ROLLBACK PREPARED 'tx_distribuida_101';"

