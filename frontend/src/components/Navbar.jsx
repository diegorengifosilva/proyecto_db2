import React, { useState } from 'react';
import {
  ShoppingCart,
  Database,
  Layers,
  ShieldCheck,
  Cpu,
  ShoppingBag,
  User,
  Menu,
  X,
  LogOut,
  MapPin,
  BookOpen,
  Store,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  cartCount,
  onOpenCart,
  systemStatus,
  onSwitchEngine,
  isSwitching,
  currentUser,
  onLogout,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userRole = currentUser?.role || 'admin';
  const isAdmin = userRole === 'admin';
  const isVendedor = userRole === 'vendedor';

  const navItems = [
    {
      id: 'catalogo',
      label: isAdmin ? 'Catálogo' : isVendedor ? 'Catálogo Marca' : 'Tienda',
      icon: Layers,
      iconColor: 'text-emerald-400',
      visible: true,
    },
    {
      id: 'bd2-hub',
      label: 'Núcleo BD II',
      icon: Cpu,
      iconColor: activeTab === 'bd2-hub' ? 'text-white' : 'text-red-500',
      activeBg: 'bg-red-600 text-white shadow-sm',
      visible: isAdmin,
    },
    {
      id: 'pedidos',
      label: isAdmin ? 'Pedidos' : 'Mis Pedidos',
      icon: Database,
      iconColor: 'text-blue-400',
      visible: !isVendedor,
    },
    {
      id: 'acid-demo',
      label: 'Lab ACID',
      icon: ShieldCheck,
      iconColor: 'text-amber-400',
      visible: isAdmin,
    },
    {
      id: 'arquitectura',
      label: 'Arquitectura',
      icon: BookOpen,
      iconColor: 'text-purple-400',
      visible: isAdmin,
    },
  ].filter((item) => item.visible);

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const shortClientName = currentUser?.nombre
    ? currentUser.nombre.split(' ').slice(0, 2).join(' ')
    : 'Cliente';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-3">
          {/* Logo y Marca */}
          <button
            type="button"
            onClick={() => handleNavClick('catalogo')}
            className="flex items-center gap-2.5 shrink-0 text-left group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-rose-200 shrink-0 group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
                  Qhatu<span className="text-red-600">Perú</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-red-100 text-red-700 whitespace-nowrap">
                  {isAdmin ? 'BD II' : isVendedor ? 'Vendedor' : 'Tienda'}
                </span>
              </div>
              <p className="hidden xl:block text-[11px] text-slate-500 font-medium whitespace-nowrap">
                {isAdmin ? 'Arquitectura Políglota' : 'Marketplace Peruano'}
              </p>
            </div>
          </button>

          {/* Navegación Desktop (sin saltos de línea) */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? item.activeBg || 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Acciones Derecha: Cuenta (RBAC) + Motor SQL (Admin) + Carrito + Menú Móvil */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Badge Usuario Autenticado + Botón Cerrar Sesión */}
            <div className="flex items-center gap-1.5">
              <div
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shadow-sm ${
                  isAdmin
                    ? 'bg-slate-900 border-slate-800 text-white'
                    : isVendedor
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
                title={`Usuario: @${currentUser?.usuario || 'admin'} | Rol: ${currentUser?.rol || userRole.toUpperCase()}`}
              >
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : isVendedor ? (
                  <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <User className="w-3.5 h-3.5 text-red-600 shrink-0" />
                )}
                <span className="max-w-[90px] sm:max-w-[135px] truncate">
                  {isAdmin ? `@${currentUser?.usuario || 'admin'}` : shortClientName}
                </span>
                {!isAdmin && !isVendedor && currentUser?.region && (
                  <span className="hidden md:inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md bg-white/80 text-red-700 border border-red-200">
                    <MapPin className="w-2.5 h-2.5" />
                    {currentUser.region}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="p-2 text-slate-500 hover:text-red-600 bg-white border border-slate-200 hover:border-red-200 hover:bg-red-50 rounded-xl transition-all shadow-sm shrink-0"
                title="Cerrar sesión (volver al Login)"
                aria-label="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Toggle Motor Relacional (Solo Admin en pantallas >= md) */}
            {isAdmin && (
              <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('mysql')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                    systemStatus?.active_engine === 'MySQL'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Usar motor MySQL / MariaDB"
                >
                  MySQL
                </button>
                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('postgresql')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                    systemStatus?.active_engine === 'PostgreSQL'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Usar motor PostgreSQL 18"
                >
                  PostgreSQL
                </button>
              </div>
            )}

            {/* Carrito de Compras (Solo Admin o Cliente, oculto para Vendedor) */}
            {!isVendedor && (
              <button
                type="button"
                onClick={onOpenCart}
                className="relative p-2 sm:p-2.5 text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl transition-all shadow-sm shrink-0"
                title="Ver Carrito de Compras"
                aria-label="Abrir carrito"
              >
                <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {/* Botón Hamburguesa (Móvil y Tablet < lg) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
              aria-label="Abrir menú de navegación"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Panel Desplegable Responsivo para Móvil y Tablet (< lg) */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3 shadow-lg">
          <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${
                    isActive
                      ? item.activeBg || 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-700 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Selector de Motor SQL en pantallas pequeñas (< md) */}
          {isAdmin && (
            <div className="md:hidden pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                Motor Relacional:
              </span>
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('mysql')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    systemStatus?.active_engine === 'MySQL'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  MySQL
                </button>
                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => onSwitchEngine('postgresql')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    systemStatus?.active_engine === 'PostgreSQL'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  PostgreSQL
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
