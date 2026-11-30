# 🎓 GUÍA MAESTRA DE SUSTENTACIÓN: PROYECTO BASE DE DATOS II (NOTA 20)
**Universidad Tecnológica del Perú (UTP) - Código: 100000SI46**  
**Proyecto de Aplicación (Modalidad A): Marketplace Políglota Peruano (QhatuPerú)**  
**Tecnologías:** PostgreSQL 18, MySQL 9.4, MongoDB (NoSQL), FastAPI (Python), React 18 + Tailwind CSS.

---

## 🎯 1. ESTRATEGIA PARA OBTENER EL 20
Un jurado o docente de **Base de Datos II** evalúa tres aspectos fundamentales:
1. **Dominio Teórico-Práctico del Sílabo:** No solo mostrar pantallas, sino hablar con propiedad sobre *Triggers, UDFs, Stored Procedures, ACID, Fragmentación Distribuida, Protocolo 2PC, BSON, Índices B-Tree y Aggregation Framework*.
2. **Demostración en Vivo (Sin Errores):** Ejecutar en vivo el sistema mostrando cómo la base de datos reacciona a fallos forzados (Rollback), cómo se disparan los triggers y cómo conmuta en caliente entre MySQL y PostgreSQL.
3. **Respaldo del Código:** Tener a la mano los scripts SQL nativos y saber explicar cada instrucción ante preguntas trampa.

---

## ⏱️ 2. GUIÓN DE EXPOSICIÓN CRONOMETRADO (10 MINUTOS PERFECTOS)

| Minuto | Módulo / Pestaña a Mostrar | Qué decir y qué enfatizar ante el Jurado |
|---|---|---|
| **00:00 - 02:00** | **Catálogo NoSQL** | *"Buenas tardes profesor/jurado. Nuestro proyecto implementa una **Arquitectura Políglota**. Para el catálogo elegimos **MongoDB** debido a que los productos peruanos manejan esquemas heterogéneos: una Laptop tiene CPU y RAM, mientras que un Café Gourmet tiene altura sobre el nivel del mar y notas de cata. Usar tablas relacionales aquí hubiera generado el antipatrón de columnas dispersas o nulas."* |
| **02:00 - 04:00** | **Laboratorio ACID (Unidad 1)** | *"Para el dinero, pedidos y clientes implementamos **Motores Relacionales con transacciones ACID estrictas**. Procederemos a demostrar la **Atomicidad**: realizamos un pedido con fallo forzado en pasarela de pago. Noten cómo la base de datos captura la excepción, ejecuta un `ROLLBACK` y garantiza que no existan registros huérfanos ni descuadres contables."* |
| **04:00 - 06:00** | **Núcleo BD II ➜ Pestaña Unidad 1** | *"En la Unidad 1 demostramos:*<br>1. **Triggers:** Cada compra dispara automáticamente el trigger `trg_auditar_nuevo_pedido` que alimenta la tabla `auditoria_transacciones` con el usuario DB y la fecha.<br>2. **UDFs y SPs:** Función `fn_calcular_igv_peruano` para desglose tributario y procedimiento almacenado transaccional.<br>3. **Planes EXPLAIN:** Ejecutamos en vivo el planificador de consultas demostrando que el optimizador usa el índice B-Tree `fk_pedido_cliente`, logrando complejidad $O(\log n)$ en lugar de un escaneo secuencial.<br>4. **Seguridad RBAC:** Matriz de privilegios con `rol_cajero`, `rol_auditor` y `rol_dba` bajo el principio de menor privilegio.*" |
| **06:00 - 08:00** | **Núcleo BD II ➜ Pestaña Unidad 2** | *"En la Unidad 2 implementamos conceptos de **Bases de Datos Distribuidas**:*<br>1. **Fragmentación Horizontal Primaria:** Particionamos pedidos entre Sede Lima (`region = 'LIMA'`) y Sedes Provincias (`region <> 'LIMA'`).<br>2. **Protocolo Two-Phase Commit (2PC):** Presionamos el botón del simulador para demostrar cómo el coordinador distribuye la Fase 1 (`PREPARE`) y la Fase 2 (`GLOBAL_COMMIT` o `GLOBAL_ABORT`) entre el nodo SQL y el nodo NoSQL.*" |
| **08:00 - 09:15** | **Núcleo BD II ➜ Pestaña Unidad 3** | *"En la Unidad 3 profundizamos en **MongoDB Aggregation Framework**. En lugar de procesar los datos en el servidor web, delegamos el procesamiento analítico al motor de BD usando pipelines con `$group` (precios promedio y stock por categoría), `$unwind` (desenrollado del array de tallas en textiles) y `$match` (alertas de stock bajo).*" |
| **09:15 - 10:00** | **Botón Superior `MOTOR SQL:`** | *"Finalmente, para evidenciar desacoplamiento y buenas prácticas de ingeniería, implementamos el **Patrón Adaptador**. Ambos motores (MySQL 9.4 y PostgreSQL 18) están activos. Con un solo clic conmutamos en caliente el motor relacional sin alterar una sola línea de lógica de negocio."* |

