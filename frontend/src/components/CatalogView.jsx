import React, { useState } from 'react';
import ProductCard from './ProductCard';
import { Search, PlusCircle, Database, Layers, MapPin, ShieldCheck, Terminal, Copy, Check, Store } from 'lucide-react';

const CATEGORIAS = [
  'TODAS',
  'Tecnología',
  'Moda y Textil',
  'Alimentos y Gourmet',
  'Hogar y Electrodomésticos',
  'Artesanías y Cultura',
];

export default function CatalogView({
  productos,
  categoriaActiva,
  setCategoriaActiva,
  onAddToCart,
  onOpenNuevoProducto,
  systemStatus,
  currentUser,
  onOpenInTerminal,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyMyBrand, setOnlyMyBrand] = useState(false);
  const [copiedQuery, setCopiedQuery] = useState(false);
  const userRole = currentUser?.role || 'admin';
  const isAdmin = userRole === 'admin';
  const isVendedor = userRole === 'vendedor';

  // Construye el filtro MongoDB nativo equivalente a la búsqueda actual (para Compass o Terminal)
  const buildMongoFilterObj = () => {
    const filter = {};
    if (categoriaActiva && categoriaActiva !== 'TODAS') {
      filter.categoria = categoriaActiva;
    }
    const q = searchTerm.trim();
    if (q) {
      filter.$or = [
        { nombre: { $regex: q, $options: 'i' } },
        { codigo: { $regex: q, $options: 'i' } },
        { descripcion: { $regex: q, $options: 'i' } },
      ];
    }
    return filter;
  };

  const mongoFilterJson = JSON.stringify(buildMongoFilterObj());
  const mongoNativeCommand = `db.productos.find(${mongoFilterJson}).sort({ precio: 1 })`;

  const handleCopyMongoQuery = () => {
    navigator.clipboard.writeText(mongoNativeCommand);
    setCopiedQuery(true);
    setTimeout(() => setCopiedQuery(false), 1800);
  };

  const productosFiltrados = productos.filter((p) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      p.nombre.toLowerCase().includes(q) ||
      p.descripcion.toLowerCase().includes(q) ||
      p.codigo.toLowerCase().includes(q);
    const matchesBrand =
      !isVendedor || !onlyMyBrand || p.vendedor_ruc === currentUser?.vendedor?.ruc;
    return matchesSearch && matchesBrand;
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Banner Hero (Adaptado según Rol: DBA vs Cliente) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-72 h-72 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          {isAdmin ? (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] sm:text-xs font-bold border border-emerald-500/30 mb-3 sm:mb-4">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Unidad 3: MongoDB BSON Engine • Esquemas Heterogéneos</span>
              </div>
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
                Catálogo Políglota de Productos Peruanos
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                Cada producto almacena especificaciones técnicas radicalmente diferentes en documentos BSON dentro de MongoDB.
                Las imágenes se referencian mediante rutas locales ligeras (<code className="font-mono text-emerald-300">imagen_url</code>) sin inflar la base de datos con BLOBs.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-mono text-slate-300">
                <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span>Colección: <strong className="text-white">productos</strong></span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  <span>Motor SQL: <strong className="text-white">{systemStatus?.active_engine || 'Detectando...'}</strong></span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className={`w-2 h-2 rounded-full ${systemStatus?.nosql_is_mock ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                  <span>MongoDB: <strong className="text-white">{systemStatus?.nosql_is_mock ? 'Mock' : 'Físico (27017)'}</strong></span>
                </div>
              </div>
            </>
          ) : isVendedor ? (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] sm:text-xs font-bold border border-emerald-400/30 mb-3 sm:mb-4">
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span>Portal de Vendedor • {currentUser?.vendedor?.razon_social} (RUC: {currentUser?.vendedor?.ruc})</span>
              </div>
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
                Gestiona los Productos de tu Marca
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                Publica nuevos productos con atributos técnicos personalizados en MongoDB vinculados automáticamente al RUC de tu empresa en la base relacional.
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 text-rose-200 text-[11px] sm:text-xs font-bold border border-red-400/30 mb-3 sm:mb-4">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>Hola, {currentUser?.nombre || 'Cliente'} • Envíos a {currentUser?.region || 'LIMA'}</span>
              </div>
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
                Lo mejor del Perú directo a tu puerta
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                Descubre tecnología, algodón Pima, baby alpaca, café de especialidad, cacao Chuncho y artesanía peruana con pagos seguros por Yape, Plin o tarjeta.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[11px] sm:text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Compra protegida con comprobante electrónico (IGV 18%)
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Barra de Búsqueda y Acción Admin */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={isAdmin ? 'Buscar por nombre, SKU o descripción...' : '¿Qué producto peruano estás buscando?'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
          />
        </div>

        {(isAdmin || isVendedor) && (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {isVendedor && (
              <button
                type="button"
                onClick={() => setOnlyMyBrand((prev) => !prev)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                  onlyMyBrand
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {onlyMyBrand ? 'Viendo solo mi marca' : 'Filtrar solo mi marca'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNuevoProducto}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{isVendedor ? 'Publicar Producto de Mi Marca' : 'Nuevo Producto Flexible (NoSQL)'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Píldoras de Categorías (scroll horizontal suave en móvil) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {CATEGORIAS.map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => setCategoriaActiva(cat)}
            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
              categoriaActiva === cat
                ? 'bg-red-600 text-white shadow-sm shadow-red-200'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Inspector en Vivo de Consulta MongoDB (Solo Admin DBA) */}
      {isAdmin && (
        <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold text-emerald-400">
              <Terminal className="w-3.5 h-3.5 shrink-0" />
              <span>Consulta MongoDB equivalente (ejecutable aquí o en Compass / mongosh)</span>
            </div>
            <div className="font-mono text-xs text-slate-200 overflow-x-auto whitespace-nowrap pb-0.5">
              {mongoNativeCommand}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMongoQuery}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border border-slate-700 transition-colors"
            >
              {copiedQuery ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedQuery ? 'Copiado' : 'Copiar para Compass'}</span>
            </button>
            {onOpenInTerminal && (
              <button
                type="button"
                onClick={() =>
                  onOpenInTerminal({
                    mode: 'mongodb',
                    mongo_operation: 'find',
                    query: JSON.stringify(buildMongoFilterObj(), null, 2),
                  })
                }
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Ejecutar en Terminal</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grilla Responsiva de Productos */}
      {productosFiltrados.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-300 px-4">
          <Database className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No se encontraron productos</h3>
          <p className="text-xs text-slate-500 mt-1">
            Prueba seleccionando otra categoría o limpiando el buscador.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {productosFiltrados.map((producto) => (
            <ProductCard
              key={producto.codigo || producto._id}
              producto={producto}
              onAddToCart={onAddToCart}
              userRole={userRole}
              currentVendorRuc={currentUser?.vendedor?.ruc}
            />
          ))}
        </div>
      )}
    </div>
  );
}
