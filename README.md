# 🇵🇪 QhatuPerú - Sistema E-commerce / Marketplace Políglota
### Universidad Tecnológica del Perú (UTP) • Base de Datos II (100000SI46)
**Carrera:** Ingeniería de Sistemas e Informática / Ingeniería de Software

---

## 1. Alineación Integral con el Sílabo Oficial de Base de Datos II

El sistema ha sido estructurado para dar cobertura directa a cada una de las unidades académicas del curso:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                 SÍLABO BASE DE DATOS II                                 │
├────────────────────────┬────────────────────────────────────────────────────────────────┤
│ UNIDAD 1: Relacional   │ • PostgreSQL 18 vs MySQL 9.4 (InnoDB)                          │
│ (Semana 1 - 6)         │ • Procedimientos Almacenados (PL/pgSQL y Stored Procedures)    │
│                        │ • Funciones Definidas por el Usuario (UDF: IGV 18%, RUC SUNAT) │
│                        │ • Disparadores / Triggers de Auditoría en Tiempo Real          │
│                        │ • Control Transaccional ACID Estricto y Roles de Seguridad     │
├────────────────────────┼────────────────────────────────────────────────────────────────┤
│ UNIDAD 2: Distribuidas │ • Fragmentación Horizontal: Partición Geográfica de Pedidos   │
│ (Semana 7 - 9)         │   (Nodo Sede Lima vs Nodo Sedes Descentralizadas/Provincias)    │
│                        │ • Fragmentación Vertical: Separación de Datos Financieros/Log  │
│                        │ • Transacciones Distribuidas y Concurrencia (Two-Phase Commit) │
├────────────────────────┼────────────────────────────────────────────────────────────────┤
│ UNIDAD 3: NoSQL        │ • MongoDB: Catálogo Heterogéneo y Atributos Dinámicos (BSON)   │
│ (Semana 10 - 14)       │ • Aggregation Framework ($group, $unwind, $match, $project)    │
│                        │ • Índices Compuestos y Textuales                               │
├────────────────────────┼────────────────────────────────────────────────────────────────┤
│ UNIDAD 4: Big Data     │ • Procesamiento de Eventos Transaccionales y Logs Masivos     │
│ (Semana 15 - 18)       │ • Join en Capa de Aplicación (Application-Level Hydration)     │
└────────────────────────┴────────────────────────────────────────────────────────────────┘
```

---

## 2. Arquitectura del Sistema

```mermaid
flowchart TD
    subgraph UI["Frontend (React 18 + Vite + Tailwind CSS)"]
        TAB1["Catálogo NoSQL"]
        TAB2["Núcleo BD II (Sílabo UTP)"]
        TAB3["Laboratorio ACID"]
        TAB4["Visor Híbrido SQL + Mongo"]
    end

    subgraph Service["Capa de Negocio y Coordinador Distribuido (Python / FastAPI)"]
        COORD["EcommerceService (Coordinador 2PC)"]
    end

    subgraph Unidad1["Unidad 1: Capa Relacional Dual (Patrón Adaptador)"]
        IFACE["<<Interface>>\nRelationalDatabaseInterface"]
        PG["PostgreSQLAdapter\n(SERIAL, PL/pgSQL, Triggers)"]
        MY["MySQLAdapter\n(AUTO_INCREMENT, Triggers, SP)"]
        IFACE <|.. PG
        IFACE <|.. MY
    end

    subgraph Unidad2["Unidad 2: Bases de Datos Distribuidas"]
        FRAG_H["Fragmentación Horizontal\n(Lima vs Provincias)"]
        FRAG_V["Fragmentación Vertical\n(Operativo vs Financiero)"]
        TPC["Protocolo Two-Phase Commit\n(PREPARE -> GLOBAL_COMMIT)"]
    end

    subgraph Unidad3["Unidad 3: MongoDB NoSQL (Patrón Repositorio)"]
        REPO["MongoCatalogRepository"]
        AGG["Aggregation Pipelines\n($group, $unwind, $match)"]
        REPO --> AGG
    end

    subgraph Fisicas["Motores de Persistencia Física"]
        DB_PG[(PostgreSQL 18\n'marketplace_peru_db')]
        DB_MY[(MySQL 9.4\n'marketplace_peru_db')]
        DB_MG[(MongoDB / mongomock\n'marketplace_peru_nosql')]
    end

    UI --> Service
    COORD --> IFACE
    COORD --> REPO
    PG --> DB_PG
    MY --> DB_MY
    REPO --> DB_MG
