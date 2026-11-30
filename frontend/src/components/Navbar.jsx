import React from 'react';
import { ShoppingCart, Database, Layers, ShieldCheck, RefreshCw, Cpu, ShoppingBag, User } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  cartCount,
  onOpenCart,
  systemStatus,
  onSwitchEngine,
  isSwitching,
  onReseed,
  userRole,
  setUserRole
}) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo y Nombre */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-rose-200">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-extrabold tracking-tight text-slate-900">
                  Qhatu<span className="text-red-600">Perú</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                  E-commerce
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Base de Datos II • Arquitectura Políglota
              </p>
            </div>
          </div>

          {/* Menú de Navegación */}
          <nav className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('catalogo')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${
                activeTab === 'catalogo'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>{userRole === 'admin' ? 'Catálogo NoSQL' : 'Catálogo de Productos'}</span>
            </button>

            {userRole === 'admin' && (
              <button
                onClick={() => setActiveTab('bd2-hub')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${
                  activeTab === 'bd2-hub'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Cpu className="w-4 h-4 text-white" />
                <span>Núcleo BD II (Sílabo UTP)</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('pedidos')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${
                activeTab === 'pedidos'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Database className="w-4 h-4 text-blue-400" />
              <span>{userRole === 'admin' ? 'Pedidos (SQL)' : 'Mis Pedidos'}</span>
            </button>

            {userRole === 'admin' && (
              <>
                <button
                  onClick={() => setActiveTab('acid-demo')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${
                    activeTab === 'acid-demo'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Laboratorio ACID</span>
                </button>

                <button
                  onClick={() => setActiveTab('arquitectura')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${
                    activeTab === 'arquitectura'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Cpu className="w-4 h-4 text-purple-400" />
                  <span>Informe Arquitectura</span>
                </button>
              </>
            )}
          </nav>

          {/* Selector de Perfil (RBAC) + Selector de Motor SQL + Carrito */}
          <div className="flex items-center space-x-2.5">
            {/* Selector de Perfil / Cuenta (RBAC) */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setUserRole('admin')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${
                  userRole === 'admin'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Cuenta con acceso total DDL/DML, Backups y Laboratorio"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Admin (DBA)</span>
              </button>
              <button
                onClick={() => {
                  setUserRole('cliente');
                  if (activeTab !== 'catalogo' && activeTab !== 'pedidos') {
                    setActiveTab('catalogo');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${
                  userRole === 'cliente'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Cuenta de cliente final (Solo compras y pedidos)"
              >
                <User className="w-3.5 h-3.5 text-white" />
                <span className="hidden sm:inline">Cliente</span>
              </button>
            </div>

            {/* Toggle Motor Relacional (Solo visible para Admin) */}
            {userRole === 'admin' && (
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase px-1.5 hidden xl:inline">
                  Motor:
                </span>
                <button
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('mysql')}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${
                    systemStatus?.active_engine === 'MySQL'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>MySQL</span>
                </button>
                <button
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('postgresql')}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${
                    systemStatus?.active_engine === 'PostgreSQL'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>PostgreSQL</span>
                </button>
              </div>
            )}

            {/* Carrito de Compras */}
            <button
              onClick={onOpenCart}
              className="relative p-2.5 text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl transition-all shadow-sm"
              title="Ver Carrito de Compras"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

