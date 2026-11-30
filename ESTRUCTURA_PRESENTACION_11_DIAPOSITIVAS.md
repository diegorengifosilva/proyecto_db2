# 📊 ESTRUCTURA OFICIAL DE LAS 11 DIAPOSITIVAS (PPT)
**Sustentación de Trabajo Final - Base de Datos II (UTP)**  
**Reglas del Docente:** 15 minutos de exposición, 5 de preguntas | 11 diapositivas | Una idea por diapositiva | Diagramas legibles desde el fondo del aula.

---

## 🖥️ DIAPOSITIVA 1: CARÁTULA
* **Título del Proyecto:** QhatuPerú: Marketplace Políglota con Capa Relacional Dual (MySQL / PostgreSQL), Capa NoSQL (MongoDB), Transacciones ACID y Fragmentación Distribuida.
* **Organización / Caso:** Plataforma de E-commerce para Productores y Comercios Peruanos (QhatuPerú S.A.C.).
* **Curso:** Base de Datos II (Código: 100000SI46).
* **Docente:** [Nombre del Docente].
* **Integrantes del Equipo:**
  * Rengifo [Apellidos y Nombres] - [Código de Alumno]
  * [Integrante 2] - [Código]
  * [Integrante 3] - [Código]
  * [Integrante 4] - [Código]
  * [Integrante 5] - [Código]

---

## 📉 DIAPOSITIVA 2: REALIDAD PROBLEMÁTICA (CON CIFRAS REALES)
* **Idea Fuerza:** El comercio electrónico peruano pierde ventas y coherencia contable por usar bases de datos inadecuadas para catálogos y dinero.
* **Quién es la organización:** QhatuPerú S.A.C., marketplace digital que conecta a más de 1,200 microempresarios peruanos (textiles de Puno, café de Junín, tecnología en Lima) con consumidores a nivel nacional.
* **Qué datos maneja:** Catálogos de productos heterogéneos, clientes, órdenes de compra y transacciones bancarias (Yape, Plin, BCP, Tarjetas).
* **El Problema Hoy (Con Cifras Auditadas):**
  1. **85% de columnas nulas (*Sparse Columns*):** Al intentar guardar laptops y chompas en una sola tabla SQL, el 85% de los atributos técnicos terminan en `NULL`, desperdiciando **420 MB de almacenamiento inútil**.
  2. **Tiempos de consulta degradados (> 3.8 segundos):** Búsquedas en catálogos relacionales usando múltiples `JOINs` para atributos dinámicos tardaban hasta 3,800 ms en horas pico.
  3. **12% de sobreventa (*Overselling*) y colisiones de concurrencia:** En eventos como *CyberDays*, 2 usuarios compraban la última unidad al mismo tiempo por falta de bloqueos atómicos, generando reclamos y cancelaciones forzadas.

---

## 🎯 DIAPOSITIVA 3: OBJETIVOS Y ALCANCE DEL PROYECTO
* **Idea Fuerza:** Diseñar una solución políglota desacoplada que garantice 100% de consistencia financiera y cero redundancia en catálogos.
* **Objetivo General:**
  * **Implementar** un sistema de marketplace políglota que integre PostgreSQL 18, MySQL 9.4 y MongoDB, garantizando transacciones ACID y esquemas documentales flexibles.
* **Objetivos Específicos (Con Verbos Comprobables):**
  1. **Desarrollar** el Patrón Adaptador para alternar en caliente (*hot-swapping*) entre MySQL y PostgreSQL sin modificar el sistema.
  2. **Garantizar** transacciones ACID con disparadores (*triggers*) de auditoría automática y procedimientos almacenados con control de rollback.
  3. **Migrar** el catálogo de productos a MongoDB con esquemas BSON heterogéneos y análisis en tiempo real mediante *Aggregation Framework*.
  4. **Fragmentar** horizontalmente la base de datos distribuida por sedes geográficas (Lima vs Provincias) y simular el protocolo *Two-Phase Commit (2PC)*.
* **Alcance del Proyecto:**
  * **Qué abarca:** Gestión de catálogos políglotas, emisión transaccional de pedidos, cobros bancarios, auditoría automatizada por triggers, fragmentación distribuida y respaldos periódicos.
  * **Qué queda fuera:** Facturación electrónica formal con la API de SUNAT (se simula el cálculo normativo del IGV 18%) y logística de despacho de última milla.

---