---

## 🛡️ 3. BANCO DE LAS 10 PREGUNTAS TRAMPA DEL DOCENTE (Y CÓMO RESPONDERLAS)

### ❓ Pregunta 1: *"¿Por qué no guardaste los productos en MySQL o Postgres usando una columna JSON en vez de meter MongoDB?"*
* **Respuesta con nota 20:**  
  *"Profesor, aunque los RDBMS modernos soportan el tipo `JSONB`, usar una base de datos documental nativa como MongoDB nos ofrece tres ventajas fundamentales que exige la Unidad 3:
  1. **Indexación Multikey Nativa:** MongoDB indexa eficientemente cada elemento dentro de arrays anidados (como las tallas de ropa o especificaciones técnicas).
  2. **Aggregation Framework en Memoria:** Permite operadores nativos como `$unwind` y `$bucket` diseñados para procesar grafos de documentos sin sobrecargar la CPU del motor transaccional.
  3. **Escalabilidad Horizontal (Sharding):** El catálogo de productos en un marketplace de alto tráfico requiere escalamiento por fragmentación distribuida, lo cual es nativo en bases documentales y complejo en bases de datos monolíticas relacionales."*

---

### ❓ Pregunta 2: *"¿Qué nivel de aislamiento tienen tus transacciones y cómo evitas lecturas sucias (Dirty Reads)?"*
* **Respuesta con nota 20:**  
  *"Nuestras transacciones operan bajo el nivel **`READ COMMITTED`** (estándar en PostgreSQL y MySQL InnoDB). Este nivel garantiza que ninguna transacción pueda leer datos modificados por otra transacción que aún no hayan recibido `COMMIT`, eliminando totalmente las lecturas sucias mediante el mecanismo **MVCC (Multi-Version Concurrency Control)** en PostgreSQL y los registros de rollback en los Undo Logs de MySQL."*

---

### ❓ Pregunta 3: *"¿Qué diferencia hay entre la sintaxis de PostgreSQL y MySQL al registrar un pedido?"*
* **Respuesta con nota 20:**  
  *"Esa diferencia fue el motivo principal para crear el **Patrón Adaptador**:
  1. **Identificadores Autoincrementales:** MySQL usa `INT AUTO_INCREMENT` y recuperamos el ID generado mediante el cursor con `lastrowid`. En PostgreSQL usamos secuencias nativas con tipo `SERIAL` y la cláusula SQL nativa `RETURNING id`.
  2. **Manejo de Fechas:** MySQL usa `DATETIME` plano, mientras que PostgreSQL utiliza `TIMESTAMP WITH TIME ZONE` respetando la zona horaria UTC / Perú.
  3. **Manejo de Excepciones:** En MySQL los procedimientos almacenados usan `DECLARE EXIT HANDLER FOR SQLEXCEPTION`, mientras que en PostgreSQL (PL/pgSQL) se utiliza el bloque estructurado `BEGIN ... EXCEPTION WHEN OTHERS THEN ROLLBACK;`."*

