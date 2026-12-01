import React, { useState, useEffect, useRef } from 'react';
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
  Network,
  Users,
  UserPlus,
  Lock,
  Terminal,
  Download,
  Printer
} from 'lucide-react';
import api from '../services/api';

const TERMINAL_PRESETS = {
  sql: [
    {
      label: '1. JOIN Pedidos + Clientes + Usuarios',
      query:
        'SELECT p.id AS pedido_id, c.nombre AS cliente, u.usuario AS registrado_por, p.region, p.total, pg.metodo, p.estado\nFROM pedido p\nJOIN cliente c ON p.cliente_id = c.id\nLEFT JOIN usuarios u ON p.usuario_id = u.id\nLEFT JOIN pago pg ON pg.pedido_id = p.id\nORDER BY p.id DESC\nLIMIT 10;',
    },
    {
      label: '2. Vista v_kardex_pedidos (IGV 18%)',
      query: 'SELECT * FROM v_kardex_pedidos ORDER BY pedido_id DESC LIMIT 10;',
    },
    {
      label: '3. Tabla usuarios y roles (RBAC)',
      query:
        'SELECT id, usuario, administrador, activo, cliente_id, fecha_creacion, ultimo_acceso\nFROM usuarios\nORDER BY id ASC;',
    },
  ],
  mongodb: [
    {
      label: '1. Filtro BSON por talla "L"',
      op: 'find',
      query: '{\n  "especificaciones.tallas_disponibles": "L"\n}',
    },
    {
      label: '2. Productos con precio >= S/ 100',
      op: 'find',
      query: '{\n  "precio": { "$gte": 100 }\n}',
    },
    {
      label: '3. Aggregation $group por categoría',
      op: 'aggregate',
      query:
        '[\n  {\n    "$group": {\n      "_id": "$categoria",\n      "productos": { "$sum": 1 },\n      "stock_total": { "$sum": "$stock" },\n      "precio_promedio": { "$avg": "$precio" }\n    }\n  },\n  { "$sort": { "precio_promedio": -1 } }\n]',
    },
  ],
};

