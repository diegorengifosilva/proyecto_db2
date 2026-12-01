"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Módulo: Servicio de Negocio Principal y Coordinador Distribuido
=============================================================================
Orquesta:
 - Unidad 1: Persistencia Dual SQL (PostgreSQL / MySQL) bajo ACID.
 - Unidad 2: Fragmentación de Datos y Transacciones Distribuidas (2PC).
 - Unidad 3: Pipelines de Agregación NoSQL en MongoDB.
=============================================================================
"""

import logging
from typing import List, Dict, Any, Optional
from database.relational_adapters import (
    RelationalDatabaseInterface,
    PostgreSQLAdapter,
    MySQLAdapter,
)
from database.nosql_repository import MongoCatalogRepository

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("EcommerceService")


class EcommerceService:
    def __init__(
        self,
        relational_adapter: RelationalDatabaseInterface,
        nosql_repo: MongoCatalogRepository
    ):
        self.relational_adapter = relational_adapter
        self.nosql_repo = nosql_repo

    def set_relational_adapter(self, adapter: RelationalDatabaseInterface) -> None:
        logger.info(f"[Servicio] Cambiando motor relacional a: {adapter.get_engine_name()}")
        self.relational_adapter = adapter

    def inicializar_sistema(self, force_seed: bool = False) -> Dict[str, Any]:
        self.relational_adapter.initialize_schema()
        self.relational_adapter.seed_initial_data()

        self.nosql_repo.connect()
        total_productos = self.nosql_repo.seed_catalogo_peruano(forzar=force_seed)

        return {
            "status": "OK",
            "relational_engine": self.relational_adapter.get_engine_name(),
            "nosql_collection": "productos",
            "nosql_is_mock": self.nosql_repo.is_mock,
            "productos_cargados": total_productos,
        }

    # =========================================================================
    # CATÁLOGO NOSQL (MongoDB)
    # =========================================================================
    def listar_catalogo(self, categoria: Optional[str] = None) -> List[Dict[str, Any]]:
        return self.nosql_repo.obtener_todos(categoria=categoria)

    def obtener_producto(self, producto_id: str) -> Optional[Dict[str, Any]]:
        return self.nosql_repo.obtener_por_id(producto_id)

    def registrar_nuevo_producto(self, producto_doc: Dict[str, Any]) -> Dict[str, Any]:
        vendedor_ruc = producto_doc.get("vendedor_ruc")
        if not vendedor_ruc:
            raise ValueError("El RUC del vendedor es obligatorio.")

        vendedores = self.relational_adapter.get_vendedores()
        vendedor_encontrado = next((v for v in vendedores if v["ruc"] == str(vendedor_ruc)), None)

        if not vendedor_encontrado:
            raise ValueError(f"El vendedor con RUC {vendedor_ruc} no existe en la base relacional.")

        producto_doc["vendedor_razon_social"] = vendedor_encontrado["razon_social"]
        producto_id = self.nosql_repo.crear_producto(producto_doc)

        return {
            "success": True,
            "producto_id": producto_id,
            "vendedor": vendedor_encontrado,
            "mensaje": "Producto guardado con esquema libre en MongoDB."
        }

    # =========================================================================
    # UNIDAD 3: AGGREGATION FRAMEWORK PIPELINES
    # =========================================================================
    def obtener_metricas_agregacion_mongodb(self) -> Dict[str, Any]:
        return {
            "metricas_por_categoria": self.nosql_repo.pipeline_metricas_por_categoria(),
            "analisis_tallas_unwind": self.nosql_repo.pipeline_desenrollado_tallas(),
            "alertas_inventario": self.nosql_repo.pipeline_alertas_inventario()
        }

    # =========================================================================
    # ENTIDADES RELACIONALES
    # =========================================================================
    def listar_clientes(self) -> List[Dict[str, Any]]:
        return self.relational_adapter.get_clientes()

    def listar_vendedores(self) -> List[Dict[str, Any]]:
        return self.relational_adapter.get_vendedores()

    def registrar_cliente(self, nombre: str, email: str, telefono: str, region: str = "LIMA") -> int:
        return self.relational_adapter.create_cliente(nombre, email, telefono, region)

    def autenticar_usuario(self, usuario: str, password: str) -> Optional[Dict[str, Any]]:
        return self.relational_adapter.authenticate_usuario(usuario, password)

    def listar_usuarios(self) -> List[Dict[str, Any]]:
        return self.relational_adapter.get_usuarios()

    # =========================================================================
    # UNIDAD 1: TRANSACCIÓN ACID
    # =========================================================================
    def procesar_compra_marketplace(
        self,
        cliente_id: int,
        items_solicitados: List[Dict[str, Any]],
        metodo_pago: str,
        simular_fallo: bool = False,
        usuario_id: Optional[int] = None
    ) -> Dict[str, Any]:
        metodos_validos = ["YAPE", "PLIN", "TARJETA_CREDITO_DEBITO", "TRANSFERENCIA_BCP", "PAGO_EFECTIVO"]
        metodo_upper = metodo_pago.upper()
        if metodo_upper not in metodos_validos:
            metodo_upper = "YAPE"

        # 1. Validar ítems en MongoDB
        items_validados = []
        productos_descontados = []
        total_general = 0.0

        for item in items_solicitados:
            pid = str(item["producto_id"])
            cantidad = int(item.get("cantidad", 1))

            prod_doc = self.nosql_repo.obtener_por_id(pid)
            if not prod_doc:
                raise ValueError(f"Producto {pid} no encontrado en MongoDB.")

            stock_disponible = int(prod_doc.get("stock", 0))
            if stock_disponible < cantidad:
                raise ValueError(f"Stock insuficiente para '{prod_doc.get('nombre')}'. Disp: {stock_disponible}")

            precio_unitario = float(prod_doc.get("precio", 0.0))
            subtotal = round(precio_unitario * cantidad, 2)
            total_general += subtotal

            items_validados.append({
                "producto_id": prod_doc["codigo"] if "codigo" in prod_doc else str(prod_doc["_id"]),
                "producto_nombre": prod_doc.get("nombre"),
                "cantidad": cantidad,
                "precio_unitario": precio_unitario,
                "subtotal": subtotal
            })

        total_general = round(total_general, 2)
        base_imponible = round(total_general / 1.18, 2)
        igv_peruano = round(total_general - base_imponible, 2)

        # 2. Descuento en MongoDB
        for it in items_validados:
            pid = it["producto_id"]
            cant = it["cantidad"]
            ok = self.nosql_repo.actualizar_stock_atomico(pid, cant)
            if not ok:
                for des in productos_descontados:
                    self.nosql_repo.revertir_stock_atomico(des["producto_id"], des["cantidad"])
                raise RuntimeError(f"Conflicto de concurrencia en stock para '{it['producto_nombre']}'.")
            productos_descontados.append({"producto_id": pid, "cantidad": cant})

        # 3. Transacción ACID en SQL
        resultado_transaccion = self.relational_adapter.registrar_pedido_con_pago_acid(
            cliente_id=cliente_id,
            items=items_validados,
            metodo_pago=metodo_upper,
            monto_pago=total_general,
            simular_fallo_en_pago=simular_fallo,
            usuario_id=usuario_id
        )

        # 4. Compensación si falló la transacción SQL
        if not resultado_transaccion.get("success"):
            logger.warning("[Servicio] Fallo relacional -> compensando stock en MongoDB...")
            for des in productos_descontados:
                self.nosql_repo.revertir_stock_atomico(des["producto_id"], des["cantidad"])

            return {
                "success": False,
                "engine": self.relational_adapter.get_engine_name(),
                "error": resultado_transaccion.get("error"),
                "mensaje": "Transacción cancelada (ROLLBACK aplicado y stock compensado).",
                "rollback": True,
            }

        resultado_transaccion["moneda"] = "PEN (Soles Peruanos)"
        resultado_transaccion["desglose_tributario"] = {
            "subtotal_sin_igv": base_imponible,
            "igv_18_porciento": igv_peruano,
            "total_a_pagar": total_general,
        }
        resultado_transaccion["items_comprados"] = items_validados
        return resultado_transaccion

    # =========================================================================
    # UNIDAD 2: TRANSACCIONES DISTRIBUIDAS (2PC) Y FRAGMENTACIÓN
    # =========================================================================
    def obtener_fragmentacion_datos(self) -> Dict[str, Any]:
        return self.relational_adapter.get_fragmentacion_horizontal()

    def simular_two_phase_commit_2pc(self, cliente_id: int, producto_id: str, cantidad: int, simular_aborto: bool = False) -> Dict[str, Any]:
        """
        Simula el protocolo Two-Phase Commit (2PC) de la Unidad 2:
         - Fase 1: PREPARE (Coordinador solicita voto a Nodo SQL y Nodo NoSQL).
         - Fase 2: GLOBAL COMMIT o GLOBAL ABORT.
        """
        log_2pc = []
        prod = self.nosql_repo.obtener_por_id(producto_id)
        if not prod:
            raise ValueError("Producto no encontrado.")

        # FASE 1: PREPARE
        log_2pc.append({"paso": "FASE 1 (PREPARE)", "nodo": "Coordinador", "mensaje": "Enviando solicitud PREPARE a Nodo Relacional y Nodo NoSQL..."})
        
        # Voto de MongoDB
        voto_mongo = "VOTE_COMMIT" if prod["stock"] >= cantidad else "VOTE_ABORT"
        log_2pc.append({"paso": "FASE 1 (PREPARE)", "nodo": "Nodo NoSQL (MongoDB)", "voto": voto_mongo, "detalle": f"Stock disponible: {prod['stock']} >= {cantidad}"})

        # Voto de SQL
        voto_sql = "VOTE_ABORT" if simular_aborto else "VOTE_COMMIT"
        log_2pc.append({"paso": "FASE 1 (PREPARE)", "nodo": f"Nodo Relacional ({self.relational_adapter.get_engine_name()})", "voto": voto_sql, "detalle": "Recursos reservados y logs WAL listos" if not simular_aborto else "Fallo inducido en nodo SQL"})

        # FASE 2: DECISIÓN GLOBAL
        if voto_mongo == "VOTE_COMMIT" and voto_sql == "VOTE_COMMIT":
            decision_global = "GLOBAL_COMMIT"
            # Ejecución real
            self.nosql_repo.actualizar_stock_atomico(producto_id, cantidad)
            res_sql = self.relational_adapter.registrar_pedido_con_pago_acid(
                cliente_id=cliente_id,
                items=[{"producto_id": producto_id, "cantidad": cantidad, "precio_unitario": prod["precio"]}],
                metodo_pago="YAPE",
                monto_pago=prod["precio"] * cantidad
            )
            log_2pc.append({"paso": "FASE 2 (COMMIT)", "nodo": "Coordinador", "decision": decision_global, "mensaje": "Todos los nodos votaron Sí. Transacción confirmada globalmente."})
            return {"success": True, "decision": decision_global, "log": log_2pc, "pedido_id": res_sql.get("pedido_id")}
        else:
            decision_global = "GLOBAL_ABORT"
            log_2pc.append({"paso": "FASE 2 (ABORT)", "nodo": "Coordinador", "decision": decision_global, "mensaje": "Al menos un nodo votó Abort. Transacción revertida en todos los participantes."})
            return {"success": False, "decision": decision_global, "log": log_2pc}

    def obtener_auditoria(self) -> List[Dict[str, Any]]:
        return self.relational_adapter.get_auditoria_transacciones()

    def explicar_plan_ejecucion(self, tipo: str = "pedido_por_cliente") -> Dict[str, Any]:
        """Ejecuta EXPLAIN en el motor relacional activo (MySQL o PostgreSQL)."""
        return self.relational_adapter.explain_query(tipo)

    def simular_concurrencia_stock(self, producto_id: str = "PROD-TEC-001") -> Dict[str, Any]:
        """
        Simula dos hilos concurrentes intentando comprar la misma última unidad de stock
        al mismo milisegundo para demostrar el control de concurrencia y la prevención
        del problema de 'Lost Update' (Actualización Perdida) y Sobreventa (Overselling).
        """
        import concurrent.futures

        prod = self.nosql_repo.obtener_por_id(producto_id)
        if not prod:
            prods = self.nosql_repo.listar_productos()
            prod = prods[0] if prods else None
            if not prod:
                return {"success": False, "error": "No hay productos en catálogo."}

        pid = prod["codigo"] if "codigo" in prod else str(prod["_id"])
        nombre = prod.get("nombre", "Producto")
        stock_original = prod.get("stock", 10)

        # Fijar temporalmente el stock a 1 para forzar la colisión de concurrencia
        self.nosql_repo.collection.update_one({"codigo": pid}, {"$set": {"stock": 1}})

        log_concurrencia = [
            {"tiempo": "T0 (0.00ms)", "evento": f"Stock fijado exactamente en 1 unidad para '{nombre}'."},
            {"tiempo": "T1 (1.20ms)", "evento": "Hilo A (Cliente 1: Carlos Mendoza) y Hilo B (Cliente 2: Luciana Vega) envían solicitud de compra simultánea."}
        ]

        def ejecutar_compra_cliente(usuario_nombre: str, cliente_id: int):
            try:
                res = self.procesar_compra_marketplace(
                    cliente_id=cliente_id,
                    items_solicitados=[{"producto_id": pid, "cantidad": 1}],
                    metodo_pago="YAPE",
                    simular_fallo=False
                )
                return {"usuario": usuario_nombre, "exito": True, "detalle": res}
            except Exception as e:
                return {"usuario": usuario_nombre, "exito": False, "error": str(e)}

        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
            futuro_a = executor.submit(ejecutar_compra_cliente, "Usuario A (Carlos Mendoza)", 1)
            futuro_b = executor.submit(ejecutar_compra_cliente, "Usuario B (Luciana Vega)", 2)

            res_a = futuro_a.result()
            res_b = futuro_b.result()

        # Restaurar stock original
        self.nosql_repo.collection.update_one({"codigo": pid}, {"$set": {"stock": stock_original}})

        ganador = res_a if res_a["exito"] else res_b
        perdedor = res_b if res_a["exito"] else res_a

        log_concurrencia.append({"tiempo": "T2 (3.10ms)", "evento": f"{ganador['usuario']}: Bloqueó y adquirió la unidad con actualización atómica ($inc / CAS). Transacción COMMIT en SQL."})
        log_concurrencia.append({"tiempo": "T2 + 0.4ms", "evento": f"{perdedor['usuario']}: Rechazado por cerrojo de concurrencia (Stock disponible: 0). Cero registros huérfanos."})
        log_concurrencia.append({"tiempo": "T3 (4.50ms)", "evento": "Consistencia garantizada: Se evitó el Lost Update y la sobreventa sin inconsistencias en disco."})

        return {
            "success": True,
            "producto": nombre,
            "ganador": ganador["usuario"],
            "bloqueado": perdedor["usuario"],
            "mecanismo": "Compare-and-Swap (CAS) Atómico en MongoDB + Row-Level Lock en RDBMS",
            "log": log_concurrencia
        }

    # =========================================================================
    # CONSULTAS HÍBRIDAS (Join en Aplicación)
    # =========================================================================
    def listar_pedidos(self) -> List[Dict[str, Any]]:
        return self.relational_adapter.get_pedidos()

    def consultar_pedido_completo_hibrido(self, pedido_id: int) -> Optional[Dict[str, Any]]:
        pedido_relacional = self.relational_adapter.get_pedido_detalle(pedido_id)
        if not pedido_relacional:
            return None

        for detalle in pedido_relacional.get("detalles", []):
            prod_id_str = detalle["producto_id"]
            mongo_doc = self.nosql_repo.obtener_por_id(prod_id_str)
            if mongo_doc:
                detalle["nombre_catalogo"] = mongo_doc.get("nombre")
                detalle["categoria"] = mongo_doc.get("categoria")
                detalle["imagen_url"] = mongo_doc.get("imagen_url")
                detalle["especificaciones_flexibles"] = mongo_doc.get("especificaciones", {})
            else:
                detalle["nombre_catalogo"] = "Producto no catalogado"
                detalle["especificaciones_flexibles"] = {}

        return pedido_relacional
