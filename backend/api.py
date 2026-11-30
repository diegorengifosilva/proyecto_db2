"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Módulo: API REST (FastAPI) con Endpoints para todo el Sílabo
=============================================================================
"""

import sys
import os
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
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

service = EcommerceService(relational_adapter=mysql_adapter, nosql_repo=mongo_repo)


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


@app.post("/api/engine/switch")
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


@app.get("/api/productos/{producto_id}")
def get_producto_detalle(producto_id: str):
    prod = service.obtener_producto(producto_id)
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")
    return prod


@app.post("/api/productos")
def create_producto(req: NuevoProductoRequest):
    try:
        return service.registrar_nuevo_producto(req.dict())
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
def create_pedido_transaccion(req: CompraRequest):
    try:
        resultado = service.procesar_compra_marketplace(
            cliente_id=req.cliente_id,
            items_solicitados=[item.dict() for item in req.items],
            metodo_pago=req.metodo_pago,
            simular_fallo=req.simular_fallo
        )
        if not resultado.get("success"):
            return {"status": "ROLLBACK", "details": resultado}
        return {"status": "COMMIT", "details": resultado}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/pedidos")
def get_pedidos():
    return service.listar_pedidos()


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


@app.post("/api/backup/generate")
def api_generate_backup(motor: str = "mysql"):
    """Ejecuta un backup real del motor activo y genera archivo en /backups/."""
    return ejecutar_backup(motor=motor)


@app.post("/api/seed")
def reseed_database():
    res = service.inicializar_sistema(force_seed=True)
    return {"success": True, "details": res}
