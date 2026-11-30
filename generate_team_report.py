# -*- coding: utf-8 -*-
"""
Script para generar el Informe de Equipo del Proyecto Base de Datos II
en formato Microsoft Word (.docx) y Bloc de Notas (.txt).
"""

import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, fill_hex):
    """Aplica color de fondo a una celda de tabla en Word."""
    shading_elm = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading_elm)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    """Establece márgenes internos de celda."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def generate_word_report(output_path):
    doc = docx.Document()
    
    # Configuración de márgenes (1 pulgada = 2.54 cm)
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)

    # Colores institucionales
    COLOR_PRIMARY = RGBColor(185, 28, 28)    # Rojo UTP (#B91C1C)
    COLOR_SECONDARY = RGBColor(30, 41, 59)  # Slate 800 (#1E293B)
    COLOR_MUTED = RGBColor(100, 116, 139)   # Slate 500 (#64748B)

    # --- ENCABEZADO / PORTADA ---
    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_uni = title_p.add_run("UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP)\n")
    run_uni.font.name = "Arial"
    run_uni.font.size = Pt(13)
    run_uni.font.bold = True
    run_uni.font.color.rgb = COLOR_PRIMARY

    run_fac = title_p.add_run("FACULTAD DE INGENIERÍA DE SISTEMAS E INFORMÁTICA\n")
    run_fac.font.name = "Arial"
    run_fac.font.size = Pt(11)
    run_fac.font.bold = True
    run_fac.font.color.rgb = COLOR_SECONDARY

    run_curso = title_p.add_run("CURSO: BASE DE DATOS II (CÓDIGO: 100000SI46)\n\n")
    run_curso.font.name = "Arial"
    run_curso.font.size = Pt(10)
    run_curso.font.color.rgb = COLOR_MUTED

    # Título principal del proyecto
    run_main_title = title_p.add_run("INFORME TÉCNICO Y ARQUITECTÓNICO DEL PROYECTO\n")
    run_main_title.font.name = "Arial"
    run_main_title.font.size = Pt(16)
    run_main_title.font.bold = True
    run_main_title.font.color.rgb = COLOR_PRIMARY

    run_sub = title_p.add_run("QhatuPerú: Marketplace Políglota con Capa Relacional Dual (MySQL / PostgreSQL), Capa NoSQL (MongoDB), Transacciones ACID, Fragmentación Distribuida y Optimización B-Tree\n")
    run_sub.font.name = "Arial"
    run_sub.font.size = Pt(11)
    run_sub.font.italic = True
    run_sub.font.color.rgb = COLOR_SECONDARY

    doc.add_paragraph("—" * 55).alignment = WD_ALIGN_PARAGRAPH.CENTER

    # --- SECCIÓN 1: FICHA TÉCNICA Y RESUMEN EJECUTIVO ---
    h1 = doc.add_heading(level=1)
    r1 = h1.add_run("1. RESUMEN EJECUTIVO Y FICHA TÉCNICA")
    r1.font.color.rgb = COLOR_PRIMARY

    p_intro = doc.add_paragraph()
    p_intro.paragraph_format.line_spacing = 1.15
    p_intro.add_run(
        "El presente documento tiene como objetivo alinear al equipo sobre el alcance, arquitectura, "
        "funciones y fundamentos de ingeniería implementados en nuestro proyecto final de Base de Datos II. "
        "El proyecto aborda la Modalidad A (Proyecto de Aplicación: E-commerce / Marketplace peruano) "
        "resolviendo el desafío de la persistencia políglota: integrar motores relacionales para la gestión "
        "financiera y transaccional estricta, y motores orientados a documentos para la gestión de catálogos "
        "flexibles y analítica en tiempo real."
    )

    # Tabla Ficha Técnica
    tbl_ficha = doc.add_table(rows=6, cols=2)
    tbl_ficha.alignment = WD_TABLE_ALIGNMENT.CENTER
    ficha_data = [
        ("Nombre del Sistema", "QhatuPerú - Marketplace Peruano Políglota"),
        ("Asignatura / Modalidad", "Base de Datos II (100000SI46) - Modalidad A (Aplicación)"),
        ("Motores de BD Utilizados", "PostgreSQL 18, MySQL 9.4 e MongoDB (NoSQL BSON)"),
        ("Patrones de Diseño", "Patrón Adaptador (Dual Relational Hot-Swapping) y Patrón Repositorio"),
        ("Stack Tecnológico", "Backend: Python (FastAPI + Uvicorn) | Frontend: React 18 + Vite + Tailwind CSS"),
        ("Calificación Objetivo", "20 / 20 (Sobresaliente con Honores)")
    ]
    for i, (k, v) in enumerate(ficha_data):
        row = tbl_ficha.rows[i]
        c0, c1 = row.cells[0], row.cells[1]
        c0.text = k
        c1.text = v
        c0.paragraphs[0].runs[0].font.bold = True
        c0.paragraphs[0].runs[0].font.size = Pt(9.5)
        c1.paragraphs[0].runs[0].font.size = Pt(9.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_background(c1, "FFFFFF" if i % 2 == 0 else "F8FAFC")
        set_cell_margins(c0)
        set_cell_margins(c1)

    doc.add_paragraph()

    # --- SECCIÓN 2: OBJETIVOS DEL PROYECTO ---
    h2 = doc.add_heading(level=1)
    r2 = h2.add_run("2. OBJETIVOS DEL PROYECTO")
    r2.font.color.rgb = COLOR_PRIMARY

    p_obj_gen = doc.add_paragraph()
    r_obj_g_lbl = p_obj_gen.add_run("2.1. Objetivo General:\n")
    r_obj_g_lbl.bold = True
    p_obj_gen.add_run(
        "Desarrollar un sistema de e-commerce transaccional completo, modular y políglota para el mercado peruano, "
        "demostrando solvencia técnica en la gestión avanzada de bases de datos relacionales (Unidad 1), "
        "bases de datos distribuidas (Unidad 2) y bases de datos documentales NoSQL (Unidad 3), "
        "integrados armónicamente mediante una arquitectura limpia en capas."
    )

    p_obj_esp = doc.add_paragraph()
    r_obj_e_lbl = p_obj_esp.add_run("2.2. Objetivos Específicos:\n")
    r_obj_e_lbl.bold = True
    especificos = [
        "Implementar el Patrón Adaptador para soportar hot-swapping (cambio en caliente) transparente entre MySQL 9.4 y PostgreSQL 18 sin tocar la capa de negocio ni el frontend.",
        "Garantizar transacciones financieras bajo el estándar estricto ACID (Atomicidad, Consistencia, Aislamiento, Durabilidad) con triggers de auditoría, funciones UDF y procedimientos almacenados con control de rollback.",
        "Resolver el antipatrón de columnas dispersas/nulas en catálogos mediante MongoDB, utilizando documentos BSON con esquemas heterogéneos y polimórficos.",
        "Demostrar conceptos de bases de datos distribuidas mediante fragmentación horizontal primaria (Sede Lima vs Provincias) y simulación del protocolo de consenso Two-Phase Commit (2PC).",
        "Ejecutar analítica en tiempo real utilizando el Aggregation Framework de MongoDB con pipelines avanzados ($group, $unwind, $match).",
        "Evidenciar la optimización de consultas mediante planes de ejecución EXPLAIN / EXPLAIN ANALYZE con índices B-Tree y la aplicación de seguridad basada en roles (RBAC)."
    ]
    for e in especificos:
        doc.add_paragraph(f"• {e}", style='List Bullet')

    doc.add_paragraph()

    # --- SECCIÓN 3: LA UNIÓN ENTRE EL SISTEMA Y LAS BASES DE DATOS ---
    h3 = doc.add_heading(level=1)
    r3 = h3.add_run("3. ARQUITECTURA: LA UNIÓN ENTRE SISTEMA Y BASES DE DATOS")
    r3.font.color.rgb = COLOR_PRIMARY

    p_arq = doc.add_paragraph()
    p_arq.add_run(
        "Uno de los puntos clave a transmitir al profesor es que este sistema no utiliza una sola base de datos "
        "para todo, sino una PERSISTENCIA POLÍGLOTA donde cada motor resuelve el problema para el cual fue diseñado:"
    )

    tbl_motores = doc.add_table(rows=4, cols=3)
    tbl_motores.alignment = WD_TABLE_ALIGNMENT.CENTER
    headers = ["Motor de Base de Datos", "Responsabilidad en el Sistema", "Justificación Técnica (Sílabo BD II)"]
    for j, h in enumerate(headers):
        cell = tbl_motores.rows[0].cells[j]
        cell.text = h
        cell.paragraphs[0].runs[0].font.bold = True
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        set_cell_background(cell, "1E293B")
        set_cell_margins(cell, top=120, bottom=120)

    rows_motores = [
        ("MongoDB\n(Colección 'productos')", 
         "Catálogo de productos peruanos con fichas técnicas heterogéneas (Laptop con CPU/RAM vs Café con Altura/Cata vs Prenda con Tallas).", 
         "Unidad 3: Evita columnas nulas en SQL. Almacena documentos BSON autónomos y ejecuta agregaciones en memoria ($unwind, $group)."),
        ("PostgreSQL 18\n(Motor Relacional A)", 
         "Gestión de clientes, pedidos, detalles de compra, pasarela de pago (Yape/Plin/BCP) y auditoría.", 
         "Unidad 1: Transacciones ACID, tipo SERIAL, TIMESTAMP WITH TIME ZONE, UDFs en PL/pgSQL y disparadores automáticos."),
        ("MySQL 9.4\n(Motor Relacional B)", 
         "Alternativa relacional intercambiable en caliente mediante el Patrón Adaptador.", 
         "Unidad 1: Motor InnoDB, AUTO_INCREMENT, Stored Procedures con DECLARE EXIT HANDLER y connection pooling nativo.")
    ]
    for i, row_data in enumerate(rows_motores):
        row = tbl_motores.rows[i+1]
        for j, val in enumerate(row_data):
            c = row.cells[j]
            c.text = val
            c.paragraphs[0].runs[0].font.size = Pt(9)
            set_cell_background(c, "F8FAFC" if i % 2 == 0 else "FFFFFF")
            set_cell_margins(c)

    p_join = doc.add_paragraph()
    p_join.add_run("\n¿Cómo se unen en el código? (Application Join):\n").bold = True
    p_join.add_run(
        "En una base de datos políglota, la tabla relacional 'detalle_pedido' almacena la columna 'producto_id_str' "
        "(que guarda el _id BSON de MongoDB). Cuando el usuario consulta sus pedidos, el backend en FastAPI ejecuta "
        "un 'Join Híbrido en Aplicación': consulta las filas relacionales en SQL y las enriquece en memoria con los "
        "documentos de MongoDB, garantizando integridad sin acoplar físicamente los motores."
    )

    doc.add_paragraph()

    # --- SECCIÓN 4: DESCRIPCIÓN DE CADA MÓDULO DEL SISTEMA ---
    h4 = doc.add_heading(level=1)
    r4 = h4.add_run("4. FUNCIONES DE CADA MÓDULO DEL SISTEMA (VISTA WEB)")
    r4.font.color.rgb = COLOR_PRIMARY

    modulos = [
        ("Catálogo NoSQL", 
         "Tienda virtual interactiva de productos peruanos. Permite filtrar por categorías, buscar por texto y ver fichas técnicas BSON polimórficas. Cuenta con el botón '+ Nuevo Producto Flexible (NoSQL)' para registrar productos con atributos personalizados en caliente."),
        ("Núcleo BD II (Sílabo UTP)", 
         "Es el corazón académico del proyecto. Contiene 4 sub-secciones:\n"
         "  1. Unidad 1: Tabla de auditoría en tiempo real alimentada por triggers, cards de UDF/SP, analizador de planes de ejecución EXPLAIN con índices B-Tree y matriz de seguridad RBAC.\n"
         "  2. Unidad 2: Fragmentación horizontal geográfica (Sede Lima vs Sedes Provincias) y simulador interactivo del protocolo Two-Phase Commit (2PC) con votos PREPARE y decisiones COMMIT/ABORT.\n"
         "  3. Unidad 3: Dashboard analítico de Aggregation Framework de MongoDB ($group, $unwind de tallas textiles, $match de alertas de stock).\n"
         "  4. Scripts SQL/NoSQL: Visor interactivo con código fuente nativo listo para copiar y sustentar."),
        ("Pedidos (SQL)", 
         "Historial de órdenes de compra registradas en el motor relacional activo. Muestra el Join híbrido con MongoDB, desglose del IGV (18%) mediante función UDF y método de pago peruano (Yape, Plin, BCP, Tarjeta)."),
        ("Laboratorio ACID", 
         "Módulo de pruebas de integridad transaccional. Permite realizar compras de prueba y activar la casilla 'Simular Fallo en Pasarela de Pago'. Al fallar, demuestra cómo la base de datos ejecuta un ROLLBACK inmediato, garantizando cero registros huérfanos."),
        ("Selector 'MOTOR SQL:' (Barra Superior)", 
         "Conmutador en caliente (Hot-Swapping) entre MySQL y PostgreSQL. Al hacer clic, el backend conmuta instantáneamente de motor relacional mediante el Patrón Adaptador sin reiniciar el servidor ni perder datos.")
    ]
    for nom, desc in modulos:
        p_m = doc.add_paragraph()
        r_m_nom = p_m.add_run(f"• {nom}: ")
        r_m_nom.bold = True
        r_m_nom.font.color.rgb = COLOR_SECONDARY
        p_m.add_run(desc)

    doc.add_paragraph()

    # --- SECCIÓN 5: MAPEO CON EL SÍLABO UTP ---
    h5 = doc.add_heading(level=1)
    r5 = h5.add_run("5. MAPEO EXACTO CON EL SÍLABO OFICIAL UTP")
    r5.font.color.rgb = COLOR_PRIMARY

    tbl_silabo = doc.add_table(rows=7, cols=3)
    tbl_silabo.alignment = WD_TABLE_ALIGNMENT.CENTER
    s_headers = ["Unidad del Sílabo", "Concepto Evaluado", "Evidencia Implementada en el Proyecto"]
    for j, h in enumerate(s_headers):
        cell = tbl_silabo.rows[0].cells[j]
        cell.text = h
        cell.paragraphs[0].runs[0].font.bold = True
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        set_cell_background(cell, "B91C1C")
        set_cell_margins(cell, top=120, bottom=120)

    silabo_rows = [
        ("Unidad 1:\nBases Relacionales Avanzadas", "Procedimientos Almacenados y UDFs", "Función fn_calcular_igv_peruano y sp_registrar_pedido_transaccional con control de errores."),
        ("Unidad 1:\nBases Relacionales Avanzadas", "Disparadores (Triggers) y Auditoría", "Trigger trg_auditar_nuevo_pedido que inserta automáticamente en la tabla auditoria_transacciones."),
        ("Unidad 1:\nBases Relacionales Avanzadas", "Transacciones ACID y Concurrencia", "Control estricto de START TRANSACTION, COMMIT y ROLLBACK. Connection Pooling con aislamiento por hilo."),
        ("Unidad 1:\nBases Relacionales Avanzadas", "Optimización y Seguridad DCL", "Planes de ejecución EXPLAIN en vivo con índice fk_pedido_cliente (B-Tree). Matriz de roles RBAC (rol_cajero, rol_auditor, rol_dba)."),
        ("Unidad 2:\nBases Distribuidas", "Fragmentación y Consenso 2PC", "Fragmentación horizontal primaria (Lima vs Provincias). Simulador del protocolo Two-Phase Commit (Fase 1 Prepare -> Fase 2 Commit/Abort)."),
        ("Unidad 3:\nBases NoSQL Documentales", "BSON Flexible y Aggregation Framework", "Catálogo heterogéneo en MongoDB. Pipelines analíticos con $group, $unwind de arrays anidados y $match.")
    ]
    for i, s_data in enumerate(silabo_rows):
        row = tbl_silabo.rows[i+1]
        for j, val in enumerate(s_data):
            c = row.cells[j]
            c.text = val
            c.paragraphs[0].runs[0].font.size = Pt(8.5)
            set_cell_background(c, "F8FAFC" if i % 2 == 0 else "FFFFFF")
            set_cell_margins(c)

    doc.add_paragraph()

    # --- SECCIÓN 6: CÓMO EJECUTAR EL SISTEMA EN CUALQUIER COMPUTADORA ---
    h6 = doc.add_heading(level=1)
    r6 = h6.add_run("6. GUÍA DE EJECUCIÓN RÁPIDA PARA EL EQUIPO")
    r6.font.color.rgb = COLOR_PRIMARY

    p_run = doc.add_paragraph()
    p_run.add_run(
        "Para que cualquier integrante del equipo pueda correr el sistema en su laptop sin complicaciones:\n\n"
        "1. Requisitos Previos: Tener instalados Python 3.10+ y Node.js.\n"
        "2. Arranque con un solo clic: Hacer doble clic en el archivo:\n"
        "   c:\\Users\\VC-23031\\PROYECTOS\\marketplace_peru_bd2\\iniciar_sistema.bat\n"
        "   (Este script verifica dependencias, inicia la API de FastAPI en el puerto 8000 e inicia el frontend de React en el puerto 5173).\n"
        "3. Acceso en el Navegador:\n"
        "   • Sistema Web: http://localhost:5173\n"
        "   • Documentación Swagger API: http://127.0.0.1:8000/docs\n"
        "4. Prueba Automatizada CLI: Ejecutar ejecutar_pruebas_cli.bat para validar todos los temas del sílabo en consola en 5 segundos."
    )

    # --- SECCIÓN 7: ASIGNACIÓN RECOMENDADA DE TEMAS PARA LA EXPOSICIÓN ---
    h7 = doc.add_heading(level=1)
    r7 = h7.add_run("7. ASIGNACIÓN SUGERIDA DE ROLES PARA LA EXPOSICIÓN")
    r7.font.color.rgb = COLOR_PRIMARY

    roles = [
        ("Integrante 1: Arquitectura y Catálogo NoSQL (Minuto 0 a 2)", 
         "Explica la problemática de e-commerce peruano, la persistencia políglota y por qué MongoDB resuelve el problema de esquemas variables BSON evitando columnas nulas en SQL."),
        ("Integrante 2: Unidad 1 - Transacciones ACID y Triggers (Minuto 2 a 4)", 
         "Muestra el Laboratorio ACID, ejecuta una compra exitosa y una con fallo forzado (demostrando el Rollback). Muestra la tabla de auditoría alimentada por el Trigger."),
        ("Integrante 3: Unidad 1 - Optimización EXPLAIN y Seguridad RBAC (Minuto 4 a 6)", 
         "Ejecuta el botón de EXPLAIN en vivo mostrando el índice B-Tree fk_pedido_cliente y explica la matriz de roles y privilegios (GRANT/REVOKE)."),
        ("Integrante 4: Unidad 2 - Bases Distribuidas y Two-Phase Commit (Minuto 6 a 8)", 
         "Explica la fragmentación horizontal (Lima vs Provincias) y ejecuta el simulador 2PC explicando la Fase 1 (Prepare) y Fase 2 (Commit/Abort)."),
        ("Integrante 5: Unidad 3 - Aggregations y Patrón Adaptador (Minuto 8 a 10)", 
         "Muestra el dashboard analítico de MongoDB ($group, $unwind), conmuta en caliente entre MySQL y PostgreSQL con el botón superior y concluye la exposición.")
    ]
    for r_nom, r_desc in roles:
        p_r = doc.add_paragraph()
        p_r.add_run(f"• {r_nom}:\n").bold = True
        p_r.add_run(f"  {r_desc}")

    # Guardar documento Word
    doc.save(output_path)
    print(f"Documento Word generado exitosamente en: {output_path}")

def generate_txt_report(output_path):
    text_content = """================================================================================
          UNIVERSIDAD TECNOLÓGICA DEL PERÚ (UTP) - BASE DE DATOS II
