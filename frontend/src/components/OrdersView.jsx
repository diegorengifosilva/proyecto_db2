import React, { useState, useEffect } from 'react';
import { Database, FileText, ChevronRight, Eye, RefreshCw, X, Sparkles, Building2, User, CreditCard } from 'lucide-react';
import api from '../services/api';

export default function OrdersView({ activeEngine, onRefresh }) {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchPedidos = async () => {
    setLoading(true);
    try {
      const data = await api.getPedidos();
      setPedidos(data);
    } catch (err) {
      console.error("Error cargando pedidos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPedidos();
  }, [activeEngine]);

  const handleVerHibrido = async (pedidoId) => {
    setLoadingDetail(true);
    try {
      const fullData = await api.getPedidoCompletoHibrido(pedidoId);
      setSelectedPedido(fullData);
    } catch (err) {
      alert("Error al obtener consulta híbrida: " + err.message);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Informativo */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 mb-2">
            <Database className="w-3.5 h-3.5" />
            <span>Unidad 1: Tablas Relacionales (pedido, detalle_pedido, pago, cliente)</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Historial Transaccional de Pedidos</h2>
          <p className="text-xs text-slate-500 mt-1">
            Persistidos en el motor activo: <strong className="text-blue-600 font-bold">{activeEngine}</strong>.
            Garantizan consistencia ACID y aislamiento.
          </p>
        </div>

        <button
          onClick={fetchPedidos}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Tabla de Pedidos */}
      {loading ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-medium">Cargando transacciones desde {activeEngine}...</p>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No hay pedidos registrados en {activeEngine}</h3>
          <p className="text-xs text-slate-500 mt-1">
            Realiza una compra en el Catálogo NoSQL o ejecuta una prueba en el Laboratorio ACID.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">ID Pedido (PK)</th>
                  <th className="px-5 py-3">Cliente Relacional</th>
                  <th className="px-5 py-3">Fecha Transacción</th>
                  <th className="px-5 py-3">Total (PEN)</th>
                  <th className="px-5 py-3">Método y Pago</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Integración NoSQL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pedidos.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 font-bold font-mono text-slate-900">
                      #{p.id}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-800">{p.cliente?.nombre}</div>
                      <div className="text-slate-400 font-mono text-[10px]">{p.cliente?.email}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600 font-mono">
                      {p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '-'}
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-900 font-mono">
                      S/ {p.total.toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      {p.pago ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
                          {p.pago.metodo} (S/ {p.pago.monto.toFixed(2)})
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Sin comprobante</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px]">
                        {p.estado}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleVerHibrido(p.id)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 shadow-sm transition-all"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        <span>Ver Híbrido (SQL + Mongo)</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Detalle Híbrido (SQL + NoSQL Enriched) */}
      {selectedPedido && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Consulta Híbrida: Pedido #{selectedPedido.pedido_id}</h3>
                  <p className="text-xs text-slate-300">
                    Join en Capa de Aplicación: Tabla Relacional + Colección MongoDB
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPedido(null)}
                className="p-2 text-slate-400 hover:text-white rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Bloque Relacional */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block mb-2">
                  1. Datos Relacionales Estrictos ({activeEngine})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Cliente:</span>
                    <strong className="text-slate-800">{selectedPedido.cliente.nombre}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Email / Tel:</span>
                    <span className="text-slate-700">{selectedPedido.cliente.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Método de Pago:</span>
                    <strong className="text-emerald-700">{selectedPedido.pago?.metodo}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Total Transaccional:</span>
                    <strong className="text-slate-900 font-bold">S/ {selectedPedido.total.toFixed(2)}</strong>
                  </div>
                </div>
              </div>

              {/* Bloque NoSQL: Ítems con Atributos Flexibles */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 block">
                  2. Ítems Enriquecidos con Atributos Dinámicos de MongoDB
                </span>
                <div className="space-y-3">
                  {selectedPedido.detalles.map((det) => (
                    <div
                      key={det.detalle_id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{det.nombre_catalogo}</h4>
                          <span className="text-[11px] text-purple-600 font-bold">{det.categoria}</span>
                          <span className="text-[11px] text-slate-400 ml-2 font-mono">SKU: {det.producto_id}</span>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-xs text-slate-500">
                            {det.cantidad} x S/ {det.precio_unitario.toFixed(2)}
                          </div>
                          <div className="font-bold text-slate-900 text-sm">
                            S/ {det.subtotal.toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Especificaciones Embebidas de MongoDB */}
                      <div className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto">
                        <div className="text-[10px] text-emerald-400 font-bold mb-1">
                          ESPECIFICACIONES BSON (MongoDB 'productos.especificaciones'):
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                          {Object.entries(det.especificaciones_flexibles || {}).map(([k, v]) => (
                            <div key={k} className="flex justify-between border-b border-slate-800 py-0.5">
                              <span className="text-slate-400">{k}:</span>
                              <span className="text-purple-300 font-semibold">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 text-right">
              <button
                onClick={() => setSelectedPedido(null)}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800"
              >
                Cerrar Detalle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