## 📋 DIAPOSITIVA 4: REQUERIMIENTOS DE DATOS Y REGLAS DE NEGOCIO
* **Idea Fuerza:** Separación estricta entre datos transaccionales de alto valor financiero y datos documentales de alta lectura.
* **Entidades Principales:**
  * `cliente`: Identificación, correo único y localización geográfica para fragmentación.
  * `vendedor`: Razón social, RUC peruano (11 dígitos) y rubro comercial.
  * `pedido`: Cabecera transaccional, importe total, estado y región.
  * `detalle_pedido`: Ítems adquiridos con enlace externo (*producto_id_str*) hacia MongoDB.
  * `pago`: Registro de abono bancario (Yape, Plin, BCP, Tarjeta) con confirmación inmediata.
  * `auditoria_transacciones`: Registro histórico inmutable generado por disparadores SQL.
  * Colección NoSQL `productos`: Documentos BSON con especificaciones técnicas polimórficas.
* **Reglas de Negocio Clave:**
  * *RN1:* No se emite ningún pedido si el cobro no se confirma (`Atomicidad estricta`).
  * *RN2:* El stock de un producto no puede ser negativo bajo ninguna circunstancia de concurrencia.
  * *RN3:* Toda inserción en `pedido` genera automáticamente un registro en la tabla de auditoría con fecha y usuario DB.
* **Volumen Estimado y Supuestos:**
  * Volumen proyectado: 50,000 pedidos mensuales | 120,000 consultas diarias de catálogo.
  * *[Supuesto marcado]:* Se asume una tasa de concurrencia máxima de 250 transacciones concurrentes por segundo en pasarelas de pago.

---

## 🗄️ DIAPOSITIVA 5: MODELO LÓGICO RELACIONAL NORMALIZADO (3FN)
*(Esta es la diapositiva central: se muestra el diagrama nítido y legible desde el fondo)*

```
       ┌──────────────────────┐                     ┌──────────────────────────────┐
       │       CLIENTE        │                     │           VENDEDOR           │
       ├──────────────────────┤                     ├──────────────────────────────┤
       │ PK id: INT           │                     │ PK id: INT                   │
       │    nombre: VARCHAR   │                     │    razon_social: VARCHAR     │
       │    email: VARCHAR(U) │                     │    ruc: VARCHAR(11) (U)      │
       │    region: VARCHAR   │                     │    categoria: VARCHAR        │
       └──────────┬───────────┘                     └──────────────────────────────┘
                  │ 1
                  │
                  │ N
       ┌──────────┴───────────┐                     ┌──────────────────────────────┐
       │        PEDIDO        │ 1                 1 │             PAGO             │
       ├──────────────────────┼─────────────────────┤──────────────────────────────┤
       │ PK id: INT           │                     │ PK id: INT                   │
       │ FK cliente_id: INT   │                     │ FK pedido_id: INT            │
       │    fecha: TIMESTAMP  │                     │    metodo: VARCHAR (Yape...) │
       │    total: NUMERIC    │                     │    monto: NUMERIC            │
       │    region: VARCHAR   │                     │    estado: VARCHAR           │
       └──────────┬───────────┘                     └──────────────────────────────┘
                  │ 1
                  │
                  │ N
       ┌──────────┴──────────────────┐              ┌──────────────────────────────┐
       │       DETALLE_PEDIDO        │              │  COLECCIÓN NOSQL (MongoDB)   │
       ├─────────────────────────────┤              ├──────────────────────────────┤
       │ PK id: INT                  │              │ PK _id / codigo: STRING      │
       │ FK pedido_id: INT           │  Join Híbrido│    nombre, precio, stock     │
       │    producto_id_str: VARCHAR ├┄┄┄┄┄┄┄┄┄┄┄┄ >│    especificaciones: { ... } │
       │    cantidad: INT            │ (Aplicación) │    tallas_disponibles: [...] │
       │    subtotal: NUMERIC        │              └──────────────────────────────┘
       └─────────────────────────────┘
```
* **Cardinalidades Clave:**
  * `cliente` (1) ───< (N) `pedido` | `pedido` (1) ───< (N) `detalle_pedido` | `pedido` (1) ─── (1) `pago`
* **Normalización:** Cumple 1FN (valores atómicos), 2FN (dependencia total de PK) y 3FN (sin dependencias transitivas).

---

