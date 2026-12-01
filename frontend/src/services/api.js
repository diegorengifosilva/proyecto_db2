import axios from 'axios';

const defaultHost = typeof window !== 'undefined' && window.location?.hostname
  ? window.location.hostname
  : '127.0.0.1';
const API_BASE = import.meta.env.VITE_API_URL || `http://${defaultHost}:8000/api`;

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
    'X-User-Role': 'admin',
  },
  timeout: 8000,
});

export const api = {
  // Sincroniza el rol y usuario activo con el Backend (RBAC + Trazabilidad de Pedidos)
  setAuthContext: (role, userId = null) => {
    apiClient.defaults.headers.common['X-User-Role'] = role || 'admin';
    if (userId) {
      apiClient.defaults.headers.common['X-User-Id'] = String(userId);
    } else {
      delete apiClient.defaults.headers.common['X-User-Id'];
    }
  },
  setAuthRole: (role) => {
    apiClient.defaults.headers.common['X-User-Role'] = role || 'admin';
  },

  // Autenticación contra tabla relacional 'usuarios'
  login: (usuario, password) =>
    apiClient.post('/auth/login', { usuario, password }).then(r => r.data),
  register: (payload) =>
    apiClient.post('/auth/register', payload).then(r => r.data),
  getUsuarios: () => apiClient.get('/usuarios').then(r => r.data),
  updateUsuarioPermisos: (usuario, payload) =>
    apiClient.patch(`/usuarios/${encodeURIComponent(usuario)}/permisos`, payload).then(r => r.data),
  crearUsuarioAdmin: (payload) =>
    apiClient.post('/usuarios', payload).then(r => r.data),

  // Estado del sistema y alternancia de motor relacional
  getStatus: () => apiClient.get('/status').then(r => r.data),
  switchEngine: (engine) => apiClient.post('/engine/switch', { engine }).then(r => r.data),

  // Catálogo NoSQL (MongoDB)
  getProductos: (categoria) => {
    const params = categoria && categoria !== 'TODAS' ? { categoria } : {};
    return apiClient.get('/productos', { params }).then(r => r.data);
  },
  getProductoDetalle: (id) => apiClient.get(`/productos/${id}`).then(r => r.data),
  getNextSku: (categoria) => apiClient.get('/productos/next-sku', { params: { categoria } }).then(r => r.data),
  crearProducto: (producto) => apiClient.post('/productos', producto).then(r => r.data),

  // Datos Relacionales
  getClientes: () => apiClient.get('/clientes').then(r => r.data),
  crearCliente: (cliente) => apiClient.post('/clientes', cliente).then(r => r.data),
  getVendedores: () => apiClient.get('/vendedores').then(r => r.data),

  // Transacciones ACID (Pedidos y Pagos)
  crearPedidoACID: (data) => apiClient.post('/pedidos', data).then(r => r.data),
  getPedidos: (clienteId = null) => {
    const params = clienteId ? { cliente_id: clienteId } : {};
    return apiClient.get('/pedidos', { params }).then(r => r.data);
  },
  getPedidoCompletoHibrido: (id) => apiClient.get(`/pedidos/${id}`).then(r => r.data),

  // MÓDULO BASE DE DATOS II (UTP)
  getAggregations: () => apiClient.get('/aggregations').then(r => r.data),
  getAuditoria: () => apiClient.get('/auditoria').then(r => r.data),
  getExplainPlan: (tipo = 'pedido_por_cliente') => apiClient.get('/performance/explain', { params: { tipo } }).then(r => r.data),
  getFragmentacion: () => apiClient.get('/fragmentacion').then(r => r.data),
  simular2PC: (payload) => apiClient.post('/distribuida/2pc', payload).then(r => r.data),
  getScript: (filename) => apiClient.get(`/scripts/${filename}`).then(r => r.data),

  // CONCURRENCIA Y RESPALDO (Diapositivas 6 y 7)
  simularConcurrencia: () => apiClient.post('/concurrencia/simular').then(r => r.data),
  getBackupInfo: () => apiClient.get('/backup/info').then(r => r.data),
  generarBackup: (motor) => apiClient.post('/backup/generate', null, { params: { motor } }).then(r => r.data),

  // Reseed
  reseedDatabase: () => apiClient.post('/seed').then(r => r.data),

  // Terminal Interactiva SQL / MongoDB (Diapositiva 10)
  ejecutarConsultaTerminal: (payload) =>
    apiClient.post('/terminal/execute', payload).then(r => r.data),
};

export default api;
