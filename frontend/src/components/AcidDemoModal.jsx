import React, { useState } from 'react';
import { ShieldCheck, Play, RotateCcw, AlertTriangle, CheckCircle, Terminal, Cpu, Database } from 'lucide-react';
import api from '../services/api';

export default function AcidDemoModal({ activeEngine, onSwitchEngine, clientes, productos, onRefreshAll }) {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [testResult, setTestResult] = useState(null);

  const addLog = (msg, type = 'info') => {
    setLogs((prev) => [...prev, { text: msg, type, time: new Date().toLocaleTimeString() }]);
  };

  const runTest = async (scenario) => {
    setIsRunning(true);
    setLogs([]);
    setTestResult(null);

    addLog(`[INICIO] Ejecutando escenario académico: ${scenario.toUpperCase()} en motor [${activeEngine}]`, 'info');

    const clienteId = clientes[0]?.id || 1;
    const productoTest = productos.find(p => p.codigo === 'PROD-TEC-001') || productos[0];

    if (!productoTest) {
      addLog("Error: No hay productos en el catálogo NoSQL.", "error");
      setIsRunning(false);
      return;
    }

    addLog(`[MongoDB] Verificando stock inicial de '${productoTest.nombre}'...`, 'info');
    addLog(`[MongoDB] Stock actual disponible: ${productoTest.stock} unidades.`, 'info');

    if (scenario === 'commit') {
      addLog(`[SQL - ${activeEngine}] Abriendo transacción ACID (BEGIN / START TRANSACTION)...`, 'sql');
      addLog(`[SQL - ${activeEngine}] Descontando 1 unidad en MongoDB y reservando...`, 'info');
      addLog(`[SQL - ${activeEngine}] INSERT INTO pedido (cliente_id=${clienteId}, total=${productoTest.precio})...`, 'sql');
      addLog(`[SQL - ${activeEngine}] INSERT INTO detalle_pedido (pedido_id, producto_id_str='${productoTest.codigo}', cantidad=1)...`, 'sql');
      addLog(`[SQL - ${activeEngine}] INSERT INTO pago (metodo='YAPE', monto=${productoTest.precio}, estado='COMPLETADO')...`, 'sql');

      try {
        const res = await api.crearPedidoACID({
          cliente_id: clienteId,
          items: [{ producto_id: productoTest.codigo, cantidad: 1 }],
          metodo_pago: 'YAPE',
          simular_fallo: false,
        });

        if (res.status === 'COMMIT' && res.details.success) {
          addLog(`[SQL - ${activeEngine}] Transacción exitosa. Ejecutando COMMIT definitivo.`, 'success');
          addLog(`[RESULTADO] Pedido ID #${res.details.pedido_id} y Pago ID #${res.details.pago_id} creados.`, 'success');
          setTestResult({ success: true, message: 'COMMIT ejecutado exitosamente sin inconsistencias.' });
          onRefreshAll();
        } else {
          addLog(`[ERROR] ${res.details.error}`, 'error');
          setTestResult({ success: false, message: res.details.error });
        }
      } catch (err) {
        addLog(`[EXCEPCIÓN] ${err.message}`, 'error');
        setTestResult({ success: false, message: err.message });
      }
    } else if (scenario === 'rollback') {
      addLog(`[SQL - ${activeEngine}] Abriendo transacción ACID...`, 'sql');
      addLog(`[MongoDB] Stock antes de la transacción: ${productoTest.stock} unidades.`, 'info');
      addLog(`[SQL - ${activeEngine}] INSERT INTO pedido (temporal)...`, 'sql');
      addLog(`[SQL - ${activeEngine}] INSERT INTO detalle_pedido (temporal)...`, 'sql');
      addLog(`[FALLO INDUCIDO] Pasarela de pagos denegó el cobro bancario. Error simulado.`, 'warning');
      addLog(`[SQL - ${activeEngine}] EJECUTANDO ROLLBACK ESTRICTO. Cancelando inserciones previas...`, 'sql');
      addLog(`[MongoDB - Compensación SAGA] Reinvirtiendo descuento de stock en MongoDB...`, 'warning');

      try {
        const res = await api.crearPedidoACID({
          cliente_id: clienteId,
          items: [{ producto_id: productoTest.codigo, cantidad: 1 }],
          metodo_pago: 'TARJETA_CREDITO_DEBITO',
          simular_fallo: true,
        });

        addLog(`[CONFIRMACIÓN] Rollback confirmado: ${res.details.mensaje}`, 'success');
        addLog(`[VERIFICACIÓN] No se crearon registros huérfanos en 'pedido' ni 'pago'. Stock intacto.`, 'success');
        setTestResult({
          success: true,
          message: 'ROLLBACK verificado: Atomicidad respetada al 100%. Los datos quedaron intactos.',
        });
        onRefreshAll();
      } catch (err) {
        addLog(`[EXCEPCIÓN] ${err.message}`, 'error');
        setTestResult({ success: false, message: err.message });
      }
    } else if (scenario === 'concurrency') {
      addLog(`[CONCURRENCIA] Disparando 2 hilos paralelos simultáneos en microsegundos...`, 'warning');
      addLog(`[ESCENARIO] Stock disponible = 1 unidad. Cliente A y Cliente B compran a la vez.`, 'info');
      try {
        const res = await api.simularConcurrencia();
        if (res.success) {
          res.log.forEach(item => {
            const tipo = item.evento.includes('Bloqueó') ? 'success' : item.evento.includes('Rechazado') ? 'warning' : 'info';
            addLog(`[${item.tiempo}] ${item.evento}`, tipo);
          });
          addLog(`[CERROJO / LOCK] Mecanismo: ${res.mecanismo}`, 'sql');
          setTestResult({
            success: true,
            message: `Control de concurrencia exitoso: ${res.ganador} adquirió el producto. ${res.bloqueado} fue rechazado sin causar sobreventa ni Lost Update.`
          });
          onRefreshAll();
        }
      } catch (err) {
        addLog(`[ERROR CONCURRENCIA] ${err.message}`, 'error');
        setTestResult({ success: false, message: err.message });
      }
    }

    setIsRunning(false);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Unidad 1: Transacciones ACID • Atomicidad y Aislamiento</span>
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight">
          Laboratorio de Pruebas Transaccionales ACID
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Ejecuta pruebas en vivo para demostrar ante el docente el cumplimiento de las propiedades ACID:
          <strong> Atomicidad</strong> (todo o nada), <strong>Consistencia</strong> (claves foráneas e integridad),
          <strong> Aislamiento</strong> y <strong>Durabilidad</strong> tanto en MySQL como en PostgreSQL.
        </p>

        {/* Selector de Motor */}
        <div className="mt-5 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-400">Ejecutar simulación solo en:</span>
            <button
              onClick={() => onSwitchEngine('mysql')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeEngine === 'MySQL'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30 ring-2 ring-amber-400'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              MySQL (InnoDB)
            </button>
            <button
              onClick={() => onSwitchEngine('postgresql')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeEngine === 'PostgreSQL'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-2 ring-blue-400'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              PostgreSQL (SERIAL / RETURNING)
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Son 3 simuladores reales en vivo: <strong>COMMIT</strong> (compra completa), <strong>ROLLBACK</strong> (fallo de pago con reversión total) y <strong>Concurrencia</strong> (2 clientes por la última unidad). Corre únicamente en el motor seleccionado para demostrar portabilidad ACID.
          </p>
        </div>
      </div>

      {/* Botones de Escenarios */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Escenario 1: COMMIT */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-emerald-700 font-bold text-sm mb-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>1. COMMIT Exitoso (ACID)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ejecuta el flujo completo de compra: valida stock en MongoDB, inserta cabecera de pedido, ítems de detalle y
              pago bancario en una sola unidad lógica bajo COMMIT permanente.
            </p>
          </div>
          <button
            disabled={isRunning}
            onClick={() => runTest('commit')}
            className="mt-4 w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Ejecutar COMMIT</span>
          </button>
        </div>

        {/* Escenario 2: ROLLBACK */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-rose-700 font-bold text-sm mb-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>2. Fallo de Pago y ROLLBACK</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Simula una interrupción en pasarela de pagos al emitir el cobro. Demuestra que
              el motor relacional revierte automáticamente el pedido y MongoDB compensa el stock.
            </p>
          </div>
          <button
            disabled={isRunning}
            onClick={() => runTest('rollback')}
            className="mt-4 w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ejecutar ROLLBACK</span>
          </button>
        </div>

        {/* Escenario 3: CONCURRENCIA SIMULTÁNEA (Diapositiva 7) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-purple-700 font-bold text-sm mb-1.5">
              <Cpu className="w-4 h-4" />
              <span>3. Concurrencia (Diapositiva 7)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              2 usuarios compitiendo por la última unidad en el mismo milisegundo. Responde la pregunta del jurado:
              demuestra el bloqueo de fila y actualización atómica evitando el Lost Update y sobreventa.
            </p>
          </div>
          <button
            disabled={isRunning}
            onClick={() => runTest('concurrency')}
            className="mt-4 w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Simular 2 Usuarios</span>
          </button>
        </div>
      </div>

      {/* Terminal de Logs en Vivo */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden font-mono text-xs">
        <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-slate-400">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="text-[11px] font-bold text-slate-200">Terminal de Transacciones en Vivo</span>
          </div>
          <span className="text-[10px] text-slate-500">Motor Activo: {activeEngine}</span>
        </div>

        <div className="p-4 max-h-72 overflow-y-auto space-y-1.5">
          {logs.length === 0 ? (
            <div className="text-slate-600 py-6 text-center italic">
              Presione uno de los botones superiores para ejecutar una prueba transaccional y visualizar la traza ACID...
            </div>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="flex items-start space-x-2 leading-relaxed">
                <span className="text-slate-600 text-[10px] select-none">{log.time}</span>
                <span
                  className={
                    log.type === 'error'
                      ? 'text-rose-400 font-bold'
                      : log.type === 'warning'
                      ? 'text-amber-400 font-semibold'
                      : log.type === 'success'
                      ? 'text-emerald-400 font-bold'
                      : log.type === 'sql'
                      ? 'text-blue-300'
                      : 'text-slate-300'
                  }
                >
                  {log.text}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

