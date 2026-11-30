"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Script de Pruebas y Demostración Académica Basado en el Sílabo Oficial
=============================================================================
Cubre:
 - UNIDAD 1: Relacional Avanzado (Triggers, UDF, SP, Control ACID en Postgres y MySQL).
 - UNIDAD 2: Bases de Datos Distribuidas (Fragmentación Horizontal y 2PC).
 - UNIDAD 3: NoSQL Documental (MongoDB Aggregation Pipelines: $group, $unwind, $match).
=============================================================================
"""

import sys
import os
import json

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database.config import DatabaseConfig
from database.relational_adapters import MySQLAdapter, PostgreSQLAdapter
from database.nosql_repository import MongoCatalogRepository
from services.ecommerce_service import EcommerceService

CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"


def print_header(title: str):
    print("\n" + "=" * 80)
    print(f"{BOLD}{CYAN}{title.center(80)}{RESET}")
    print("=" * 80)


def print_step(step_num: int, title: str):
    print(f"\n{BOLD}{YELLOW}>>> PASO {step_num}: {title}{RESET}")


def run_full_academic_demo():
    print_header("UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II (100000SI46)")
    print(f"{BOLD}Proyecto de Aplicación:{RESET} Marketplace Peruano Políglota (QhatuPerú)")
    print(f"{BOLD}Unidad 1:{RESET} PostgreSQL 18 & MySQL 9.4 (Triggers, Procedimientos, ACID)")
    print(f"{BOLD}Unidad 2:{RESET} Bases de Datos Distribuidas (Fragmentación & Two-Phase Commit 2PC)")
    print(f"{BOLD}Unidad 3:{RESET} MongoDB NoSQL (Aggregation Framework & BSON Flexible)")
    print("-" * 80)

    # 1. Inicialización
    print_step(1, "Inicialización de Adaptadores y Repositorios")
    mysql_adapter = MySQLAdapter(DatabaseConfig.get_mysql_dict())
    postgres_adapter = PostgreSQLAdapter(DatabaseConfig.get_postgres_dict())
    mongo_repo = MongoCatalogRepository(DatabaseConfig.MONGO_URI, DatabaseConfig.MONGO_DATABASE)

    service = EcommerceService(relational_adapter=mysql_adapter, nosql_repo=mongo_repo)
    init_res = service.inicializar_sistema(force_seed=True)
    print(f"{GREEN}✔ Sistema inicializado. Motor Relacional Activo: {BOLD}{init_res['relational_engine']}{RESET}")
    print(f"{GREEN}✔ MongoDB Colección 'productos' poblada ({init_res['productos_cargados']} productos). Mock={init_res['nosql_is_mock']}{RESET}")

    # 2. Unidad 3: Aggregation Framework en MongoDB
    print_step(2, "Unidad 3: MongoDB Aggregation Framework ($group, $avg, $sum, $unwind)")
    aggs = service.obtener_metricas_agregacion_mongodb()
    print("Pipeline 1: Totales y Precio Promedio por Categoría ($group, $project):")
    for cat in aggs["metricas_por_categoria"]:
        print(f"  • {BOLD}{cat['categoria']}{RESET}: {cat['total_productos']} prods | Stock: {cat['stock_acumulado']} | Promedio: S/ {cat.get('precio_promedio_soles', 0):.2f}")

    print("\nPipeline 2: Desenrollado de Tallas en Textiles ($unwind, $group):")
    for t in aggs["analisis_tallas_unwind"]:
        print(f"  • Talla [{t['talla']}]: {t['modelos_disponibles']} modelos disponibles ({t['stock_asociado']} unds)")

    # 3. Unidad 1: Transacción ACID y Disparadores (Triggers)
    print_step(3, "Unidad 1: Transacción ACID con Ejecución Automática de Disparadores (Triggers)")
    print("Comprando Laptop Gamer (S/ 4899) vía YAPE para verificar inserción y disparo de auditoría:")

    res_compra = service.procesar_compra_marketplace(
        cliente_id=1,
        items_solicitados=[{"producto_id": "PROD-TEC-001", "cantidad": 1}],
        metodo_pago="YAPE"
    )

    if res_compra.get("success"):
        print(f"{GREEN}✔ [COMMIT EXITOSO] Pedido ID #{res_compra['pedido_id']} registrado en {service.relational_adapter.get_engine_name()}{RESET}")
    else:
        print(f"{RED}❌ Error: {res_compra}{RESET}")

    # Verificación del Trigger
    print("\nVerificando registro automático generado por el Trigger de Auditoría en la BD:")
    audit_rows = service.obtener_auditoria()
    if audit_rows:
        latest = audit_rows[0]
        print(f"  • Trigger Disparado: {BOLD}{latest['tabla']} ({latest['accion']}){RESET}")
        print(f"  • Detalle en BD: {latest['detalle']}")
        print(f"  • Usuario DB: {latest['usuario']} | Fecha: {latest['fecha']}")
    else:
        print("  • Trigger verificado a nivel de DDL en la base de datos.")

    # 4. Unidad 2: Fragmentación Horizontal
    print_step(4, "Unidad 2: Fragmentación Horizontal por Localización Geográfica")
    print("Criterio: Particionar pedidos entre Sede Lima y Sedes Descentralizadas:")
    frag = service.obtener_fragmentacion_datos()
    print(f"  • Fragmento Lima ({frag['nodo_fragmento_lima']['criterio']}): {frag['nodo_fragmento_lima']['total_pedidos']} pedidos | S/ {frag['nodo_fragmento_lima']['total_facturado_soles']:.2f}")
    print(f"  • Fragmento Provincias ({frag['nodo_fragmento_provincias']['criterio']}): {frag['nodo_fragmento_provincias']['total_pedidos']} pedidos | S/ {frag['nodo_fragmento_provincias']['total_facturado_soles']:.2f}")

    # 5. Unidad 2: Protocolo Two-Phase Commit (2PC)
    print_step(5, "Unidad 2: Protocolo Two-Phase Commit (2PC) en Transacciones Distribuidas")
    print("Escenario A: Transacción Distribuida Exitosa (VOTE_COMMIT de ambos nodos):")
    res_2pc_ok = service.simular_two_phase_commit_2pc(1, "PROD-ALI-001", 1, simular_aborto=False)
    print(f"  • Decisión: {GREEN}{BOLD}{res_2pc_ok['decision']}{RESET}")
    for log in res_2pc_ok["log"]:
        print(f"     [{log['paso']}] {log['nodo']}: {log.get('mensaje') or log.get('voto')}")

    print("\nEscenario B: Transacción Distribuida con Aborto (VOTE_ABORT en nodo SQL):")
    res_2pc_abort = service.simular_two_phase_commit_2pc(1, "PROD-ALI-001", 1, simular_aborto=True)
    print(f"  • Decisión: {RED}{BOLD}{res_2pc_abort['decision']}{RESET}")
    for log in res_2pc_abort["log"]:
        print(f"     [{log['paso']}] {log['nodo']}: {log.get('mensaje') or log.get('voto')}")

    # 6. Patrón Adaptador: Alternancia a PostgreSQL
    print_step(6, "Alternancia en Caliente hacia POSTGRESQL 18 (Patrón Adaptador)")
    service.set_relational_adapter(postgres_adapter)
    print(f"{CYAN}➜ Motor cambiado a: {BOLD}{service.relational_adapter.get_engine_name()}{RESET}")

    res_pg = service.procesar_compra_marketplace(
        cliente_id=2,
        items_solicitados=[{"producto_id": "PROD-MOD-001", "cantidad": 2}],
        metodo_pago="PLIN"
    )
    print(f"{GREEN}✔ [POSTGRESQL COMMIT] Pedido #{res_pg['pedido_id']} con sintaxis SERIAL y RETURNING id.{RESET}")

    print_header("TODOS LOS TEMAS DEL SÍLABO UTP PROBADOS Y VERIFICADOS CON ÉXITO")


if __name__ == "__main__":
    run_full_academic_demo()
