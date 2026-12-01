import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  User,
  MapPin,
  Lock,
  Mail,
  LogIn,
  CheckCircle2,
  Database,
  ShoppingBag,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export default function LoginModal({
  isOpen,
  onClose,
  clientes = [],
  currentUser,
  onSelectSession,
}) {
  const [mode, setMode] = useState('quick'); // 'quick' | 'credentials'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSelectAdmin = () => {
    onSelectSession({
      role: 'admin',
      nombre: 'Administrador (DBA)',
      email: 'admin@qhatuperu.pe',
      region: 'TODAS',
      cliente: null,
    });
    setError('');
    onClose();
  };

  const handleSelectCliente = (cliente) => {
    onSelectSession({
      role: 'cliente',
      nombre: cliente.nombre,
      email: cliente.email,
      region: cliente.region || 'LIMA',
      cliente,
    });
    setError('');
    onClose();
  };

  const handleCredentialsSubmit = (e) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    // Acceso Administrador (DBA)
    if (normalizedEmail === 'admin@qhatuperu.pe' || normalizedEmail === 'dba@qhatuperu.pe') {
      if (password !== 'admin123' && password !== '270509') {
        setError('Contraseña incorrecta para DBA (usa admin123).');
        return;
      }
      handleSelectAdmin();
      return;
    }

    // Acceso Cliente real registrado en la BD relacional
    const matchedClient = clientes.find(
      (c) => c.email?.toLowerCase() === normalizedEmail
    );
    if (!matchedClient) {
      setError('Correo no registrado. Prueba con admin@qhatuperu.pe o un cliente de la BD.');
      return;
    }
    if (password !== '123456' && password !== 'cliente123') {
      setError('Contraseña incorrecta para cliente (clave demo: 123456).');
      return;
    }
    handleSelectCliente(matchedClient);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center shrink-0 shadow-md">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Control de Acceso y Sesión (RBAC)
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Principio de Menor Privilegio · QhatuPerú Políglota
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors shrink-0"
            aria-label="Cerrar ventana de sesión"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector de Modo */}
        <div className="px-5 pt-4 bg-slate-50 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => { setMode('quick'); setError(''); }}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-all flex items-center gap-1.5 ${
              mode === 'quick'
                ? 'border-red-600 text-slate-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Cambio Rápido (1 clic)</span>
          </button>
          <button
            type="button"
            onClick={() => { setMode('credentials'); setError(''); }}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-all flex items-center gap-1.5 ${
              mode === 'credentials'
                ? 'border-red-600 text-slate-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 text-blue-500" />
            <span>Iniciar con Correo y Clave</span>
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {mode === 'quick' ? (
            <>
              {/* Tarjeta Admin (DBA) */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Rol de Administración (Privilegios Totales)
                </span>
                <button
                  type="button"
                  onClick={handleSelectAdmin}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                    currentUser?.role === 'admin'
                      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-400 hover:bg-white text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      currentUser?.role === 'admin' ? 'bg-amber-400/20 text-amber-400' : 'bg-slate-900 text-amber-400'
                    }`}>
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm flex items-center gap-2 flex-wrap">
                        <span>Administrador (DBA)</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/30">
                          admin@qhatuperu.pe
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 ${currentUser?.role === 'admin' ? 'text-slate-300' : 'text-slate-500'}`}>
                        Acceso completo: Núcleo BD II, Hot-Swap MySQL/PostgreSQL, Backups, Lab ACID y creación NoSQL.
                      </p>
                    </div>
                  </div>
                  {currentUser?.role === 'admin' && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                </button>
              </div>

              {/* Lista de Clientes Reales de la BD */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cuentas de Clientes Reales (Tabla SQL `cliente`)
                  </span>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                    Filtra pedidos y región
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {clientes.map((c) => {
                    const isSelected =
                      currentUser?.role === 'cliente' && currentUser?.cliente?.id === c.id;
                    const isLima = (c.region || 'LIMA').toUpperCase() === 'LIMA';
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => handleSelectCliente(c)}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'border-red-600 bg-red-50/70 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-red-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <User className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-red-600' : 'text-slate-400'}`} />
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {c.nombre}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                            {c.email}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isLima
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              <MapPin className="w-2.5 h-2.5" />
                              {c.region || 'LIMA'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {isLima ? 'Nodo Lima' : 'Nodo Provincias'}
                            </span>
                          </div>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <Database className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  En modo <strong>Cliente</strong>, el sistema oculta la infraestructura interna, filtra solo sus pedidos y envía <code className="font-mono bg-slate-200/70 px-1 rounded">X-User-Role: cliente</code> al backend FastAPI (bloqueando operaciones DBA con HTTP 403).
                </span>
              </div>
            </>
          ) : (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@qhatuperu.pe o carlos.mendoza@pucp.edu.pe"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>Ingresar al Sistema</span>
              </button>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-red-600" />
                  <span>Credenciales de Demostración (Sustentación)</span>
                </div>
                <div>
                  • <strong>DBA:</strong>{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">admin@qhatuperu.pe</code> /{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">admin123</code>
                </div>
                <div>
                  • <strong>Cliente:</strong>{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                    {clientes[0]?.email || 'carlos.mendoza@pucp.edu.pe'}
                  </code>{' '}
                  / <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">123456</code>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