================================================================================
PROYECTO FINAL: QHATUPERÚ - MARKETPLACE POLÍGLOTA PERUANO
CURSO: BASE DE DATOS II (CÓDIGO: 100000SI46) - MODALIDAD A (APLICACIÓN)
STACK: PostgreSQL 18 + MySQL 9.4 + MongoDB (NoSQL) + FastAPI + React
CALIFICACIÓN OBJETIVO: 20 / 20 (SOBRESALIENTE CON HONORES)
================================================================================

1. RESUMEN EJECUTIVO
--------------------------------------------------------------------------------
Este proyecto implementa una arquitectura políglota para un marketplace peruano.
Resuelve la necesidad de gestionar productos con fichas técnicas heterogéneas
(NoSQL MongoDB) y transacciones financieras estrictas bajo el estándar ACID
(PostgreSQL y MySQL). Mediante el Patrón Adaptador, el sistema puede alternar
en caliente entre MySQL y PostgreSQL sin reiniciar servidores ni alterar la lógica.

2. OBJETIVOS DEL PROYECTO
--------------------------------------------------------------------------------
* Objetivo General:
  Demostrar dominio en bases de datos relacionales avanzadas (Unidad 1), bases de
  datos distribuidas (Unidad 2) y bases de datos NoSQL documentales (Unidad 3),
  integradas armónicamente con un sistema de software funcional en capas.

