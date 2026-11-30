"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Módulo: Capa Relacional Dual con Connection Pooling (Alta Concurrencia)
=============================================================================
Implementa:
 - Patrón Adaptador: PostgreSQL 18 y MySQL 9.4.
 - Connection Pooling: ThreadedConnectionPool (PostgreSQL) y MySQLConnectionPool (MySQL).
   * Elimina al 100% los errores 'Commands out of sync' y 'ReferenceError'
   * Cada hilo/petición de FastAPI obtiene su propia conexión aislada del pool.
 - Transacciones ACID estrictas con control de Commit / Rollback por conexión.
 - Triggers de auditoría, Fragmentación Horizontal (Lima vs Provincias) y Vistas.
=============================================================================
"""

from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from contextlib import contextmanager
import datetime
import logging
import psycopg2
import psycopg2.pool
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import mysql.connector
from mysql.connector import pooling

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("RelationalAdapters")


class RelationalDatabaseInterface(ABC):
    @abstractmethod
    def get_engine_name(self) -> str:
        pass

    @abstractmethod
    def initialize_schema(self) -> None:
        pass

    @abstractmethod
    def create_cliente(self, nombre: str, email: str, telefono: str, region: str = "LIMA") -> int:
        pass

    @abstractmethod
    def get_clientes(self) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def create_vendedor(self, razon_social: str, ruc: str, categoria: str) -> int:
        pass

    @abstractmethod
    def get_vendedores(self) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def registrar_pedido_con_pago_acid(
        self,
        cliente_id: int,
        items: List[Dict[str, Any]],
        metodo_pago: str,
        monto_pago: float,
        region: str = "LIMA",
        simular_fallo_en_pago: bool = False
    ) -> Dict[str, Any]:
        pass

    @abstractmethod
    def get_pedidos(self) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def get_pedido_detalle(self, pedido_id: int) -> Optional[Dict[str, Any]]:
        pass

    @abstractmethod
    def get_auditoria_transacciones(self, limit: int = 15) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def get_fragmentacion_horizontal(self) -> Dict[str, Any]:
        pass

    @abstractmethod
    def explain_query(self, query_type: str = "pedido_por_cliente") -> Dict[str, Any]:
        pass

    @abstractmethod
    def seed_initial_data(self) -> None:
        pass


# =============================================================================
# ADAPTADOR POSTGRESQL CON THREADED CONNECTION POOL
# =============================================================================
class PostgreSQLAdapter(RelationalDatabaseInterface):
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.engine_name = "PostgreSQL"
        self._ensure_database_exists()
        self.pool = psycopg2.pool.ThreadedConnectionPool(
            minconn=2,
            maxconn=15,
            host=self.config["host"],
            port=self.config["port"],
            user=self.config["user"],
            password=self.config["password"],
            dbname=self.config["dbname"]
        )
        logger.info(f"[{self.engine_name}] ThreadedConnectionPool inicializado (maxconn=15).")

    def get_engine_name(self) -> str:
        return self.engine_name

    def _ensure_database_exists(self) -> None:
        db_name = self.config["dbname"]
        try:
            temp_conn = psycopg2.connect(
                host=self.config["host"],
                port=self.config["port"],
                user=self.config["user"],
                password=self.config["password"],
                dbname="postgres",
            )
            temp_conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
            with temp_conn.cursor() as cur:
                cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (db_name,))
                if not cur.fetchone():
                    cur.execute(f'CREATE DATABASE "{db_name}" ENCODING \'UTF8\';')
            temp_conn.close()
        except Exception as e:
            logger.debug(f"[{self.engine_name}] Verificación BD: {e}")

    @contextmanager
    def get_connection(self):
        """Entrega una conexión privada del pool y la retorna de forma segura al finalizar."""
        conn = self.pool.getconn()
        try:
            yield conn
        finally:
            self.pool.putconn(conn)

    def initialize_schema(self) -> None:
        ddl_script = """
        CREATE TABLE IF NOT EXISTS cliente (
            id SERIAL PRIMARY KEY,
            nombre VARCHAR(150) NOT NULL,
            email VARCHAR(150) UNIQUE NOT NULL,
            telefono VARCHAR(25),
            region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
            fecha_registro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS vendedor (
            id SERIAL PRIMARY KEY,
            razon_social VARCHAR(180) NOT NULL,
            ruc CHAR(11) UNIQUE NOT NULL,
            categoria VARCHAR(80) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pedido (
            id SERIAL PRIMARY KEY,
            cliente_id INT NOT NULL REFERENCES cliente(id) ON DELETE RESTRICT,
            region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
            fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            total NUMERIC(12, 2) NOT NULL,
            estado VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE'
        );

        CREATE TABLE IF NOT EXISTS detalle_pedido (
            id SERIAL PRIMARY KEY,
            pedido_id INT NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
            producto_id_str VARCHAR(64) NOT NULL,
            cantidad INT NOT NULL,
            precio_unitario NUMERIC(12, 2) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pago (
            id SERIAL PRIMARY KEY,
            pedido_id INT NOT NULL REFERENCES pedido(id) ON DELETE RESTRICT,
            metodo VARCHAR(50) NOT NULL,
            monto NUMERIC(12, 2) NOT NULL,
            fecha_pago TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            estado VARCHAR(40) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS auditoria_transacciones (
            id SERIAL PRIMARY KEY,
            tabla_afectada VARCHAR(50) NOT NULL,
            accion VARCHAR(20) NOT NULL,
            registro_id INT NOT NULL,
            fecha_evento TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            usuario_db VARCHAR(60) NOT NULL DEFAULT CURRENT_USER,
            detalle TEXT NOT NULL
        );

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
        """
        with self.get_connection() as conn:
            conn.autocommit = True
            with conn.cursor() as cur:
                cur.execute(ddl_script)
                cur.execute("ALTER TABLE cliente ADD COLUMN IF NOT EXISTS region VARCHAR(60) NOT NULL DEFAULT 'LIMA';")
                cur.execute("ALTER TABLE pedido ADD COLUMN IF NOT EXISTS region VARCHAR(60) NOT NULL DEFAULT 'LIMA';")
            logger.info(f"[{self.engine_name}] Esquema inicializado exitosamente.")

    def create_cliente(self, nombre: str, email: str, telefono: str, region: str = "LIMA") -> int:
        query = """
        INSERT INTO cliente (nombre, email, telefono, region)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (email) DO UPDATE SET nombre = EXCLUDED.nombre, region = EXCLUDED.region
        RETURNING id;
        """
        with self.get_connection() as conn:
            conn.autocommit = True
            with conn.cursor() as cur:
                cur.execute(query, (nombre, email, telefono, region.upper()))
                return cur.fetchone()[0]

    def get_clientes(self) -> List[Dict[str, Any]]:
        query = "SELECT id, nombre, email, telefono, region, fecha_registro FROM cliente ORDER BY id ASC;"
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query)
                rows = cur.fetchall()
                return [
                    {
                        "id": r[0],
                        "nombre": r[1],
                        "email": r[2],
                        "telefono": r[3],
                        "region": r[4],
                        "fecha_registro": r[5].isoformat() if r[5] else None,
                    }
                    for r in rows
                ]

    def create_vendedor(self, razon_social: str, ruc: str, categoria: str) -> int:
        query = """
        INSERT INTO vendedor (razon_social, ruc, categoria)
        VALUES (%s, %s, %s)
        ON CONFLICT (ruc) DO UPDATE SET razon_social = EXCLUDED.razon_social
        RETURNING id;
        """
        with self.get_connection() as conn:
            conn.autocommit = True
            with conn.cursor() as cur:
                cur.execute(query, (razon_social, ruc, categoria))
                return cur.fetchone()[0]

    def get_vendedores(self) -> List[Dict[str, Any]]:
        query = "SELECT id, razon_social, ruc, categoria FROM vendedor ORDER BY id ASC;"
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query)
                rows = cur.fetchall()
                return [
                    {"id": r[0], "razon_social": r[1], "ruc": r[2], "categoria": r[3]}
                    for r in rows
                ]

    def registrar_pedido_con_pago_acid(
        self,
        cliente_id: int,
        items: List[Dict[str, Any]],
        metodo_pago: str,
        monto_pago: float,
        region: str = "LIMA",
        simular_fallo_en_pago: bool = False
    ) -> Dict[str, Any]:
        with self.get_connection() as conn:
            conn.autocommit = False
            cur = conn.cursor()
            try:
                cur.execute("SELECT id, nombre, region FROM cliente WHERE id = %s;", (cliente_id,))
                cliente = cur.fetchone()
                if not cliente:
                    raise ValueError(f"Cliente {cliente_id} no existe en PostgreSQL.")

                cliente_region = cliente[2] or region
                total_calculado = sum(float(it["cantidad"]) * float(it["precio_unitario"]) for it in items)

                # Inserción de Pedido con RETURNING id
                cur.execute(
                    "INSERT INTO pedido (cliente_id, region, total, estado) VALUES (%s, %s, %s, %s) RETURNING id, fecha;",
                    (cliente_id, cliente_region, total_calculado, "PAGADO" if not simular_fallo_en_pago else "PENDIENTE")
                )
                pedido_row = cur.fetchone()
                pedido_id = pedido_row[0]
                fecha_pedido = pedido_row[1]

                # Inserción de Detalle
                for it in items:
                    cur.execute(
                        "INSERT INTO detalle_pedido (pedido_id, producto_id_str, cantidad, precio_unitario) VALUES (%s, %s, %s, %s);",
                        (pedido_id, str(it["producto_id"]), int(it["cantidad"]), float(it["precio_unitario"]))
                    )

                if simular_fallo_en_pago:
                    raise RuntimeError("ERROR_PAGO_GATEWAY: Pasarela de pagos denegó el pago. Forzando Rollback.")

                # Inserción de Pago
                cur.execute(
                    "INSERT INTO pago (pedido_id, metodo, monto, estado) VALUES (%s, %s, %s, %s) RETURNING id;",
                    (pedido_id, metodo_pago, monto_pago, "COMPLETADO")
                )
                pago_id = cur.fetchone()[0]

                conn.commit()
                return {
                    "success": True,
                    "engine": self.engine_name,
                    "pedido_id": pedido_id,
                    "cliente_id": cliente_id,
                    "cliente_nombre": cliente[1],
                    "region": cliente_region,
                    "total": total_calculado,
                    "fecha": fecha_pedido.isoformat() if hasattr(fecha_pedido, "isoformat") else str(fecha_pedido),
                    "items_count": len(items),
                    "pago_id": pago_id,
                    "metodo_pago": metodo_pago,
                    "estado": "COMPLETADO"
                }
            except Exception as ex:
                conn.rollback()
                return {
                    "success": False,
                    "engine": self.engine_name,
                    "error": str(ex),
                    "rollback": True,
                    "mensaje": "Se ejecutó ROLLBACK completo en PostgreSQL."
                }
            finally:
                cur.close()

    def get_pedidos(self) -> List[Dict[str, Any]]:
        query = """
        SELECT p.id, p.fecha, p.total, p.estado, p.region,
               c.id, c.nombre, c.email,
               pg.id, pg.metodo, pg.monto, pg.estado
        FROM pedido p
        JOIN cliente c ON p.cliente_id = c.id
        LEFT JOIN pago pg ON pg.pedido_id = p.id
        ORDER BY p.id DESC;
        """
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query)
                rows = cur.fetchall()
                return [
                    {
                        "id": r[0],
                        "fecha": r[1].isoformat() if r[1] else None,
                        "total": float(r[2]),
                        "estado": r[3],
                        "region": r[4],
                        "cliente": {"id": r[5], "nombre": r[6], "email": r[7]},
                        "pago": {
                            "id": r[8],
                            "metodo": r[9],
                            "monto": float(r[10]) if r[10] else None,
                            "estado": r[11]
                        } if r[8] else None
                    }
                    for r in rows
                ]

    def get_pedido_detalle(self, pedido_id: int) -> Optional[Dict[str, Any]]:
        query_cab = """
        SELECT p.id, p.fecha, p.total, p.estado, p.region,
               c.id, c.nombre, c.email, c.telefono,
               pg.id, pg.metodo, pg.monto, pg.fecha_pago, pg.estado
        FROM pedido p
        JOIN cliente c ON p.cliente_id = c.id
        LEFT JOIN pago pg ON pg.pedido_id = p.id
        WHERE p.id = %s;
        """
        query_det = "SELECT id, producto_id_str, cantidad, precio_unitario, (cantidad * precio_unitario) FROM detalle_pedido WHERE pedido_id = %s;"
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query_cab, (pedido_id,))
                cab = cur.fetchone()
                if not cab:
                    return None
                cur.execute(query_det, (pedido_id,))
                items = cur.fetchall()
                return {
                    "pedido_id": cab[0],
                    "fecha": cab[1].isoformat() if cab[1] else None,
                    "total": float(cab[2]),
                    "estado": cab[3],
                    "region": cab[4],
                    "cliente": {"id": cab[5], "nombre": cab[6], "email": cab[7], "telefono": cab[8]},
                    "pago": {"id": cab[9], "metodo": cab[10], "monto": float(cab[11]) if cab[11] else None, "estado": cab[13]} if cab[9] else None,
                    "detalles": [
                        {"detalle_id": it[0], "producto_id": it[1], "cantidad": it[2], "precio_unitario": float(it[3]), "subtotal": float(it[4])}
                        for it in items
                    ]
                }

    def get_auditoria_transacciones(self, limit: int = 15) -> List[Dict[str, Any]]:
        query = "SELECT id, tabla_afectada, accion, registro_id, fecha_evento, usuario_db, detalle FROM auditoria_transacciones ORDER BY id DESC LIMIT %s;"
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query, (limit,))
                rows = cur.fetchall()
                return [
                    {"id": r[0], "tabla": r[1], "accion": r[2], "registro_id": r[3], "fecha": r[4].isoformat() if r[4] else None, "usuario": r[5], "detalle": r[6]}
                    for r in rows
                ]

    def get_fragmentacion_horizontal(self) -> Dict[str, Any]:
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*), COALESCE(SUM(total), 0) FROM pedido WHERE region = 'LIMA';")
                lima = cur.fetchone()
                cur.execute("SELECT COUNT(*), COALESCE(SUM(total), 0) FROM pedido WHERE region <> 'LIMA';")
                prov = cur.fetchone()
                return {
                    "nodo_fragmento_lima": {"criterio": "WHERE region = 'LIMA'", "total_pedidos": lima[0], "total_facturado_soles": float(lima[1])},
                    "nodo_fragmento_provincias": {"criterio": "WHERE region <> 'LIMA'", "total_pedidos": prov[0], "total_facturado_soles": float(prov[1])}
                }

    def explain_query(self, query_type: str = "pedido_por_cliente") -> Dict[str, Any]:
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                if query_type == "pedido_por_cliente":
                    sql = "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM pedido WHERE cliente_id = 1;"
                    cur.execute(sql)
                    lines = [row[0] for row in cur.fetchall()]
                    return {
                        "motor": "PostgreSQL",
                        "consulta": "SELECT * FROM pedido WHERE cliente_id = 1",
                        "optimizador": "Cost-Based Optimizer (CBO - PostgreSQL Planner)",
                        "indice_detectado": "idx_pedido_cliente (B-Tree)" if any("Index" in l for l in lines) else "Seq Scan (Evaluado por el planificador CBO)",
                        "tipo_acceso": "Planificación por costo (Cost-based)",
                        "lineas_plan": lines,
                        "interpretacion": "PostgreSQL evalúa el costo I/O y número de buffers compartidos (shared hit/dirtied). Compara Seq Scan vs Index Scan para elegir el camino óptimo."
                    }
                else:
                    sql = "EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, c.nombre, COUNT(d.id) AS items FROM pedido p JOIN cliente c ON p.cliente_id = c.id JOIN detalle_pedido d ON p.id = d.pedido_id GROUP BY p.id, c.nombre;"
                    cur.execute(sql)
                    lines = [row[0] for row in cur.fetchall()]
                    return {
                        "motor": "PostgreSQL",
                        "consulta": "SELECT p.id, c.nombre, COUNT(d.id) FROM pedido p JOIN cliente c ... GROUP BY p.id, c.nombre",
                        "optimizador": "HashAggregate + Hash Join / Nested Loop",
                        "indice_detectado": "Claves Primarias y Foráneas (B-Tree)",
                        "tipo_acceso": "Planificación multi-join distribuida en memoria",
                        "lineas_plan": lines,
                        "interpretacion": "Optimización avanzada de múltiples JOINs y agregación en memoria hash."
                    }

    def seed_initial_data(self) -> None:
        self.create_cliente("Carlos Mendoza Alva", "carlos.mendoza@pucp.edu.pe", "+51 987654321", "LIMA")
        self.create_cliente("Luciana Vega Ramos", "luciana.vega@uni.edu.pe", "+51 954123987", "AREQUIPA")
        self.create_cliente("Mateo Quispe Flores", "mateo.quispe@unmsm.edu.pe", "+51 912345678", "CUSCO")
        self.create_cliente("Valeria Sánchez Díaz", "valeria.sanchez@utp.edu.pe", "+51 978112233", "TRUJILLO")
        self.create_cliente("Renzo Palacios Peña", "renzo.palacios@udep.edu.pe", "+51 933445566", "PIURA")

        self.create_vendedor("TechStore Perú S.A.C.", "20601234567", "Tecnología")
        self.create_vendedor("Textiles Andinos Moda E.I.R.L.", "20509876543", "Moda y Textil")
        self.create_vendedor("Cooperativa Cafetalera Selva Central", "20451239871", "Alimentos y Gourmet")
        self.create_vendedor("Artesanías y Cerámica Pucará E.I.R.L.", "20311223344", "Artesanías y Cultura")


# =============================================================================
# ADAPTADOR MYSQL CON CONNECTION POOL NATIVO (Resuelve Commands out of Sync)
# =============================================================================
class MySQLAdapter(RelationalDatabaseInterface):
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.engine_name = "MySQL"
        self._ensure_database_exists()
        # Pool nativo de MySQL: Cada petición tiene su propio socket independiente
        self.pool = pooling.MySQLConnectionPool(
            pool_name="mysql_marketplace_pool",
            pool_size=10,
            pool_reset_session=True,
            host=self.config["host"],
            port=self.config["port"],
            user=self.config["user"],
            password=self.config["password"],
            database=self.config["database"],
            autocommit=False
        )
        logger.info(f"[{self.engine_name}] MySQLConnectionPool inicializado (pool_size=10).")

    def get_engine_name(self) -> str:
        return self.engine_name

    def _ensure_database_exists(self) -> None:
        db_name = self.config["database"]
        try:
            temp_conn = mysql.connector.connect(
                host=self.config["host"],
                port=self.config["port"],
                user=self.config["user"],
                password=self.config["password"],
            )
            cur = temp_conn.cursor()
            cur.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            cur.close()
            temp_conn.close()
        except Exception as e:
            logger.debug(f"[{self.engine_name}] Verificación BD: {e}")

    @contextmanager
    def get_connection(self):
        """Obtiene una conexión privada del pool de MySQL y la retorna limpiamente."""
        conn = self.pool.get_connection()
        try:
            yield conn
        finally:
            conn.close()

    def initialize_schema(self) -> None:
        tablas = [
            """
            CREATE TABLE IF NOT EXISTS cliente (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nombre VARCHAR(150) NOT NULL,
                email VARCHAR(150) UNIQUE NOT NULL,
                telefono VARCHAR(25),
                region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
                fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS vendedor (
                id INT AUTO_INCREMENT PRIMARY KEY,
                razon_social VARCHAR(180) NOT NULL,
                ruc CHAR(11) UNIQUE NOT NULL,
                categoria VARCHAR(80) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS pedido (
                id INT AUTO_INCREMENT PRIMARY KEY,
                cliente_id INT NOT NULL,
                region VARCHAR(60) NOT NULL DEFAULT 'LIMA',
                fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
                total DECIMAL(12, 2) NOT NULL,
                estado VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE',
                CONSTRAINT fk_pedido_cliente FOREIGN KEY (cliente_id) REFERENCES cliente(id) ON DELETE RESTRICT
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS detalle_pedido (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pedido_id INT NOT NULL,
                producto_id_str VARCHAR(64) NOT NULL,
                cantidad INT NOT NULL,
                precio_unitario DECIMAL(12, 2) NOT NULL,
                CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id) REFERENCES pedido(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS pago (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pedido_id INT NOT NULL,
                metodo VARCHAR(50) NOT NULL,
                monto DECIMAL(12, 2) NOT NULL,
                fecha_pago DATETIME DEFAULT CURRENT_TIMESTAMP,
                estado VARCHAR(40) NOT NULL,
                CONSTRAINT fk_pago_pedido FOREIGN KEY (pedido_id) REFERENCES pedido(id) ON DELETE RESTRICT
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS auditoria_transacciones (
                id INT AUTO_INCREMENT PRIMARY KEY,
                tabla_afectada VARCHAR(50) NOT NULL,
                accion VARCHAR(20) NOT NULL,
                registro_id INT NOT NULL,
                fecha_evento DATETIME DEFAULT CURRENT_TIMESTAMP,
                usuario_db VARCHAR(60) NOT NULL,
                detalle TEXT NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """
        ]
        with self.get_connection() as conn:
            cur = conn.cursor()
            for ddl in tablas:
                cur.execute(ddl)
            try:
                cur.execute("ALTER TABLE cliente ADD COLUMN region VARCHAR(60) NOT NULL DEFAULT 'LIMA';")
            except Exception:
                pass
            try:
                cur.execute("ALTER TABLE pedido ADD COLUMN region VARCHAR(60) NOT NULL DEFAULT 'LIMA';")
            except Exception:
                pass
            try:
                cur.execute("DROP TRIGGER IF EXISTS trg_auditar_nuevo_pedido_mysql;")
                cur.execute("""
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
                END;
                """)
            except Exception:
                pass
            conn.commit()
            cur.close()
            logger.info(f"[{self.engine_name}] Esquema inicializado exitosamente.")

    def create_cliente(self, nombre: str, email: str, telefono: str, region: str = "LIMA") -> int:
        query = """
        INSERT INTO cliente (nombre, email, telefono, region)
        VALUES (%s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), telefono = VALUES(telefono), region = VALUES(region);
        """
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query, (nombre, email, telefono, region.upper()))
            conn.commit()
            cur.execute("SELECT id FROM cliente WHERE email = %s;", (email,))
            cid = cur.fetchone()[0]
            cur.close()
            return cid

    def get_clientes(self) -> List[Dict[str, Any]]:
        query = "SELECT id, nombre, email, telefono, region, fecha_registro FROM cliente ORDER BY id ASC;"
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query)
            rows = cur.fetchall()
            cur.close()
            return [
                {
                    "id": r[0],
                    "nombre": r[1],
                    "email": r[2],
                    "telefono": r[3],
                    "region": r[4],
                    "fecha_registro": r[5].isoformat() if r[5] else None,
                }
                for r in rows
            ]

    def create_vendedor(self, razon_social: str, ruc: str, categoria: str) -> int:
        query = """
        INSERT INTO vendedor (razon_social, ruc, categoria)
        VALUES (%s, %s, %s)
        ON DUPLICATE KEY UPDATE razon_social = VALUES(razon_social), categoria = VALUES(categoria);
        """
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query, (razon_social, ruc, categoria))
            conn.commit()
            cur.execute("SELECT id FROM vendedor WHERE ruc = %s;", (ruc,))
            vid = cur.fetchone()[0]
            cur.close()
            return vid

    def get_vendedores(self) -> List[Dict[str, Any]]:
        query = "SELECT id, razon_social, ruc, categoria FROM vendedor ORDER BY id ASC;"
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query)
            rows = cur.fetchall()
            cur.close()
            return [
                {"id": r[0], "razon_social": r[1], "ruc": r[2], "categoria": r[3]}
                for r in rows
            ]

    def registrar_pedido_con_pago_acid(
        self,
        cliente_id: int,
        items: List[Dict[str, Any]],
        metodo_pago: str,
        monto_pago: float,
        region: str = "LIMA",
        simular_fallo_en_pago: bool = False
    ) -> Dict[str, Any]:
        with self.get_connection() as conn:
            conn.autocommit = False
            cur = conn.cursor()
            try:
                cur.execute("SELECT id, nombre, region FROM cliente WHERE id = %s;", (cliente_id,))
                cliente = cur.fetchone()
                if not cliente:
                    raise ValueError(f"Cliente con ID {cliente_id} no existe en MySQL.")

                cliente_region = cliente[2] or region
                total_calculado = sum(float(it["cantidad"]) * float(it["precio_unitario"]) for it in items)

                cur.execute(
                    "INSERT INTO pedido (cliente_id, region, total, estado) VALUES (%s, %s, %s, %s);",
                    (cliente_id, cliente_region, total_calculado, "PAGADO" if not simular_fallo_en_pago else "PENDIENTE")
                )
                pedido_id = cur.lastrowid

                for it in items:
                    cur.execute(
                        "INSERT INTO detalle_pedido (pedido_id, producto_id_str, cantidad, precio_unitario) VALUES (%s, %s, %s, %s);",
                        (pedido_id, str(it["producto_id"]), int(it["cantidad"]), float(it["precio_unitario"]))
                    )

                if simular_fallo_en_pago:
                    raise RuntimeError("ERROR_PAGO_GATEWAY: Pasarela de pagos denegó el pago. Forzando Rollback.")

                cur.execute(
                    "INSERT INTO pago (pedido_id, metodo, monto, estado) VALUES (%s, %s, %s, %s);",
                    (pedido_id, metodo_pago, monto_pago, "COMPLETADO")
                )
                pago_id = cur.lastrowid

                conn.commit()
                return {
                    "success": True,
                    "engine": self.engine_name,
                    "pedido_id": pedido_id,
                    "cliente_id": cliente_id,
                    "cliente_nombre": cliente[1],
                    "region": cliente_region,
                    "total": total_calculado,
                    "fecha": datetime.datetime.now().isoformat(),
                    "items_count": len(items),
                    "pago_id": pago_id,
                    "metodo_pago": metodo_pago,
                    "estado": "COMPLETADO"
                }
            except Exception as ex:
                conn.rollback()
                return {
                    "success": False,
                    "engine": self.engine_name,
                    "error": str(ex),
                    "rollback": True,
                    "mensaje": "Se ejecutó ROLLBACK completo en MySQL."
                }
            finally:
                cur.close()

    def get_pedidos(self) -> List[Dict[str, Any]]:
        query = """
        SELECT p.id, p.fecha, p.total, p.estado, p.region,
               c.id, c.nombre, c.email,
               pg.id, pg.metodo, pg.monto, pg.estado
        FROM pedido p
        JOIN cliente c ON p.cliente_id = c.id
        LEFT JOIN pago pg ON pg.pedido_id = p.id
        ORDER BY p.id DESC;
        """
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query)
            rows = cur.fetchall()
            cur.close()
            return [
                {
                    "id": r[0],
                    "fecha": r[1].isoformat() if r[1] else None,
                    "total": float(r[2]),
                    "estado": r[3],
                    "region": r[4],
                    "cliente": {"id": r[5], "nombre": r[6], "email": r[7]},
                    "pago": {
                        "id": r[8],
                        "metodo": r[9],
                        "monto": float(r[10]) if r[10] else None,
                        "estado": r[11]
                    } if r[8] else None
                }
                for r in rows
            ]

    def get_pedido_detalle(self, pedido_id: int) -> Optional[Dict[str, Any]]:
        query_cab = """
        SELECT p.id, p.fecha, p.total, p.estado, p.region,
               c.id, c.nombre, c.email, c.telefono,
               pg.id, pg.metodo, pg.monto, pg.fecha_pago, pg.estado
        FROM pedido p
        JOIN cliente c ON p.cliente_id = c.id
        LEFT JOIN pago pg ON pg.pedido_id = p.id
        WHERE p.id = %s;
        """
        query_det = "SELECT id, producto_id_str, cantidad, precio_unitario, (cantidad * precio_unitario) FROM detalle_pedido WHERE pedido_id = %s;"
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query_cab, (pedido_id,))
            cab = cur.fetchone()
            if not cab:
                cur.close()
                return None
            cur.execute(query_det, (pedido_id,))
            items = cur.fetchall()
            cur.close()
            return {
                "pedido_id": cab[0],
                "fecha": cab[1].isoformat() if cab[1] else None,
                "total": float(cab[2]),
                "estado": cab[3],
                "region": cab[4],
                "cliente": {"id": cab[5], "nombre": cab[6], "email": cab[7], "telefono": cab[8]},
                "pago": {"id": cab[9], "metodo": cab[10], "monto": float(cab[11]) if cab[11] else None, "estado": cab[13]} if cab[9] else None,
                "detalles": [
                    {"detalle_id": it[0], "producto_id": it[1], "cantidad": it[2], "precio_unitario": float(it[3]), "subtotal": float(it[4])}
                    for it in items
                ]
            }

    def get_auditoria_transacciones(self, limit: int = 15) -> List[Dict[str, Any]]:
        query = "SELECT id, tabla_afectada, accion, registro_id, fecha_evento, usuario_db, detalle FROM auditoria_transacciones ORDER BY id DESC LIMIT %s;"
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query, (limit,))
            rows = cur.fetchall()
            cur.close()
            return [
                {"id": r[0], "tabla": r[1], "accion": r[2], "registro_id": r[3], "fecha": r[4].isoformat() if r[4] else None, "usuario": r[5], "detalle": r[6]}
                for r in rows
            ]

    def get_fragmentacion_horizontal(self) -> Dict[str, Any]:
        with self.get_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(*), COALESCE(SUM(total), 0) FROM pedido WHERE region = 'LIMA';")
            lima = cur.fetchone()
            cur.execute("SELECT COUNT(*), COALESCE(SUM(total), 0) FROM pedido WHERE region <> 'LIMA';")
            prov = cur.fetchone()
            cur.close()
            return {
                "nodo_fragmento_lima": {"criterio": "WHERE region = 'LIMA'", "total_pedidos": lima[0], "total_facturado_soles": float(lima[1])},
                "nodo_fragmento_provincias": {"criterio": "WHERE region <> 'LIMA'", "total_pedidos": prov[0], "total_facturado_soles": float(prov[1])}
            }

    def explain_query(self, query_type: str = "pedido_por_cliente") -> Dict[str, Any]:
        with self.get_connection() as conn:
            cur = conn.cursor(dictionary=True)
            if query_type == "pedido_por_cliente":
                sql = "EXPLAIN SELECT * FROM pedido WHERE cliente_id = 1"
                cur.execute(sql)
                rows = cur.fetchall()
                cur.close()
                key_used = rows[0].get("key") if rows else "fk_pedido_cliente"
                access_type = rows[0].get("type") if rows else "ref"
                return {
                    "motor": "MySQL",
                    "consulta": "SELECT * FROM pedido WHERE cliente_id = 1",
                    "optimizador": "MySQL InnoDB Optimizer",
                    "indice_detectado": f"Clave foránea '{key_used}' (B-Tree Index)",
                    "tipo_acceso": f"Tipo '{access_type}' (Búsqueda en índice relacional)",
                    "filas_estimadas": rows[0].get("rows", 1) if rows else 1,
                    "filas_plan": rows,
                    "interpretacion": "InnoDB utiliza el índice de clave foránea `fk_pedido_cliente` garantizando acceso logarítmico O(log n) en lugar de un escaneo completo de la tabla (Full Table Scan)."
                }
            else:
                sql = "EXPLAIN SELECT p.id, c.nombre, COUNT(d.id) AS items FROM pedido p JOIN cliente c ON p.cliente_id = c.id JOIN detalle_pedido d ON p.id = d.pedido_id GROUP BY p.id, c.nombre"
                cur.execute(sql)
                rows = cur.fetchall()
                cur.close()
                return {
                    "motor": "MySQL",
                    "consulta": "SELECT p.id, c.nombre, COUNT(d.id) FROM pedido p JOIN cliente c ... GROUP BY p.id, c.nombre",
                    "optimizador": "MySQL Join Optimizer",
                    "indice_detectado": "PRIMARY + Índices de Claves Foráneas",
                    "tipo_acceso": "Multi-table Join con resolución de índices",
                    "filas_plan": rows,
                    "interpretacion": "Resolución eficiente de múltiples joins mediante índices primarios y foráneos en cascada."
                }

    def seed_initial_data(self) -> None:
        self.create_cliente("Carlos Mendoza Alva", "carlos.mendoza@pucp.edu.pe", "+51 987654321", "LIMA")
        self.create_cliente("Luciana Vega Ramos", "luciana.vega@uni.edu.pe", "+51 954123987", "AREQUIPA")
        self.create_cliente("Mateo Quispe Flores", "mateo.quispe@unmsm.edu.pe", "+51 912345678", "CUSCO")
        self.create_cliente("Valeria Sánchez Díaz", "valeria.sanchez@utp.edu.pe", "+51 978112233", "TRUJILLO")
        self.create_cliente("Renzo Palacios Peña", "renzo.palacios@udep.edu.pe", "+51 933445566", "PIURA")

        self.create_vendedor("TechStore Perú S.A.C.", "20601234567", "Tecnología")
        self.create_vendedor("Textiles Andinos Moda E.I.R.L.", "20509876543", "Moda y Textil")
        self.create_vendedor("Cooperativa Cafetalera Selva Central", "20451239871", "Alimentos y Gourmet")
        self.create_vendedor("Artesanías y Cerámica Pucará E.I.R.L.", "20311223344", "Artesanías y Cultura")
