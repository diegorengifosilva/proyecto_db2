import React, { useState } from 'react';
import { ShoppingCart, Tag, ChevronDown, ChevronUp, Check, Building2, Cpu, Sparkles } from 'lucide-react';

export default function ProductCard({ producto, onAddToCart }) {
  const [showSpecs, setShowSpecs] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAddToCart(producto);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Tecnología':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Moda y Textil':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Alimentos y Gourmet':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Hogar y Electrodomésticos':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Artesanías y Cultura':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
      <div>
        {/* Imagen del Producto */}
        <div className="relative h-48 w-full overflow-hidden bg-slate-100">
          <img
            src={producto.imagen_url || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80"}
            alt={producto.nombre}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-3 left-3">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shadow-sm backdrop-blur-md bg-white/90 ${getCategoryColor(producto.categoria)}`}>
              {producto.categoria}
            </span>
          </div>
          <div className="absolute bottom-2 right-2 bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-mono px-2 py-0.5 rounded">
            {producto.codigo}
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="p-5">
          <h3 className="font-bold text-base text-slate-900 line-clamp-1 group-hover:text-red-600 transition-colors">
            {producto.nombre}
          </h3>

          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
            {producto.descripcion}
          </p>

          {/* Vendedor Relacional (RUC) */}
          <div className="flex items-center text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
            <Building2 className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
            <span className="truncate">{producto.vendedor_razon_social}</span>
            <span className="ml-1 text-[10px] text-slate-400 font-mono">({producto.vendedor_ruc})</span>
          </div>

          {/* Botón Acordeón de Atributos Flexibles NoSQL */}
          <button
            onClick={() => setShowSpecs(!showSpecs)}
            className="mt-3.5 w-full py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-between transition-colors"
          >
            <span className="flex items-center space-x-1.5 text-purple-700">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Atributos Dinámicos NoSQL</span>
            </span>
            {showSpecs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Panel Desplegable de Especificaciones BSON */}
          {showSpecs && (
            <div className="mt-2.5 p-3 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 shadow-inner">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5 flex items-center justify-between">
                <span>Colección MongoDB: productos</span>
                <span className="text-emerald-400">Esquema Libre</span>
              </div>
              <div className="space-y-1">
                {producto.especificaciones && Object.entries(producto.especificaciones).map(([key, value]) => (
                  <div key={key} className="flex flex-col sm:flex-row sm:justify-between text-[11px] py-0.5 border-b border-slate-800">
                    <span className="text-slate-400">{key}:</span>
                    <span className="text-emerald-300 font-semibold text-right">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Precio en Soles y Botón de Compra */}
      <div className="p-5 pt-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Precio</span>
            <div className="text-xl font-extrabold text-slate-900">
              <span className="text-sm font-semibold text-red-600 mr-0.5">S/</span>
              {producto.precio.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Stock NoSQL</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              producto.stock > 10 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}>
              {producto.stock} und.
            </span>
          </div>
        </div>

        <button
          onClick={handleAdd}
          disabled={producto.stock === 0}
          className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-sm ${
            added
              ? 'bg-emerald-600 text-white shadow-emerald-200'
              : producto.stock === 0
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700 text-white shadow-red-200 active:scale-[0.98]'
          }`}
        >
          {added ? (
            <>
              <Check className="w-4 h-4" />
              <span>¡Agregado al Carrito!</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              <span>Agregar al Carrito</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