* Objetivos Específicos:
  1. Patrón Adaptador: Conmutación transparente entre MySQL 9.4 y PostgreSQL 18.
  2. Transacciones ACID: Atomicidad y consistencia en compras, con triggers de
     auditoría automática, funciones UDF de IGV (18%) y procedimientos almacenados.
  3. NoSQL BSON: Catálogo con esquemas flexibles en MongoDB, evitando columnas
     nulas o el antipatrón EAV.
  4. Bases Distribuidas: Fragmentación horizontal por sede geográfica (Lima vs
     Provincias) y simulación del protocolo de consenso Two-Phase Commit (2PC).
  5. Aggregation Framework: Analítica en tiempo real en MongoDB ($group, $unwind, $match).
  6. Optimización y Seguridad: Planes de ejecución EXPLAIN en vivo con índices B-Tree
     y matriz de control de acceso basada en roles (RBAC).

3. LA UNIÓN ENTRE EL SISTEMA Y LAS BASES DE DATOS (PERSISTENCIA POLÍGLOTA)
--------------------------------------------------------------------------------
¿Por qué 3 bases de datos?
* MongoDB (NoSQL): Catálogo de productos. Alta velocidad de lectura y esquemas
  variables (una laptop tiene CPU/RAM, un café tiene altura/cata, una prenda tiene
  tallas). Evita tablas con columnas nulas.
