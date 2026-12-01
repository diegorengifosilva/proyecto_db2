import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Sparkles, Lock, Building2 } from 'lucide-react';
import api from '../services/api';

const CATEGORY_SPEC_TEMPLATES = {
  Tecnología: [
    { key: 'procesador', value: '' },
    { key: 'memoria_ram_gb', value: '16' },
    { key: 'garantia_meses', value: '12' },
  ],
  'Moda y Textil': [
    { key: 'composicion', value: '100% Algodón Pima' },
    { key: 'tallas_disponibles', value: 'S, M, L, XL' },
    { key: 'colores_disponibles', value: 'Negro, Blanco' },
  ],
  'Alimentos y Gourmet': [
    { key: 'region_origen', value: 'Perú' },
    { key: 'peso_neto_gramos', value: '500' },
    { key: 'registro_sanitario', value: 'DIGESA-PE' },
  ],
  'Hogar y Electrodomésticos': [
    { key: 'potencia_watts', value: '1200' },
    { key: 'voltaje', value: '220V / 60Hz' },
    { key: 'garantia_meses', value: '12' },
  ],
  'Artesanías y Cultura': [
    { key: 'comunidad_artesanal', value: 'Cusco / Puno - Perú' },
    { key: 'material', value: 'Elaborado a mano' },
    { key: 'acabado', value: 'Tradicional' },
  ],
};

