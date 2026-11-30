import React, { useState } from 'react';
import ProductCard from './ProductCard';
import { Search, PlusCircle, Filter, Database, Layers, CheckCircle2 } from 'lucide-react';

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
  userRole = 'admin'
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const productosFiltrados = productos.filter((p) => {
    const matchesSearch =
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.codigo.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Banner de Presentación Académica del Catálogo */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30 mb-4">
            <Layers className="w-3.5 h-3.5" />
            <span>Unidad 3: MongoDB BSON Engine • Esquemas Heterogéneos</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Catálogo Políglota de Productos Peruanos
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Cada producto almacena especificaciones técnicas radicalmente diferentes en documentos BSON dentro de MongoDB.
            Evita el antipatrón de tablas relacionales con columnas rígidas o nulas, permitiendo indexación y búsqueda instantánea.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
            <div className="flex items-center space-x-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Colección: <strong className="text-slate-200">productos</strong></span>
            </div>
            <div className="flex items-center space-x-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
              <span>Motor Relacional Activo: <strong className="text-slate-200">{systemStatus?.active_engine || 'Detectando...'}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        {/* Barra de Búsqueda */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, SKU o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
          />
        </div>

        {/* Botón para Crear Producto Dinámico (Solo Visible para Rol Admin / DBA) */}
        {userRole === 'admin' && (
          <button
            onClick={onOpenNuevoProducto}
            className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>Nuevo Producto Flexible (NoSQL)</span>
          </button>
        )}
      </div>

      {/* Píldoras de Categorías */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIAS.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoriaActiva(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              categoriaActiva === cat
                ? 'bg-red-600 text-white shadow-sm shadow-red-200'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grilla de Productos */}
      {productosFiltrados.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
          <Database className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No se encontraron productos</h3>
          <p className="text-xs text-slate-500 mt-1">Prueba seleccionando otra categoría o limpiando la búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productosFiltrados.map((producto) => (
            <ProductCard
              key={producto.codigo || producto._id}
              producto={producto}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}