---

### ❓ Pregunta 4: *"¿Qué pasa si el servidor web atiende 50 peticiones de compra al mismo tiempo? ¿No colapsa la conexión a la base de datos?"*
* **Respuesta con nota 20:**  
  *"No, profesor. Para evitar el cuello de botella de conexiones compartidas que causa el error `Commands out of sync` en MySQL, implementamos **Connection Pooling (Agrupamiento de Conexiones)**:
  * En MySQL usamos `mysql.connector.pooling.MySQLConnectionPool(pool_size=10, reset_session=True)`.
  * En PostgreSQL usamos `psycopg2.pool.ThreadedConnectionPool(minconn=2, maxconn=15)`.
  Cada hilo de FastAPI toma una conexión exclusiva del pool, ejecuta la transacción de forma aislada y la devuelve inmediatamente al finalizar mediante un **Context Manager** de Python."*

---

### ❓ Pregunta 5: *"¿Qué criterio utilizaste para la Fragmentación Horizontal de la Unidad 2?"*
* **Respuesta con nota 20:**  
  *"Aplicamos **Fragmentación Horizontal Primaria** basada en un predicado de selección geográfica sobre la columna `region` de la entidad `pedido`:
  * **Fragmento 1 (Sede Lima):** $\sigma_{\text{region} = '\text{LIMA}'}(\text{pedido})$
  * **Fragmento 2 (Sedes Descentralizadas / Provincias):** $\sigma_{\text{region} \neq '\text{LIMA}'}(\text{pedido})$
  Cumplimos con las tres reglas de integridad de fragmentación:
  1. **Completitud:** Todo pedido pertenece a Lima o a Provincias.
  2. **Reconstrucción:** La tabla global se reconstruye mediante la unión relacional ($\text{Fragmento 1} \cup \text{Fragmento 2}$).
  3. **Disyunción:** La intersección de ambos fragmentos es vacía ($\text{Fragmento 1} \cap \text{Fragmento 2} = \emptyset$)."*

---

### ❓ Pregunta 6: *"¿Cómo funciona el protocolo Two-Phase Commit (2PC) que implementaron?"*
* **Respuesta con nota 20:**  
  *"En un entorno políglota distribuido no podemos hacer un `COMMIT` local aislado porque dejaríamos los nodos inconsistentes. El protocolo 2PC opera en dos fases coordinadas:
  * **Fase 1 (Prepare):** El Coordinador consulta a los nodos participantes (Nodo Relacional y Nodo NoSQL) si están listos para confirmar. Cada nodo bloquea los recursos y emite su voto (`VOTE_COMMIT` o `VOTE_ABORT`).
  * **Fase 2 (Commit / Abort):** Si y solo si todos los nodos votan afirmativo, el coordinador emite la orden `GLOBAL_COMMIT`. Si un solo nodo vota en contra (por ejemplo, fallo de stock o fallo en cobro), se emite la orden `GLOBAL_ABORT` y todos los nodos revierten sus cambios locales."*

---

### ❓ Pregunta 7: *"¿Cómo sabes que tu base de datos está optimizada y no hace Full Table Scan cuando crece?"*
* **Respuesta con nota 20:**  
  *(Abres la pestaña Núcleo BD II ➜ Unidad 1 ➜ Sección EXPLAIN y muestras la pantalla)*:  
  *"Profesor, lo comprobamos analizando el plan de ejecución en vivo con `EXPLAIN`:
  * Al consultar pedidos por cliente, el optimizador de MySQL InnoDB utiliza el índice secundario B-Tree `fk_pedido_cliente`, clasificando el acceso como tipo `ref` con búsqueda en tiempo logarítmico.
  * En PostgreSQL, el optimizador CBO (Cost-Based Optimizer) evalúa el costo de I/O y buffers de memoria compartida, garantizando que el motor acceda a los bloques exactos en disco sin escanear filas innecesarias."*

