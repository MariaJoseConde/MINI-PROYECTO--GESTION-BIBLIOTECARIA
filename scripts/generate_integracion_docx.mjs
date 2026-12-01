/**
 * Genera el documento Word (.docx) de la Aplicación Integrada (Frontend + API + Validaciones + Funcionalidades + Pruebas).
 * Uso: node scripts/generate_integracion_docx.mjs
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(__dirname, '..', 'docs', 'biblioSmart_Aplicacion_Integrada.docx');

const PETROLEO = '183B4E';
const ESMERALDA = '287A65';
const WHITE = 'FFFFFF';
const LIGHT_GREEN = 'E6F4F0';
const GRAY = '555555';

const thinBorder = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' };
const borders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    spacing: { before: 280, after: 140 },
    children: [
      new TextRun({
        text,
        bold: true,
        color: PETROLEO,
        font: 'Calibri',
        size: level === HeadingLevel.HEADING_1 ? 32 : level === HeadingLevel.HEADING_2 ? 26 : 22,
      }),
    ],
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120 },
    children: [
      new TextRun({
        text,
        font: 'Calibri',
        size: 22,
        color: opts.color || '333333',
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italics),
      }),
    ],
  });
}

function bullet(title, detail) {
  const children = detail
    ? [
        new TextRun({ text: `${title}: `, font: 'Calibri', size: 22, bold: true, color: PETROLEO }),
        new TextRun({ text: detail, font: 'Calibri', size: 22, color: '333333' }),
      ]
    : [new TextRun({ text: title, font: 'Calibri', size: 22, color: '333333' })];

  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 80 },
    children,
  });
}

function tableCell(text, opts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.header
      ? { type: ShadingType.SOLID, color: PETROLEO, fill: PETROLEO }
      : opts.shade
        ? { type: ShadingType.SOLID, color: LIGHT_GREEN, fill: LIGHT_GREEN }
        : undefined,
    borders,
    children: [
      new Paragraph({
        spacing: { before: 50, after: 50 },
        children: [
          new TextRun({
            text,
            font: 'Calibri',
            size: 20,
            bold: Boolean(opts.header || opts.bold),
            color: opts.header ? WHITE : '333333',
          }),
        ],
      }),
    ],
  });
}

function tableRow(cells, opts = {}) {
  return new TableRow({
    children: cells.map((c, i) => tableCell(c, { ...opts, width: opts.widths?.[i] })),
  });
}

const doc = new Document({
  creator: 'biblioSmart · Informe Técnico de Aplicación Integrada',
  title: 'biblioSmart - Informe de Integración Frontend-API, Validaciones, Funcionalidades y Pruebas',
  description: 'Documento técnico del entregable Aplicación Integrada para el sistema biblioSmart.',
  sections: [
    {
      properties: {
        page: { margin: { top: 1100, right: 1000, bottom: 1100, left: 1000 } },
      },
      children: [
        // Portada
        new Paragraph({ spacing: { before: 1800 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'biblioSmart', font: 'Calibri', size: 54, bold: true, color: PETROLEO })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: 'Sistema de Gestión Bibliotecaria Inteligente',
              font: 'Calibri',
              size: 28,
              color: ESMERALDA,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 500 },
          children: [new TextRun({ text: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', font: 'Calibri', size: 22, color: ESMERALDA })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: 'Informe Técnico: Aplicación Integrada',
              font: 'Calibri',
              size: 38,
              bold: true,
              color: PETROLEO,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: 'Integración Frontend–API · Validaciones · Funcionalidades Principales · Pruebas de Integración',
              font: 'Calibri',
              size: 24,
              color: ESMERALDA,
            }),
          ],
        }),
        new Paragraph({ spacing: { after: 900 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Fecha de entrega: 1 de diciembre de 2026', font: 'Calibri', size: 22, color: GRAY })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Stack: React 19 + TypeScript + Tailwind CSS + Vite + PHP 8.2 / Express + SQLite/MySQL', font: 'Calibri', size: 20, color: GRAY })],
        }),

        // Sección 1: Resumen del Entregable
        new Paragraph({ pageBreakBefore: true }),
        heading('1. Resumen del Entregable'),
        para(
          'Este documento resume las tareas realizadas para entregar la aplicación biblioSmart completamente integrada de extremo a extremo, asegurando compatibilidad tanto con la API REST en PHP 8.2 (backend-php/) como con el servidor Express + SQLite de respaldo (server.ts y src/server/).',
        ),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            tableRow(['Componente del Plan', 'Estado', 'Resultado Verificado'], { header: true, widths: [34, 18, 48] }),
            tableRow(['1. Integrar frontend con API', 'COMPLETO', 'Contratos unificados en PHP, Express y React (incluyendo IA, descargas JWT y rutas operativas).'], { widths: [34, 18, 48] }),
            tableRow(['2. Implementar validaciones', 'COMPLETO', 'Validaciones de entrada y consistencia de negocio en formularios y controladores (422 / 409).'], { widths: [34, 18, 48], shade: true }),
            tableRow(['3. Incorporar funcionalidades principales', 'COMPLETO', 'CRUD completo de usuarios, categorías, salas, reservas, renovaciones y Tutor IA real.'], { widths: [34, 18, 48] }),
            tableRow(['4. Ejecutar pruebas de integración', 'COMPLETO', '113 pruebas automatizadas aprobadas (0 fallos) + compilación TypeScript y Vite exitosa.'], { widths: [34, 18, 48], shade: true }),
          ],
        }),

        // Sección 2: Integración Frontend - API
        heading('2. Integración del Frontend con la API'),
        para('Se detectaron y corrigieron brechas de contrato entre las vistas React y los endpoints de ambos servidores:'),
        bullet(
          'Búsqueda Semántica /api/ia/buscar',
          'IaController::buscar() en backend-php/controllers/IaController.php ahora retorna los campos libros, mode y latencyMs requeridos por CatalogoView.tsx y AdminView.tsx, manteniendo query, motor, tiempo_ms y resultados para compatibilidad.',
        ),
        bullet(
          'Tutor Pedagógico IA (/api/ia/tutor)',
          'Se reemplazó la simulación temporal con setTimeout en EvaluacionesView.tsx por un endpoint real POST /api/ia/tutor en PHP (IaController::tutor) y Express (iaRouter.ts), con respaldo contextual basado en sinopsis y temas clave del libro.',
        ),
        bullet(
          'Descargas autenticadas con JWT y caché',
          'Se añadió apiClient.download() en src/lib/apiClient.ts para enviar el encabezado Authorization: Bearer en Exportar CSV (/api/libros/exportar/csv) y Respaldo SQLite (/api/admin/respaldo) desde AdminInfraPanel.tsx, además de conectar POST /api/admin/cache/limpiar.',
        ),
        bullet(
          'Paridad completa en el servidor Express de respaldo',
          'Se actualizaron src/server/auth.ts (soporte Bearer token), authRouter.ts (POST /api/auth/register y emisión de token), db.ts (tablas reservas y salas, columna renovaciones), reservasRouter.ts, salasRouter.ts, circulacionRouter.ts (/renovar, DELETE), adminRouter.ts (/admin/metricas, /admin/auditoria, PUT/DELETE /usuarios/:id) y catalogoRouter.ts (?q=, DELETE categoría, PUT/DELETE autor).',
        ),

        // Sección 3: Validaciones
        heading('3. Validaciones de Entrada y Consistencia'),
        para('Se reforzaron las validaciones tanto en cliente como en servidor devolviendo códigos HTTP coherentes (422 VALIDATION_ERROR y 409 Conflict):'),
        bullet(
          'Autenticación y registro (LoginModal.tsx y AuthController.php)',
          'Validación de correo electrónico, longitud mínima de contraseña (6 caracteres), número de documento (4 a 30 caracteres) y nombre completo (mínimo 3 caracteres).',
        ),
        bullet(
          'Consistencia de inventario en libros (CatalogoController.php y catalogoService.ts)',
          'Al editar un libro (PUT /api/libros/:id), se verifica contra la tabla prestamos que copias_totales no sea menor al número de préstamos activos sin devolver (422 STOCK_BELOW_ACTIVE_LOANS) y que copias_disp no exceda copias_totales menos préstamos activos (422 INCONSISTENT_AVAILABLE_STOCK).',
        ),
        bullet(
          'Integridad referencial en eliminaciones (CatalogoController.php y AdminController.php)',
          'Antes de eliminar un libro o usuario se comprueba si existen reservas asociadas para responder 409 BOOK_HAS_RESERVATIONS o USER_HAS_RESERVATIONS en lugar de un error SQL 500.',
        ),
        bullet(
          'Formularios y endpoints de administración',
          'Validación de año de publicación (-3000 al año siguiente), páginas enteras positivas, longitud de categorías y autores (422 VALIDATION_ERROR), aforo de salas entre 1 y 1000 en creación y edición, y consultas al Tutor IA con mínimo 3 caracteres.',
        ),

        // Sección 4: Funcionalidades Principales
        heading('4. Funcionalidades Principales Incorporadas'),
        bullet(
          'Gestión integral de usuarios (AdminView.tsx)',
          'Se incorporó el modal de edición de usuarios (PUT /api/usuarios/:id) para modificar nombre completo, correo, rol (ADMIN, DOCENTE, LECTOR), estado (ACTIVO, SANCIONADO, INACTIVO) y contraseña opcional, junto con el botón de eliminación segura (DELETE /api/usuarios/:id).',
        ),
        bullet(
          'Eliminación de categorías (AdminView.tsx)',
          'Acción directa en la tabla de categorías conectada a DELETE /api/categorias/:id con protección de integridad referencial cuando existen libros asignados.',
        ),
        bullet(
          'Edición de salas de lectura (SalasView.tsx)',
          'Se habilitó la edición en línea de salas existentes (PUT /api/salas/:id) para administradores.',
        ),
        bullet(
          'Cancelación de reservas en mostrador (MostradorView.tsx)',
          'Desde la cola de reservas de mostrador ahora es posible tanto entregar y convertir en préstamo (POST /api/reservas/:id/completar) como cancelar reservas (POST /api/reservas/:id/cancelar).',
        ),
        bullet(
          'Gestión de cuestionarios IA (EvaluacionesView.tsx)',
          'Control de permisos por rol (DOCENTE / ADMIN) para generación y eliminación de pruebas de lectura (DELETE /api/pruebas/:id).',
        ),

        // Sección 5: Pruebas de Integración y Compilación
        new Paragraph({ pageBreakBefore: true }),
        heading('5. Pruebas de Integración y Resultados'),
        para('Todas las verificaciones de compilación y suites automatizadas se ejecutaron después de los últimos cambios, con 0 fallos:'),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            tableRow(['Suite / Comando', 'Cobertura', 'Resultado'], { header: true, widths: [34, 46, 20] }),
            tableRow(['npx tsc --noEmit', 'Verificación estricta de tipos TypeScript (frontend y servidor Express)', '0 errores (PASS)'], { widths: [34, 46, 20] }),
            tableRow(['npm run build (vite build)', 'Empaquetado de producción en dist/', 'Exitoso en 1.75s'], { widths: [34, 46, 20], shade: true }),
            tableRow(['php backend-php/test_sprint2.php', 'Esquema SQLite, bcrypt, JWT RFC 7519, RBAC, CRUDs y OpenAPI', '51 / 51 pasadas'], { widths: [34, 46, 20] }),
            tableRow(['php backend-php/test_http_endpoints.php 8099', 'Pruebas HTTP REST en vivo sobre servidor PHP (auth, 401/403/404, CRUD libros)', '12 / 12 pasadas'], { widths: [34, 46, 20], shade: true }),
            tableRow(['php backend-php/test_integracion_sprint3.php 8099', 'Validaciones, préstamos, renovaciones, reservas, /ia/buscar, /ia/tutor, caché, usuarios, salas', '29 / 29 pasadas'], { widths: [34, 46, 20] }),
            tableRow(['node scripts/test_integration_express.mjs', 'Servidor Express + SQLite temporal aislado (puerto 3099), flujo completo de paridad', '21 / 21 pasadas'], { widths: [34, 46, 20], shade: true }),
          ],
        }),
        new Paragraph({ spacing: { after: 120 } }),
        para(
          'Nota técnica del entorno: Durante la ejecución automatizada, los scripts PHP utilizaron la base SQLite de respaldo (data/sgbi.db) porque el servicio MySQL local no estaba disponible; la suite Express empleó una base SQLite temporal aislada eliminada automáticamente al concluir.',
          { italics: true, color: GRAY },
        ),

        heading('6. Cómo Ejecutar la Aplicación Integrada'),
        bullet('Modo completo con PHP + Frontend Vite', '1) php -S 127.0.0.1:8000 index.php  2) npm run dev (puerto 3000 con proxy automático a :8000).'),
        bullet('Modo autónomo Node/Express + SQLite', 'npm run dev (si el puerto 8000 no está activo, server.ts atiende todas las rutas /api/* con SQLite WAL en data/sgbi.db).'),
        bullet('Re-ejecutar pruebas de integración Express', 'node scripts/test_integration_express.mjs'),
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync(OUTPUT, buffer);
console.log(`Documento generado: ${OUTPUT} (${(buffer.length / 1024).toFixed(1)} KB)`);
