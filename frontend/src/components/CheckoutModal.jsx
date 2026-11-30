import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, ShieldAlert, ShieldCheck, CheckCircle2, AlertTriangle, ArrowRight, CreditCard, QrCode } from 'lucide-react';

export default function CheckoutModal({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  clientes,
  activeEngine,
  onProcessCheckout,
}) {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('YAPE');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactionResult, setTransactionResult] = useState(null);

  if (!isOpen) return null;

  // Cálculos tributarios peruanos
  const total = cart.reduce((acc, item) => acc + item.precio * item.quantity, 0);
  const subtotalSinIgv = total / 1.18;
  const igv18 = total - subtotalSinIgv;

  const defaultClientId = clientes.length > 0 ? clientes[0].id : 1;
  const currentClientId = selectedClientId || defaultClientId;

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setIsProcessing(true);
    setTransactionResult(null);

    const payload = {
      cliente_id: parseInt(currentClientId),
      items: cart.map(item => ({
        producto_id: item.codigo || item._id,
        cantidad: item.quantity
      })),
      metodo_pago: paymentMethod,
      simular_fallo: simulateFailure
    };

    try {
      const res = await onProcessCheckout(payload);
      setTransactionResult(res);
      if (res.status === 'COMMIT' && res.details?.success) {
        onClearCart();
      }
    } catch (err) {
      setTransactionResult({
        status: 'ERROR',
        details: { error: err.response?.data?.detail || err.message }
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white font-bold text-sm">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Carrito y Checkout Transaccional (ACID)</h2>
              <p className="text-xs text-slate-500">
                Motor Relacional: <strong className="text-slate-700">{activeEngine}</strong> • Moneda: <strong>Soles (PEN)</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Si ya hay un resultado de transacción */}
          {transactionResult ? (
            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
              {transactionResult.status === 'COMMIT' ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <div className="flex items-center space-x-2 text-emerald-700 font-bold text-base mb-2">
                    <CheckCircle2 className="w-6 h-6" />
                    <span>¡TRANSACCIÓN ACID COMPLETADA CON ÉXITO! (COMMIT)</span>
                  </div>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    La unidad lógica de trabajo se completó de manera indivisible. Se creó el registro en la tabla{' '}
                    <strong>pedido</strong> (ID #{transactionResult.details.pedido_id}), los registros en{' '}
                    <strong>detalle_pedido</strong> y el comprobante en <strong>pago</strong> dentro de{' '}
                    <strong>{transactionResult.details.engine}</strong>. Además, se descontó el stock en MongoDB.
                  </p>

                  <div className="mt-4 p-3 bg-white rounded-xl border border-emerald-200 font-mono text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Motor Relacional:</span>
                      <span className="font-bold">{transactionResult.details.engine}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">N° Pedido (PK):</span>
                      <span className="font-bold">#{transactionResult.details.pedido_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Método de Pago:</span>
                      <span className="font-bold">{transactionResult.details.metodo_pago}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Facturado:</span>
                      <span className="font-bold text-emerald-600">S/ {transactionResult.details.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900">
                  <div className="flex items-center space-x-2 text-rose-700 font-bold text-base mb-2">
                    <AlertTriangle className="w-6 h-6" />
                    <span>¡TRANSACCIÓN ABORTADA! (ROLLBACK ACID EJECUTADO)</span>
                  </div>
                  <p className="text-xs text-rose-800 leading-relaxed">
                    Se detectó un fallo simulado en la pasarela de pagos. Gracias al protocolo de transacciones ACID en{' '}
                    <strong>{activeEngine}</strong>, todas las inserciones fueron canceladas automáticamente. Ningún
                    pedido o cobro fantasma fue persistido, y el stock en MongoDB fue revertido íntegramente.
                  </p>
                  <div className="mt-4 p-3 bg-white rounded-xl border border-rose-200 font-mono text-xs text-rose-700">
                    <strong>Motivo del Rollback:</strong> {transactionResult.details?.error || 'Simulación de fallo'}
                  </div>
                </div>
              )}

              <button
                onClick={() => setTransactionResult(null)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-colors"
              >
                Volver al Carrito
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold">El carrito está vacío</p>
              <p className="text-xs mt-1">Agrega productos desde el catálogo NoSQL para iniciar una transacción.</p>
            </div>
          ) : (
            <>
              {/* Lista de Ítems */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Ítems del Catálogo NoSQL seleccionados
                </span>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.codigo || item._id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex-1 mr-3">
                        <div className="font-bold text-slate-800 line-clamp-1">{item.nombre}</div>
                        <div className="text-slate-400 font-mono text-[10px]">
                          SKU: {item.codigo} • S/ {item.precio.toFixed(2)} c/u
                        </div>
                      </div>

                      {/* Controles de Cantidad */}
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                          <button
                            onClick={() => onUpdateQuantity(item.codigo || item._id, item.quantity - 1)}
                            className="px-2 py-0.5 hover:bg-slate-200 text-slate-600 font-bold"
                          >
                            -
                          </button>
                          <span className="px-2 py-0.5 font-bold font-mono text-slate-800">{item.quantity}</span>
                          <button
                            onClick={() => onUpdateQuantity(item.codigo || item._id, item.quantity + 1)}
                            className="px-2 py-0.5 hover:bg-slate-200 text-slate-600 font-bold"
                          >
                            +
                          </button>
                        </div>
                        <div className="w-20 text-right font-bold text-slate-800 font-mono">
                          S/ {(item.precio * item.quantity).toFixed(2)}
                        </div>
                        <button
                          onClick={() => onRemoveItem(item.codigo || item._id)}
                          className="p-1 text-slate-300 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Selector de Cliente Relacional */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-700 block">
                  1. Cliente Comprador (Tabla Relacional 'cliente')
                </label>
                <select
                  value={currentClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                >
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} • {c.email} (ID #{c.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Métodos de Pago Peruanos */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  2. Método de Pago Peruano (Tabla Relacional 'pago')
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'YAPE', name: 'Yape QR', icon: QrCode, color: 'text-purple-600' },
                    { id: 'PLIN', name: 'Plin', icon: QrCode, color: 'text-cyan-600' },
                    { id: 'TARJETA_CREDITO_DEBITO', name: 'Tarjeta VISA/MC', icon: CreditCard, color: 'text-blue-600' },
                    { id: 'TRANSFERENCIA_BCP', name: 'BCP / Interbank', icon: ShoppingBag, color: 'text-amber-600' },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-1 ${
                          paymentMethod === m.id
                            ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${paymentMethod === m.id ? 'text-white' : m.color}`} />
                        <span className="text-[11px] font-bold">{m.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interruptor de Simulación de Fallo para Demostración Académica */}
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-amber-900 block">Simulación de Falla Bancaria</span>
                    <span className="text-[11px] text-amber-700">Demuestra la Atomicidad (Rollback total) ante el docente</span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>

              {/* Resumen Tributario Peruano */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal (Base Imponible):</span>
                  <span>S/ {subtotalSinIgv.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>IGV (18% Perú):</span>
                  <span>S/ {igv18.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total a Pagar:</span>
                  <span className="text-red-600">S/ {total.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer con Acción */}
        {!transactionResult && cart.length > 0 && (
          <div className="p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <button
              onClick={onClearCart}
              className="text-xs font-bold text-slate-400 hover:text-rose-600 transition-colors"
            >
              Vaciar Carrito
            </button>

            <button
              onClick={handleCheckout}
              disabled={isProcessing}
              className={`py-3 px-6 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all shadow-md ${
                simulateFailure
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-200'
                  : 'bg-red-600 hover:bg-red-700 text-white shadow-red-200'
              } active:scale-95`}
            >
              <span>{isProcessing ? 'Ejecutando Transacción ACID...' : 'Confirmar Pedido Transaccional'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

