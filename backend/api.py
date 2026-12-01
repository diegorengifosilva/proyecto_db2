"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Módulo: API REST (FastAPI) con Endpoints para todo el Sílabo
=============================================================================
"""

import sys
import os
import time
import json
import re
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database.config import DatabaseConfig
from database.relational_adapters import MySQLAdapter, PostgreSQLAdapter
from database.nosql_repository import MongoCatalogRepository
from database.backup_service import get_estrategia_backup, ejecutar_backup
from services.ecommerce_service import EcommerceService

app = FastAPI(
    title="Marketplace Peruano API - Base de Datos II (UTP)",
    description="Backend políglota: Unidad 1 (SQL Dual + Triggers + SPs), Unidad 2 (Fragmentación + 2PC), Unidad 3 (NoSQL Aggregations).",
    version="2.5.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

mysql_adapter = MySQLAdapter(DatabaseConfig.get_mysql_dict())
postgres_adapter = PostgreSQLAdapter(DatabaseConfig.get_postgres_dict())
mongo_repo = MongoCatalogRepository(DatabaseConfig.MONGO_URI, DatabaseConfig.MONGO_DATABASE)

default_adapter = postgres_adapter if DatabaseConfig.DEFAULT_RELATIONAL_ENGINE in ("postgresql", "postgres") else mysql_adapter
service = EcommerceService(relational_adapter=default_adapter, nosql_repo=mongo_repo)


@app.on_event("startup")
def startup_event():
    try:
        mysql_adapter.initialize_schema()
        mysql_adapter.seed_initial_data()
    except Exception as e:
        print(f"Alerta MySQL startup: {e}")

    try:
        postgres_adapter.initialize_schema()
        postgres_adapter.seed_initial_data()
    except Exception as e:
        print(f"Alerta PostgreSQL startup: {e}")

    service.inicializar_sistema(force_seed=False)


# =============================================================================
# MODELOS PYDANTIC
# =============================================================================
class SwitchEngineRequest(BaseModel):
    engine: str


class CompraItemRequest(BaseModel):
    producto_id: str
    cantidad: int = 1


class CompraRequest(BaseModel):
    cliente_id: int
    items: List[CompraItemRequest]
    metodo_pago: str = "YAPE"
    simular_fallo: bool = False
    usuario_id: Optional[int] = None


class LoginRequest(BaseModel):
    usuario: str
    password: str


class RegisterRequest(BaseModel):
    tipo_cuenta: str = "cliente"  # 'cliente' | 'vendedor'
    usuario: str
    password: str
    nombre: Optional[str] = ""
    region: str = "LIMA"
    email: Optional[str] = None
    telefono: Optional[str] = ""
    # Campos exclusivos cuando tipo_cuenta == 'vendedor'
    razon_social: Optional[str] = ""
    ruc: Optional[str] = ""
    categoria: Optional[str] = "Tecnología"


class UpdateUsuarioPermisosRequest(BaseModel):
    administrador: Optional[bool] = None
    activo: Optional[bool] = None


class AdminCreateUsuarioRequest(BaseModel):
    usuario: str
    password: str
    nombre: Optional[str] = ""
    region: str = "LIMA"
    administrador: bool = False


class TerminalQueryRequest(BaseModel):
    mode: str = "sql"  # 'sql' | 'mongodb'
    query: str
    mongo_operation: str = "find"  # 'find' | 'aggregate'


class Simular2PCRequest(BaseModel):
    cliente_id: int = 1
    producto_id: str = "PROD-TEC-001"
    cantidad: int = 1
    simular_aborto: bool = False


class NuevoProductoRequest(BaseModel):
    codigo: str
    nombre: str
    descripcion: str
    categoria: str
    precio: float
    stock: int
    vendedor_ruc: str
    imagen_url: Optional[str] = None
    especificaciones: Dict[str, Any] = Field(default_factory=dict)
    etiquetas: List[str] = Field(default_factory=list)


class NuevoClienteRequest(BaseModel):
    nombre: str
    email: str
    telefono: str
    region: str = "LIMA"


# =============================================================================
# CONTROL DE ACCESO BASADO EN ROLES (RBAC - Principio de Menor Privilegio)
# =============================================================================
def require_admin(x_user_role: Optional[str] = Header(default="admin")):
    """
    Valida el rol enviado por la aplicación (X-User-Role).
    Bloquea operaciones de DBA con HTTP 403 si el rol no es 'admin'.
    Si no se envía el header (Swagger/CLI), conserva compatibilidad académica como 'admin'.
    """
    if (x_user_role or "admin").strip().lower() != "admin":
        raise HTTPException(
            status_code=403,
            detail="Acceso denegado (RBAC): esta operación requiere privilegios de Administrador (DBA)."
        )


def require_catalog_publisher(x_user_role: Optional[str] = Header(default="admin")):
    """Permite publicar productos en MongoDB únicamente a roles 'admin' o 'vendedor'."""
    if (x_user_role or "admin").strip().lower() not in ("admin", "vendedor"):
        raise HTTPException(
            status_code=403,
            detail="Acceso denegado (RBAC): solo Administradores o Vendedores pueden publicar productos."
        )


# =============================================================================
# AUTENTICACIÓN Y GESTIÓN DE USUARIOS (Tabla Relacional 'usuarios')
# =============================================================================
@app.post("/api/auth/login")
def login_usuario(req: LoginRequest):
    user = service.autenticar_usuario(req.usuario, req.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Usuario o contraseña incorrectos. Verifica tus credenciales."
        )
    return {
        "success": True,
        "engine": service.relational_adapter.get_engine_name(),
        "user": user
    }


@app.post("/api/auth/register")
def register_usuario(req: RegisterRequest):
    usuario_clean = req.usuario.strip().lower()
    tipo = (req.tipo_cuenta or "cliente").strip().lower()
    if len(usuario_clean) < 3:
        raise HTTPException(status_code=400, detail="El nombre de usuario debe tener al menos 3 caracteres.")
    if len(req.password) < 4:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 4 caracteres.")

    existentes = service.listar_usuarios()
    if any(u["usuario"].lower() == usuario_clean for u in existentes):
        raise HTTPException(status_code=409, detail=f"El usuario '{usuario_clean}' ya existe. Elige otro.")

    if tipo == "vendedor":
        razon = (req.razon_social or "").strip()
        ruc_clean = (req.ruc or "").strip()
        cat_clean = (req.categoria or "Tecnología").strip()
        if not razon:
            raise HTTPException(status_code=400, detail="Ingresa la Razón Social de tu empresa o marca.")
        if len(ruc_clean) != 11 or not ruc_clean.isdigit() or ruc_clean[:2] not in ("10", "15", "17", "20"):
            raise HTTPException(
                status_code=400,
                detail="El RUC peruano debe tener exactamente 11 dígitos e iniciar con 10, 15, 17 o 20."
            )

        for adapter in (mysql_adapter, postgres_adapter):
            try:
                vid = adapter.create_vendedor(razon, ruc_clean, cat_clean)
                adapter.create_usuario(usuario_clean, req.password, administrador=False, vendedor_id=vid, rol="VENDEDOR")
            except Exception as ex:
                print(f"Aviso sincronizando nuevo vendedor en {adapter.get_engine_name()}: {ex}")
    else:
        nombre_clean = (req.nombre or "").strip()
        if not nombre_clean:
            raise HTTPException(status_code=400, detail="Ingresa tu nombre completo.")
        email_final = (req.email or "").strip() or f"{usuario_clean}@qhatuperu.pe"
        telefono_final = (req.telefono or "").strip() or "+51 900000000"
        region_final = (req.region or "LIMA").strip().upper()

        for adapter in (mysql_adapter, postgres_adapter):
            try:
                cid = adapter.create_cliente(nombre_clean, email_final, telefono_final, region_final)
                adapter.create_usuario(usuario_clean, req.password, administrador=False, cliente_id=cid, rol="CLIENTE")
            except Exception as ex:
                print(f"Aviso sincronizando nuevo cliente en {adapter.get_engine_name()}: {ex}")

    user = service.autenticar_usuario(usuario_clean, req.password)
    if not user:
        raise HTTPException(status_code=500, detail="No se pudo iniciar sesión tras el registro.")

    return {
        "success": True,
        "engine": service.relational_adapter.get_engine_name(),
        "user": user
    }


@app.get("/api/usuarios")
def get_usuarios():
    """Retorna la lista de cuentas registradas (sin contraseñas) en la tabla 'usuarios'."""
    return service.listar_usuarios()


@app.patch("/api/usuarios/{usuario}/permisos", dependencies=[Depends(require_admin)])
def update_usuario_permisos(usuario: str, req: UpdateUsuarioPermisosRequest):
    """
    Panel DBA (Unidad 1 - Seguridad RBAC):
    Permite al administrador otorgar/revocar privilegios de administrador (1/0)
    o activar/suspender cuentas, sincronizando MySQL y PostgreSQL y disparando
    el Trigger de auditoría en 'auditoria_transacciones'.
    """
    usuario_clean = usuario.strip().lower()
    if usuario_clean == "admin" and (req.administrador is False or req.activo is False):
        raise HTTPException(
            status_code=400,
            detail="No se pueden revocar privilegios ni desactivar la cuenta raíz 'admin'."
        )

    updated_any = False
    for adapter in (mysql_adapter, postgres_adapter):
        try:
            ok = adapter.update_usuario_permisos(
                usuario_clean,
                administrador=req.administrador,
                activo=req.activo
            )
            updated_any = updated_any or ok
        except Exception as ex:
            print(f"Aviso actualizando permisos en {adapter.get_engine_name()}: {ex}")

    if not updated_any:
        raise HTTPException(status_code=404, detail=f"Usuario '@{usuario_clean}' no encontrado.")

    return {
        "success": True,
        "usuario": usuario_clean,
        "administrador": req.administrador,
        "activo": req.activo,
        "usuarios": service.listar_usuarios(),
        "mensaje": f"Permisos actualizados para @{usuario_clean} en MySQL y PostgreSQL (Trigger de auditoría disparado)."
    }


@app.post("/api/usuarios", dependencies=[Depends(require_admin)])
def admin_create_usuario(req: AdminCreateUsuarioRequest):
    """Permite al DBA crear directamente una cuenta de Administrador (1) o Cliente (0)."""
    usuario_clean = req.usuario.strip().lower()
    if len(usuario_clean) < 3:
        raise HTTPException(status_code=400, detail="El usuario debe tener al menos 3 caracteres.")
    if len(req.password) < 4:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 4 caracteres.")

    existentes = service.listar_usuarios()
    if any(u["usuario"].lower() == usuario_clean for u in existentes):
        raise HTTPException(status_code=409, detail=f"El usuario '@{usuario_clean}' ya existe.")

    nombre_final = (req.nombre or "").strip() or usuario_clean.capitalize()
    email_final = f"{usuario_clean}@qhatuperu.pe"
    region_final = (req.region or "LIMA").strip().upper()

    for adapter in (mysql_adapter, postgres_adapter):
        try:
            cid = None
            if not req.administrador:
                cid = adapter.create_cliente(nombre_final, email_final, "+51 900000000", region_final)
            adapter.create_usuario(usuario_clean, req.password, administrador=req.administrador, cliente_id=cid)
        except Exception as ex:
            print(f"Aviso creando usuario desde DBA en {adapter.get_engine_name()}: {ex}")

    return {
        "success": True,
        "usuario": usuario_clean,
        "administrador": req.administrador,
        "usuarios": service.listar_usuarios(),
        "mensaje": f"Cuenta @{usuario_clean} creada ({'Admin DBA' if req.administrador else 'Cliente'}) en MySQL y PostgreSQL."
    }


# =============================================================================
# ENDPOINTS BÁSICOS Y DE ESTADO
# =============================================================================
@app.get("/api/status")
def get_system_status():
    return {
        "active_engine": service.relational_adapter.get_engine_name(),
        "available_engines": ["MySQL", "PostgreSQL"],
        "nosql_database": "MongoDB",
        "nosql_is_mock": mongo_repo.is_mock,
        "total_productos": mongo_repo.contar_productos(),
        "total_clientes": len(service.listar_clientes()),
        "total_vendedores": len(service.listar_vendedores()),
        "total_pedidos": len(service.listar_pedidos()),
    }


@app.post("/api/engine/switch", dependencies=[Depends(require_admin)])
def switch_engine(req: SwitchEngineRequest):
    engine_lower = req.engine.lower().strip()
    if engine_lower == "mysql":
        service.set_relational_adapter(mysql_adapter)
    elif engine_lower in ["postgresql", "postgres"]:
        service.set_relational_adapter(postgres_adapter)
    else:
        raise HTTPException(status_code=400, detail="Motor inválido. Use 'mysql' o 'postgresql'.")

    return {
        "success": True,
        "active_engine": service.relational_adapter.get_engine_name(),
        "message": f"Motor alternado a {service.relational_adapter.get_engine_name()}."
    }


# =============================================================================
# CATÁLOGO NOSQL (MongoDB)
# =============================================================================
@app.get("/api/productos")
def get_productos(categoria: Optional[str] = None):
    return service.listar_catalogo(categoria=categoria)


@app.get("/api/productos/next-sku")
def get_next_sku(categoria: str = "Tecnología"):
    """Genera automáticamente el siguiente código SKU correlativo por categoría (no editable)."""
    prefix_map = {
        "tecnología": "TEC",
        "moda y textil": "MOD",
        "alimentos y gourmet": "ALI",
        "hogar y electrodomésticos": "HOG",
        "artesanías y cultura": "ART",
    }
    pref = prefix_map.get(categoria.strip().lower(), "GEN")
    patron = f"PROD-{pref}-"
    existentes = service.listar_catalogo()
    max_num = 0
    for p in existentes:
        cod = str(p.get("codigo", ""))
        if cod.startswith(patron):
            tail = cod.replace(patron, "")
            if tail.isdigit():
                max_num = max(max_num, int(tail))
    return {"codigo": f"{patron}{max_num + 1:03d}", "categoria": categoria}


@app.get("/api/productos/{producto_id}")
def get_producto_detalle(producto_id: str):
    prod = service.obtener_producto(producto_id)
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")
    return prod


@app.post("/api/productos", dependencies=[Depends(require_catalog_publisher)])
def create_producto(
    req: NuevoProductoRequest,
    x_user_role: Optional[str] = Header(default="admin"),
    x_user_id: Optional[str] = Header(default=None),
):
    try:
        doc = req.dict()
        # Si es VENDEDOR, asegurar por RBAC que solo publique bajo su propio RUC
        if (x_user_role or "").strip().lower() == "vendedor" and x_user_id and str(x_user_id).isdigit():
            uid = int(x_user_id)
            usuario_match = next((u for u in service.listar_usuarios() if u["id"] == uid), None)
            if usuario_match and usuario_match.get("vendedor_ruc"):
                doc["vendedor_ruc"] = usuario_match["vendedor_ruc"]
        # Si el SKU viene vacío, autogenerarlo
        if not str(doc.get("codigo", "")).strip():
            doc["codigo"] = get_next_sku(doc.get("categoria", "Tecnología"))["codigo"]
        return service.registrar_nuevo_producto(doc)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))


# =============================================================================
# UNIDAD 3: AGGREGATION FRAMEWORK (MongoDB)
# =============================================================================
@app.get("/api/aggregations")
def get_mongodb_aggregations():
    """Ejecuta en vivo los pipelines de agregación ($group, $unwind, $match)."""
    return service.obtener_metricas_agregacion_mongodb()


# =============================================================================
# UNIDAD 1: CLIENTES, VENDEDORES, AUDITORÍA (TRIGGERS)
# =============================================================================
@app.get("/api/clientes")
def get_clientes():
    return service.listar_clientes()


@app.post("/api/clientes")
def create_cliente(req: NuevoClienteRequest):
    try:
        cid = service.registrar_cliente(req.nombre, req.email, req.telefono, req.region)
        return {"id": cid, "nombre": req.nombre, "email": req.email, "telefono": req.telefono, "region": req.region}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/vendedores")
def get_vendedores():
    return service.listar_vendedores()


@app.get("/api/auditoria")
def get_auditoria():
    """Retorna los registros de auditoría generados por los Triggers de la BD."""
    return service.obtener_auditoria()


@app.get("/api/performance/explain")
def get_query_explain_plan(tipo: str = "pedido_por_cliente"):
    """
    Unidad 1 - Optimización de Consultas:
    Ejecuta en vivo EXPLAIN en MySQL o EXPLAIN ANALYZE en PostgreSQL
    para demostrar el uso de índices B-Tree y costos del optimizador.
    """
    return service.explicar_plan_ejecucion(tipo)


# =============================================================================
# UNIDAD 2: FRAGMENTACIÓN DISTRIBUIDA Y 2PC
# =============================================================================
@app.get("/api/fragmentacion")
def get_fragmentacion():
    """Demuestra la fragmentación horizontal de pedidos (Lima vs Provincias)."""
    return service.obtener_fragmentacion_datos()


@app.post("/api/distribuida/2pc")
def simular_two_phase_commit(req: Simular2PCRequest):
    """Simula una transacción distribuida con el protocolo Two-Phase Commit."""
    try:
        return service.simular_two_phase_commit_2pc(
            cliente_id=req.cliente_id,
            producto_id=req.producto_id,
            cantidad=req.cantidad,
            simular_aborto=req.simular_aborto
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# =============================================================================
# PEDIDOS Y TRANSACCIONES ACID
# =============================================================================
@app.post("/api/pedidos")
def create_pedido_transaccion(
    req: CompraRequest,
    x_user_id: Optional[str] = Header(default=None)
):
    try:
        effective_uid = req.usuario_id
        if effective_uid is None and x_user_id and str(x_user_id).isdigit():
            effective_uid = int(x_user_id)

        resultado = service.procesar_compra_marketplace(
            cliente_id=req.cliente_id,
            items_solicitados=[item.dict() for item in req.items],
            metodo_pago=req.metodo_pago,
            simular_fallo=req.simular_fallo,
            usuario_id=effective_uid
        )
        if not resultado.get("success"):
            return {"status": "ROLLBACK", "details": resultado}
        return {"status": "COMMIT", "details": resultado}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/pedidos")
def get_pedidos(cliente_id: Optional[int] = None):
    pedidos = service.listar_pedidos()
    if cliente_id is not None:
        return [p for p in pedidos if p.get("cliente", {}).get("id") == cliente_id]
    return pedidos


@app.get("/api/pedidos/{pedido_id}")
def get_pedido_completo(pedido_id: int):
    pedido = service.consultar_pedido_completo_hibrido(pedido_id)
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido no encontrado.")
    return pedido


# =============================================================================
# RECURSOS ACADÉMICOS: VISOR DE SCRIPTS SQL Y MONGODB
# =============================================================================
@app.get("/api/scripts/{filename}")
def get_sql_script(filename: str):
    scripts_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "database", "scripts")
    safe_filename = os.path.basename(filename)
    script_path = os.path.join(scripts_dir, safe_filename)

    if not os.path.exists(script_path):
        raise HTTPException(status_code=404, detail="Script no encontrado.")

    with open(script_path, "r", encoding="utf-8") as f:
        content = f.read()

    return {"filename": safe_filename, "content": content}


# =============================================================================
# CONCURRENCIA SIMULTÁNEA Y RESPALDO (Diapositivas 6 y 7)
# =============================================================================
@app.post("/api/concurrencia/simular")
def api_simular_concurrencia():
    """Simula 2 usuarios comprando la última unidad simultáneamente."""
    return service.simular_concurrencia_stock()


@app.get("/api/backup/info")
def api_get_backup_info():
    """Ficha técnica de Backup y Disaster Recovery (Diapositiva 6)."""
    return get_estrategia_backup()


@app.post("/api/backup/generate", dependencies=[Depends(require_admin)])
def api_generate_backup(motor: str = "mysql"):
    """Ejecuta un backup real del motor activo y genera archivo en /backups/."""
    return ejecutar_backup(motor=motor)


@app.post("/api/seed", dependencies=[Depends(require_admin)])
def reseed_database():
    res = service.inicializar_sistema(force_seed=True)
    return {"success": True, "details": res}


# =============================================================================
# TERMINAL INTERACTIVA POLÍGLOTA (Diapositiva 10: Demostración SQL + MongoDB)
# =============================================================================
@app.post("/api/terminal/execute", dependencies=[Depends(require_admin)])
def execute_terminal_query(req: TerminalQueryRequest):
    """
    Ejecuta consultas de lectura en vivo contra el motor SQL activo (MySQL/PostgreSQL)
    o contra la colección 'productos' de MongoDB, devolviendo resultados y tiempo en ms.
    Solo lectura segura (bloquea DROP/TRUNCATE/DELETE/ALTER/UPDATE/INSERT).
    """
    mode = (req.mode or "sql").strip().lower()
    raw_query = (req.query or "").strip()
    if not raw_query:
        raise HTTPException(status_code=400, detail="Escribe una consulta para ejecutar.")

    t0 = time.perf_counter()

    if mode == "sql":
        upper_q = re.sub(r"\s+", " ", raw_query).strip().upper()
        allowed_prefixes = ("SELECT", "SHOW", "DESCRIBE", "DESC", "EXPLAIN", "WITH")
        if not upper_q.startswith(allowed_prefixes):
            raise HTTPException(
                status_code=400,
                detail="Por seguridad de demostración, la terminal SQL solo permite consultas de lectura (SELECT, SHOW, DESCRIBE, EXPLAIN, WITH)."
            )
        forbidden = ("DROP ", "TRUNCATE ", "DELETE ", "UPDATE ", "INSERT ", "ALTER ", "GRANT ", "REVOKE ")
        if any(f in upper_q for f in forbidden):
            raise HTTPException(
                status_code=400,
                detail="Operación de escritura/DDL bloqueada en la terminal de consulta rápida."
            )

        adapter = service.relational_adapter
        engine_name = adapter.get_engine_name()
        try:
            with adapter.get_connection() as conn:
                cur = conn.cursor()
                cur.execute(raw_query)
                columns = [desc[0] for desc in (cur.description or [])]
                raw_rows = cur.fetchall() if cur.description else []
                cur.close()

            rows = []
            for r in raw_rows[:100]:
                row_dict = {}
                for idx, col in enumerate(columns):
                    val = r[idx]
                    if hasattr(val, "isoformat"):
                        val = val.isoformat()
                    elif isinstance(val, (bytes, bytearray)):
                        val = val.decode("utf-8", errors="replace")
                    elif type(val).__name__ == "Decimal":
                        val = float(val)
                    row_dict[col] = val
                rows.append(row_dict)

            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            return {
                "success": True,
                "mode": "sql",
                "engine": engine_name,
                "elapsed_ms": elapsed_ms,
                "row_count": len(rows),
                "columns": columns,
                "rows": rows,
                "native_command": raw_query,
            }
        except Exception as ex:
            raise HTTPException(status_code=400, detail=f"Error SQL ({engine_name}): {str(ex)}")

    elif mode == "mongodb":
        mongo_repo.connect()
        op = (req.mongo_operation or "find").strip().lower()
        try:
            parsed = json.loads(raw_query)
        except Exception as je:
            raise HTTPException(
                status_code=400,
                detail=f"JSON inválido para MongoDB: {je}. Usa comillas dobles en claves y valores."
            )

        try:
            if op == "aggregate" or isinstance(parsed, list):
                if not isinstance(parsed, list):
                    raise ValueError("Para aggregate(), envía un arreglo JSON de etapas [ {...}, {...} ].")
                docs = list(mongo_repo.collection.aggregate(parsed))
                native_cmd = f"db.productos.aggregate({json.dumps(parsed, ensure_ascii=False)})"
            else:
                if not isinstance(parsed, dict):
                    raise ValueError("Para find(), envía un objeto JSON de filtro { ... }.")
                docs = list(mongo_repo.collection.find(parsed).sort("precio", 1).limit(50))
                native_cmd = f"db.productos.find({json.dumps(parsed, ensure_ascii=False)}).sort({{ precio: 1 }})"

            formatted = []
            for d in docs:
                item = dict(d)
                if "_id" in item:
                    item["_id"] = str(item["_id"])
                formatted.append(item)

            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            return {
                "success": True,
                "mode": "mongodb",
                "engine": "MongoDB (Mock)" if mongo_repo.is_mock else "MongoDB 9.0.8 (Físico)",
                "elapsed_ms": elapsed_ms,
                "row_count": len(formatted),
                "documents": formatted,
                "native_command": native_cmd,
            }
        except Exception as ex:
            raise HTTPException(status_code=400, detail=f"Error MongoDB: {str(ex)}")

    else:
        raise HTTPException(status_code=400, detail="Modo inválido. Usa 'sql' o 'mongodb'.")