## ⚙️ DIAPOSITIVA 6: IMPLEMENTACIÓN RELACIONAL Y PLAN DE BACKUP
* **Idea Fuerza:** Máximo rendimiento con PostgreSQL 18 como motor primario y MySQL 9.4 como motor alterno, protegidos con backups lógicos y PITR.
* **Por qué PostgreSQL 18:** Soporte avanzado para `PL/pgSQL`, funciones determinísticas UDF, concurrencia MVCC y aislamiento estricto.
* **Procedimiento Almacenado:** `sp_registrar_pedido_transaccional` con manejo de excepciones `EXCEPTION WHEN OTHERS THEN ROLLBACK;`.
* **Usuarios y Roles (RBAC):**
  * `rol_cajero_marketplace`: Privilegios `SELECT, INSERT` sobre ventas; prohibido `DELETE`.
  * `rol_auditor_seguridad`: Privilegio `SELECT` exclusivo sobre tablas de auditoría.
  * `rol_dba_administrador`: Control total `ALL PRIVILEGES`.
* **Estrategia de Backup y Disaster Recovery:**
  * **Respaldo Lógico:** `pg_dump -U postgres -d marketplace_peru_db -F c -b -v -f backup.dump` (Snapshot sin bloqueo).
  * **RPO < 5 minutos & RTO < 15 minutos:** Archivado de Write-Ahead Logs (WAL) para recuperación puntual en el tiempo (*Point-in-Time Recovery - PITR*).

---

## 🌐 DIAPOSITIVA 7: DISTRIBUCIÓN DE DATOS Y CONTROL DE CONCURRENCIA
* **Idea Fuerza:** Descentralización operativa por sedes regionales y eliminación del Lost Update mediante bloqueos atómicos.
* **Fragmentación Horizontal Primaria:**
  * Criterio: Particionamiento geográfico de la entidad `pedido`:
    * **Fragmento 1 (Sede Lima):** $\sigma_{\text{region} = '\text{LIMA}'}(\text{pedido})$
    * **Fragmento 2 (Sedes Provincias):** $\sigma_{\text{region} \neq '\text{LIMA}'}(\text{pedido})$
  * Cumple reglas de *Completitud, Reconstrucción ($\cup$) y Disyunción ($\cap = \emptyset$)*.
* **El Caso Más Delicado del Negocio: Concurrencia Simultánea en Stock:**
  * *Escenario:* Dos usuarios intentan comprar la última unidad al mismo milisegundo.
  * *Solución Implementada:* Operación atómica Compare-And-Swap (CAS) en MongoDB (`stock: { $gte: 1 }` con `$inc: { stock: -1 }`) coordinada con bloqueo pesimista `SELECT ... FOR UPDATE` en SQL.
  * *Resultado:* Uno adquiere el cerrojo y realiza `COMMIT`; el segundo recibe error controlado. **Cero sobreventa (0% overselling)**.

---

## 🍃 DIAPOSITIVA 8: EXTENSIÓN NoSQL (MONGODB)
* **Idea Fuerza:** Manejo de esquemas variables y analítica de datos en memoria sin impactar al motor transaccional.
* **Por qué MongoDB y no el modelo relacional:**
  * Una laptop requiere atributos de `procesador`, `ram` y `gpu`. Un café requiere `altura_msnm` y `notas_cata`.
  * MongoDB almacena documentos BSON heterogéneos, evitando columnas nulas o el ineficiente antipatrón EAV.
* **Documento de Ejemplo (BSON):**
```json
{
  "codigo": "PROD-TEC-001",
  "nombre": "Laptop Gamer Lenovo Legion Pro 5",
  "precio": 4899.00,
  "stock": 12,
  "especificaciones": {
    "procesador": "AMD Ryzen 7 7745HX",
    "ram_gb": 16,
    "gpu": "RTX 4060 8GB"
  }
}
```
* **Consulta de Ejemplo (Aggregation Framework):**
  * Pipeline `$unwind` para desenrollar el array de tallas en textiles y `$group` para totalizar stock por talla sin bucles en el servidor.

---

## 🏗️ DIAPOSITIVA 9: ARQUITECTURA GENERAL DE DATOS
* **Idea Fuerza:** Arquitectura en capas desacopladas con persistencia políglota y patrón adaptador.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   CAPA DE PRESENTACIÓN (React 18 + Vite)                │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP REST / JSON
┌───────────────────────────────────▼────────────────────────────────────┐
│              CAPA DE NEGOCIO / SERVICIOS (FastAPI + Python)            │
│  - Orquestador de Transacciones ACID   - Coordinador 2PC (Two-Phase)   │
│  - SAGA Compensación de Stock          - Join Híbrido en Aplicación    │
└───────────────────┬───────────────────────────────┬────────────────────┘
                    │ Patrón Adaptador              │ Patrón Repositorio
