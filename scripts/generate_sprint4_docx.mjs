/**
 * Generador de documento Word (.docx) - Semana 4 / Sprint 4: Pruebas y Despliegue
 * biblioSmart - Sistema de Gestión Bibliotecaria Integral (SGBI)
 */

import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, HeadingLevel, AlignmentType, BorderStyle, ShadingType,
  Footer, Header, convertInchesToTwip
} from "docx";
import { writeFileSync } from "node:fs";

const PRIMARY = "2563EB";   // Azul Zafiro
const DARK    = "0F172A";   // Tinta profunda
const BODY    = "334155";   // Gris pizarra
const MUTED   = "64748B";   // Metadatos
const LIGHT   = "F8FAFC";   // Fondo alterno
const BORDER  = "CBD5E1";   // Borde sutil

function title(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 80 },
    children: [new TextRun({ text, bold: true, size: 44, color: DARK, font: "Calibri" })],
  });
}

function subtitle(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 180 },
    children: [new TextRun({ text, italics: true, size: 24, color: PRIMARY, font: "Calibri" })],
  });
}

function meta(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [new TextRun({ text, size: 20, color: MUTED, font: "Calibri" })],
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 260, after: 100 },
    border: { bottom: { color: PRIMARY, space: 4, style: BorderStyle.SINGLE, size: 12 } },
    children: [new TextRun({ text, bold: true, size: 28, color: PRIMARY, font: "Calibri" })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 180, after: 60 },
    children: [new TextRun({ text, bold: true, size: 23, color: DARK, font: "Calibri" })],
  });
}

function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 90 },
    children: [
      new TextRun({
        text,
        size: 21,
        color: BODY,
        bold: Boolean(opts.bold),
        font: "Calibri",
      }),
    ],
  });
}

function bullet(label, desc) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 60 },
    children: [
      new TextRun({ text: `${label}: `, bold: true, size: 21, color: DARK, font: "Calibri" }),
      new TextRun({ text: desc, size: 21, color: BODY, font: "Calibri" }),
    ],
  });
}

function makeTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { fill: PRIMARY, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: h, bold: true, size: 20, color: "FFFFFF", font: "Calibri" })],
            }),
          ],
        }),
    ),
  });

  const bodyRows = rows.map(
    (r, idx) =>
      new TableRow({
        children: r.map(
          (cell) =>
            new TableCell({
              shading: idx % 2 === 1 ? { fill: LIGHT, type: ShadingType.CLEAR } : undefined,
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: String(cell), size: 19, color: BODY, font: "Calibri" })],
                }),
              ],
            }),
        ),
      }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      left: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
    },
    rows: [headerRow, ...bodyRows],
  });
}