```

---

## 3. Implementaciones Específicas de Base de Datos

### A. Unidad 1: Procedimientos Almacenados, UDFs y Triggers
1. **Procedimiento Almacenado `sp_registrar_pedido_transaccional`:**
   - En **PostgreSQL:** Implementado en `PL/pgSQL` con bloque `EXCEPTION WHEN OTHERS THEN RAISE;`.
   - En **MySQL:** Implementado con `DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; END;`.
2. **Función UDF `fn_calcular_igv_peruano(p_total)`:**
   - Calcula de forma matemática y determinística la base imponible y el 18% de IGV peruano.
3. **Disparadores (Triggers) de Auditoría Automática:**
   - `trg_auditar_nuevo_pedido`: Disparador `AFTER INSERT ON pedido` que registra automáticamente en la tabla `auditoria_transacciones` el usuario de BD que ejecutó la inserción (`CURRENT_USER` o `USER()`), fecha, acción y detalle en Soles.
   - `trg_auditar_nuevo_pago`: Disparador para comprobantes bancarios.
4. **Vistas SQL:**
   - `v_kardex_pedidos`: Consolida en una sola consulta el pedido, desglose con IGV, cliente y pago.
5. **Seguridad y Roles:**
   - Creación de roles de base de datos: `rol_cajero_marketplace` y `rol_auditor_seguridad`.

### B. Unidad 2: Fragmentación y Transacciones Distribuidas (2PC)
1. **Fragmentación Horizontal:**
   - Partición de la tabla `pedido` por región geográfica:
     - **Fragmento 1 (Sede Lima):** `WHERE region = 'LIMA'`
     - **Fragmento 2 (Sedes Descentralizadas):** `WHERE region <> 'LIMA'` (Arequipa, Cusco, Trujillo, Piura).
   - Reconstrucción de la relación global mediante vista distribuida con `UNION ALL`.
2. **Fragmentación Vertical:**
   - Separación de `cliente` en:
     - `fragmento_cliente_operativo`: Datos logísticos públicos (`nombre`, `email`, `region`).
     - `fragmento_cliente_financiero`: Datos sensibles de pago (`score_crediticio`, `limite_credito_soles`).
   - Reconstrucción global mediante `JOIN` por clave primaria.
3. **Protocolo Two-Phase Commit (2PC):**
   - **Fase 1 (Prepare):** El coordinador envía la solicitud a ambos nodos (Relacional y MongoDB). Cada nodo verifica recursos y emite su voto (`VOTE_COMMIT` o `VOTE_ABORT`).
   - **Fase 2 (Decisión Global):** Si todos votaron afirmativamente, se ejecuta `GLOBAL_COMMIT`; si alguno falla, se ejecuta `GLOBAL_ABORT` y compensación.

### C. Unidad 3: MongoDB Aggregation Framework
1. **Pipeline de Totales por Categoría:** `$group` por categoría, promediando precios (`$avg`), acumulando stock (`$sum`) y proyectando el rango de precios (`$min`, `$max`).
2. **Pipeline de Desenrollado `$unwind`:** Desenrolla el arreglo `especificaciones.tallas_disponibles` en prendas de vestir de Algodón Pima, analizando la distribución de inventario por talla (`S`, `M`, `L`, `XL`).
3. **Pipeline de Alertas de Stock Crítico:** `$match` condicional sobre productos con stock $\le 20$ unidades.

---

## 4. Scripts Nativos para Evaluación Docente

Ubicados en la carpeta `backend/database/scripts/`:
- [1_postgresql_ddl_avanzado.sql](file:///C:/Users/VC-23031/PROYECTOS/marketplace_peru_bd2/backend/database/scripts/1_postgresql_ddl_avanzado.sql)
- [2_mysql_ddl_avanzado.sql](file:///C:/Users/VC-23031/PROYECTOS/marketplace_peru_bd2/backend/database/scripts/2_mysql_ddl_avanzado.sql)
- [3_mongodb_aggregations.js](file:///C:/Users/VC-23031/PROYECTOS/marketplace_peru_bd2/backend/database/scripts/3_mongodb_aggregations.js)
- [4_bases_de_datos_distribuidas_fragmentacion.sql](file:///C:/Users/VC-23031/PROYECTOS/marketplace_peru_bd2/backend/database/scripts/4_bases_de_datos_distribuidas_fragmentacion.sql)

*(También pueden ser visualizados y copiados directamente en el navegador dentro de la pestaña **"Núcleo BD II"**).*

---

## 5. Instrucciones de Ejecución

### A. Demostración Automatizada por Terminal (CLI)
```powershell
cd C:\Users\VC-23031\PROYECTOS\marketplace_peru_bd2\backend
python main.py
```

### B. Lanzador del Sistema Completo (Backend + Frontend)
Doble clic en:
```text
iniciar_sistema.bat
```
- **Frontend React:** `http://localhost:5173`
- **Swagger API Docs:** `http://127.0.0.1:8000/docs`
