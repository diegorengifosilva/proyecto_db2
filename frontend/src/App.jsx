import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CatalogView from './components/CatalogView';
import OrdersView from './components/OrdersView';
import AcidDemoModal from './components/AcidDemoModal';
import ArchitectureExplanation from './components/ArchitectureExplanation';
import DatabaseIIHub from './components/DatabaseIIHub';
import CheckoutModal from './components/CheckoutModal';
import NewProductModal from './components/NewProductModal';
import api from './services/api';
import { Layers, Database, ShieldCheck, Cpu, RefreshCw, AlertCircle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('catalogo');
  const [systemStatus, setSystemStatus] = useState(null);
  const [productos, setProductos] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState('TODAS');
  const [clientes, setClientes] = useState([]);
  const [vendedores, setVendedores] = useState([]);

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

  // Perfil / Rol de usuario activo (RBAC: 'admin' | 'cliente')
  const [userRole, setUserRole] = useState('admin');

  // Guardar carrito
  useEffect(() => {
    localStorage.setItem('qhatu_cart', JSON.stringify(cart));
  }, [cart]);

  // Carga inicial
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
      console.error("Error cargando datos:", err);
      showAlert("Asegúrate de que la API de Python esté ejecutándose en el puerto 8000.", "error");
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Filtrar productos por categoría
  const handleCategoryChange = async (cat) => {
    setCategoriaActiva(cat);
    try {
      const prods = await api.getProductos(cat);
      setProductos(prods);
    } catch (err) {
      console.error("Error filtrando categoría:", err);
    }
  };

  // Alternar Motor Relacional
  const handleSwitchEngine = async (engineName) => {
    if (systemStatus?.active_engine?.toLowerCase() === engineName.toLowerCase()) return;

    setIsSwitchingEngine(true);
    try {
      const res = await api.switchEngine(engineName);
      setSystemStatus((prev) => ({ ...prev, active_engine: res.active_engine }));
      showAlert(`Motor Relacional alternado con éxito a ${res.active_engine}`, "success");
      // Recargar clientes y pedidos
      const clientsData = await api.getClientes();
      setClientes(clientsData);
    } catch (err) {
      showAlert("Error al alternar motor relacional: " + err.message, "error");
    } finally {
      setIsSwitchingEngine(false);
    }
  };

  const showAlert = (message, type = "info") => {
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
    const res = await api.crearPedidoACID(payload);
    // Refrescar productos y estatus
    const prods = await api.getProductos(categoriaActiva);
    setProductos(prods);
    const status = await api.getStatus();
    setSystemStatus(status);
    return res;
  };

  const handleReseed = async () => {
    try {
      await api.reseedDatabase();
      loadInitialData();
      showAlert("Bases de datos reiniciadas con datos de prueba académicos.", "success");
    } catch (err) {
      showAlert("Error al reiniciar BD: " + err.message, "error");
    }
  };

  const totalCartItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-red-500 selection:text-white">
      {/* Toast Alert Flotante */}
      {alertMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className={`p-4 rounded-2xl shadow-xl border flex items-center space-x-3 text-xs font-bold ${
            alertMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}>
            <AlertCircle className={`w-4 h-4 ${alertMessage.type === 'error' ? 'text-rose-500' : 'text-emerald-400'}`} />
            <span>{alertMessage.message}</span>
          </div>
        </div>
      )}

      <div>
        {/* Barra de Navegación Superior */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          cartCount={totalCartItems}
          onOpenCart={() => setIsCartOpen(true)}
          systemStatus={systemStatus}
          onSwitchEngine={handleSwitchEngine}
          isSwitching={isSwitchingEngine}
          onReseed={handleReseed}
          userRole={userRole}
          setUserRole={setUserRole}
        />

        {/* Contenido Principal */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'catalogo' && (
            <CatalogView
              productos={productos}
              categoriaActiva={categoriaActiva}
              setCategoriaActiva={handleCategoryChange}
              onAddToCart={handleAddToCart}
              onOpenNuevoProducto={() => setIsNewProductOpen(true)}
              systemStatus={systemStatus}
              userRole={userRole}
            />
          )}

          {activeTab === 'bd2-hub' && (
            <DatabaseIIHub
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              onRefreshAll={loadInitialData}
            />
          )}

          {activeTab === 'pedidos' && (
            <OrdersView
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              onRefresh={loadInitialData}
            />
          )}

          {activeTab === 'acid-demo' && (
            <AcidDemoModal
              activeEngine={systemStatus?.active_engine || 'MySQL'}
              onSwitchEngine={handleSwitchEngine}
              clientes={clientes}
              productos={productos}
              onRefreshAll={loadInitialData}
            />
          )}

          {activeTab === 'arquitectura' && (
            <ArchitectureExplanation />
          )}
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
      />

      {/* Modal de Nuevo Producto Flexible */}
      <NewProductModal
        isOpen={isNewProductOpen}
        onClose={() => setIsNewProductOpen(false)}
        vendedores={vendedores}
        onProductCreated={() => {
          showAlert("Producto guardado exitosamente en MongoDB.", "success");
          handleCategoryChange(categoriaActiva);
        }}
      />

      {/* Pie de Página Académico */}
      <footer className="mt-16 bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <div className="flex items-center justify-center space-x-2 font-bold text-slate-700">
            <span>Curso: Base de Datos II (Universidad)</span>
            <span>•</span>
            <span>Modalidad A: E-commerce / Marketplace Peruano</span>
          </div>
          <p className="text-slate-400">
            Arquitectura Políglota: MySQL 9.4 + PostgreSQL 18 (Patrón Adaptador ACID) + MongoDB (Patrón Repositorio Documental)
          </p>
          <div className="pt-2">
            <button
              onClick={handleReseed}
              className="text-[11px] font-bold text-slate-400 hover:text-red-600 transition-colors inline-flex items-center space-x-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reinicializar Datos de Prueba (Seed)</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

