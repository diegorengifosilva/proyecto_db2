// =============================================================================
// QHATUPERÚ - SCRIPT DE CAPTURAS PARA MONGODB COMPASS / MONGOSH (MONGODB 9.0.8)
// Base de Datos: marketplace_peru_nosql | Puerto: 27017 | Colección: productos
// Instrucciones: Abra la pestaña "_MONGOSH" en MongoDB Compass, pegue y ejecute
// el bloque del capítulo que desee capturar.
// =============================================================================

use("marketplace_peru_nosql");

// =============================================================================
// CAPÍTULO 2 y 3: INSPECCIÓN DE ESQUEMA FLEXIBLE Y SHARD KEY LÓGICA
// =============================================================================
// Ver conteo total y un documento completo de ejemplo (BSON polimórfico)
db.productos.countDocuments();
db.productos.findOne({ codigo: "PROD-TEC-001" });

// Demostrar enrutamiento por clave compuesta candidata a Shard Key: { categoria: 1, codigo: 1 }
db.productos.find({ categoria: "Tecnología", codigo: "PROD-TEC-001" }).explain("executionStats");

// =============================================================================
// CAPÍTULO 5: 10 CONSULTAS DIFERENTES EN NOSQL (MONGODB)
// =============================================================================

// Consulta 1: Búsqueda por igualdad exacta y proyección selectiva
db.productos.find(
  { categoria: "Tecnología" },
  { _id: 0, codigo: 1, nombre: 1, precio: 1, stock: 1 }
);

// Consulta 2: Filtro por rango numérico ($gte y $lte) ordenado descendentemente
db.productos.find(
  { precio: { $gte: 100, $lte: 1000 } },
  { _id: 0, codigo: 1, nombre: 1, categoria: 1, precio: 1 }
).sort({ precio: -1 });

// Consulta 3: Filtro por múltiples categorías con operador $in
db.productos.find(
  { categoria: { $in: ["Moda y Textil", "Artesanías y Cultura"] } },
  { _id: 0, codigo: 1, nombre: 1, categoria: 1, vendedor_razon_social: 1 }
);

// Consulta 4: Búsqueda por expresión regular insensible a mayúsculas ($regex)
db.productos.find(
  { nombre: { $regex: /peru|alpaca|pima|cacao|cafe|café/i } },
  { _id: 0, codigo: 1, nombre: 1, categoria: 1, precio: 1 }
);

// Consulta 5: Consulta sobre subdocumento anidado y existencia de atributo ($exists)
db.productos.find(
  { "especificaciones.procesador": { $exists: true } },
  { _id: 0, codigo: 1, nombre: 1, "especificaciones.procesador": 1, "especificaciones.memoria_ram_gb": 1 }
);

// Consulta 6: Consulta dentro de arreglo embebido (prendas disponibles en talla M)
db.productos.find(
  { "especificaciones.tallas_disponibles": "M" },
  { _id: 0, codigo: 1, nombre: 1, "especificaciones.tallas_disponibles": 1, stock: 1 }
);

// Consulta 7: Aggregation Pipeline con $group, $sum, $avg, $min, $max y $sort
db.productos.aggregate([
  {
    $group: {
      _id: "$categoria",
      total_productos: { $sum: 1 },
      stock_total: { $sum: "$stock" },
      precio_promedio: { $avg: "$precio" },
      precio_minimo: { $min: "$precio" },
      precio_maximo: { $max: "$precio" }
    }
  },
  {
    $project: {
      _id: 0,
      categoria: "$_id",
      total_productos: 1,
      stock_total: 1,
      precio_promedio_soles: { $round: ["$precio_promedio", 2] },
      precio_minimo: 1,
      precio_maximo: 1
    }
  },
  { $sort: { stock_total: -1 } }
]);

// Consulta 8: Aggregation Pipeline con $unwind sobre arreglo embebido de tallas
db.productos.aggregate([
  { $match: { categoria: "Moda y Textil" } },
  { $unwind: "$especificaciones.tallas_disponibles" },
  {
    $group: {
      _id: "$especificaciones.tallas_disponibles",
      prendas_disponibles: { $sum: 1 },
      stock_asociado: { $sum: "$stock" }
    }
  },
  { $sort: { _id: 1 } }
]);

// Consulta 9: Alerta de reposición con operador condicional $cond (stock <= 20)
db.productos.aggregate([
  { $match: { stock: { $lte: 20 } } },
  {
    $project: {
      _id: 0,
      codigo: 1,
      nombre: 1,
      stock: 1,
      vendedor: "$vendedor_razon_social",
      nivel_alerta: {
        $cond: { if: { $lte: ["$stock", 10] }, then: "CRÍTICO", else: "REPOSICIÓN" }
      }
    }
  },
  { $sort: { stock: 1 } }
]);

// Consulta 10: Segmentación de catálogo por rangos de precio ($bucket)
db.productos.aggregate([
  {
    $bucket: {
      groupBy: "$precio",
      boundaries: [0, 100, 500, 2000, 10000],
      default: "Mayor a 10000",
      output: {
        cantidad: { $sum: 1 },
        productos: { $push: "$nombre" }
      }
    }
  }
]);

// =============================================================================
// CAPÍTULO 6: FUNCIÓN REUTILIZABLE DE RESERVA ATÓMICA DE STOCK EN MONGOSH
// =============================================================================
// Ejemplo de actualización atómica (evita sobreventa en concurrencia):
function reservarStockAtomico(codigoSku, cantidad) {
  const res = db.productos.updateOne(
    { codigo: codigoSku, stock: { $gte: cantidad } },
    { $inc: { stock: -cantidad } }
  );
  return res.modifiedCount === 1
    ? "RESERVA EXITOSA: Stock descontado atómicamente."
    : "RECHAZADO: Stock insuficiente o SKU inexistente.";
}
// Prueba de lectura sin alterar stock (o pruebe reservar y luego devolver +1):
db.productos.findOne({ codigo: "PROD-TEC-001" }, { _id: 0, codigo: 1, nombre: 1, stock: 1 });

// =============================================================================
// CAPÍTULO 7: VERIFICACIÓN DE ÍNDICES Y PLAN DE EJECUCIÓN (IXSCAN)
// =============================================================================
// 7.1 Listar los 6 índices creados en la colección productos
db.productos.getIndexes();

// 7.2 Verificar uso de índice simple categoria_1 (debe mostrar stage: "IXSCAN")
db.productos.find({ categoria: "Tecnología" }).explain("executionStats");

// 7.3 Verificar uso de índice compuesto idx_shard_categoria_codigo (0 ms, 1 doc examinado)
db.productos.find({ categoria: "Tecnología", codigo: "PROD-TEC-001" }).explain("executionStats");

// =============================================================================
// CAPÍTULO 8: ADMINISTRACIÓN DE USUARIOS NATIVOS EN MONGODB
// =============================================================================
// Listar los 3 usuarios con roles read, readWrite y dbAdmin
db.getUsers();

// =============================================================================
// CAPÍTULO 9: BACKUP Y RESTAURACIÓN DE MONGODB
// =============================================================================
// Opción A (Respaldo automático EJSON del proyecto):
//   Ejecutar ejecutar_backup_completo.bat -> genera backups\backup_mongodb_YYYYMMDD_HHMMSS.json
// Opción B (Con MongoDB Database Tools):
//   mongodump --uri="mongodb://127.0.0.1:27017/marketplace_peru_nosql" --out="backups\mongodump_qhatuperu"
//   mongorestore --uri="mongodb://127.0.0.1:27017/marketplace_peru_nosql" "backups\mongodump_qhatuperu\marketplace_peru_nosql"