export default function DatabaseIIHub({ activeEngine, onRefreshAll, pendingTerminalQuery }) {
  const [activeSubTab, setActiveSubTab] = useState('unidad1'); // unidad1 | unidad2 | unidad3 | modelo | scripts
  const [auditoria, setAuditoria] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [fragmentacion, setFragmentacion] = useState(null);
  const [aggregations, setAggregations] = useState(null);
  const [loading, setLoading] = useState(false);

  // Estado para Panel de Administración de Usuarios y Roles (RBAC)
  const [userFeedback, setUserFeedback] = useState(null);
  const [updatingUser, setUpdatingUser] = useState(null);
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    usuario: '',
    password: '',
    nombre: '',
    region: 'LIMA',
    administrador: false,
  });

  // Estado para prueba de 2PC
  const [simularAborto2PC, setSimularAborto2PC] = useState(false);
  const [resultado2PC, setResultado2PC] = useState(null);
  const [loading2PC, setLoading2PC] = useState(false);

  // Visor de scripts
  const [scriptActivo, setScriptActivo] = useState('1_postgresql_ddl_avanzado.sql');
  const [scriptContent, setScriptContent] = useState('');
  const [copied, setCopied] = useState(false);

  // Estado para Terminal Interactiva Políglota (SQL + MongoDB · Diapositiva 10)
  const [termMode, setTermMode] = useState('sql'); // 'sql' | 'mongodb'
  const [termMongoOp, setTermMongoOp] = useState('find'); // 'find' | 'aggregate'
  const [termQuery, setTermQuery] = useState(TERMINAL_PRESETS.sql[0].query);
  const [termResult, setTermResult] = useState(null);
  const [termError, setTermError] = useState('');
  const [termLoading, setTermLoading] = useState(false);
  const [copiedTermCmd, setCopiedTermCmd] = useState(false);

  const handleRunTerminal = async (override = null) => {
    const modeToRun = override?.mode || termMode;
    const queryToRun = override?.query ?? termQuery;
    const opToRun = override?.mongo_operation || termMongoOp;

    setTermLoading(true);
    setTermError('');
    try {
      const res = await api.ejecutarConsultaTerminal({
        mode: modeToRun,
        query: queryToRun,
        mongo_operation: opToRun,
      });
      setTermResult(res);
    } catch (err) {
      setTermResult(null);
      setTermError(err.response?.data?.detail || err.message);
    } finally {
      setTermLoading(false);
    }
  };

  useEffect(() => {
    if (pendingTerminalQuery?.query) {
      const m = pendingTerminalQuery.mode || 'mongodb';
      const op = pendingTerminalQuery.mongo_operation || 'find';
      setActiveSubTab('terminal');
      setTermMode(m);
      setTermMongoOp(op);
      setTermQuery(pendingTerminalQuery.query);
      handleRunTerminal({ mode: m, mongo_operation: op, query: pendingTerminalQuery.query });
    }
  }, [pendingTerminalQuery]);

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
  const erSvgRef = useRef(null);

  const handleGenerateBackup = async (targetMotor = activeEngine) => {
    setLoadingBackup(true);
    setBackupResult(null);
    try {
      const res = await api.generarBackup(targetMotor);
      setBackupResult(res);
    } catch (err) {
      setBackupResult({ success: false, error: err.response?.data?.detail || err.message });
    } finally {
      setLoadingBackup(false);
    }
  };

  const handleExportErPng = () => {
    const svgEl = erSvgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2120;
      canvas.height = 1020;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const link = document.createElement('a');
      link.download = 'QhatuPeru_Modelo_ER_Diapositiva5.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = url;
  };

  const handlePrintErDiagram = () => {
    const svgEl = erSvgRef.current;
    if (!svgEl) return;
    const svgHtml = new XMLSerializer().serializeToString(svgEl);
    const win = window.open('', '_blank', 'width=1200,height=720');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>QhatuPerú - Modelo Lógico Relacional (3FN + MongoDB)</title>
          <style>
            body { margin: 0; padding: 24px; background: #020617; color: #f8fafc; font-family: system-ui, sans-serif; }
            h2 { margin: 0 0 12px; font-size: 18px; text-align: center; }
            svg { width: 100%; height: auto; display: block; }
            @media print { @page { size: landscape; margin: 10mm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <h2>QhatuPerú — Modelo Lógico Relacional (3FN) y Persistencia Políglota (BD II - UTP)</h2>
          ${svgHtml}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [audData, fragData, aggData, usersData] = await Promise.all([
        api.getAuditoria(),
        api.getFragmentacion(),
        api.getAggregations(),
        api.getUsuarios(),
      ]);
      setAuditoria(audData);
      setFragmentacion(fragData);
      setAggregations(aggData);
      setUsuarios(usersData);
    } catch (err) {
      console.error("Error cargando datos BD II:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserPerm = async (u, field) => {
    setUpdatingUser(u.usuario);
    setUserFeedback(null);
    try {
      const payload = field === 'administrador'
        ? { administrador: !u.administrador }
        : { activo: !u.activo };
      const res = await api.updateUsuarioPermisos(u.usuario, payload);
      setUsuarios(res.usuarios || []);
      setUserFeedback({ type: 'success', text: res.mensaje });
      // Refrescar auditoría para ver el Trigger AFTER UPDATE ON usuarios en vivo
      const audData = await api.getAuditoria();
      setAuditoria(audData);
    } catch (err) {
      setUserFeedback({
        type: 'error',
        text: err.response?.data?.detail || err.message,
      });
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleCreateUserAdmin = async (e) => {
    e.preventDefault();
    setUserFeedback(null);
    setUpdatingUser('__new__');
    try {
      const res = await api.crearUsuarioAdmin(newUserForm);
      setUsuarios(res.usuarios || []);
      setUserFeedback({ type: 'success', text: res.mensaje });
      setNewUserForm({ usuario: '', password: '', nombre: '', region: 'LIMA', administrador: false });
      setShowNewUserForm(false);
      onRefreshAll && onRefreshAll();
    } catch (err) {
      setUserFeedback({
        type: 'error',
        text: err.response?.data?.detail || err.message,
      });
    } finally {
      setUpdatingUser(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeEngine]);

  // Auto-refresco automático cada 5s mientras se observa Unidad 1 o Unidad 2 (sin necesidad de refrescar manual)
  useEffect(() => {
    if (activeSubTab !== 'unidad1' && activeSubTab !== 'unidad2') return;
    const interval = setInterval(async () => {
      try {
        if (activeSubTab === 'unidad1') {
          const audData = await api.getAuditoria();
          setAuditoria(audData);
        } else if (activeSubTab === 'unidad2') {
          const fragData = await api.getFragmentacion();
          setFragmentacion(fragData);
        }
      } catch {
        // silencioso
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeSubTab, activeEngine]);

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
            { id: 'terminal', label: 'Terminal SQL / NoSQL (Diap. 10)', icon: Terminal },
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
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider block">
                  Unidad 1: Disparadores (Triggers) y Auditoría Automática
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Tabla de Auditoría en Tiempo Real (<code>auditoria_transacciones</code>)
                </h3>
                <p className="text-xs text-slate-500">
                  Registros generados automáticamente por los triggers en <strong>{activeEngine}</strong> (actualización automática en tiempo real).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  En vivo (auto)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const sql = 'SELECT id, tabla_afectada, accion, registro_id, fecha_evento, usuario_db, detalle\nFROM auditoria_transacciones\nORDER BY id DESC\nLIMIT 15;';
                    navigator.clipboard.writeText(sql);
                    setActiveSubTab('terminal');
                    setTermMode('sql');
                    setTermQuery(sql);
                    handleRunTerminal({ mode: 'sql', query: sql });
                  }}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors"
                  title="Copia la consulta SQL y la ejecuta en la Terminal para comprobar en SQLyog / pgAdmin"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ver SQL / Comprobar en Gestor</span>
                </button>
              </div>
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

          {/* Panel de Administración de Usuarios y Roles (RBAC · Unidad 1 · Diapositiva 6) */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                  Unidad 1 (Sem. 3 y 6) • Administración de Usuarios y Seguridad RBAC
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600 shrink-0" />
                  <span>Gestión de Accesos y Privilegios (<code>usuarios</code>)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Otorga o revoca privilegios de <code>administrador (1 / 0)</code> en tiempo real. Sincroniza MySQL + PostgreSQL y dispara el trigger <code>trg_auditar_cambio_usuario</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewUserForm((prev) => !prev)}
                className="px-3.5 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{showNewUserForm ? 'Cancelar' : 'Nuevo Usuario / Admin'}</span>
              </button>
            </div>

            {userFeedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold border ${
                userFeedback.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                {userFeedback.text}
              </div>
            )}

            {showNewUserForm && (
              <form
                onSubmit={handleCreateUserAdmin}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
              >
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Usuario</label>
                  <input
                    type="text"
                    required
                    value={newUserForm.usuario}
                    onChange={(e) => setNewUserForm({ ...newUserForm, usuario: e.target.value })}
                    placeholder="ej. ana.dba"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Contraseña</label>
                  <input
                    type="password"
                    required
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="mín. 4 chars"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Nombre</label>
                  <input
                    type="text"
                    value={newUserForm.nombre}
                    onChange={(e) => setNewUserForm({ ...newUserForm, nombre: e.target.value })}
                    placeholder="Nombre completo"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Región</label>
                  <select
                    value={newUserForm.region}
                    onChange={(e) => setNewUserForm({ ...newUserForm, region: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  >
                    {['LIMA', 'AREQUIPA', 'CUSCO', 'TRUJILLO', 'PIURA'].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newUserForm.administrador}
                    onChange={(e) => setNewUserForm({ ...newUserForm, administrador: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span>Admin (1)</span>
                </label>
                <button
                  type="submit"
                  disabled={updatingUser === '__new__'}
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all"
                >
                  {updatingUser === '__new__' ? 'Guardando...' : 'Crear Cuenta'}
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Usuario</th>
                    <th className="p-3">Perfil / Región</th>
                    <th className="p-3">administrador</th>
                    <th className="p-3">activo</th>
                    <th className="p-3">Último Acceso</th>
                    <th className="p-3 text-right">Acciones DBA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usuarios.map((u) => {
                    const isRoot = u.usuario === 'admin';
                    const isBusy = updatingUser === u.usuario;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="p-3 font-mono font-bold text-slate-900">#{u.id}</td>
                        <td className="p-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                          @{u.usuario}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-700">
                            {u.cliente_nombre || (u.administrador ? 'Cuenta DBA' : 'Usuario')}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">{u.region}</div>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            u.administrador
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : u.rol === 'VENDEDOR'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {u.administrador ? '1 · ADMIN (DBA)' : u.rol === 'VENDEDOR' ? '0 · VENDEDOR' : '0 · CLIENTE'}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            u.activo
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {u.activo ? '1 (Activo)' : '0 (Bloqueado)'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleString('es-PE') : 'Sin ingreso'}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          {isRoot ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 px-2 py-1 rounded-lg bg-slate-100">
                              <Lock className="w-3 h-3" />
                              Superadmin protegido
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleUserPerm(u, 'administrador')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                  u.administrador
                                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                    : 'bg-slate-900 text-white hover:bg-indigo-600'
                                }`}
                              >
                                {u.administrador ? 'Quitar Admin' : 'Hacer Admin'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleUserPerm(u, 'activo')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                                  u.activo
                                    ? 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50'
                                    : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                                }`}
                              >
                                {u.activo ? 'Bloquear' : 'Activar'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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

                <div className="text-[11px] text-emerald-300/90 bg-emerald-950/40 border border-emerald-800/40 p-3 rounded-xl space-y-1">
                  <div>
                    💡 <strong>En palabras simples (para explicar en clase):</strong> {explainPlan.interpretacion}
                  </div>
                  <div className="text-slate-300 text-[10px] pt-1 border-t border-emerald-800/30">
                    • <strong>Seq Scan:</strong> recorre la tabla completa (en tablas pequeñas de prueba es más rápido que abrir el índice). &nbsp;
                    • <strong>Index Scan / ref:</strong> usa el árbol B-Tree para saltar directo al registro en millones de filas. &nbsp;
                    • <strong>Execution Time:</strong> tiempo real medido en milisegundos.
                  </div>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                  Rol Cliente
                </span>
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_cliente_compras</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>SELECT, INSERT</code> en <code>pedido</code>, <code>detalle_pedido</code> y <code>pago</code>.
                </p>
                <div className="text-[10px] text-red-600 font-semibold bg-red-50 p-2 rounded-lg">
                  ❌ Denegado: DELETE, DROP, backups o motor SQL.
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                  Rol Vendedor
                </span>
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_vendedor_catalogo</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>SELECT</code> en <code>vendedor</code>, <code>v_kardex_pedidos</code> y publicación de su marca en MongoDB.
                </p>
                <div className="text-[10px] text-red-600 font-semibold bg-red-50 p-2 rounded-lg">
                  ❌ Denegado: Publicar bajo otro RUC o acceso DBA.
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                  Rol Auditoría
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
                <h4 className="font-extrabold text-xs text-slate-900 font-mono">rol_dba_admin</h4>
                <p className="text-[11px] text-slate-600">
                  Permisos: <code>ALL PRIVILEGES</code> para tablas, triggers, usuarios, backups y optimización.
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

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleGenerateBackup(activeEngine)}
                  disabled={loadingBackup}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 disabled:opacity-60"
                >
                  <Database className={`w-3.5 h-3.5 ${loadingBackup ? 'animate-spin' : ''}`} />
                  <span>{loadingBackup ? 'Generando...' : `Backup SQL (${activeEngine})`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateBackup('mongodb')}
                  disabled={loadingBackup}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 disabled:opacity-60"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Backup MongoDB (NoSQL)</span>
                </button>
              </div>
            </div>

            {backupResult && (
              <div className={`p-4 rounded-2xl border text-xs font-mono space-y-2 ${
                backupResult.success 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                <div className="flex items-center space-x-2 font-bold">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{backupResult.mensaje || backupResult.error}</span>
                </div>
                {backupResult.archivo && (
                  <div className="bg-white/80 p-2.5 rounded-lg border border-emerald-300 text-[11px] space-y-1 break-all">
                    <div><strong>Archivo generado:</strong> <code>backups/{backupResult.archivo}</code> ({backupResult.tamano_kb} KB)</div>
                    <div><strong>Comando respaldo:</strong> <code>{backupResult.comando_ejecutado}</code></div>
                    {backupResult.comando_restauracion && (
                      <div><strong>Comando restauración:</strong> <code className="text-blue-700">{backupResult.comando_restauracion}</code></div>
                    )}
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
              <button
                type="button"
                onClick={() => {
                  const q = JSON.stringify([
                    {
                      $group: {
                        _id: '$categoria',
                        total_productos: { $sum: 1 },
                        stock_acumulado: { $sum: '$stock' },
                        precio_promedio: { $avg: '$precio' },
                        precio_minimo: { $min: '$precio' },
                        precio_maximo: { $max: '$precio' },
                      },
                    },
                    { $sort: { stock_acumulado: -1 } },
                  ], null, 2);
                  navigator.clipboard.writeText(`db.productos.aggregate(${q})`);
                  setActiveSubTab('terminal');
                  setTermMode('mongodb');
                  setTermMongoOp('aggregate');
                  setTermQuery(q);
                  handleRunTerminal({ mode: 'mongodb', mongo_operation: 'aggregate', query: q });
                }}
                className="px-3 py-1.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 self-start sm:self-auto shrink-0 transition-colors"
              >
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ver consulta / Probar en MongoDB</span>
              </button>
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
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block">
                    Pipeline $unwind sobre Arreglos Embebidos
                  </span>
                  <h4 className="font-extrabold text-base text-slate-900">
                    Desenrollado de Tallas en Textiles Peruanos
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const q = JSON.stringify([
                      { $match: { 'especificaciones.tallas_disponibles': { $exists: true } } },
                      { $unwind: '$especificaciones.tallas_disponibles' },
                      {
                        $group: {
                          _id: '$especificaciones.tallas_disponibles',
                          modelos_disponibles: { $sum: 1 },
                          stock_asociado: { $sum: '$stock' },
                        },
                      },
                      { $sort: { _id: 1 } },
                    ], null, 2);
                    navigator.clipboard.writeText(`db.productos.aggregate(${q})`);
                    setActiveSubTab('terminal');
                    setTermMode('mongodb');
                    setTermMongoOp('aggregate');
                    setTermQuery(q);
                    handleRunTerminal({ mode: 'mongodb', mongo_operation: 'aggregate', query: q });
                  }}
                  className="px-2.5 py-1 bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Ver Query</span>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Demuestra el uso de <code>$unwind: &quot;$especificaciones.tallas_disponibles&quot;</code> para agrupar prendas por talla.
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
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-rose-600 uppercase tracking-wider block">
                    Pipeline $match para Alertas de Quiebre
                  </span>
                  <h4 className="font-extrabold text-base text-slate-900">
                    Productos con Stock Crítico (&lt;= 20 unidades)
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const q = JSON.stringify([
                      { $match: { stock: { $lte: 20 } } },
                      { $project: { _id: 0, codigo: 1, nombre: 1, categoria: 1, stock: 1, precio: 1 } },
                      { $sort: { stock: 1 } },
                    ], null, 2);
                    navigator.clipboard.writeText(`db.productos.aggregate(${q})`);
                    setActiveSubTab('terminal');
                    setTermMode('mongodb');
                    setTermMongoOp('aggregate');
                    setTermQuery(q);
                    handleRunTerminal({ mode: 'mongodb', mongo_operation: 'aggregate', query: q });
                  }}
                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Ver Query</span>
                </button>
              </div>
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

            {/* DIAGRAMA GRÁFICO ENTIDAD-RELACIÓN (SVG estilo SQL Workbench) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-3 sm:p-5 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-3 px-1">
                <span>DIAGRAMA ENTIDAD-RELACIÓN LÓGICO (PostgreSQL 18 / MySQL · 3FN + MongoDB)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintErDiagram}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-400" />
                    <span>Imprimir / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportErPng}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar PNG</span>
                  </button>
                </div>
              </div>
              <svg
                ref={erSvgRef}
                viewBox="0 0 1060 510"
                className="w-full min-w-[780px] h-auto select-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa" />
                  </marker>
                  <marker id="arrowPurple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
                  </marker>
                  <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
                  </marker>
                </defs>

                {/* LÍNEAS DE RELACIONES Y CARDINALIDADES */}
                {/* cliente (1) -> (N) pedido */}
                <path d="M 240 105 L 365 105" stroke="#60a5fa" strokeWidth="2.2" fill="none" markerEnd="url(#arrowBlue)" />
                <text x="255" y="96" fill="#93c5fd" fontSize="11" fontFamily="monospace" fontWeight="bold">1</text>
                <text x="342" y="96" fill="#93c5fd" fontSize="11" fontFamily="monospace" fontWeight="bold">0..N</text>

                {/* cliente (1) -> (0..1) usuarios */}
                <path d="M 130 190 L 130 270" stroke="#f472b6" strokeWidth="2.2" fill="none" />
                <text x="138" y="212" fill="#f9a8d4" fontSize="11" fontFamily="monospace" fontWeight="bold">1</text>
                <text x="138" y="260" fill="#f9a8d4" fontSize="11" fontFamily="monospace" fontWeight="bold">0..1</text>

                {/* usuarios (1) -> (N) pedido */}
                <path d="M 240 315 L 315 315 L 315 155 L 365 155" stroke="#f472b6" strokeWidth="2" strokeDasharray="5 3" fill="none" />
                <text x="252" y="306" fill="#f9a8d4" fontSize="10" fontFamily="monospace" fontWeight="bold">1 : N (usuario_id)</text>

                {/* vendedor (1) -> (0..1) usuarios */}
                <path d="M 365 405 L 240 405" stroke="#34d399" strokeWidth="2" fill="none" />
                <text x="345" y="396" fill="#6ee7b7" fontSize="11" fontFamily="monospace" fontWeight="bold">1</text>
                <text x="252" y="396" fill="#6ee7b7" fontSize="11" fontFamily="monospace" fontWeight="bold">0..1</text>

                {/* pedido (1) -> (N) detalle_pedido */}
                <path d="M 605 105 L 705 105" stroke="#60a5fa" strokeWidth="2.2" fill="none" markerEnd="url(#arrowBlue)" />
                <text x="615" y="96" fill="#93c5fd" fontSize="11" fontFamily="monospace" fontWeight="bold">1</text>
                <text x="678" y="96" fill="#93c5fd" fontSize="11" fontFamily="monospace" fontWeight="bold">1..N</text>

                {/* pedido (1) -> (1) pago */}
                <path d="M 485 210 L 485 270" stroke="#fbbf24" strokeWidth="2.2" fill="none" markerEnd="url(#arrowAmber)" />
                <text x="494" y="232" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">1 : 1</text>

                {/* detalle_pedido -> MongoDB productos (Application Join) */}
                <path d="M 855 210 L 855 275" stroke="#c084fc" strokeWidth="2.5" strokeDasharray="6 4" fill="none" markerEnd="url(#arrowPurple)" />
                <text x="865" y="246" fill="#d8b4fe" fontSize="11" fontFamily="monospace" fontWeight="bold">Join Híbrido (codigo)</text>

                {/* vendedor -> MongoDB productos (RUC) */}
                <path d="M 605 440 L 705 440" stroke="#34d399" strokeWidth="2" strokeDasharray="5 4" fill="none" />
                <text x="618" y="431" fill="#6ee7b7" fontSize="10" fontFamily="monospace" fontWeight="bold">vendedor_ruc</text>

                {/* TABLA 1: CLIENTE */}
                <g transform="translate(20, 25)">
                  <rect width="220" height="165" rx="12" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" />
                  <rect width="220" height="32" rx="10" fill="#1d4ed8" />
                  <text x="12" y="21" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">cliente (SQL)</text>
                  <text x="12" y="54" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id : SERIAL / INT</text>
                  <text x="12" y="74" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   nombre : VARCHAR(150)</text>
                  <text x="12" y="94" fill="#e2e8f0" fontSize="11" fontFamily="monospace">UQ email : VARCHAR(150)</text>
                  <text x="12" y="114" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   telefono : VARCHAR(25)</text>
                  <text x="12" y="134" fill="#93c5fd" fontSize="11" fontFamily="monospace">   region : VARCHAR(60)</text>
                  <text x="12" y="154" fill="#94a3b8" fontSize="10" fontFamily="monospace">   fecha_registro : TIMESTAMP</text>
                </g>

                {/* TABLA 2: PEDIDO */}
                <g transform="translate(365, 25)">
                  <rect width="240" height="185" rx="12" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                  <rect width="240" height="32" rx="10" fill="#047857" />
                  <text x="12" y="21" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">pedido (SQL · ACID)</text>
                  <text x="12" y="54" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id : SERIAL / INT</text>
                  <text x="12" y="74" fill="#60a5fa" fontSize="11" fontFamily="monospace" fontWeight="bold">FK cliente_id → cliente</text>
                  <text x="12" y="94" fill="#f472b6" fontSize="11" fontFamily="monospace" fontWeight="bold">FK usuario_id → usuarios</text>
                  <text x="12" y="114" fill="#6ee7b7" fontSize="11" fontFamily="monospace">   region : VARCHAR(60) [Frag]</text>
                  <text x="12" y="134" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   total : NUMERIC(12,2)</text>
                  <text x="12" y="154" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   estado : VARCHAR(40)</text>
                  <text x="12" y="174" fill="#94a3b8" fontSize="10" fontFamily="monospace">   fecha : TIMESTAMP</text>
                </g>

                {/* TABLA 3: DETALLE_PEDIDO */}
                <g transform="translate(705, 25)">
                  <rect width="330" height="185" rx="12" fill="#0f172a" stroke="#6366f1" strokeWidth="2" />
                  <rect width="330" height="32" rx="10" fill="#4338ca" />
                  <text x="12" y="21" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">detalle_pedido (SQL)</text>
                  <text x="12" y="54" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id : SERIAL / INT</text>
                  <text x="12" y="76" fill="#60a5fa" fontSize="11" fontFamily="monospace" fontWeight="bold">FK pedido_id → pedido(id)</text>
                  <text x="12" y="98" fill="#d8b4fe" fontSize="11" fontFamily="monospace" fontWeight="bold">🌐 producto_id_str → MongoDB</text>
                  <text x="12" y="120" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   cantidad : INT</text>
                  <text x="12" y="142" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   precio_unitario : NUMERIC(12,2)</text>
                  <text x="12" y="168" fill="#94a3b8" fontSize="10" fontFamily="monospace">   ON DELETE CASCADE</text>
                </g>

                {/* TABLA 4: USUARIOS (RBAC) */}
                <g transform="translate(20, 270)">
                  <rect width="220" height="215" rx="12" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
                  <rect width="220" height="32" rx="10" fill="#be185d" />
                  <text x="12" y="21" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">usuarios (RBAC)</text>
                  <text x="12" y="54" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id : SERIAL / INT</text>
                  <text x="12" y="74" fill="#e2e8f0" fontSize="11" fontFamily="monospace">UQ usuario : VARCHAR(60)</text>
                  <text x="12" y="94" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   password_hash : SHA-256</text>
                  <text x="12" y="114" fill="#f9a8d4" fontSize="11" fontFamily="monospace">   rol : ADMIN/VEND/CLI</text>
                  <text x="12" y="134" fill="#f9a8d4" fontSize="11" fontFamily="monospace">   administrador : BOOL(1/0)</text>
                  <text x="12" y="154" fill="#60a5fa" fontSize="11" fontFamily="monospace">FK cliente_id → cliente</text>
                  <text x="12" y="174" fill="#34d399" fontSize="11" fontFamily="monospace">FK vendedor_id → vendedor</text>
                  <text x="12" y="196" fill="#94a3b8" fontSize="10" fontFamily="monospace">   activo / ultimo_acceso</text>
                </g>

                {/* TABLA 5: PAGO */}
                <g transform="translate(365, 270)">
                  <rect width="240" height="105" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                  <rect width="240" height="28" rx="10" fill="#b45309" />
                  <text x="12" y="19" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">pago (SQL)</text>
                  <text x="12" y="48" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id | FK pedido_id</text>
                  <text x="12" y="68" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   metodo : YAPE / PLIN / VISA</text>
                  <text x="12" y="88" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   monto : NUMERIC(12,2) · estado</text>
                </g>

                {/* TABLA 6: VENDEDOR */}
                <g transform="translate(365, 390)">
                  <rect width="240" height="95" rx="12" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                  <rect width="240" height="28" rx="10" fill="#065f46" />
                  <text x="12" y="19" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">vendedor (SUNAT)</text>
                  <text x="12" y="48" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK id | UQ ruc : CHAR(11)</text>
                  <text x="12" y="68" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   razon_social : VARCHAR(180)</text>
                  <text x="12" y="86" fill="#94a3b8" fontSize="10" fontFamily="monospace">   categoria : VARCHAR(80)</text>
                </g>

                {/* COLECCIÓN NOSQL: MONGODB PRODUCTOS */}
                <g transform="translate(705, 275)">
                  <rect width="330" height="210" rx="14" fill="#1e1033" stroke="#a855f7" strokeWidth="2.5" strokeDasharray="6 3" />
                  <rect width="330" height="32" rx="12" fill="#7e22ce" />
                  <text x="12" y="21" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="bold">MongoDB NoSQL: productos (BSON)</text>
                  <text x="12" y="54" fill="#fcd34d" fontSize="11" fontFamily="monospace" fontWeight="bold">PK _id : ObjectId | codigo : SKU</text>
                  <text x="12" y="76" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   nombre, descripcion, categoria</text>
                  <text x="12" y="98" fill="#e2e8f0" fontSize="11" fontFamily="monospace">   precio (PEN) | stock (CAS $inc)</text>
                  <text x="12" y="120" fill="#6ee7b7" fontSize="11" fontFamily="monospace">   vendedor_ruc (ref → SQL vendedor)</text>
                  <text x="12" y="144" fill="#d8b4fe" fontSize="11" fontFamily="monospace" fontWeight="bold">   especificaciones : {'{ BSON Libre }'}</text>
                  <text x="12" y="166" fill="#c4b5fd" fontSize="10" fontFamily="monospace">     Laptop: CPU/RAM/GPU | Café: altitud</text>
                  <text x="12" y="186" fill="#c4b5fd" fontSize="10" fontFamily="monospace">     Textil: tallas_disponibles: [&quot;S&quot;,&quot;M&quot;,&quot;L&quot;]</text>
                </g>
              </svg>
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
                  <div className="text-indigo-700 font-bold">🔗 FK usuario_id ➔ usuarios(id)</div>
                  <div className="text-slate-700">▫ fecha (TIMESTAMP / DATETIME)</div>
                  <div className="text-slate-700">▫ total (NUMERIC 12,2)</div>
                  <div className="text-slate-700">▫ estado (VARCHAR 40)</div>
                  <div className="text-slate-700">▫ region (VARCHAR 60) [Fragmentación]</div>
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

              {/* Tabla USUARIOS (Seguridad RBAC) */}
              <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-rose-200 pb-2">
                  <span className="font-extrabold text-xs text-rose-900 font-mono">TABLA: usuarios</span>
                  <span className="text-[10px] bg-rose-200 text-rose-900 font-bold px-1.5 py-0.5 rounded">RBAC / SHA-256</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-slate-700">▫ usuario (VARCHAR 60 UNIQUE)</div>
                  <div className="text-slate-700">▫ password_hash (VARCHAR 128 SHA-256)</div>
                  <div className="text-rose-700 font-bold">▫ rol (ADMIN / VENDEDOR / CLIENTE)</div>
                  <div className="text-rose-700 font-bold">▫ administrador (BOOL / TINYINT 1/0)</div>
                  <div className="text-blue-700 font-bold">🔗 FK cliente_id ➔ cliente(id)</div>
                  <div className="text-emerald-700 font-bold">🔗 FK vendedor_id ➔ vendedor(id)</div>
                  <div className="text-slate-500">▫ activo / fecha_creacion / ultimo_acceso</div>
                </div>
              </div>

              {/* Tabla AUDITORIA_TRANSACCIONES (Triggers) */}
              <div className="rounded-2xl border-2 border-cyan-200 bg-cyan-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-cyan-200 pb-2">
                  <span className="font-extrabold text-xs text-cyan-900 font-mono">TABLA: auditoria_transacciones</span>
                  <span className="text-[10px] bg-cyan-200 text-cyan-900 font-bold px-1.5 py-0.5 rounded">TRIGGERS</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-amber-800 font-bold">🔑 PK id (INT / SERIAL)</div>
                  <div className="text-slate-700">▫ tabla_afectada (pedido / pago / usuarios)</div>
                  <div className="text-slate-700">▫ accion (INSERT / UPDATE)</div>
                  <div className="text-slate-700">▫ registro_id (INT)</div>
                  <div className="text-slate-700">▫ usuario_db (VARCHAR 60)</div>
                  <div className="text-slate-500">▫ fecha_evento / detalle (TEXT)</div>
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
                <div>• <strong>cliente</strong> (1) ─── (0..1) <strong>usuarios</strong>: Cada cliente puede tener su cuenta de acceso RBAC.</div>
                <div>• <strong>usuarios</strong> (1) ───&lt; (N) <strong>pedido</strong>: Trazabilidad de qué usuario registró cada pedido.</div>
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
          SUB-TAB: TERMINAL INTERACTIVA POLÍGLOTA (DIAPOSITIVA 10 - SQL + MONGO)
         ===================================================================== */}
      {activeSubTab === 'terminal' && (
        <div className="space-y-5">
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
                  Diapositiva 10 • Demostración de Consultas en Vivo (SQL + NoSQL)
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-slate-900 shrink-0" />
                  <span>Terminal Interactiva Políglota</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Ejecuta consultas reales contra <strong>{activeEngine}</strong> o <strong>MongoDB</strong> aquí mismo, o cópialas para comprobar el mismo resultado en SQLyog, pgAdmin o Compass.
                </p>
              </div>

              {/* Selector SQL vs MongoDB */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setTermMode('sql');
                    setTermQuery(TERMINAL_PRESETS.sql[0].query);
                    setTermResult(null);
                    setTermError('');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    termMode === 'sql'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  SQL ({activeEngine})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTermMode('mongodb');
                    setTermMongoOp('find');
                    setTermQuery(TERMINAL_PRESETS.mongodb[0].query);
                    setTermResult(null);
                    setTermError('');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    termMode === 'mongodb'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  MongoDB (productos)
                </button>
              </div>
            </div>

            {/* Consultas Listas (1 clic) */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Consultas listas para Diapositiva 10 (1 clic carga y ejecuta):
              </span>
              <div className="flex flex-wrap gap-2">
                {(termMode === 'sql' ? TERMINAL_PRESETS.sql : TERMINAL_PRESETS.mongodb).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const nextOp = preset.op || 'find';
                      setTermMongoOp(nextOp);
                      setTermQuery(preset.query);
                      handleRunTerminal({
                        mode: termMode,
                        mongo_operation: nextOp,
                        query: preset.query,
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 text-slate-700 text-xs font-semibold transition-all"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor de Consulta */}
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner">
              <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span>
                  {termMode === 'sql'
                    ? `MOTOR ACTIVO: ${activeEngine} (Solo lectura segura: SELECT / SHOW / EXPLAIN)`
                    : `COLECCIÓN: marketplace_peru_nosql.productos (${termMongoOp === 'aggregate' ? 'aggregate([...])' : 'find({...})'})`}
                </span>
                {termMode === 'mongodb' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTermMongoOp('find')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        termMongoOp === 'find' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      find()
                    </button>
                    <button
                      type="button"
                      onClick={() => setTermMongoOp('aggregate')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        termMongoOp === 'aggregate' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      aggregate()
                    </button>
                  </div>
                )}
              </div>
              <textarea
                value={termQuery}
                onChange={(e) => setTermQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunTerminal();
                  }
                }}
                rows={5}
                spellCheck={false}
                className="w-full p-4 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                placeholder={
                  termMode === 'sql'
                    ? 'SELECT * FROM pedido LIMIT 10;'
                    : '{ "categoria": "Tecnología" }'
                }
              />
              <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 font-mono">
                  Tip: presiona Ctrl + Enter para ejecutar al instante
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cmd =
                        termResult?.native_command ||
                        (termMode === 'sql'
                          ? termQuery
                          : termMongoOp === 'aggregate'
                          ? `db.productos.aggregate(${termQuery})`
                          : `db.productos.find(${termQuery})`);
                      navigator.clipboard.writeText(cmd);
                      setCopiedTermCmd(true);
                      setTimeout(() => setCopiedTermCmd(false), 1800);
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-700"
                  >
                    {copiedTermCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTermCmd ? 'Copiado' : 'Copiar para Gestor'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={termLoading}
                    onClick={() => handleRunTerminal()}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{termLoading ? 'Ejecutando...' : 'Ejecutar Consulta'}</span>
                  </button>
                </div>
              </div>
            </div>

            {termError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
                {termError}
              </div>
            )}

            {/* Resultado Real en Vivo */}
            {termResult && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">
                      Motor: {termResult.engine}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                      {termResult.row_count} {termResult.mode === 'sql' ? 'filas' : 'documentos'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                      ⏱ {termResult.elapsed_ms} ms
                    </span>
                  </div>
                </div>

                {termResult.mode === 'sql' ? (
                  termResult.rows.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      La consulta se ejecutó correctamente pero no devolvió filas.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                          <tr>
                            {termResult.columns.map((col) => (
                              <th key={col} className="p-3 whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {termResult.rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              {termResult.columns.map((col) => (
                                <td key={col} className="p-3 text-slate-800 whitespace-nowrap">
                                  {row[col] === null || row[col] === undefined ? (
                                    <span className="text-slate-400 italic">NULL</span>
                                  ) : (
                                    String(row[col])
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : (
                  <pre className="p-4 bg-slate-950 text-emerald-300 rounded-2xl font-mono text-xs overflow-x-auto max-h-[420px] leading-relaxed border border-slate-800">
                    {JSON.stringify(termResult.documents, null, 2)}
                  </pre>
                )}
              </div>
            )}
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

