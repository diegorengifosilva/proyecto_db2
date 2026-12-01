import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CatalogView from './components/CatalogView';
import OrdersView from './components/OrdersView';
import AcidDemoModal from './components/AcidDemoModal';
import ArchitectureExplanation from './components/ArchitectureExplanation';
import DatabaseIIHub from './components/DatabaseIIHub';
import CheckoutModal from './components/CheckoutModal';
import NewProductModal from './components/NewProductModal';
import LoginPage from './components/LoginPage';
import api from './services/api';
import { RefreshCw, AlertCircle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('catalogo');
  const [systemStatus, setSystemStatus] = useState(null);
  const [productos, setProductos] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState('TODAS');
  const [clientes, setClientes] = useState([]);
  const [vendedores, setVendedores] = useState([]);

  // Sesión obligatoria validada contra la tabla relacional 'usuarios'
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('qhatu_user_session');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      return parsed && parsed.id && parsed.usuario ? parsed : null;
    } catch {
      return null;
    }
  });

  // Carrito de compras
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('qhatu_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNewProductOpen, setIsNewProductOpen] = useState(false);
  const [isSwitchingEngine, setIsSwitchingEngine] = useState(false);
  const [alertMessage, setAlertMessage] = useState(null);
  const [pendingTerminalQuery, setPendingTerminalQuery] = useState(null);

  const handleOpenInTerminal = (queryConfig) => {
    setPendingTerminalQuery({ ...queryConfig, _ts: Date.now() });
    setActiveTab('bd2-hub');
  };

  const userRole = currentUser?.role || 'cliente';
  const isAdmin = Boolean(currentUser?.administrador) || userRole === 'admin';
  const isVendedor = !isAdmin && userRole === 'vendedor';

  // Sincronizar sesión y headers X-User-Role / X-User-Id con el Backend
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('qhatu_user_session', JSON.stringify(currentUser));
      api.setAuthContext(currentUser.role, currentUser.id);
    } else {
      localStorage.removeItem('qhatu_user_session');
      api.setAuthContext('cliente', null);
    }
  }, [currentUser]);

  // Guardar carrito
  useEffect(() => {
    localStorage.setItem('qhatu_cart', JSON.stringify(cart));
  }, [cart]);

  // Carga inicial cuando el usuario ya inició sesión
  const loadInitialData = async () => {
    try {
      const [statusData, prodsData, clientsData, vendorsData] = await Promise.all([
        api.getStatus(),
        api.getProductos(),
        api.getClientes(),
        api.getVendedores(),
      ]);
      setSystemStatus(statusData);
      setProductos(prodsData);
      setClientes(clientsData);
      setVendedores(vendorsData);
    } catch (err) {
      console.error('Error cargando datos:', err);
      showAlert('Asegúrate de que la API de Python esté ejecutándose en el puerto 8000.', 'error');
    }
  };

  useEffect(() => {
    if (currentUser) {
      api.setAuthContext(currentUser.role, currentUser.id);
      loadInitialData();
    }
  }, [currentUser?.id, currentUser?.role]);

  const handleLoginSuccess = (user) => {
    api.setAuthContext(user.role, user.id);
    setCurrentUser(user);
    setActiveTab('catalogo');
    showAlert(
      user.administrador
        ? `Bienvenido @${user.usuario} — Sesión Administrador (DBA)`
        : user.role === 'vendedor'
        ? `Bienvenido @${user.usuario} — Portal Vendedor (${user.vendedor?.razon_social || user.nombre})`
        : `Bienvenido ${user.nombre} (@${user.usuario} · ${user.region || 'LIMA'})`,
      'success'
    );
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCart([]);
    setActiveTab('catalogo');
    setIsCartOpen(false);
    setIsNewProductOpen(false);
    localStorage.removeItem('qhatu_user_session');
    localStorage.removeItem('qhatu_cart');
  };

  // Filtrar productos por categoría
  const handleCategoryChange = async (cat) => {
    setCategoriaActiva(cat);
    try {
      const prods = await api.getProductos(cat);
      setProductos(prods);
    } catch (err) {
      console.error('Error filtrando categoría:', err);
    }
  };

  // Alternar Motor Relacional (Solo DBA)
  const handleSwitchEngine = async (engineName) => {
    if (!isAdmin) return;
    if (systemStatus?.active_engine?.toLowerCase() === engineName.toLowerCase()) return;

    setIsSwitchingEngine(true);
    try {
      const res = await api.switchEngine(engineName);
      setSystemStatus((prev) => ({ ...prev, active_engine: res.active_engine }));
      showAlert(`Motor Relacional alternado con éxito a ${res.active_engine}`, 'success');
      const clientsData = await api.getClientes();
      setClientes(clientsData);
    } catch (err) {
      showAlert(
        'Error al alternar motor relacional: ' + (err.response?.data?.detail || err.message),
        'error'
      );
    } finally {
      setIsSwitchingEngine(false);
    }
  };

  const showAlert = (message, type = 'info') => {
    setAlertMessage({ message, type });
    setTimeout(() => setAlertMessage(null), 4000);
  };

  // Funciones de Carrito
  const handleAddToCart = (producto) => {
    setCart((prev) => {
      const id = producto.codigo || producto._id;
      const exists = prev.find((item) => (item.codigo || item._id) === id);
      if (exists) {
        return prev.map((item) =>
          (item.codigo || item._id) === id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...producto, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        (item.codigo || item._id) === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => (item.codigo || item._id) !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCheckoutProcess = async (payload) => {
    const res = await api.crearPedidoACID({
      ...payload,
      usuario_id: currentUser?.id || null,
    });
    const prods = await api.getProductos(categoriaActiva);
    setProductos(prods);
    const status = await api.getStatus();
    setSystemStatus(status);
    return res;
  };

  const handleReseed = async () => {
    if (!isAdmin) return;
    try {
      await api.reseedDatabase();
      loadInitialData();
      showAlert('Bases de datos reiniciadas con datos de prueba académicos.', 'success');
    } catch (err) {
      showAlert('Error al reiniciar BD: ' + (err.response?.data?.detail || err.message), 'error');
    }
  };

  // PANTALLA DE LOGIN PREVIA AL SISTEMA
  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const totalCartItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-red-500 selection:text-white">
      {/* Toast Alert Flotante */}
      {alertMessage && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50">
          <div
            className={`p-3.5 sm:p-4 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-bold max-w-md ml-auto ${
              alertMessage.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            <AlertCircle
              className={`w-4 h-4 shrink-0 ${
                alertMessage.type === 'error' ? 'text-rose-500' : 'text-emerald-400'
              }`}
            />
            <span>{alertMessage.message}</span>
          </div>
        </div>
      )}

      <div>
        {/* Barra de Navegación Superior Responsiva */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          cartCount={totalCartItems}
          onOpenCart={() => setIsCartOpen(true)}
          systemStatus={systemStatus}
          onSwitchEngine={handleSwitchEngine}
          isSwitching={isSwitchingEngine}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {/* Contenido Principal */}
        <main className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 py-5 sm:py-8">
          {activeTab === 'catalogo' && (
            <CatalogView
              productos={productos}
              categoriaActiva={categoriaActiva}
              setCategoriaActiva={handleCategoryChange}
              onAddToCart={handleAddToCart}
              onOpenNuevoProducto={() => setIsNewProductOpen(true)}
              systemStatus={systemStatus}
              currentUser={currentUser}
              onOpenInTerminal={handleOpenInTerminal}
            />
          )}

          {activeTab === 'bd2-hub' && isAdmin && (
            <DatabaseIIHub
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              onRefreshAll={loadInitialData}
              pendingTerminalQuery={pendingTerminalQuery}
            />
          )}

          {activeTab === 'pedidos' && (
            <OrdersView
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'acid-demo' && isAdmin && (
            <AcidDemoModal
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              onSwitchEngine={handleSwitchEngine}
              clientes={clientes}
              productos={productos}
              onRefreshAll={loadInitialData}
            />
          )}

          {activeTab === 'arquitectura' && isAdmin && <ArchitectureExplanation />}
        </main>
      </div>

      {/* Modal de Checkout / Carrito */}
      <CheckoutModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        clientes={clientes}
        activeEngine={systemStatus?.active_engine || 'MySQL'}
        onProcessCheckout={handleCheckoutProcess}
        currentUser={currentUser}
      />

      {/* Modal de Nuevo Producto Flexible (Admin o Vendedor) */}
      {(isAdmin || isVendedor) && (
        <NewProductModal
          isOpen={isNewProductOpen}
          onClose={() => setIsNewProductOpen(false)}
          vendedores={vendedores}
          currentUser={currentUser}
          onProductCreated={() => {
            showAlert('Producto guardado exitosamente en MongoDB.', 'success');
            handleCategoryChange(categoriaActiva);
          }}
        />
      )}

      {/* Pie de Página */}
      <footer className="mt-12 sm:mt-16 bg-white border-t border-slate-200 py-6 sm:py-8 text-center text-xs text-slate-500 px-4">
        <div className="max-w-7xl mx-auto space-y-2">
          {isAdmin ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-bold text-slate-700">
                <span>Curso: Base de Datos II (UTP)</span>
                <span className="hidden sm:inline">•</span>
                <span>Modalidad A: QhatuPerú Marketplace Políglota</span>
              </div>
              <p className="text-slate-400">
                Arquitectura Políglota: MariaDB/MySQL + PostgreSQL 18 (Adaptador ACID) + MongoDB 9 (Repositorio BSON)
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleReseed}
                  className="text-[11px] font-bold text-slate-400 hover:text-red-600 transition-colors inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reinicializar Datos de Prueba (Seed DBA)</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <div className="font-bold text-slate-700">QhatuPerú • Marketplace Peruano</div>
              <p className="text-slate-400">
                Envíos a Lima y provincias · Pagos seguros con Yape, Plin y tarjetas
              </p>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
