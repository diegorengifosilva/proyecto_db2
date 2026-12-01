import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  User,
  Lock,
  LogIn,
  UserPlus,
  ShieldCheck,
  MapPin,
  Eye,
  EyeOff,
  AlertCircle,
  Database,
  Layers,
  Sparkles,
  ArrowRight,
  Store,
} from 'lucide-react';
import api from '../services/api';

const REGIONES_PERU = ['LIMA', 'AREQUIPA', 'CUSCO', 'TRUJILLO', 'PIURA', 'CHICLAYO', 'HUANCAYO'];
const CATEGORIAS_VENDEDOR = [
  'Tecnología',
  'Moda y Textil',
  'Alimentos y Gourmet',
  'Hogar y Electrodomésticos',
  'Artesanías y Cultura',
];

const QUICK_ACCOUNTS = [
  { label: 'Admin (DBA)', usuario: 'admin', pass: 'admin123', badge: 'ADMIN (1)', role: 'admin' },
  { label: 'TechStore · Marca', usuario: 'techstore', pass: '123456', badge: 'VENDEDOR', role: 'vendedor' },
  { label: 'Carlos · LIMA', usuario: 'carlos', pass: '123456', badge: 'CLIENTE', role: 'cliente' },
  { label: 'Luciana · AREQUIPA', usuario: 'luciana', pass: '123456', badge: 'CLIENTE', role: 'cliente' },
];

