import React, { useState } from 'react';
import { X, Plus, Trash2, Sparkles, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function NewProductModal({ isOpen, onClose, vendedores, onProductCreated }) {
  if (!isOpen) return null;

  const [codigo, setCodigo] = useState(`PROD-USR-${Math.floor(Math.random() * 900) + 100}`);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('Tecnología');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('10');
  const [vendedorRuc, setVendedorRuc] = useState(vendedores[0]?.ruc || '20601234567');
  const [imagenUrl, setImagenUrl] = useState('');

  // Atributos dinámicos NoSQL (Key-Value pairs)
  const [specs, setSpecs] = useState([
    { key: 'garantia', value: '12 meses' },
    { key: 'origen', value: 'Perú' },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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
    if (!nombre || !precio) {
      setError("Nombre y precio son obligatorios.");
      return;
    }

    setLoading(true);
    setError(null);

    // Convertir lista de specs a objeto plano BSON
    const especificacionesObj = {};
    specs.forEach((s) => {
      if (s.key.trim()) {
        especificacionesObj[s.key.trim()] = s.value.trim();
      }
    });

    const payload = {
      codigo,
      nombre,
      descripcion: descripcion || "Producto registrado mediante formulario NoSQL dinámico.",
      categoria,
      precio: parseFloat(precio),
      stock: parseInt(stock) || 10,
      vendedor_ruc: vendedorRuc,
      imagen_url: imagenUrl || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80",
      especificaciones: especificacionesObj,
      etiquetas: [categoria.toLowerCase(), "peru", "marketplace"]
    };

    try {
      await api.crearProducto(payload);
      onProductCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold">Registrar Producto con Esquema Libre</h3>
              <p className="text-xs text-slate-300">Colección MongoDB: productos (Documentos BSON)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Código SKU</label>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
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
              placeholder="Ej: Mochila de Cuero Vacuno Trujillano"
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
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Vendedor Relacional (RUC)</label>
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
                className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Campo</span>
              </button>
            </div>

            <div className="space-y-2">
              {specs.map((s, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Clave (ej. procesador, talla)"
                    value={s.key}
                    onChange={(e) => handleUpdateSpec(idx, 'key', e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Valor (ej. Intel i7, L, 100% Pima)"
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

          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              {loading ? "Guardando en MongoDB..." : "Guardar Producto en MongoDB"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