export default function NewProductModal({
  isOpen,
  onClose,
  vendedores = [],
  onProductCreated,
  currentUser,
}) {
  const isVendedor = currentUser?.role === 'vendedor';
  const defaultCategoria = isVendedor && currentUser?.vendedor?.categoria
    ? currentUser.vendedor.categoria
    : 'Tecnología';

  const [codigo, setCodigo] = useState('PROD-TEC-004');
  const [loadingSku, setLoadingSku] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState(defaultCategoria);
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('15');
  const [vendedorRuc, setVendedorRuc] = useState(
    isVendedor ? currentUser?.vendedor?.ruc || '' : vendedores[0]?.ruc || '20601234567'
  );
  const [imagenUrl, setImagenUrl] = useState('');
  const [specs, setSpecs] = useState(
    CATEGORY_SPEC_TEMPLATES[defaultCategoria] || CATEGORY_SPEC_TEMPLATES['Tecnología']
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Obtener SKU correlativo automático (no editable) cuando abre o cambia la categoría
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingSku(true);
    api
      .getNextSku(categoria)
      .then((res) => {
        if (!cancelled && res?.codigo) {
          setCodigo(res.codigo);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingSku(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, categoria]);

  // Sincronizar vendedor fijo si el usuario es Vendedor
  useEffect(() => {
    if (!isOpen) return;
    if (isVendedor && currentUser?.vendedor?.ruc) {
      setVendedorRuc(currentUser.vendedor.ruc);
      if (currentUser.vendedor.categoria && CATEGORY_SPEC_TEMPLATES[currentUser.vendedor.categoria]) {
        setCategoria(currentUser.vendedor.categoria);
        setSpecs(CATEGORY_SPEC_TEMPLATES[currentUser.vendedor.categoria].map((s) => ({ ...s })));
      }
    } else if (vendedores.length > 0 && !vendedorRuc) {
      setVendedorRuc(vendedores[0].ruc);
    }
  }, [isOpen, isVendedor, currentUser?.vendedor?.ruc]);

  if (!isOpen) return null;

  const handleCategoryChange = (newCat) => {
    setCategoria(newCat);
    const tpl = CATEGORY_SPEC_TEMPLATES[newCat];
    if (tpl) {
      setSpecs(tpl.map((item) => ({ ...item })));
    }
  };

  const handleAddSpec = () => {
    setSpecs([...specs, { key: '', value: '' }]);
  };

  const handleUpdateSpec = (index, field, value) => {
    const copy = [...specs];
    copy[index][field] = value;
    setSpecs(copy);
  };

  const handleRemoveSpec = (index) => {
    setSpecs(specs.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !precio) {
      setError('Nombre y precio son obligatorios.');
      return;
    }

    setLoading(true);
    setError(null);

    const especificacionesObj = {};
    specs.forEach((s) => {
      const k = s.key.trim();
      const v = s.value.trim();
      if (k && v) {
        // Si el campo es de arreglos (ej. tallas o colores), convertir a lista BSON real
        if (k.includes('tallas') || k.includes('colores')) {
          especificacionesObj[k] = v.split(',').map((x) => x.trim()).filter(Boolean);
        } else if (!Number.isNaN(Number(v)) && v !== '') {
          especificacionesObj[k] = Number(v);
        } else {
          especificacionesObj[k] = v;
        }
      }
    });

    const payload = {
      codigo,
      nombre: nombre.trim(),
      descripcion:
        descripcion.trim() || `Producto de ${categoria} registrado en el catálogo NoSQL (MongoDB).`,
      categoria,
      precio: parseFloat(precio),
      stock: parseInt(stock, 10) || 10,
      vendedor_ruc: isVendedor ? currentUser?.vendedor?.ruc : vendedorRuc,
      imagen_url: imagenUrl.trim() || '',
      especificaciones: especificacionesObj,
      etiquetas: [categoria.toLowerCase(), 'peru', 'marketplace'],
    };

    try {
      await api.crearProducto(payload);
      setNombre('');
      setDescripcion('');
      setPrecio('');
      setStock('15');
      setImagenUrl('');
      onProductCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">
                {isVendedor ? 'Publicar Producto de Mi Marca' : 'Registrar Producto con Esquema Libre'}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Colección MongoDB: productos (Documento BSON con SKU automático)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1 mb-1">
                <span>Código SKU</span>
                <span className="text-[10px] font-semibold text-slate-400">(Automático)</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={loadingSku ? 'Generando...' : codigo}
                  readOnly
                  disabled
                  className="w-full pl-3 pr-8 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-600 cursor-not-allowed select-none"
                />
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Tecnología">Tecnología</option>
                <option value="Moda y Textil">Moda y Textil</option>
                <option value="Alimentos y Gourmet">Alimentos y Gourmet</option>
                <option value="Hogar y Electrodomésticos">Hogar y Electrodomésticos</option>
                <option value="Artesanías y Cultura">Artesanías y Cultura</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Nombre del Producto</label>
            <input
              type="text"
              placeholder="Ej: iPhone 15 Pro 256GB Titanio"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Precio (S/)</label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                placeholder="150.00"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Stock Disponible</label>
              <input
                type="number"
                min="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                required
              />
            </div>
          </div>

          {/* Vendedor Relacional: Bloqueado si es cuenta Vendedor; seleccionable si es DBA */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Vendedor Relacional (Tabla SQL `vendedor` · RUC)
            </label>
            {isVendedor ? (
              <div className="px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate">
                  <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {currentUser?.vendedor?.razon_social} (RUC: {currentUser?.vendedor?.ruc})
                  </span>
                </span>
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              </div>
            ) : (
              <select
                value={vendedorRuc}
                onChange={(e) => setVendedorRuc(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {vendedores.map((v) => (
                  <option key={v.id} value={v.ruc}>
                    {v.razon_social} (RUC: {v.ruc})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Atributos Flexibles Dinámicos (NoSQL) */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-purple-700 block">
                Atributos Dinámicos Flexibles (Subdocumento BSON)
              </label>
              <button
                type="button"
                onClick={handleAddSpec}
                className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Campo</span>
              </button>
            </div>

            <div className="space-y-2">
              {specs.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Clave (ej. procesador, talla)"
                    value={s.key}
                    onChange={(e) => handleUpdateSpec(idx, 'key', e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Valor (ej. Intel i7, S, M, L)"
                    value={s.value}
                    onChange={(e) => handleUpdateSpec(idx, 'value', e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveSpec(idx)}
                    className="p-1.5 text-slate-300 hover:text-rose-500 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || loadingSku}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-60"
            >
              {loading ? 'Guardando en MongoDB...' : 'Guardar Producto en MongoDB'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