---

### ❓ Pregunta 8: *"¿Cómo implementaste la seguridad y privilegios en la base de datos?"*
* **Respuesta con nota 20:**  
  *"Implementamos el modelo **RBAC (Role-Based Access Control)** con tres roles diferenciados:
  * `rol_cajero_marketplace`: Solo posee privilegios `SELECT` e `INSERT` sobre pedidos y pagos para operar la caja. Tiene denegado terminantemente sentencias `DELETE`, `DROP` o `UPDATE` de montos.
  * `rol_auditor_seguridad`: Solo posee permisos de lectura `SELECT` sobre la tabla `auditoria_transacciones` y vistas de negocio.
  * `rol_dba_administrador`: Cuenta con `ALL PRIVILEGES` para tareas de mantenimiento, DDL y optimización."*

---

### ❓ Pregunta 9: *"¿Qué hace el operador `$unwind` en tu consulta de MongoDB?"*
* **Respuesta con nota 20:**  
  *"En la colección de productos, las prendas textiles (como la chompa de alpaca) guardan un array con las tallas disponibles: `['S', 'M', 'L', 'XL']`.  
  El operador `$unwind` deconstruye ese array, emitiendo un documento independiente por cada elemento del array. Esto nos permite encadenar un operador `$group` posterior para calcular exactamente cuántos modelos y unidades de inventario existen para la talla 'M' o talla 'L' en todo el catálogo."*

---

### ❓ Pregunta 10: *"¿Qué es un Join Híbrido en Aplicación?"*
* **Respuesta con nota 20:**  
  *"En una arquitectura políglota, la tabla relacional `detalle_pedido` almacena el `producto_id` como un `VARCHAR(50)` que referencia al `_id` del documento en MongoDB. Como no existe un JOIN SQL nativo entre dos motores de base de datos independientes, el servicio aplicativo en Python realiza un **Application Join**: recupera los pedidos relacionales y enriquece cada ítem consultando de forma concurrente el documento BSON en MongoDB."*

---

## 📁 4. MAPEO DE ARCHIVOS PARA DEFENDER EL CÓDIGO ANTE EL PROFESOR

| Tema del Sílabo UTP | Archivo en el Proyecto |
|---|---|
| **Patrón Adaptador (Dual Relational: MySQL & PostgreSQL)** | `backend/database/relational_adapters.py` |
| **Repositorio NoSQL MongoDB y Aggregations** | `backend/database/nosql_repository.py` |
| **Lógica Transaccional ACID y Orquestación 2PC** | `backend/services/ecommerce_service.py` |
| **Configuración Centralizada de Credenciales y Puertos** | `backend/database/config.py` |
| **API RESTful de Alta Concurrencia (FastAPI)** | `backend/api.py` |
| **Script CLI de Demostración Automática** | `backend/main.py` |
| **Scripts SQL Nativos (PL/pgSQL, Triggers, Roles)** | `backend/database/scripts/1_postgresql_ddl_avanzado.sql` |
| **Scripts MySQL Nativos (InnoDB, SP con Handlers, Triggers)** | `backend/database/scripts/2_mysql_ddl_avanzado.sql` |
| **Consultas BSON y Agregaciones en JS** | `backend/database/scripts/3_mongodb_aggregations.js` |
| **DDL de Fragmentación Distribuida (Lima vs Provincias)** | `backend/database/scripts/4_bases_de_datos_distribuidas_fragmentacion.sql` |
| **Frontend Académico con Núcleo BD II** | `frontend/src/components/DatabaseIIHub.jsx` |

