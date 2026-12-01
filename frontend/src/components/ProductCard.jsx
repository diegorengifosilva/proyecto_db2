import React, { useState } from 'react';
import {
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Check,
  Building2,
  Sparkles,
  Laptop,
  Shirt,
  Coffee,
  Home,
  Palette,
  Package,
} from 'lucide-react';

export default function ProductCard({ producto, onAddToCart, userRole = 'admin', currentVendorRuc = null }) {
  const [showSpecs, setShowSpecs] = useState(false);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isAdmin = userRole === 'admin';
  const isVendedor = userRole === 'vendedor';
  const isOwnBrand = isVendedor && currentVendorRuc && producto.vendedor_ruc === currentVendorRuc;

  const handleAdd = () => {
    onAddToCart(producto);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const getCategoryStyle = (cat) => {
    switch (cat) {
      case 'Tecnología':
        return {
          badge: 'bg-blue-50 text-blue-700 border-blue-200',
          gradient: 'from-slate-800 via-blue-900 to-indigo-900',
          Icon: Laptop,
        };
      case 'Moda y Textil':
        return {
          badge: 'bg-rose-50 text-rose-700 border-rose-200',
          gradient: 'from-rose-700 via-pink-800 to-slate-900',
          Icon: Shirt,
        };
      case 'Alimentos y Gourmet':
        return {
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          gradient: 'from-emerald-800 via-amber-900 to-stone-900',
          Icon: Coffee,
        };
      case 'Hogar y Electrodomésticos':
        return {
          badge: 'bg-amber-50 text-amber-700 border-amber-200',
          gradient: 'from-amber-700 via-orange-800 to-slate-900',
          Icon: Home,
        };
      case 'Artesanías y Cultura':
        return {
          badge: 'bg-purple-50 text-purple-700 border-purple-200',
          gradient: 'from-purple-800 via-fuchsia-900 to-slate-900',
          Icon: Palette,
        };
      default:
        return {
          badge: 'bg-slate-50 text-slate-700 border-slate-200',
          gradient: 'from-slate-700 via-slate-800 to-slate-900',
          Icon: Package,
        };
    }
  };

  const catStyle = getCategoryStyle(producto.categoria);
  const FallbackIcon = catStyle.Icon;
  const hasImage = Boolean(producto.imagen_url) && !imgError;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group">
      <div>
        {/* Imagen del Producto (Local / URL con Fallback Offline-Safe) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          {hasImage ? (
            <img
              src={producto.imagen_url}
              alt={producto.nombre}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${catStyle.gradient} flex flex-col items-center justify-center p-4 text-white/90`}>
              <FallbackIcon className="w-12 h-12 opacity-85 mb-2" />
              <span className="text-[11px] font-bold tracking-wide uppercase opacity-80 text-center line-clamp-1">
                {producto.categoria}
              </span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 max-w-[75%]">
            <span className={`inline-block text-[10px] sm:text-[11px] font-bold px-2.5 py-1 rounded-full border shadow-sm backdrop-blur-md bg-white/95 truncate max-w-full ${catStyle.badge}`}>
              {producto.categoria}
            </span>
          </div>
          {isAdmin && (
            <div className="absolute bottom-2 right-2 bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-mono px-2 py-0.5 rounded">
              {producto.codigo}
            </div>
          )}
        </div>

        {/* Contenido Principal */}
        <div className="p-4 sm:p-5">
          <h3 className="font-bold text-sm sm:text-base text-slate-900 line-clamp-2 min-h-[2.5rem] group-hover:text-red-600 transition-colors">
            {producto.nombre}
          </h3>

          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
            {producto.descripcion}
          </p>

          {/* Vendedor */}
          <div className="flex items-center text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100 gap-1">
            <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{producto.vendedor_razon_social}</span>
            {isAdmin && (
              <span className="text-[10px] text-slate-400 font-mono shrink-0">
                ({producto.vendedor_ruc})
              </span>
            )}
          </div>

          {/* Acordeón de Especificaciones */}
          <button
            type="button"
            onClick={() => setShowSpecs(!showSpecs)}
            className="mt-3 w-full py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-1.5 text-purple-700 truncate">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {isAdmin ? 'Atributos Dinámicos NoSQL' : 'Especificaciones técnicas'}
              </span>
            </span>
            {showSpecs ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          {/* Panel Desplegable de Especificaciones */}
          {showSpecs && (
            <div className={`mt-2.5 p-3 rounded-xl text-xs overflow-x-auto border shadow-inner ${
              isAdmin
                ? 'bg-slate-900 text-slate-100 font-mono border-slate-800'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}>
              {isAdmin && (
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5 flex items-center justify-between gap-2">
                  <span>MongoDB: productos</span>
                  <span className="text-emerald-400">BSON Libre</span>
                </div>
              )}
              <div className="space-y-1">
                {producto.especificaciones &&
                  Object.entries(producto.especificaciones).map(([key, value]) => (
                    <div
                      key={key}
                      className={`flex flex-col sm:flex-row sm:justify-between gap-0.5 text-[11px] py-1 border-b last:border-b-0 ${
                        isAdmin ? 'border-slate-800' : 'border-slate-200/80'
                      }`}
                    >
                      <span className={isAdmin ? 'text-slate-400' : 'text-slate-500 capitalize'}>
                        {isAdmin ? `${key}:` : `${key.replace(/_/g, ' ')}:`}
                      </span>
                      <span className={`font-semibold sm:text-right break-words ${
                        isAdmin ? 'text-emerald-300' : 'text-slate-800'
                      }`}>
                        {Array.isArray(value)
                          ? value.join(', ')
                          : typeof value === 'object'
                          ? JSON.stringify(value)
                          : typeof value === 'boolean'
                          ? (value ? 'Sí' : 'No')
                          : String(value)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Precio en Soles y Botón de Compra */}
      <div className="p-4 sm:p-5 pt-0">
        <div className="flex items-end justify-between gap-2 mb-3">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Precio
            </span>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 whitespace-nowrap">
              <span className="text-xs sm:text-sm font-semibold text-red-600 mr-0.5">S/</span>
              {Number(producto.precio).toLocaleString('es-PE', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {isAdmin ? 'Stock NoSQL' : 'Disponibles'}
            </span>
            <span
              className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                producto.stock === 0
                  ? 'bg-rose-50 text-rose-700'
                  : producto.stock > 10
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {producto.stock > 0 ? `${producto.stock} und.` : 'Agotado'}
            </span>
          </div>
        </div>

        {isVendedor ? (
          <div
            className={`w-full py-2 px-3 rounded-xl font-bold text-xs text-center border ${
              isOwnBrand
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            {isOwnBrand ? '✔ Publicado por tu marca' : 'Catálogo de otra marca'}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={producto.stock <= 0}
            className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 ${
              producto.stock <= 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : added
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
                : 'bg-slate-900 hover:bg-red-600 text-white shadow-sm'
            }`}
          >
            {added ? (
              <>
                <Check className="w-4 h-4" />
                <span>¡Agregado al carrito!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>{producto.stock > 0 ? 'Agregar al carrito' : 'Sin stock'}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