const doc = new Document({
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(0.8),
            bottom: convertInchesToTwip(0.8),
            left: convertInchesToTwip(0.85),
            right: convertInchesToTwip(0.85),
          },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [new TextRun({ text: "biblioSmart · Semana 4 (Sprint 4: Pruebas y Despliegue)", size: 17, color: MUTED, font: "Calibri" })],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: "Sistema de Gestión Bibliotecaria Integral (SGBI) · Producto Mínimo Viable (MVP)", size: 17, color: MUTED, font: "Calibri" })],
            }),
          ],
        }),
      },
      children: [
        title("biblioSmart · Informe de Semana 4 (Sprint 4)"),
        subtitle("Pruebas, Corrección de Errores, Despliegue en Servidor, Documentación y Sustentación"),
        meta("Proyecto: MINI-PROYECTO--GESTION-BIBLIOTECARIA"),
        meta("Entregable: Producto Mínimo Viable (MVP) funcionando al 100%"),

        h1("1. Resumen Ejecutivo de Verificación"),
        p("Todas las actividades planificadas para la Semana 4 (Sprint 4) fueron verificadas, ejecutadas y aprobadas. El aplicativo web biblioSmart cuenta con pruebas automatizadas sin fallos, interfaz responsiva con accesibilidad WCAG 2.1 AA, servidores desplegados en producción local, base de datos activa y documentación completa para sustentación."),
        makeTable(
          ["Actividad Sprint 4", "Estado", "Evidencia Principal"],
          [
            ["Pruebas funcionales", "Completado (92/92)", "test_sprint2.php (51/51), test_http_endpoints.php (12/12), test_integracion_sprint3.php (29/29)"],
            ["Pruebas de usabilidad", "Completado", "Acceso obligatorio dividido, paleta Azul Zafiro/Medianoche, glassmorphism, WCAG 2.1 AA y responsive"],
            ["Corrección de errores", "Completado", "Contraste en tema claro, eliminación de @google/genai, lazy loading en imágenes y XAMPP activo"],
            ["Despliegue en servidor", "Completado", "Build Vite dist/ en :3000, API PHP 8.2 en :8000 y Apache/MySQL en XAMPP (:80 / :3306)"],
            ["Documentación y sustentación", "Completado", "Presentación interactiva (14 diapositivas), Swagger UI, OpenAPI 3.0, Postman, README e informes .docx"],
          ],
        ),

        h1("2. Pruebas Funcionales (92/92 Verificaciones Exitosas)"),
        p("Se ejecutaron las suites automatizadas contra el backend PHP 8.2 y la base de datos relacional para comprobar que cada módulo cumple las reglas de negocio:"),
        bullet("Pruebas unitarias y esquema BD (backend-php/test_sprint2.php)", "51 de 51 pruebas aprobadas. Verifica tablas relacionales, integridad CHECK de stock, cifrado Bcrypt, generación/expiración de tokens JWT HS256, control de acceso por roles (RBAC), CRUD completo de Libros, Autores, Usuarios y Préstamos, y especificación OpenAPI 3.0."),
        bullet("Pruebas HTTP RESTful en vivo (backend-php/test_http_endpoints.php 8000)", "12 de 12 pruebas aprobadas contra el servidor PHP en el puerto 8000 (/api/health, /api/openapi.json, registro, login, rechazo 401/403 y ciclo CRUD autenticado)."),
        bullet("Pruebas de integración de reglas de negocio (backend-php/test_integracion_sprint3.php 8000)", "29 de 29 pruebas aprobadas: validaciones 422 (copias inválidas, año inválido, email/rol no permitido), bloqueo de préstamos duplicados, renovaciones, cola de reservas automáticas al devolver un ejemplar agotado, búsqueda semántica, salas CRUD y limpieza de caché."),
        bullet("Verificación de compilación TypeScript y Vite", "npx tsc --noEmit y npm run build ejecutados con 0 errores, generando el paquete optimizado en dist/."),

        h1("3. Pruebas de Usabilidad y Experiencia de Usuario (UX/UI)"),
        p("Se evaluó la interfaz en escritorio, tablet y celular (tanto en modo claro como en modo oscuro) aplicando mejoras directas de usabilidad:"),
        bullet("Panel de acceso obligatorio dividido (src/components/LoginModal.tsx)", "Al ingresar al sitio sin sesión activa se presenta una pantalla dividida: fotografía institucional a la izquierda y formulario de Iniciar Sesión / Crear Cuenta a la derecha, con visibilidad de contraseña, selector de tema claro/oscuro y cuentas demo por rol."),
        bullet("Paleta Editorial Azul Zafiro y Medianoche (src/index.css)", "Modo claro en papel suave (#F8FAFC) con tinta profunda (#0F172A) y modo oscuro en azul medianoche (#0B1120), usando Azul Zafiro (#2563EB / #60A5FA) como acento principal."),
        bullet("Diseño Glassmorphism con respaldo sólido", "Tarjetas, barra lateral y barra superior con efecto vidrio esmerilado (backdrop-filter) y regla @supports not para navegadores sin soporte."),
        bullet("Navegación y diseño responsivo universal", "Barra lateral en escritorio con colecciones en etiquetas compactas, barra inferior táctil en móvil (min-h-[52px] y safe-area), control de desbordamientos (overflow-x-clip) y botón flotante de accesibilidad WCAG 2.1 AA (AccessibilityMenu.tsx)."),

        h1("4. Corrección de Errores"),
        bullet("Contraste de títulos en tema claro", "Se reemplazó la regla global de encabezados por :where(h1, h2, h3, h4, h5, h6) en src/index.css y se ajustó CategoriasView.tsx para que los títulos sobre imágenes oscuras y las etiquetas CDU mantengan contraste nítido en ambos temas."),
        bullet("Limpieza de dependencias", "Se eliminó la dependencia sin uso @google/genai de package.json tras verificar que no se utilizaba en el código."),
        bullet("Optimización de carga de imágenes", "Se añadió loading=\"lazy\" y decoding=\"async\" en CatalogoView.tsx y SalasView.tsx para acelerar la carga en red local."),
        bullet("Error ERR_CONNECTION_REFUSED en phpMyAdmin", "Se iniciaron Apache (puerto 80) y MySQL (puerto 3306) en XAMPP y se documentó el requisito en README.md."),

        h1("5. Despliegue en Servidor (MVP Activo)"),
        makeTable(
          ["Servicio", "URL Local", "Detalles de Despliegue"],
          [
            ["Aplicativo Web / Móvil", "http://localhost:3000", "Servidor Express en modo producción (NODE_ENV=production) sirviendo dist/ compilado."],
            ["Backend API RESTful", "http://localhost:8000/api", "Servidor PHP 8.2 (index.php + router.php) conectado a MySQL / SQLite WAL."],
            ["Base de Datos (phpMyAdmin)", "http://localhost/phpmyadmin", "Base de datos relacional sgbi en MySQL de XAMPP (puerto 3306)."],
            ["Documentación Swagger UI", "http://localhost:8000/api/docs", "Explorador interactivo OpenAPI 3.0 con autorización Bearer JWT."],
          ],
        ),

        h1("6. Documentación y Sustentación"),
        bullet("Presentación interactiva (public/presentacion-bibliosmart.html)", "Disponible en http://localhost:3000/presentacion-bibliosmart.html con 14 diapositivas, índice rápido, guía para exponer, tema claro/oscuro, paleta de colores y capturas reales del aplicativo."),
        bullet("Documentación técnica y repositorio", "README.md actualizado, colección Postman v2.1 (docs/SGBI_Sprint2_Postman_Collection.json), informes .docx en docs/ y código sincronizado en GitHub (MariaJoseConde/MINI-PROYECTO--GESTION-BIBLIOTECARIA)."),
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("docs/biblioSmart_Sprint4_Pruebas_y_Despliegue.docx", buffer);
console.log("OK: docs/biblioSmart_Sprint4_Pruebas_y_Despliegue.docx generado");