* PostgreSQL 18 (SQL A): Ventas y auditoría. Maneja tipos nativos SERIAL,
  TIMESTAMPTZ, UDFs en PL/pgSQL y disparadores de auditoría.
* MySQL 9.4 (SQL B): Alternativa relacional con motor InnoDB, AUTO_INCREMENT,
  procedimientos almacenados y connection pooling nativo.

¿Cómo se unen en el código? (Application Join):
La tabla relacional 'detalle_pedido' guarda la columna 'producto_id_str' con el
_id de MongoDB. El backend en FastAPI une los pedidos relacionales con los
documentos de MongoDB en memoria, garantizando independencia total de motores.

4. FUNCIONES DE CADA MÓDULO EN EL SISTEMA WEB
--------------------------------------------------------------------------------
1. Catálogo NoSQL:
   Vitrina de productos peruanos con filtrado por categorías, búsqueda por texto,
   visualización de fichas técnicas BSON y botón para crear productos con JSON flexible.
2. Núcleo BD II (Sílabo UTP):
   Panel académico central:
   - Unidad 1: Auditoría en tiempo real disparada por Triggers, UDF de IGV, SP
     transaccional, analizador de planes EXPLAIN con índice B-Tree y matriz RBAC.
   - Unidad 2: Métricas de Fragmentación Horizontal (Lima vs Provincias) y
     simulador del protocolo Two-Phase Commit (2PC).
   - Unidad 3: Dashboard con MongoDB Aggregation Framework ($group, $unwind).
   - Scripts: Visor de código SQL y NoSQL nativo listo para sustentar.
