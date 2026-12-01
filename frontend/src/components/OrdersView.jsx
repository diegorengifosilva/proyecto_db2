import React, { useState, useEffect } from 'react';
import {
  Database,
  FileText,
  RefreshCw,
  X,
  Sparkles,
  MapPin,
  Package,
  CreditCard,
  Receipt,
  Copy,
  Check,
  Code2,
} from 'lucide-react';
import api from '../services/api';

export default function OrdersView({ activeEngine, currentUser }) {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showRawDocId, setShowRawDocId] = useState(null);
  const [copiedSku, setCopiedSku] = useState(null);

  const userRole = currentUser?.role || 'admin';
  const isAdmin = userRole === 'admin';
  const activeClientId = !isAdmin ? currentUser?.cliente?.id : null;

  const fetchPedidos = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await api.getPedidos(activeClientId);
      setPedidos(data);
    } catch (err) {
      console.error('Error cargando pedidos:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchPedidos(false);
    const timer = setInterval(() => fetchPedidos(true), 5000);
    return () => clearInterval(timer);
  }, [activeEngine, userRole, activeClientId]);

  const handleVerDetalle = async (pedidoId) => {
    setLoadingDetail(true);
    try {
      const fullData = await api.getPedidoCompletoHibrido(pedidoId);
      setSelectedPedido(fullData);
    } catch (err) {
      alert('Error al obtener detalle del pedido: ' + err.message);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Banner Informativo (Diferenciado por Rol) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          {isAdmin ? (
            <>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200 mb-2">
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span>Unidad 1: Tablas Relacionales (pedido, detalle_pedido, pago, cliente)</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Historial Transaccional de Pedidos
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Persistidos en el motor activo:{' '}
                <strong className="text-blue-600 font-bold">{activeEngine}</strong>. Vista global DBA de todos los clientes y regiones.
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-bold border border-red-200 mb-2">
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span>Cuenta: {currentUser?.nombre} · {currentUser?.region || 'LIMA'}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Mis Pedidos y Comprobantes
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Revisa el historial de tus compras confirmadas y el detalle de cada producto adquirido.
              </p>
            </>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Actualización automática</span>
        </div>
      </div>

      {/* Lista / Tabla de Pedidos */}
      {loading ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-medium">
            {isAdmin ? `Cargando transacciones desde ${activeEngine}...` : 'Cargando tus pedidos...'}
          </p>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-300 px-4">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">
            {isAdmin
              ? `No hay pedidos registrados en ${activeEngine}`
              : 'Aún no tienes pedidos registrados'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {isAdmin
              ? 'Realiza una compra en el Catálogo NoSQL o ejecuta una prueba en el Laboratorio ACID.'
              : 'Explora la tienda y agrega productos a tu carrito para realizar tu primera compra.'}
          </p>
        </div>
      ) : (
        <>
          {/* Vista Tarjetas para Móvil (< md) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {pedidos.map((p, idx) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-sm text-slate-900">
                      {isAdmin ? `Pedido #${p.id}` : `Compra #${pedidos.length - idx}`}
                    </span>
                    <span className="inline-flex px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
                      {p.estado}
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-red-600">
                    S/ {Number(p.total).toFixed(2)}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  {isAdmin && (
                    <div className="font-bold text-slate-800">{p.cliente?.nombre}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                      <MapPin className="w-3 h-3 text-red-500" />
                      {p.region || 'LIMA'}
                    </span>
                    {p.pago && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                        <CreditCard className="w-3 h-3" />
                        {p.pago.metodo}
                      </span>
                    )}
                    {isAdmin && p.usuario_registro && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-mono font-semibold">
                        @{p.usuario_registro.usuario}
                      </span>
                    )}
                    <span className="font-mono">
                      {p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '-'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleVerDetalle(p.id)}
                  disabled={loadingDetail}
                  className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  {isAdmin ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      <span>Ver Híbrido (SQL + Mongo)</span>
                    </>
                  ) : (
                    <>
                      <Receipt className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Ver Detalle del Pedido</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* Vista Tabla para Tablet / Desktop (>= md) */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    {isAdmin && <th className="px-4 py-3 whitespace-nowrap">ID (PK)</th>}
                    {isAdmin && <th className="px-4 py-3 whitespace-nowrap">Cliente</th>}
                    {isAdmin && <th className="px-4 py-3 whitespace-nowrap">Usuario</th>}
                    <th className="px-4 py-3 whitespace-nowrap">Región</th>
                    <th className="px-4 py-3 whitespace-nowrap">Fecha</th>
                    <th className="px-4 py-3 whitespace-nowrap">Total (PEN)</th>
                    <th className="px-4 py-3 whitespace-nowrap">Pago</th>
                    <th className="px-4 py-3 whitespace-nowrap">Estado</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">
                      {isAdmin ? 'Integración NoSQL' : 'Detalle'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pedidos.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      {isAdmin && (
                        <td className="px-4 py-3.5 font-bold font-mono text-slate-900 whitespace-nowrap">
                          #{p.id}
                        </td>
                      )}
                      {isAdmin && (
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-800">{p.cliente?.nombre}</div>
                          <div className="text-slate-400 font-mono text-[10px]">
                            {p.cliente?.email}
                          </div>
                        </td>
                      )}
                      {isAdmin && (
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {p.usuario_registro ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-mono font-bold text-[11px]">
                              @{p.usuario_registro.usuario}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">sistema</span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          (p.region || 'LIMA').toUpperCase() === 'LIMA'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          <MapPin className="w-2.5 h-2.5" />
                          {p.region || 'LIMA'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 font-mono whitespace-nowrap">
                        {p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 font-mono whitespace-nowrap">
                        S/ {Number(p.total).toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {p.pago ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
                            {p.pago.metodo}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Pendiente</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px]">
                          {p.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleVerDetalle(p.id)}
                          disabled={loadingDetail}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all"
                        >
                          {isAdmin ? (
                            <>
                              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                              <span>Ver Híbrido</span>
                            </>
                          ) : (
                            <>
                              <Receipt className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Ver Detalle</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal de Detalle (Adaptado por Rol: Híbrido DBA vs Comprobante Cliente) */}
      {selectedPedido && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setSelectedPedido(null)}
        >
          <div
            className="bg-white w-full max-w-3xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white shrink-0">
                  {isAdmin ? <Sparkles className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold truncate">
                    {isAdmin
                      ? `Consulta Híbrida: Pedido #${selectedPedido.pedido_id}`
                      : `Resumen del Pedido #${selectedPedido.pedido_id}`}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                    {isAdmin
                      ? 'Join en Capa de Aplicación: Tabla Relacional + Colección MongoDB'
                      : 'Comprobante de compra y especificaciones de tus productos'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPedido(null)}
                className="p-2 text-slate-400 hover:text-white rounded-full transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* Bloque Cabecera */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block mb-2.5">
                  {isAdmin
                    ? `1. Datos Relacionales Estrictos (${activeEngine})`
                    : 'Datos del Comprobante'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Cliente:</span>
                    <strong className="text-slate-800">{selectedPedido.cliente.nombre}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-slate-400 block text-[10px]">Correo:</span>
                    <span className="text-slate-700 break-all">{selectedPedido.cliente.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Método de Pago:</span>
                    <strong className="text-emerald-700">{selectedPedido.pago?.metodo || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Total Pagado:</span>
                    <strong className="text-slate-900 font-bold">
                      S/ {Number(selectedPedido.total).toFixed(2)}
                    </strong>
                  </div>
                  {selectedPedido.usuario_registro && (
                    <div className="sm:col-span-2 lg:col-span-4 pt-2 border-t border-blue-200/70 flex items-center gap-2 text-[11px]">
                      <span className="text-slate-500">Registrado por usuario:</span>
                      <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold">
                        @{selectedPedido.usuario_registro.usuario}
                      </span>
                      <span className="text-slate-400">
                        ({selectedPedido.usuario_registro.administrador ? 'administrador = 1' : 'administrador = 0'})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Ítems */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 block">
                  {isAdmin
                    ? '2. Ítems Enriquecidos con Atributos Dinámicos de MongoDB'
                    : 'Productos Incluidos'}
                </span>
                <div className="space-y-3">
                  {selectedPedido.detalles.map((det) => (
                    <div
                      key={det.detalle_id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{det.nombre_catalogo}</h4>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-purple-600 font-bold">
                              {det.categoria}
                            </span>
                            {isAdmin && (
                              <span className="text-[11px] text-slate-400 font-mono">
                                SKU: {det.producto_id}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="sm:text-right font-mono">
                          <div className="text-xs text-slate-500">
                            {det.cantidad} x S/ {Number(det.precio_unitario).toFixed(2)}
                          </div>
                          <div className="font-bold text-slate-900 text-sm">
                            S/ {Number(det.subtotal).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {det.especificaciones_flexibles &&
                        Object.keys(det.especificaciones_flexibles).length > 0 && (
                          <div className={`p-3 rounded-xl text-[11px] overflow-x-auto ${
                            isAdmin
                              ? 'bg-slate-900 text-slate-200 font-mono'
                              : 'bg-white text-slate-700 border border-slate-200'
                          }`}>
                            {isAdmin && (
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-800">
                                <span className="text-[10px] text-emerald-400 font-bold">
                                  DOCUMENTO MONGODB (productos.codigo = &quot;{det.producto_id}&quot;)
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(`db.productos.findOne({ codigo: "${det.producto_id}" })`);
                                      setCopiedSku(det.producto_id);
                                      setTimeout(() => setCopiedSku(null), 1600);
                                    }}
                                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold inline-flex items-center gap-1"
                                  >
                                    {copiedSku === det.producto_id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                    <span>{copiedSku === det.producto_id ? 'Copiado' : 'Query Compass'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowRawDocId((prev) =>
                                        prev === det.detalle_id ? null : det.detalle_id
                                      )
                                    }
                                    className="px-2 py-0.5 rounded bg-purple-700 hover:bg-purple-600 text-white text-[10px] font-bold inline-flex items-center gap-1"
                                  >
                                    <Code2 className="w-3 h-3" />
                                    <span>{showRawDocId === det.detalle_id ? 'Vista Tabla' : 'Ver JSON BSON'}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                            {isAdmin && showRawDocId === det.detalle_id ? (
                              <pre className="text-[11px] text-emerald-300 overflow-x-auto leading-relaxed">
                                {JSON.stringify(
                                  {
                                    codigo: det.producto_id,
                                    nombre: det.nombre_catalogo,
                                    categoria: det.categoria,
                                    especificaciones: det.especificaciones_flexibles,
                                  },
                                  null,
                                  2
                                )}
                              </pre>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                                {Object.entries(det.especificaciones_flexibles).map(([k, v]) => (
                                  <div
                                    key={k}
                                    className={`flex justify-between gap-2 border-b py-0.5 ${
                                      isAdmin ? 'border-slate-800' : 'border-slate-100'
                                    }`}
                                  >
                                    <span className={isAdmin ? 'text-slate-400' : 'text-slate-500 capitalize'}>
                                      {isAdmin ? `${k}:` : `${k.replace(/_/g, ' ')}:`}
                                    </span>
                                    <span className={`font-semibold text-right ${
                                      isAdmin ? 'text-purple-300' : 'text-slate-800'
                                    }`}>
                                      {Array.isArray(v) ? v.join(', ') : String(v)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 text-right">
              <button
                type="button"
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
