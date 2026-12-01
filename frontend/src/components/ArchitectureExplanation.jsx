import React from 'react';
import { Database, Layers, ShieldCheck, Cpu, Code2, Check, ArrowRight } from 'lucide-react';

export default function ArchitectureExplanation() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Encabezado */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
          <Cpu className="w-3.5 h-3.5" />
          <span>Curso Universitario: Base de Datos II • Modalidad A</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Informe Técnico y Justificación de Arquitectura Políglota
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          Análisis comparativo de persistencia políglota, patrones de diseño GoF aplicados
          y garantías de integridad para un E-commerce / Marketplace peruano.
        </p>
      </div>

      {/* Tarjetas Comparativas: Relacional vs NoSQL */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Lado Relacional */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Capa Relacional (SQL Dual)</h3>
              <p className="text-xs text-blue-600 font-semibold">MySQL 9.4 (InnoDB) & PostgreSQL 18</p>
            </div>
          </div>

          <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <p>
              <strong>Dominio de Negocio:</strong> Clientes, Vendedores, Pedidos, Detalle de Pedido y Pagos.
            </p>
            <p>
              <strong>Justificación Técnica:</strong>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-500">
              <li>
                <strong>Propiedades ACID estrictas:</strong> Un pedido peruano con comprobante de pago no admite estados parciales o cobros duplicados.
              </li>
              <li>
                <strong>Integridad Referencial:</strong> Claves foráneas (FK) con restricción <code>ON DELETE RESTRICT</code> para evitar eliminación de clientes con pedidos históricos.
              </li>
              <li>
                <strong>Auditoría Contable:</strong> Cuadre de caja y cálculo de IGV (18%) con precisión decimal fija (<code>NUMERIC / DECIMAL(12,2)</code>).
              </li>
            </ul>
          </div>
        </div>

        {/* Lado NoSQL */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Capa NoSQL (Documental)</h3>
              <p className="text-xs text-emerald-600 font-semibold">MongoDB (BSON / JSON)</p>
            </div>
          </div>

          <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <p>
              <strong>Dominio de Negocio:</strong> Catálogo Heterogéneo de Productos del Marketplace.
            </p>
            <p>
              <strong>Justificación Técnica:</strong>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-500">
              <li>
                <strong>Esquemas Flexibles / Dinámicos:</strong> Una Laptop Gamer requiere campos como RAM, GPU y procesador, mientras que una prenda de Algodón Pima requiere tallas y colores, y un Café de Chanchamayo requiere altitud y registro sanitario DIGESA.
              </li>
              <li>
                <strong>Evita Sparse Columns:</strong> En SQL requeriría cientos de columnas en blanco (NULL) o un complejo y lento patrón EAV.
              </li>
              <li>
                <strong>Escalabilidad de Lectura:</strong> Consultas ultrarrápidas de catálogo sin costosos JOINs multirrelación.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Ventajas clave de cada motor (Guía directa para sustentación) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-5 border-2 border-blue-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-blue-700 uppercase">PostgreSQL 18</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">Recomendado Prod.</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Motor relacional principal por su cumplimiento estricto del estándar SQL, control MVCC avanzado y funciones tributarias PL/pgSQL.
          </p>
          <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">
            <li><strong>WAL & PITR:</strong> recuperación al segundo exacto (RPO &lt; 5 min).</li>
            <li><strong>Roles DCL granulares:</strong> <code>rol_dba_admin</code>, <code>rol_vendedor_catalogo</code>, <code>rol_cliente_compras</code>.</li>
            <li><strong>EXPLAIN ANALYZE:</strong> medición real de buffers y tiempo en ms.</li>
          </ul>
        </div>

        <div className="bg-white rounded-3xl p-5 border-2 border-amber-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-amber-700 uppercase">MySQL / MariaDB</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">Alternativo Dual</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Motor InnoDB ligero de altísima velocidad para lecturas y transacciones web, integrado mediante el Patrón Adaptador.
          </p>
          <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">
            <li><strong>InnoDB ACID:</strong> bloqueo a nivel de fila y backups sin corte (<code>--single-transaction</code>).</li>
            <li><strong>Connection Pool nativo:</strong> concurrencia limpia sin <em>Commands out of sync</em>.</li>
            <li><strong>Ecosistema masivo:</strong> ideal para portabilidad en nube y servidores compartidos.</li>
          </ul>
        </div>

        <div className="bg-white rounded-3xl p-5 border-2 border-emerald-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-700 uppercase">MongoDB 9 (NoSQL)</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">Catálogo BSON</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Almacena el catálogo de 15+ productos con atributos heterogéneos sin columnas nulas ni alteraciones de esquema (<code>ALTER TABLE</code>).
          </p>
          <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">
            <li><strong>Aggregation Framework:</strong> <code>$group</code>, <code>$unwind</code> y <code>$match</code> dentro del motor.</li>
            <li><strong>Stock atómico CAS:</strong> <code>$gte</code> + <code>$inc</code> evita sobreventas.</li>
            <li><strong>Referencias ligeras:</strong> guarda <code>imagen_url</code> sin inflar la BD con BLOBs.</li>
          </ul>
        </div>
      </div>

      {/* Justificación ejecutiva: ¿Por qué 2 motores SQL sin afectar el rendimiento? */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-md space-y-2.5">
        <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
          <ShieldCheck className="w-4 h-4" />
          <span>Pregunta Clave del Jurado: ¿Por qué soportar MySQL y PostgreSQL? ¿No lo hace más lento?</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          <strong>No afecta el rendimiento</strong> porque en cada transacción se ejecuta <strong>únicamente 1 motor SQL activo</strong> (nunca escribe en ambos a la vez en producción). El objetivo arquitectónico de soportar ambos mediante el <strong>Patrón Adaptador</strong> es eliminar el <strong>Vendor Lock-in</strong> (dependencia de un solo proveedor): si la empresa decide migrar de MySQL a PostgreSQL (o viceversa) por licencias, soporte o escalabilidad, cambia el adaptador sin reescribir la lógica de negocio. Para producción empresarial recomendamos <strong>PostgreSQL 18</strong> como motor principal.
        </p>
      </div>

      {/* Matriz Técnica: Manejo de Sintaxis entre Motores Relacionales */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2.5">
          <Code2 className="w-5 h-5 text-purple-600" />
          <h3 className="font-extrabold text-base text-slate-900">
            Patrón Adaptador: Matriz de Diferencias Técnicas entre Motores
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          La clase abstracta <code>RelationalDatabaseInterface</code> estandariza el contrato,
          mientras que <code>PostgreSQLAdapter</code> y <code>MySQLAdapter</code> absorben las discrepancias de sintaxis y tipos:
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <th className="p-3 border-b border-slate-200">Característica / Operación</th>
                <th className="p-3 border-b border-slate-200 text-blue-700">PostgreSQL (psycopg2)</th>
                <th className="p-3 border-b border-slate-200 text-amber-700">MySQL (mysql.connector)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="p-3 font-bold">Generación de Claves Primarias</td>
                <td className="p-3"><code>SERIAL PRIMARY KEY</code></td>
                <td className="p-3"><code>INT AUTO_INCREMENT PRIMARY KEY</code></td>
              </tr>
              <tr>
                <td className="p-3 font-bold">Obtención de ID recién generado</td>
                <td className="p-3 text-blue-600"><code>INSERT ... RETURNING id;</code></td>
                <td className="p-3 text-amber-600"><code>cursor.lastrowid</code></td>
              </tr>
              <tr>
                <td className="p-3 font-bold">Fechas y Marcas Temporales</td>
                <td className="p-3"><code>TIMESTAMP WITH TIME ZONE</code></td>
                <td className="p-3"><code>DATETIME</code></td>
              </tr>
              <tr>
                <td className="p-3 font-bold">Precisión Monetaria (Soles)</td>
                <td className="p-3"><code>NUMERIC(12, 2)</code></td>
                <td className="p-3"><code>DECIMAL(12, 2)</code></td>
              </tr>
              <tr>
                <td className="p-3 font-bold">Upsert / Claves Duplicadas</td>
                <td className="p-3"><code>ON CONFLICT (col) DO UPDATE...</code></td>
                <td className="p-3"><code>ON DUPLICATE KEY UPDATE...</code></td>
              </tr>
              <tr>
                <td className="p-3 font-bold">Motor Transaccional</td>
                <td className="p-3">MVCC Nativo</td>
                <td className="p-3"><code>ENGINE=InnoDB</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

