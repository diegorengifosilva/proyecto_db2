"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II (UTP)
Módulo: Capa NoSQL con MongoDB (Unidad 3: Aggregation Framework y BSON)
=============================================================================
Implementa:
 - Patrón Repositorio y Esquemas Heterogéneos.
 - Pipelines de Agregación avanzados ($group, $avg, $sum, $unwind, $match, $project).
 - Fallback transparente a mongomock para evaluación inmediata.
=============================================================================
"""

import logging
import socket
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse
from bson import ObjectId
import pymongo

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("MongoCatalogRepository")


class MongoCatalogRepository:
    def __init__(self, uri: str = "mongodb://127.0.0.1:27017/", database_name: str = "marketplace_peru_nosql", timeout_ms: int = 1000):
        self.uri = uri
        self.database_name = database_name
        self.timeout_ms = timeout_ms
        self.client = None
        self.db = None
        self.collection = None
        self.is_mock = False

    def _is_server_listening(self) -> bool:
        try:
            parsed = urlparse(self.uri)
            host = parsed.hostname or "127.0.0.1"
            port = parsed.port or 27017
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                sock.settimeout(0.3)
                return sock.connect_ex((host, port)) == 0
        except Exception:
            return False

    def connect(self) -> None:
        if self.collection is not None:
            return

        is_alive = self._is_server_listening()

        if is_alive:
            try:
                client = pymongo.MongoClient(self.uri, serverSelectionTimeoutMS=self.timeout_ms)
                client.admin.command("ping")
                self.client = client
                self.db = self.client[self.database_name]
                self.collection = self.db["productos"]
                self.is_mock = False
                logger.info(f"[MongoDB] Conectado a MongoDB físico: {self.uri}")
                self._ensure_indexes()
            except Exception as ex:
                logger.warning(f"[MongoDB] Error al conectar a MongoDB físico: {ex}")
                self._activate_mock()
        else:
            self._activate_mock()

        # Si la colección está vacía, sembrar productos de inmediato
        if self.collection.count_documents({}) == 0:
            self.seed_catalogo_peruano(forzar=True)

    def _activate_mock(self) -> None:
        logger.info("[MongoDB] Servidor local 27017 inactivo -> Activando MONGOMOCK en memoria con catálogo poblado.")
        import mongomock
        self.client = mongomock.MongoClient()
        self.db = self.client[self.database_name]
        self.collection = self.db["productos"]
        self.is_mock = True

    def _ensure_indexes(self) -> None:
        try:
            self.collection.create_index([("categoria", pymongo.ASCENDING)])
            self.collection.create_index([("vendedor_ruc", pymongo.ASCENDING)])
            self.collection.create_index([("nombre", pymongo.TEXT), ("descripcion", pymongo.TEXT)])
        except Exception as e:
            logger.debug(f"[MongoDB] Índices omitidos: {e}")

    def seed_catalogo_peruano(self, forzar: bool = False) -> int:
        if self.collection is None:
            self.connect()

        if not forzar and self.collection.count_documents({}) > 0:
            return self.collection.count_documents({})

        if forzar and self.collection is not None:
            self.collection.delete_many({})

        productos_demo = [
            # 1. Tecnología - Laptop Gamer
            {
                "codigo": "PROD-TEC-001",
                "nombre": "Laptop Gamer Lenovo Legion Pro 5",
                "descripcion": "Equipo gamer de alto rendimiento para arquitectura, ingeniería y streaming.",
                "categoria": "Tecnología",
                "precio": 4899.00,
                "moneda": "PEN",
                "stock": 12,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "/images/productos/laptop-legion.jpg",
                "especificaciones": {
                    "procesador": "AMD Ryzen 7 7745HX (8C/16T, hasta 5.1GHz)",
                    "memoria_ram_gb": 16,
                    "almacenamiento": "1TB SSD M.2 NVMe PCIe 4.0",
                    "tarjeta_grafica": "NVIDIA GeForce RTX 4060 8GB GDDR6",
                    "pantalla": "16 WQXGA (2560x1600) IPS 165Hz 100% sRGB",
                    "sistema_operativo": "Windows 11 Home Original",
                    "garantia_meses": 24,
                    "voltaje_cargador": "230W Slim Tip (220V/60Hz)"
                },
                "etiquetas": ["gaming", "computo", "laptop", "rtx4060"]
            },
            # 2. Tecnología - Smartphone
            {
                "codigo": "PROD-TEC-002",
                "nombre": "Smartphone Xiaomi Redmi Note 13 Pro 5G",
                "descripcion": "Cámara de 200MP con OIS, pantalla AMOLED 120Hz y carga turbo de 67W.",
                "categoria": "Tecnología",
                "precio": 1299.00,
                "moneda": "PEN",
                "stock": 25,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "/images/productos/smartphone-redmi.jpg",
                "especificaciones": {
                    "pantalla": "6.67 AMOLED CrystalRes 1.5K 120Hz",
                    "procesador": "Snapdragon 7s Gen 2",
                    "memoria_ram_gb": 8,
                    "almacenamiento": "256GB UFS 2.2",
                    "camara_principal": "200 MP con estabilización óptica",
                    "bateria_mah": 5100,
                    "red": "5G Dual SIM homologado MTC Perú"
                },
                "etiquetas": ["smartphone", "xiaomi", "redmi", "5g"]
            },
            # 3. Ropa y Moda - Polo Algodón Pima
            {
                "codigo": "PROD-MOD-001",
                "nombre": "Polo Clásico de Algodón Pima Peruano Premium",
                "descripcion": "Polo confeccionado con 100% hilado de Algodón Pima del valle de Piura. Tacto sedoso y larga durabilidad.",
                "categoria": "Moda y Textil",
                "precio": 85.00,
                "moneda": "PEN",
                "stock": 60,
                "vendedor_ruc": "20509876543",
                "vendedor_razon_social": "Textiles Andinos Moda E.I.R.L.",
                "imagen_url": "/images/productos/polo-pima.jpg",
                "especificaciones": {
                    "composicion": "100% Algodón Pima Peruano Peinado",
                    "tallas_disponibles": ["S", "M", "L", "XL"],
                    "colores_disponibles": ["Azul Marino", "Blanco Humo", "Negro Profundo", "Verde Militar"],
                    "genero": "Unisex",
                    "tipo_cuello": "Redondo con ribete reforzado",
                    "origen_algodon": "Valle del Chira, Piura - Perú"
                },
                "etiquetas": ["pima", "peru", "textil", "exportacion"]
            },
            # 4. Ropa y Moda - Chompa Alpaca
            {
                "codigo": "PROD-MOD-002",
                "nombre": "Chompa Cuello Jorge Chávez de Baby Alpaca",
                "descripcion": "Tejido fino en 100% fibra de Baby Alpaca de los Andes de Puno. Termorreguladora y suave al tacto.",
                "categoria": "Moda y Textil",
                "precio": 320.00,
                "moneda": "PEN",
                "stock": 18,
                "vendedor_ruc": "20509876543",
                "vendedor_razon_social": "Textiles Andinos Moda E.I.R.L.",
                "imagen_url": "/images/productos/chompa-alpaca.jpg",
                "especificaciones": {
                    "fibra": "100% Baby Alpaca Certificada (21.5 a 22.5 micras)",
                    "tallas_disponibles": ["M", "L", "XL"],
                    "colores_disponibles": ["Gris Vicuña", "Marfil Natural", "Petróleo"],
                    "tejeduria": "Punto trenzado andino con acabado a mano"
                },
                "etiquetas": ["alpaca", "puno", "artesanal", "abrigo"]
            },
            # 5. Alimentos Gourmet - Café Chanchamayo
            {
                "codigo": "PROD-ALI-001",
                "nombre": "Café de Especialidad Orgánico Chanchamayo (Grano)",
                "descripcion": "Café cultivado bajo sombra en la selva central de Junín. Taza limpia con notas a chocolate amargo y cítricos.",
                "categoria": "Alimentos y Gourmet",
                "precio": 45.00,
                "moneda": "PEN",
                "stock": 40,
                "vendedor_ruc": "20451239871",
                "vendedor_razon_social": "Cooperativa Cafetalera Selva Central",
                "imagen_url": "/images/productos/cafe-chanchamayo.jpg",
                "especificaciones": {
                    "region_origen": "Chanchamayo, Junín, Perú",
                    "altitud_cultivo_msnm": 1680,
                    "variedades": ["Caturra", "Bourbon", "Typica"],
                    "nivel_tueste": "Medio artesanal",
                    "peso_neto_gramos": 500,
                    "puntuacion_sca": 86.5,
                    "registro_sanitario_digesa": "Q3402120N-NAFSCA"
                },
                "etiquetas": ["cafe", "organico", "chanchamayo", "peruano"]
            },
            # 6. Alimentos Gourmet - Cacao Chuncho Cusco
            {
                "codigo": "PROD-ALI-002",
                "nombre": "Chocolate Fino de Aroma Cacao Chuncho 70% Cusco",
                "descripcion": "Elaborado con cacao nativo Chuncho del Valle de La Convención, Quillabamba. Notas florales y frutales únicas.",
                "categoria": "Alimentos y Gourmet",
                "precio": 22.50,
                "moneda": "PEN",
                "stock": 80,
                "vendedor_ruc": "20451239871",
                "vendedor_razon_social": "Cooperativa Cafetalera Selva Central",
                "imagen_url": "/images/productos/chocolate-chuncho.jpg",
                "especificaciones": {
                    "porcentaje_cacao": "70% Cacao Nativo Chuncho",
                    "origen": "Quillabamba, La Convención - Cusco",
                    "ingredientes": ["Pasta de cacao Chuncho", "Manteca de cacao", "Panela orgánica"],
                    "peso_neto_gramos": 80,
                    "registro_sanitario": "R4501221N-NACHUN"
                },
                "etiquetas": ["cacao", "chuncho", "cusco", "chocolate"]
            },
            # 7. Hogar y Cocina - Freidora de Aire
            {
                "codigo": "PROD-HOG-001",
                "nombre": "Freidora de Aire Digital Smart 4.5L",
                "descripcion": "Freidora sin aceite con pantalla táctil intuitiva y 8 funciones preprogramadas de cocción rápida.",
                "categoria": "Hogar y Electrodomésticos",
                "precio": 319.00,
                "moneda": "PEN",
                "stock": 18,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "/images/productos/freidora-aire.jpg",
                "especificaciones": {
                    "capacidad_litros": 4.5,
                    "potencia_watts": 1500,
                    "rango_temperatura_c": "80°C - 200°C",
                    "temporizador_minutos": 60,
                    "canasta": "Antiadherente desmontable apta para lavavajillas",
                    "recetario_peruano_digital": True
                },
                "etiquetas": ["electrohogar", "cocina", "freidora", "saludable"]
            },
            # 8. Artesanías - Torito de Pucará
            {
                "codigo": "PROD-ART-001",
                "nombre": "Torito de Pucará Tradicional Cerámica Policromada",
                "descripcion": "Escultura artesanal peruana modelada y pintada a mano. Símbolo ancestral de protección, prosperidad y felicidad en el hogar.",
                "categoria": "Artesanías y Cultura",
                "precio": 125.00,
                "moneda": "PEN",
                "stock": 15,
                "vendedor_ruc": "20509876543",
                "vendedor_razon_social": "Textiles Andinos Moda E.I.R.L.",
                "imagen_url": "/images/productos/torito-pucara.jpg",
                "especificaciones": {
                    "comunidad_artesanal": "Pucará, Provincia de Lampa, Puno - Perú",
                    "material": "Arcilla fina cocida y esmaltada al horno",
                    "acabado": "Pintado a mano con pigmentos minerales tradicionales",
                    "dimensiones_cm": {"alto": 26, "ancho": 14, "largo": 22},
                    "peso_kg": 1.45,
                    "simbolismo_andino": "Guardián de tejados y umbrales contra malas energías"
                },
                "etiquetas": ["artesania", "puno", "torito", "decoracion"]
            },
            # 9. Tecnología - Monitor Curvo UltraWide
            {
                "codigo": "PROD-TEC-003",
                "nombre": "Monitor Gamer LG UltraGear 27\" QHD 180Hz",
                "descripcion": "Panel IPS Nano de 1ms con compatibilidad G-Sync y FreeSync para desarrollo, diseño y gaming competitivo.",
                "categoria": "Tecnología",
                "precio": 1149.00,
                "moneda": "PEN",
                "stock": 14,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "",
                "especificaciones": {
                    "tamano_pulgadas": 27,
                    "resolucion": "2560x1440 (QHD)",
                    "tasa_refresco_hz": 180,
                    "tiempo_respuesta_ms": 1,
                    "panel": "IPS HDR10",
                    "puertos": ["2x HDMI 2.0", "1x DisplayPort 1.4"],
                    "garantia_meses": 24
                },
                "etiquetas": ["monitor", "gaming", "qhd", "tecnologia"]
            },
            # 10. Moda y Textil - Poncho Andino de Alpaca
            {
                "codigo": "PROD-MOD-003",
                "nombre": "Poncho Artesanal de Alpaca Cusco Diseño Geométrico",
                "descripcion": "Prenda tejida en telar tradicional cusqueño con fibra natural de alpaca y tintes vegetales de la región.",
                "categoria": "Moda y Textil",
                "precio": 265.00,
                "moneda": "PEN",
                "stock": 22,
                "vendedor_ruc": "20509876543",
                "vendedor_razon_social": "Textiles Andinos Moda E.I.R.L.",
                "imagen_url": "",
                "especificaciones": {
                    "fibra": "85% Alpaca Andina, 15% Lana Ovina",
                    "tallas_disponibles": ["S", "M", "L"],
                    "colores_disponibles": ["Rojo Cochinilla", "Terracota", "Azul Índigo"],
                    "origen": "Chinchero, Cusco - Perú",
                    "lavado": "En seco o a mano con agua fría"
                },
                "etiquetas": ["poncho", "alpaca", "cusco", "moda"]
            },
            # 11. Alimentos Gourmet - Quinua Orgánica Real
            {
                "codigo": "PROD-ALI-003",
                "nombre": "Quinua Tricolor Orgánica Certificada del Altiplano (1 Kg)",
                "descripcion": "Mezcla de quinua blanca, roja y negra libre de saponina, cultivada por familias agricultoras de Puno.",
                "categoria": "Alimentos y Gourmet",
                "precio": 28.90,
                "moneda": "PEN",
                "stock": 95,
                "vendedor_ruc": "20451239871",
                "vendedor_razon_social": "Cooperativa Cafetalera Selva Central",
                "imagen_url": "",
                "especificaciones": {
                    "region_origen": "Altiplano de Puno, Perú",
                    "altitud_cultivo_msnm": 3850,
                    "variedades": ["Blanca Real", "Pasankalla Roja", "Collana Negra"],
                    "peso_neto_gramos": 1000,
                    "proteina_por_100g": "14.2g",
                    "certificacion": "Orgánico USDA / SENASA Perú"
                },
                "etiquetas": ["quinua", "superfood", "puno", "organico"]
            },
            # 12. Hogar y Electrodomésticos - Cafetera Espresso
            {
                "codigo": "PROD-HOG-002",
                "nombre": "Cafetera Espresso Oster PrimaLatte 15 Bares",
                "descripcion": "Prepara espresso, cappuccino y latte con espumador automático de leche compatible con café molido peruano.",
                "categoria": "Hogar y Electrodomésticos",
                "precio": 689.00,
                "moneda": "PEN",
                "stock": 11,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "",
                "especificaciones": {
                    "presion_bares": 15,
                    "capacidad_agua_litros": 1.5,
                    "potencia_watts": 1050,
                    "espumador_leche": True,
                    "voltaje": "220V / 60Hz (Enchufe Perú)",
                    "garantia_meses": 12
                },
                "etiquetas": ["cafetera", "espresso", "cocina", "hogar"]
            },
            # 13. Hogar y Electrodomésticos - Olla Arrocera Multifunción
            {
                "codigo": "PROD-HOG-003",
                "nombre": "Olla Multifunción Eléctrica a Presión 6L 10-en-1",
                "descripcion": "Cocina menestras, arroz, guisos y sopas en la mitad de tiempo con olla interna de acero inoxidable y 9 niveles de seguridad.",
                "categoria": "Hogar y Electrodomésticos",
                "precio": 379.00,
                "moneda": "PEN",
                "stock": 19,
                "vendedor_ruc": "20601234567",
                "vendedor_razon_social": "TechStore Perú S.A.C.",
                "imagen_url": "",
                "especificaciones": {
                    "capacidad_litros": 6.0,
                    "programas_coccion": 10,
                    "potencia_watts": 1000,
                    "material_olla": "Acero inoxidable 304 grado alimentario",
                    "temporizador_diferido_horas": 24
                },
                "etiquetas": ["olla", "cocina", "electrohogar", "presion"]
            },
            # 14. Artesanías y Cultura - Retablo Ayacuchano
            {
                "codigo": "PROD-ART-002",
                "nombre": "Retablo Ayacuchano Tradicional Doble Nivel Hecho a Mano",
                "descripcion": "Caja de madera de cedro con figuras modeladas en pasta de papa y yeso representando danzas costumbristas de Ayacucho.",
                "categoria": "Artesanías y Cultura",
                "precio": 210.00,
                "moneda": "PEN",
                "stock": 9,
                "vendedor_ruc": "20311223344",
                "vendedor_razon_social": "Artesanías y Cerámica Pucará E.I.R.L.",
                "imagen_url": "",
                "especificaciones": {
                    "comunidad_artesanal": "Barrio de Santa Ana, Huamanga - Ayacucho",
                    "material_caja": "Madera de cedro pintada a mano",
                    "material_figuras": "Pasta de papa cocida y yeso mineral",
                    "dimensiones_cm": {"alto": 28, "ancho": 20, "fondo": 9},
                    "pieza_numerada": True
                },
                "etiquetas": ["retablo", "ayacucho", "artesania", "cultura"]
            },
            # 15. Artesanías y Cultura - Mate Burilado de Huancayo
            {
                "codigo": "PROD-ART-003",
                "nombre": "Mate Burilado de Cochas Grande (Calabaza Tallada)",
                "descripcion": "Obra maestra tallada con buril sobre calabaza seca narrando cosechas y fiestas del Valle del Mantaro.",
                "categoria": "Artesanías y Cultura",
                "precio": 95.00,
                "moneda": "PEN",
                "stock": 16,
                "vendedor_ruc": "20311223344",
                "vendedor_razon_social": "Artesanías y Cerámica Pucará E.I.R.L.",
                "imagen_url": "",
                "especificaciones": {
                    "comunidad_artesanal": "Cochas Grande, Huancayo - Junín",
                    "tecnica": "Burilado tradicional a fuego y fondo quemado",
                    "diametro_cm": 15,
                    "horas_elaboracion": 18,
                    "patrimonio_cultural": "Declarado Patrimonio Cultural de la Nación"
                },
                "etiquetas": ["mate", "huancayo", "junin", "artesania"]
            }
        ]

        result = self.collection.insert_many(productos_demo)
        logger.info(f"[MongoDB] Catálogo poblado con {len(result.inserted_ids)} productos con esquemas flexibles.")
        return len(result.inserted_ids)

    def _format_doc(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        if not doc:
            return None
        doc_copy = dict(doc)
        if "_id" in doc_copy:
            doc_copy["_id"] = str(doc_copy["_id"])
        return doc_copy

    def obtener_todos(self, categoria: Optional[str] = None) -> List[Dict[str, Any]]:
        self.connect()
        query = {}
        if categoria and categoria.strip() and categoria != "TODAS":
            query["categoria"] = categoria
        cursor = self.collection.find(query).sort("precio", pymongo.ASCENDING)
        return [self._format_doc(doc) for doc in cursor]

    def obtener_por_id(self, producto_id: str) -> Optional[Dict[str, Any]]:
        self.connect()
        try:
            if ObjectId.is_valid(producto_id):
                doc = self.collection.find_one({"_id": ObjectId(producto_id)})
                if doc:
                    return self._format_doc(doc)
        except Exception:
            pass
        doc = self.collection.find_one({"codigo": producto_id})
        return self._format_doc(doc)

    def crear_producto(self, producto_doc: Dict[str, Any]) -> str:
        self.connect()
        if "_id" in producto_doc and isinstance(producto_doc["_id"], str) and not ObjectId.is_valid(producto_doc["_id"]):
            del producto_doc["_id"]
        result = self.collection.insert_one(producto_doc)
        return str(result.inserted_id)

    def actualizar_stock_atomico(self, producto_id: str, cantidad_a_descontar: int) -> bool:
        self.connect()
        query = {
            "$or": [
                {"codigo": producto_id},
                {"_id": ObjectId(producto_id)} if ObjectId.is_valid(producto_id) else {"codigo": producto_id}
            ],
            "stock": {"$gte": cantidad_a_descontar}
        }
        update = {"$inc": {"stock": -abs(cantidad_a_descontar)}}
        result = self.collection.update_one(query, update)
        return result.modified_count > 0

    def revertir_stock_atomico(self, producto_id: str, cantidad_a_reponer: int) -> bool:
        self.connect()
        query = {
            "$or": [
                {"codigo": producto_id},
                {"_id": ObjectId(producto_id)} if ObjectId.is_valid(producto_id) else {"codigo": producto_id}
            ]
        }
        update = {"$inc": {"stock": abs(cantidad_a_reponer)}}
        result = self.collection.update_one(query, update)
        return result.modified_count > 0

    def contar_productos(self) -> int:
        self.connect()
        return self.collection.count_documents({})

    # =========================================================================
    # PIPELINES DEL AGGREGATION FRAMEWORK (Unidad 3 del Sílabo UTP)
    # =========================================================================
    def pipeline_metricas_por_categoria(self) -> List[Dict[str, Any]]:
        """Demuestra $group, $sum, $avg, $min, $max, $project."""
        self.connect()
        pipeline = [
            {
                "$group": {
                    "_id": "$categoria",
                    "total_productos": {"$sum": 1},
                    "stock_acumulado": {"$sum": "$stock"},
                    "precio_promedio": {"$avg": "$precio"},
                    "precio_minimo": {"$min": "$precio"},
                    "precio_maximo": {"$max": "$precio"}
                }
            },
            {
                "$project": {
                    "_id": 0,
                    "categoria": "$_id",
                    "total_productos": 1,
                    "stock_acumulado": 1,
                    "precio_promedio": 1,
                    "precio_minimo": 1,
                    "precio_maximo": 1
                }
            },
            {"$sort": {"stock_acumulado": -1}}
        ]
        results = list(self.collection.aggregate(pipeline))
        for r in results:
            if "precio_promedio" in r and r["precio_promedio"] is not None:
                r["precio_promedio_soles"] = round(float(r["precio_promedio"]), 2)
        return results

    def pipeline_desenrollado_tallas(self) -> List[Dict[str, Any]]:
        """Demuestra $match, $unwind y $group sobre arreglos embebidos."""
        self.connect()
        pipeline = [
            {"$match": {"categoria": "Moda y Textil"}},
            {"$unwind": "$especificaciones.tallas_disponibles"},
            {
                "$group": {
                    "_id": "$especificaciones.tallas_disponibles",
                    "modelos_disponibles": {"$sum": 1},
                    "stock_asociado": {"$sum": "$stock"}
                }
            },
            {
                "$project": {
                    "_id": 0,
                    "talla": "$_id",
                    "modelos_disponibles": 1,
                    "stock_asociado": 1
                }
            },
            {"$sort": {"talla": 1}}
        ]
        return list(self.collection.aggregate(pipeline))

    def pipeline_alertas_inventario(self) -> List[Dict[str, Any]]:
        """Demuestra $match, $sort y cálculo condicional."""
        self.connect()
        pipeline = [
            {"$match": {"stock": {"$lte": 20}}},
            {
                "$project": {
                    "_id": 0,
                    "codigo": 1,
                    "nombre": 1,
                    "categoria": 1,
                    "stock": 1,
                    "precio": 1,
                    "vendedor": "$vendedor_razon_social"
                }
            },
            {"$sort": {"stock": 1}}
        ]
        return list(self.collection.aggregate(pipeline))