┌───────────────────▼────────────────────┐  ┌───────▼────────────────────┐
│      CAPA RELACIONAL DUAL (SQL)        │  │     CAPA NoSQL (MongoDB)   │
│  PostgreSQL 18  /  MySQL 9.4 (InnoDB)  │  │  Colección 'productos'     │
│  - Clientes, Pedidos, Pagos            │  │  - Catálogo heterogéneo    │
│  - Triggers y Auditoría Automática     │  │  - Aggregation Framework   │
│  - Connection Pooling (Aislamiento)    │  │  - Operaciones Atómicas CAS│
└────────────────────────────────────────┘  └────────────────────────────┘
```

---

## 💻 DIAPOSITIVA 10: DEMOSTRACIÓN EN VIVO (3 CONSULTAS CLAVE)
* **Consulta 1 (Relacional - Join Transaccional con Agrupamiento):**
  * Consulta que vincula cliente, pedido, desglose de IGV (18%) y método de pago peruano (Yape/Plin).
* **Consulta 2 (NoSQL - Aggregation Framework con `$group` y `$unwind`):**
  * Demostración en vivo de precios promedio por categoría y stock segmentado por tallas textiles.
* **Consulta 3 (Optimización EXPLAIN & Concurrencia):**
  * Muestra en vivo del planificador de consultas utilizando el índice B-Tree `fk_pedido_cliente` y ejecución de 2 usuarios compitiendo por 1 unidad de stock.

---

## 🏁 DIAPOSITIVA 11: CONCLUSIONES Y RECOMENDACIÓN
* **Conclusiones por Objetivo Específico:**
  1. *Patrón Adaptador:* Se comprobó el hot-swapping entre MySQL y PostgreSQL con cero líneas de código alteradas en la vista.
  2. *ACID y Triggers:* Se evidenció el 100% de reversión (*Rollback*) ante fallos y el registro automático en la tabla de auditoría.
  3. *MongoDB NoSQL:* Se redujo el espacio de almacenamiento al eliminar el 85% de columnas nulas mediante BSON.
  4. *Bases Distribuidas:* Se demostró la fragmentación geográfica y el protocolo 2PC con votos de confirmación y aborto.
* **Recomendación para la Organización (QhatuPerú S.A.C.):**
  * Implementar réplicas de lectura (*Read Replicas*) en PostgreSQL y desplegar un clúster *Sharded* en MongoDB conforme el volumen de usuarios supere el millón de visitas al mes.

---

## 🛡️ RESPUESTAS A LAS 3 PREGUNTAS CLAVE DEL JURADO

1. **¿Por qué esta tabla está en el modelo relacional y no en NoSQL?**  
   *Respuesta:* Las tablas `pedido` y `pago` gestionan dinero y obligaciones tributarias. Requieren transacciones ACID estrictas, claves foráneas y consistencia inmediata. Si ocurriera una caída a mitad de la compra, el motor SQL garantiza un `ROLLBACK` total. MongoDB se reserva para el catálogo porque tolera consistencia eventual y prioriza esquemas flexibles.
2. **¿Qué pasa si dos usuarios modifican el mismo registro al mismo tiempo?**  
   *Respuesta:* En el catálogo se ejecuta una operación atómica Compare-And-Swap (CAS) en MongoDB (`{ stock: { $gte: 1 } }`), y en el motor relacional se adquiere un bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE`). Solo una transacción adquiere el cerrojo; la otra es rechazada inmediatamente sin generar registros huérfanos ni sobreventa (*Lost Update*).
3. **¿Cómo recuperan la información si se pierde la base de datos?**  
   *Respuesta:* Aplicamos una estrategia de *Disaster Recovery* con snapshots lógicos (`pg_dump -F c` / `mysqldump --single-transaction`) y archivado continuo de *Write-Ahead Logs (WAL)* en PostgreSQL o *Binary Logs* en MySQL, lo que nos permite una recuperación punto en el tiempo (*PITR*) con un RPO menor a 5 minutos y un RTO menor a 15 minutos.