export default function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [tipoCuenta, setTipoCuenta] = useState('cliente'); // 'cliente' | 'vendedor'

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Campos Cliente
  const [nombre, setNombre] = useState('');
  const [region, setRegion] = useState('LIMA');

  // Campos Vendedor (Tabla SQL 'vendedor')
  const [razonSocial, setRazonSocial] = useState('');
  const [ruc, setRuc] = useState('');
  const [categoria, setCategoria] = useState('Tecnología');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusInfo, setStatusInfo] = useState(null);

  useEffect(() => {
    api.getStatus().then(setStatusInfo).catch(() => {});
  }, []);

  const handleQuickFill = (acc) => {
    setMode('login');
    setUsuario(acc.usuario);
    setPassword(acc.pass);
    setError('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!usuario.trim() || !password) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(usuario.trim(), password);
      if (res?.success && res?.user) {
        onLoginSuccess(res.user);
      } else {
        setError('No se pudo validar el acceso.');
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Error de conexión con el servidor. Verifica que la API (puerto 8000) esté activa.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!usuario.trim() || !password) {
      setError('Ingresa usuario y contraseña.');
      return;
    }

    const payload =
      tipoCuenta === 'vendedor'
        ? {
            tipo_cuenta: 'vendedor',
            usuario: usuario.trim(),
            password,
            razon_social: razonSocial.trim(),
            ruc: ruc.trim(),
            categoria,
          }
        : {
            tipo_cuenta: 'cliente',
            usuario: usuario.trim(),
            password,
            nombre: nombre.trim(),
            region,
          };

    setLoading(true);
    try {
      const res = await api.register(payload);
      if (res?.success && res?.user) {
        onLoginSuccess(res.user);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Panel Izquierdo */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-red-950 to-slate-950 text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center shadow-lg shadow-red-600/30 shrink-0">
                <ShoppingBag className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Qhatu<span className="text-red-400">Perú</span>
                </h1>
                <p className="text-xs text-slate-300 font-medium">
                  Marketplace Peruano Políglota
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h2 className="text-lg sm:text-xl font-bold leading-snug">
                Seguridad RBAC con 3 Roles en Base de Datos
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Autenticación cifrada (SHA-256) sobre la tabla{' '}
                <code className="text-emerald-300 font-mono">usuarios</code> separando{' '}
                <strong className="text-amber-300">Admin (DBA)</strong>,{' '}
                <strong className="text-emerald-300">Vendedor</strong> (tabla{' '}
                <code className="font-mono">vendedor</code>) y{' '}
                <strong className="text-rose-300">Cliente</strong> (tabla{' '}
                <code className="font-mono">cliente</code>).
              </p>
            </div>

            <div className="space-y-2 pt-2 text-[11px] font-mono">
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Database className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  SQL Dual:{' '}
                  <strong className="text-white">
                    {statusInfo?.active_engine || 'MySQL / PostgreSQL'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  NoSQL:{' '}
                  <strong className="text-white">
                    MongoDB {statusInfo?.nosql_is_mock ? '(Mock)' : '(Físico)'}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/10 text-[11px] text-slate-400">
            UTP • Base de Datos II (100000SI46) • Modalidad A
          </div>
        </div>

        {/* Panel Derecho */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-4 h-4 text-red-600" />
              <span>Iniciar Sesión</span>
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setUsuario(''); setPassword(''); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>Crear Cuenta Rápida</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Usuario</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder="Ej. admin, techstore, carlos, luciana..."
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Contraseña</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-red-600 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 disabled:opacity-60"
              >
                <span>{loading ? 'Validando en Base de Datos...' : 'Ingresar a QhatuPerú'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Autocompletado de los 3 Roles */}
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Cuentas de prueba (3 roles RBAC)
                  </span>
                  <span className="text-slate-400">1 clic</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_ACCOUNTS.map((acc) => (
                    <button
                      type="button"
                      key={acc.usuario}
                      onClick={() => handleQuickFill(acc)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-1.5 ${
                        usuario === acc.usuario
                          ? 'border-red-500 bg-red-50/70'
                          : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1">
                          {acc.role === 'admin' ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          ) : acc.role === 'vendedor' ? (
                            <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <User className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          )}
                          <span className="truncate">{acc.label}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          @{acc.usuario} · {acc.badge}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              {/* Selector: ¿Cliente o Vendedor? */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setTipoCuenta('cliente'); setError(''); }}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    tipoCuenta === 'cliente'
                      ? 'border-red-600 bg-red-50/70'
                      : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <User className="w-4 h-4 text-red-600" />
                    <span>Soy Cliente</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Tabla <code className="font-mono">cliente</code> · Realizar pedidos
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => { setTipoCuenta('vendedor'); setError(''); }}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    tipoCuenta === 'vendedor'
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>Soy Vendedor</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Tabla <code className="font-mono">vendedor</code> · Subir productos
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Usuario</label>
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder={tipoCuenta === 'vendedor' ? 'ej. inka.store' : 'ej. diego'}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Contraseña</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mín. 4 caracteres"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    required
                  />
                </div>
              </div>

              {tipoCuenta === 'cliente' ? (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Nombre completo</label>
                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Diego Rengifo Silva"
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Región de envío (Fragmentación Horizontal)
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-red-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                      >
                        {REGIONES_PERU.map((r) => (
                          <option key={r} value={r}>
                            {r} {r === 'LIMA' ? '(Nodo Sede Lima)' : '(Nodo Provincias)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Razón Social / Marca</label>
                    <input
                      type="text"
                      value={razonSocial}
                      onChange={(e) => setRazonSocial(e.target.value)}
                      placeholder="Ej. InkaTech Perú S.A.C."
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">RUC (11 dígitos)</label>
                      <input
                        type="text"
                        maxLength={11}
                        value={ruc}
                        onChange={(e) => setRuc(e.target.value.replace(/\D/g, ''))}
                        placeholder="20609988771"
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Categoría</label>
                      <select
                        value={categoria}
                        onChange={(e) => setCategoria(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                      >
                        {CATEGORIAS_VENDEDOR.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 px-4 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 disabled:opacity-60 ${
                  tipoCuenta === 'vendedor'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Registrando en MySQL y PostgreSQL...'
                    : tipoCuenta === 'vendedor'
                    ? 'Registrar Marca e Ingresar'
                    : 'Registrarme e Ingresar'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
