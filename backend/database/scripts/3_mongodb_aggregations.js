// =============================================================================
// UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II (100000SI46)
// UNIDAD 3: BASES DE DATOS NOSQL (MONGODB AGGREGATION FRAMEWORK)
// Pipelines de Agregación Avanzados para el Catálogo Flexible de Productos
// =============================================================================

// 1. PIPELINE DE MÉTRICAS Y TOTALES POR CATEGORÍA ($group, $avg, $sum, $sort)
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
      rango_precios: {
        minimo: "$precio_minimo",
        maximo: "$precio_maximo"
      }
    }
  },
  { $sort: { stock_total: -1 } }
]);

// 2. PIPELINE DE ANÁLISIS DE ATRIBUTOS EMBEBIDOS CON DESENROLLADO ($unwind, $match, $group)
// Analiza la distribución de tallas disponibles en la categoría 'Moda y Textil'
db.productos.aggregate([
  { $match: { categoria: "Moda y Textil" } },
  { $unwind: "$especificaciones.tallas_disponibles" },
  {
    $group: {
      _id: "$especificaciones.tallas_disponibles",
      cantidad_prendas_con_esta_talla: { $sum: 1 },
      stock_asociado: { $sum: "$stock" }
    }
  },
  {
    $project: {
      _id: 0,
      talla: "$_id",
      cantidad_prendas_con_esta_talla: 1,
      stock_asociado: 1
    }
  },
  { $sort: { talla: 1 } }
]);

// 3. PIPELINE DE ALERTAS DE STOCK CRÍTICO E INVENTARIO ($match, $project, $sort)
db.productos.aggregate([
  {
    $match: {
      stock: { $lte: 15 } // Alerta cuando el stock sea menor o igual a 15
    }
  },
  {
    $project: {
      _id: 0,
      codigo: 1,
      nombre: 1,
      categoria: 1,
      stock: 1,
      precio: 1,
      vendedor: "$vendedor_razon_social",
      estado_inventario: {
        $cond: { if: { $lte: ["$stock", 5] }, then: "CRÍTICO", else: "REPOSICIÓN REQUERIDA" }
      }
    }
  },
  { $sort: { stock: 1 } }
]);

// 4. PIPELINE BUCKET (SEGMENTACIÓN POR RANGO DE PRECIOS EN SOLES)
db.productos.aggregate([
  {
    $bucket: {
      groupBy: "$precio",
      boundaries: [0, 100, 500, 2000, 10000],
      default: "Otros",
      output: {
        total_items: { $sum: 1 },
        productos: { $push: "$nombre" }
      }
    }
  }
]);

