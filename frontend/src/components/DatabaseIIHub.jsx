import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Database, 
  Cpu, 
  Layers, 
  ShieldCheck, 
  GitBranch, 
  Play, 
  FileCode2, 
  Copy, 
  Check, 
  RefreshCw, 
  AlertTriangle,
  Server,
  BarChart3,
  Network
} from 'lucide-react';
import api from '../services/api';

export default function DatabaseIIHub({ activeEngine, onRefreshAll }) {
  const [activeSubTab, setActiveSubTab] = useState('unidad1'); // unidad1 | unidad2 | unidad3 | scripts
  const [auditoria, setAuditoria] = useState([]);
  const [fragmentacion, setFragmentacion] = useState(null);
  const [aggregations, setAggregations] = useState(null);
  const [loading, setLoading] = useState(false);

  // Estado para prueba de 2PC
  const [simularAborto2PC, setSimularAborto2PC] = useState(false);
  const [resultado2PC, setResultado2PC] = useState(null);
  const [loading2PC, setLoading2PC] = useState(false);

  // Visor de scripts
  const [scriptActivo, setScriptActivo] = useState('1_postgresql_ddl_avanzado.sql');
  const [scriptContent, setScriptContent] = useState('');
  const [copied, setCopied] = useState(false);

  // Estado para optimizador EXPLAIN (Unidad 1)
  const [explainPlan, setExplainPlan] = useState(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [explainTipo, setExplainTipo] = useState('pedido_por_cliente');

  const handleRunExplain = async (tipo = explainTipo) => {
    setLoadingExplain(true);
    try {
      const data = await api.getExplainPlan(tipo);
      setExplainPlan(data);
    } catch (err) {
      console.error("Error al ejecutar EXPLAIN:", err);
    } finally {
      setLoadingExplain(false);
    }
  };

  // Estado para Backup & Disaster Recovery (Diapositiva 6)
  const [backupResult, setBackupResult] = useState(null);
  const [loadingBackup, setLoadingBackup] = useState(false);

  const handleGenerateBackup = async () => {
    setLoadingBackup(true);
    setBackupResult(null);
    try {
      const res = await api.generarBackup(activeEngine);
      setBackupResult(res);
    } catch (err) {
      setBackupResult({ success: false, error: err.message });
    } finally {
      setLoadingBackup(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [audData, fragData, aggData] = await Promise.all([
        api.getAuditoria(),
        api.getFragmentacion(),
        api.getAggregations(),
      ]);
      setAuditoria(audData);
      setFragmentacion(fragData);
      setAggregations(aggData);
    } catch (err) {
      console.error("Error cargando datos BD II:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeEngine]);

  const loadScript = async (filename) => {
    setScriptActivo(filename);
    try {
      const res = await api.getScript(filename);
      setScriptContent(res.content);
    } catch (err) {
      setScriptContent("-- Error al cargar script: " + err.message);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'scripts') {
      loadScript(scriptActivo);
    }
  }, [activeSubTab, scriptActivo]);

  const handleRun2PC = async () => {
    setLoading2PC(true);
    setResultado2PC(null);
    try {
      const res = await api.simular2PC({
        cliente_id: 1,
        producto_id: "PROD-TEC-001",
        cantidad: 1,
        simular_aborto: simularAborto2PC
      });
      setResultado2PC(res);
      fetchData();
      onRefreshAll();
    } catch (err) {
      setResultado2PC({ success: false, decision: 'ERROR', log: [{ paso: 'ERROR', mensaje: err.message }] });
    } finally {
      setLoading2PC(false);
    }
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(scriptContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Banner Principal del Sílabo UTP */}
      <div className="bg-gradient-to-r from-red-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-600/30 text-red-200 text-xs font-bold border border-red-500/40 mb-3">
            <GraduationCap className="w-4 h-4" />
            <span>UTP • Base de Datos II (100000SI46) • Sílabo Oficial</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Núcleo Avanzado de Base de Datos II
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
            Módulo interactivo que demuestra la aplicación práctica de los temas del curso:
            <strong> Triggers y PL/pgSQL (Unidad 1)</strong>, <strong>Bases de Datos Distribuidas, Fragmentación y 2PC (Unidad 2)</strong> y 
            <strong> Aggregation Framework en MongoDB (Unidad 3)</strong>.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'unidad1', label: 'Unidad 1: Triggers & Procedimientos SQL', icon: ShieldCheck },
            { id: 'unidad2', label: 'Unidad 2: Fragmentación & 2PC Distribuido', icon: Network },
            { id: 'unidad3', label: 'Unidad 3: MongoDB Aggregations', icon: Layers },
            { id: 'modelo', label: 'Diapositiva 5: Modelo Relacional (ER)', icon: Database },
            { id: 'scripts', label: 'Scripts DDL & Shell Nativos', icon: FileCode2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all ${
                  activeSubTab === tab.id
                    ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: UNIDAD 1 (TRIGGERS, PL/SQL Y PROCEDIMIENTOS ALMACENADOS)
         ===================================================================== */}
      {activeSubTab === 'unidad1' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider block">
                  Unidad 1: Disparadores (Triggers) y Auditoría Automática
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Tabla de Auditoría en Tiempo Real (<code>auditoria_transacciones</code>)
                </h3>
                <p className="text-xs text-slate-500">
                  Registros generados automáticamente por el trigger <code>trg_auditar_nuevo_pedido</code> ejecutado en {activeEngine}.
                </p>
              </div>

              <button
                onClick={fetchData}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center space-x-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refrescar Triggers</span>
              </button>
            </div>

            {auditoria.length === 0 ? (
              <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs">
                No hay eventos de auditoría aún. Realiza una compra en el catálogo para ver el disparador en acción.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">ID</th>
                      <th className="p-3">Tabla Afectada</th>
                      <th className="p-3">Acción Trigger</th>
                      <th className="p-3">Usuario DB</th>
                      <th className="p-3">Fecha y Hora</th>
                      <th className="p-3">Detalle Generado por el Disparador</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditoria.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">#{row.id}</td>
                        <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">{row.tabla}</span></td>
                        <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">{row.accion}</span></td>
                        <td className="p-3 text-slate-600">{row.usuario}</td>
                        <td className="p-3 text-slate-500">{new Date(row.fecha).toLocaleTimeString('es-PE')}</td>
                        <td className="p-3 text-slate-800 max-w-md truncate">{row.detalle}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Cards de Funciones UDF y Procedimientos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <span className="text-[11px] font-bold text-blue-600 uppercase">Función UDF (PL/pgSQL)</span>
              <h4 className="font-extrabold text-sm text-slate-900">fn_calcular_igv_peruano(p_total)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Función inmutable que toma el total transaccionado y retorna de forma determinística la base imponible y el IGV del 18% para cumplimiento tributario SUNAT.
              </p>
              <div className="p-2.5 bg-slate-900 text-emerald-300 rounded-xl font-mono text-[11px]">
                SELECT * FROM fn_calcular_igv_peruano(4899.00);
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <span className="text-[11px] font-bold text-purple-600 uppercase">Procedimiento Almacenado</span>
              <h4 className="font-extrabold text-sm text-slate-900">sp_registrar_pedido_transaccional</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Procedimiento almacenado con bloques <code>DECLARE EXIT HANDLER</code> en MySQL y <code>EXCEPTION WHEN OTHERS</code> en PostgreSQL para rollback garantizado.
              </p>
              <div className="p-2.5 bg-slate-900 text-purple-300 rounded-xl font-mono text-[11px]">
                CALL sp_registrar_pedido_transaccional(1, 'LIMA', 215.00, 'YAPE', ...);
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* OPTIMIZACIÓN DE CONSULTAS E ÍNDICES B-TREE (EXPLAIN EN VIVO)      */}
          {/* ================================================================= */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
                  Unidad 1: Optimización de Consultas e Indexación B-Tree (EXPLAIN)
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Planificador de Ejecución en Vivo en {activeEngine}
                </h3>
                <p className="text-xs text-slate-500">
                  Permite evidenciar al docente el uso de índices secundarios y el análisis de costo I/O y buffers.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <select
                  value={explainTipo}
                  onChange={(e) => {
                    setExplainTipo(e.target.value);
                    handleRunExplain(e.target.value);
                  }}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                >
                  <option value="pedido_por_cliente">Búsqueda por cliente_id (Uso de Índice)</option>
                  <option value="join_multitabla">Multi-JOIN Relacional con Agrupamiento</option>
                </select>

                <button
                  onClick={() => handleRunExplain(explainTipo)}
                  disabled={loadingExplain}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all"
                >
                  <Play className={`w-3.5 h-3.5 ${loadingExplain ? 'animate-spin' : ''}`} />
                  <span>{loadingExplain ? 'Analizando...' : 'Ejecutar EXPLAIN'}</span>
                </button>
              </div>
            </div>

            {explainPlan && (
              <div className="space-y-3 bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Optimizador Activo</span>
                    <span className="text-xs font-bold text-emerald-400">{explainPlan.optimizador}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Índice Detectado</span>
                    <span className="text-xs font-bold text-amber-400">{explainPlan.indice_detectado}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Tipo de Acceso / Complejidad</span>
                    <span className="text-xs font-bold text-cyan-400">{explainPlan.tipo_acceso || 'Cost-Based Evaluation'}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Consulta SQL Evaluada:</span>
                  <code className="text-xs font-mono text-purple-300 block bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    {explainPlan.consulta}
                  </code>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Salida Real del Planificador ({activeEngine}):</span>
                  <pre className="text-[11px] font-mono text-slate-300 bg-slate-950 p-3 rounded-lg overflow-x-auto border border-slate-800 max-h-48 whitespace-pre-wrap">
                    {explainPlan.lineas_plan 
                      ? explainPlan.lineas_plan.join('\n') 
                      : JSON.stringify(explainPlan.filas_plan, null, 2)}
                  </pre>
                </div>

                <div className="text-[11px] text-emerald-300/90 bg-emerald-950/40 border border-emerald-800/40 p-2.5 rounded-xl">
                  💡 <strong>Interpretación Académica:</strong> {explainPlan.interpretacion}
                </div>
              </div>
            )}
          </div>

          {/* ================================================================= */}
          {/* SEGURIDAD Y CONTROL DE ACCESO POR ROLES (RBAC - DCL)              */}
          {/* ================================================================= */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block">
                Unidad 1: Seguridad y Administración de Privilegios (DCL)
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                Matriz de Control de Acceso Basado en Roles (RBAC)
              </h3>
              <p className="text-xs text-slate-500">
                Garantiza el principio de menor privilegio mediante sentencias <code>GRANT</code> y <code>REVOKE</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                  Rol Operativo
                </span>
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_cajero_marketplace</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>SELECT, INSERT</code> en <code>pedido</code>, <code>detalle_pedido</code>, <code>pago</code>.
                </p>
                <div className="text-[10px] text-red-600 font-semibold bg-red-50 p-2 rounded-lg">
                  ❌ Denegado: DELETE, DROP o UPDATE de estados contables.
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                  Rol Cumplimiento
                </span>
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_auditor_seguridad</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>SELECT</code> de solo lectura en <code>auditoria_transacciones</code> y <code>v_kardex_pedidos</code>.
                </p>
                <div className="text-[10px] text-red-600 font-semibold bg-red-50 p-2 rounded-lg">
                  ❌ Denegado: Modificación de pistas de auditoría.
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 uppercase">
                  Rol Administrador
                </span>
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_dba_administrador</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>ALL PRIVILEGES</code> para gestión de tablas, triggers, particiones y optimización.
                </p>
                <div className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-lg">
                  ✔ Acceso completo DDL / DML / DCL.
                </div>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* RESPALDO Y RECUPERACIÓN ANTE DESASTRES (DIAPOSITIVA 6 & PREGUNTA 3) */}
          {/* ================================================================= */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
                  Diapositiva 6: Respaldo y Recuperación ante Desastres (Disaster Recovery)
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Plan de Backup en Vivo ({activeEngine}) & Estrategia PITR
                </h3>
                <p className="text-xs text-slate-500">
                  Responde la pregunta del jurado: <em>«¿Cómo recuperan la información si se pierde la base de datos?»</em>.
                </p>
              </div>

              <button
                onClick={handleGenerateBackup}
                disabled={loadingBackup}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 transition-all shadow-sm active:scale-95"
              >
                <Database className={`w-3.5 h-3.5 ${loadingBackup ? 'animate-spin' : ''}`} />
                <span>{loadingBackup ? 'Generando Dump...' : `Ejecutar Backup (${activeEngine})`}</span>
              </button>
            </div>

            {backupResult && (
              <div className={`p-4 rounded-2xl border text-xs font-mono space-y-2 ${
                backupResult.success 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                <div className="flex items-center space-x-2 font-bold">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{backupResult.mensaje || backupResult.error}</span>
                </div>
                {backupResult.archivo && (
                  <div className="bg-white/80 p-2.5 rounded-lg border border-emerald-300 text-[11px] space-y-1">
                    <div><strong>Archivo generado:</strong> <code>backups/{backupResult.archivo}</code> ({backupResult.tamano_kb} KB)</div>
                    <div><strong>Comando ejecutado:</strong> <code>{backupResult.comando_ejecutado}</code></div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                <span className="font-bold text-slate-800 text-[11px] block">1. RPO & RTO Objetivos</span>
                <p className="text-[11px] text-slate-600"><strong>RPO &lt; 5 min:</strong> Máxima pérdida tolerable.<br /><strong>RTO &lt; 15 min:</strong> Tiempo máx. de recuperación.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                <span className="font-bold text-slate-800 text-[11px] block">2. Respaldo Lógico Continuo</span>
                <p className="text-[11px] text-slate-600">Snapshots con <code>pg_dump -F c</code> en PostgreSQL y <code>mysqldump --single-transaction</code> en MySQL.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                <span className="font-bold text-slate-800 text-[11px] block">3. Recuperación PITR (WAL)</span>
                <p className="text-[11px] text-slate-600">Archivado continuo de Write-Ahead Logs (WAL) para restaurar la BD al segundo exacto antes de la falla.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: UNIDAD 2 (BASES DE DATOS DISTRIBUIDAS, FRAGMENTACIÓN & 2PC)
         ===================================================================== */}
      {activeSubTab === 'unidad2' && (
        <div className="space-y-6">
          {/* Fragmentación Horizontal */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                Unidad 2: Fragmentación Horizontal por Localización Geográfica
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                Particionamiento de la Entidad 'pedido' por Región
              </h3>
              <p className="text-xs text-slate-500">
                Demuestra la descomposición de tablas globales en nodos regionales (Lima vs Provincias) para optimización de consultas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 text-sm">Nodo Fragmento 1: Sede Lima</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-200 text-blue-800 font-bold">
                    WHERE region = 'LIMA'
                  </span>
                </div>
                <div className="pt-2 text-2xl font-extrabold text-blue-950 font-mono">
                  {fragmentacion?.nodo_fragmento_lima?.total_pedidos || 0} pedidos
                </div>
                <div className="text-xs text-blue-700 font-semibold font-mono">
                  Total Facturado: S/ {(fragmentacion?.nodo_fragmento_lima?.total_facturado_soles || 0).toFixed(2)}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-900 text-sm">Nodo Fragmento 2: Sedes Descentralizadas</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-200 text-purple-800 font-bold">
                    WHERE region &lt;&gt; 'LIMA'
                  </span>
                </div>
                <div className="pt-2 text-2xl font-extrabold text-purple-950 font-mono">
                  {fragmentacion?.nodo_fragmento_provincias?.total_pedidos || 0} pedidos
                </div>
                <div className="text-xs text-purple-700 font-semibold font-mono">
                  Total Facturado: S/ {(fragmentacion?.nodo_fragmento_provincias?.total_facturado_soles || 0).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Simulador Two-Phase Commit (2PC) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
                  Unidad 2: Transacciones Distribuidas y Control de Concurrencia
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Simulador del Protocolo Two-Phase Commit (2PC)
                </h3>
                <p className="text-xs text-slate-500">
                  Coordina una transacción atómica entre dos nodos heterogéneos: Nodo Relacional ({activeEngine}) y Nodo NoSQL (MongoDB).
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simularAborto2PC}
                    onChange={(e) => setSimularAborto2PC(e.target.checked)}
                    className="rounded text-red-600 focus:ring-red-500"
                  />
                  <span>Inducir Aborto en Nodo SQL</span>
                </label>

                <button
                  onClick={handleRun2PC}
                  disabled={loading2PC}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center space-x-2 transition-all active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 text-amber-400" />
                  <span>{loading2PC ? 'Ejecutando 2PC...' : 'Ejecutar Prueba 2PC'}</span>
                </button>
              </div>
            </div>

            {/* Traza del Protocolo 2PC */}
            {resultado2PC && (
              <div className="p-4 bg-slate-950 rounded-2xl font-mono text-xs text-slate-200 border border-slate-800 space-y-2">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="font-bold text-emerald-400">DECISIÓN GLOBAL: {resultado2PC.decision}</span>
                  <span className="text-[11px] text-slate-500">Protocolo Two-Phase Commit</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  {resultado2PC.log.map((entry, idx) => (
                    <div key={idx} className="flex items-start space-x-2">
                      <span className="text-slate-500 text-[10px]">[{entry.paso}]</span>
                      <span className="text-purple-400 font-bold">{entry.nodo}:</span>
                      <span className={entry.voto === 'VOTE_ABORT' ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                        {entry.mensaje || `${entry.voto} (${entry.detalle})`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: UNIDAD 3 (MONGODB AGGREGATION FRAMEWORK)
         ===================================================================== */}
      {activeSubTab === 'unidad3' && (
        <div className="space-y-6">
          {/* Métrica 1: $group y Cálculos Estadísticos */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
                Unidad 3: MongoDB Aggregation Pipeline ($group, $avg, $sum, $min, $max)
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                Métricas del Catálogo Calculadas Dentro del Motor NoSQL
              </h3>
              <p className="text-xs text-slate-500">
                Cálculos de inventario y precios ejecutados en MongoDB sin procesar los datos en la memoria de la aplicación.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {aggregations?.metricas_por_categoria?.map((cat) => (
                <div key={cat.categoria} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">{cat.categoria}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {cat.total_productos} productos
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 font-mono space-y-1">
                    <div className="flex justify-between">
                      <span>Stock Total:</span>
                      <strong className="text-slate-800">{cat.stock_acumulado} und.</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Precio Promedio:</span>
                      <strong className="text-emerald-700">S/ {cat.precio_promedio_soles.toFixed(2)}</strong>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Rango:</span>
                      <span>S/ {cat.precio_minimo} - S/ {cat.precio_maximo}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Métrica 2: $unwind sobre Atributos Dinámicos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block">
                Pipeline $unwind sobre Arreglos Embebidos
              </span>
              <h4 className="font-extrabold text-base text-slate-900">
                Desenrollado de Tallas en Textiles Peruanos
              </h4>
              <p className="text-xs text-slate-500">
                Demuestra el uso de <code>$unwind: "$especificaciones.tallas_disponibles"</code> para agrupar prendas por talla.
              </p>

              <div className="divide-y divide-slate-100 text-xs font-mono">
                {aggregations?.analisis_tallas_unwind?.map((t) => (
                  <div key={t.talla} className="py-2 flex justify-between items-center">
                    <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">Talla {t.talla}</span>
                    <span className="text-slate-600">{t.modelos_disponibles} modelos ({t.stock_asociado} unds)</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Métrica 3: $match para Alertas de Inventario */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <span className="text-xs font-bold text-rose-600 uppercase tracking-wider block">
                Pipeline $match para Alertas de Quiebre
              </span>
              <h4 className="font-extrabold text-base text-slate-900">
                Productos con Stock Crítico (&lt;= 20 unidades)
              </h4>
              <p className="text-xs text-slate-500">
                Filtrado condicional directo sobre el motor NoSQL para alertas logísticas.
              </p>

              <div className="divide-y divide-slate-100 text-xs">
                {aggregations?.alertas_inventario?.map((item) => (
                  <div key={item.codigo} className="py-2 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-800 line-clamp-1">{item.nombre}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.codigo}</div>
                    </div>
                    <span className="font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                      {item.stock} und.
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB: DIAPOSITIVA 5 - MODELO LÓGICO RELACIONAL NORMALIZADO
         ===================================================================== */}
      {activeSubTab === 'modelo' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider block">
                  Diapositiva Central: Modelo Lógico Relacional (Normalizado 3FN)
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Diagrama Entidad-Relación y Persistencia Políglota
                </h3>
                <p className="text-xs text-slate-500">
                  Diseñado para proyectarse y leerse con claridad total desde el fondo del aula durante la exposición.
                </p>
              </div>
              <div className="px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200">
                ✔ 100% Normalizado en Tercera Forma Normal (3FN)
              </div>
            </div>

            {/* Grid de Tablas Relacionales */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {/* Tabla CLIENTE */}
              <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                  <span className="font-extrabold text-xs text-blue-900 font-mono">TABLA: cliente</span>
                  <span className="text-[10px] bg-blue-200 text-blue-900 font-bold px-1.5 py-0.5 rounded">RDBMS</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-slate-700">▫ nombre (VARCHAR 100)</div>
                  <div className="text-slate-700">▫ email (VARCHAR 100 UNIQUE)</div>
                  <div className="text-slate-700">▫ telefono (VARCHAR 20)</div>
                  <div className="text-slate-700">▫ region (VARCHAR 50) [Fragmentación]</div>
                  <div className="text-slate-500">▫ fecha_registro (TIMESTAMP)</div>
                </div>
              </div>

              {/* Tabla PEDIDO */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                  <span className="font-extrabold text-xs text-emerald-900 font-mono">TABLA: pedido</span>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-1.5 py-0.5 rounded">ACID</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-blue-700 font-bold">🔗 FK cliente_id ➔ cliente(id)</div>
                  <div className="text-slate-700">▫ fecha (TIMESTAMP / DATETIME)</div>
                  <div className="text-slate-700">▫ total (NUMERIC 12,2)</div>
                  <div className="text-slate-700">▫ estado (VARCHAR 30)</div>
                  <div className="text-slate-700">▫ region (VARCHAR 50)</div>
                </div>
              </div>

              {/* Tabla DETALLE_PEDIDO */}
              <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-indigo-200 pb-2">
                  <span className="font-extrabold text-xs text-indigo-900 font-mono">TABLA: detalle_pedido</span>
                  <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-1.5 py-0.5 rounded">Detalle</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-blue-700 font-bold">🔗 FK pedido_id ➔ pedido(id)</div>
                  <div className="text-purple-700 font-bold">🌐 producto_id_str ➔ MongoDB(_id)</div>
                  <div className="text-slate-700">▫ cantidad (INT)</div>
                  <div className="text-slate-700">▫ precio_unitario (NUMERIC 10,2)</div>
                  <div className="text-slate-700">▫ subtotal (NUMERIC 12,2)</div>
                </div>
              </div>

              {/* Tabla PAGO */}
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                  <span className="font-extrabold text-xs text-amber-900 font-mono">TABLA: pago</span>
                  <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded">Financiero</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-blue-700 font-bold">🔗 FK pedido_id ➔ pedido(id)</div>
                  <div className="text-slate-700">▫ metodo (YAPE/PLIN/BCP/TARJETA)</div>
                  <div className="text-slate-700">▫ monto (NUMERIC 12,2)</div>
                  <div className="text-slate-700">▫ fecha_pago (TIMESTAMP)</div>
                  <div className="text-slate-700">▫ estado (COMPLETADO/FALLIDO)</div>
                </div>
              </div>

              {/* Tabla VENDEDOR */}
              <div className="rounded-2xl border-2 border-slate-300 bg-slate-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-extrabold text-xs text-slate-900 font-mono">TABLA: vendedor</span>
                  <span className="text-[10px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.5 rounded">SUNAT</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-slate-700">▫ razon_social (VARCHAR 150)</div>
                  <div className="text-slate-700">▫ ruc (VARCHAR 11 UNIQUE)</div>
                  <div className="text-slate-700">▫ categoria (VARCHAR 50)</div>
                </div>
              </div>

              {/* Colección MONGODB (BSON) */}
              <div className="rounded-2xl border-2 border-purple-300 bg-purple-50/50 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-purple-200 pb-2">
                  <span className="font-extrabold text-xs text-purple-900 font-mono">COLECCIÓN NoSQL: productos</span>
                  <span className="text-[10px] bg-purple-200 text-purple-900 font-bold px-1.5 py-0.5 rounded">MongoDB</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 _id (ObjectId) / codigo (INDEX)</div>
                  <div className="text-slate-700">▫ nombre, descripcion, categoria</div>
                  <div className="text-slate-700">▫ precio, stock (CAS Atomic $inc)</div>
                  <div className="text-purple-700 font-bold">▫ especificaciones: &#123; BSON Flexible &#125;</div>
                  <div className="text-purple-700">▫ tallas_disponibles: [ "S", "M", "L" ]</div>
                </div>
              </div>
            </div>

            {/* Cardinalidades y Reglas de Negocio */}
            <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 space-y-2">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                Cardinalidades y Reglas de Integridad Referencial:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div>• <strong>cliente</strong> (1) ───&lt; (N) <strong>pedido</strong>: Un cliente emite 0 a muchos pedidos.</div>
                <div>• <strong>pedido</strong> (1) ───&lt; (N) <strong>detalle_pedido</strong>: Un pedido tiene 1 a N líneas de compra.</div>
                <div>• <strong>pedido</strong> (1) ─── (1) <strong>pago</strong>: Un pedido se respalda por exactamente 1 transacción de pago.</div>
                <div>• <strong>MongoDB productos</strong> (1) ───&lt; (N) <strong>detalle_pedido</strong>: Join aplicativo en memoria FastAPI.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: VISOR DE SCRIPTS SQL Y MONGODB NATIVOS
         ===================================================================== */}
      {activeSubTab === 'scripts' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Scripts DDL, Procedimientos y Agregaciones</h3>
              <p className="text-xs text-slate-500">
                Archivos SQL y JS listos para ejecutar en pgAdmin, MySQL Workbench o MongoDB Compass.
              </p>
            </div>

            <button
              onClick={handleCopyScript}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all self-start sm:self-auto"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '¡Copiado!' : 'Copiar Script'}</span>
            </button>
          </div>

          {/* Selector de Scripts */}
          <div className="flex border-b border-slate-200 bg-slate-100 overflow-x-auto">
            {[
              { id: '1_postgresql_ddl_avanzado.sql', label: '1. PostgreSQL PL/pgSQL & Triggers' },
              { id: '2_mysql_ddl_avanzado.sql', label: '2. MySQL DDL & Procedimientos' },
              { id: '3_mongodb_aggregations.js', label: '3. MongoDB Aggregation Pipelines' },
              { id: '4_bases_de_datos_distribuidas_fragmentacion.sql', label: '4. BD Distribuidas & 2PC' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => loadScript(s.id)}
                className={`px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all border-r border-slate-200 ${
                  scriptActivo === s.id
                    ? 'bg-white text-slate-900 border-b-2 border-b-red-600'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Área de Código */}
          <pre className="p-5 bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto max-h-[500px] leading-relaxed">
            {scriptContent}
          </pre>
        </div>
      )}
    </div>
  );
}