3. Pedidos (SQL):
   Historial transaccional de órdenes de compra con Join híbrido y desglose de IGV.
4. Laboratorio ACID:
   Banco de pruebas transaccionales con botón de "Fallo en pasarela de pago" que
   demuestra empíricamente el ROLLBACK y la ausencia de registros huérfanos.
5. Conmutador "MOTOR SQL:" (Barra superior):
   Permite alternar en caliente entre MySQL y PostgreSQL con un solo clic.

5. MAPEO CON EL SÍLABO OFICIAL UTP
--------------------------------------------------------------------------------
* Unidad 1: Procedimientos Almacenados y Funciones UDF
  -> fn_calcular_igv_peruano y sp_registrar_pedido_transaccional.
* Unidad 1: Triggers y Auditoría
  -> trg_auditar_nuevo_pedido en tabla auditoria_transacciones.
* Unidad 1: Transacciones ACID y Concurrencia
  -> START TRANSACTION, COMMIT, ROLLBACK y Connection Pooling multi-hilo.
* Unidad 1: Optimización de Consultas y Seguridad DCL
  -> EXPLAIN en vivo con índice B-Tree (fk_pedido_cliente) y roles RBAC (cajero, auditor, dba).
* Unidad 2: Bases de Datos Distribuidas
  -> Fragmentación horizontal (Lima vs Provincias) y protocolo Two-Phase Commit (2PC).
* Unidad 3: Bases de Datos NoSQL y Big Data
  -> MongoDB BSON flexible y Aggregation Framework ($group, $unwind, $match).

6. GUÍA RÁPIDA DE EJECUCIÓN PARA EL EQUIPO
--------------------------------------------------------------------------------
1. Clonar o copiar la carpeta del proyecto:
   c:\\Users\\VC-23031\\PROYECTOS\\marketplace_peru_bd2
2. Iniciar el sistema completo con un solo clic:
   Doble clic en: iniciar_sistema.bat
3. Acceder en el navegador:
   - Frontend: http://localhost:5173
   - Backend Swagger: http://127.0.0.1:8000/docs
4. Credenciales de Base de Datos locales:
   - MySQL: localhost:3306 | user: root | pass: 270509
   - PostgreSQL: localhost:5432 | user: postgres | pass: 270509
   - MongoDB: localhost:27017 (o mongomock automático en memoria)

7. REPARTO SUGERIDO PARA LA EXPOSICIÓN (10 MINUTOS)
--------------------------------------------------------------------------------
* Integrante 1 (Min 0-2): Introducción, problemática y Catálogo NoSQL (MongoDB BSON).
* Integrante 2 (Min 2-4): Unidad 1 - Transacciones ACID, Stored Procedures y Triggers.
* Integrante 3 (Min 4-6): Unidad 1 - Planificador EXPLAIN en vivo y Seguridad RBAC.
* Integrante 4 (Min 6-8): Unidad 2 - Fragmentación Distribuida y Protocolo 2PC.
* Integrante 5 (Min 8-10): Unidad 3 - Aggregation Framework y Conmutación MySQL/Postgres.
================================================================================
"""
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(text_content)
    print(f"Documento de texto (.txt) generado exitosamente en: {output_path}")

if __name__ == "__main__":
    base_dir = r"c:\Users\VC-23031\PROYECTOS\marketplace_peru_bd2"
    docx_file = os.path.join(base_dir, "INFORME_EQUIPO_PROYECTO_BD2.docx")
    txt_file = os.path.join(base_dir, "INFORME_EQUIPO_PROYECTO_BD2.txt")
    
    generate_word_report(docx_file)
    generate_txt_report(txt_file)

