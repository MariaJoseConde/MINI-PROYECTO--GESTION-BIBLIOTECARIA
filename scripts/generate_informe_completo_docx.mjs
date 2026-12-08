/**
 * Generador de Informe Completo en Word (.docx) - Todos los Sprints (Sprint 1 a Sprint 4)
 * biblioSmart - Sistema de Gestión Bibliotecaria Integral (SGBI)
 */

import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, HeadingLevel, AlignmentType, BorderStyle, ShadingType,
  Footer, Header, convertInchesToTwip
} from "docx";
import { writeFileSync } from "node:fs";

const PRIMARY = "2563EB";
const DARK    = "0F172A";
const BODY    = "334155";
const MUTED   = "64748B";
const LIGHT   = "F8FAFC";
const BORDER  = "CBD5E1";

const title = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 220, after: 80 },
  children: [new TextRun({ text, bold: true, size: 46, color: DARK, font: "Calibri" })],
});

const subtitle = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 180 },
  children: [new TextRun({ text, italics: true, size: 24, color: PRIMARY, font: "Calibri" })],
});

const meta = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 40 },
  children: [new TextRun({ text, size: 20, color: MUTED, font: "Calibri" })],
});

const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 260, after: 100 },
  border: { bottom: { color: PRIMARY, space: 4, style: BorderStyle.SINGLE, size: 12 } },
  children: [new TextRun({ text, bold: true, size: 28, color: PRIMARY, font: "Calibri" })],
});

const p = (text) => new Paragraph({
  spacing: { after: 90 },
  children: [new TextRun({ text, size: 21, color: BODY, font: "Calibri" })],
});

const bullet = (label, desc) => new Paragraph({
  bullet: { level: 0 },
  spacing: { after: 60 },
  children: [
    new TextRun({ text: `${label}: `, bold: true, size: 21, color: DARK, font: "Calibri" }),
    new TextRun({ text: desc, size: 21, color: BODY, font: "Calibri" }),
  ],
});

function makeTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h) => new TableCell({
      shading: { fill: PRIMARY, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 100, right: 100 },
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, color: "FFFFFF", font: "Calibri" })] })],
    })),
  });
  const bodyRows = rows.map((r, idx) => new TableRow({
    children: r.map((cell) => new TableCell({
      shading: idx % 2 === 1 ? { fill: LIGHT, type: ShadingType.CLEAR } : undefined,
      margins: { top: 70, bottom: 70, left: 100, right: 100 },
      children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 19, color: BODY, font: "Calibri" })] })],
    })),
  }));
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
  sections: [{
    properties: {
      page: { margin: { top: convertInchesToTwip(0.8), bottom: convertInchesToTwip(0.8), left: convertInchesToTwip(0.85), right: convertInchesToTwip(0.85) } },
    },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "biblioSmart · Informe Completo del Proyecto (Sprints 1–4)", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Sistema de Gestión Bibliotecaria Integral (SGBI) · Producto Mínimo Viable (MVP)", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    children: [
      title("biblioSmart · Informe Técnico Completo"),
      subtitle("Desarrollo Integral por Sprints (Semana 1 a Semana 4)"),
      meta("Repositorio: MariaJoseConde/MINI-PROYECTO--GESTION-BIBLIOTECARIA"),
      meta("Stack: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + PHP 8.2 + Express + MySQL / SQLite WAL"),

      h1("1. Resumen General del Proyecto"),
      p("biblioSmart es un aplicativo web y móvil responsive diseñado para modernizar la gestión bibliotecaria: catálogo bibliográfico, búsqueda semántica, circulación de préstamos, cola automática de reservas, evaluaciones de lectura, mapa de salas y panel administrativo con auditoría."),
      makeTable(
        ["Sprint", "Enfoque Principal", "Entregable Verificado"],
        [
          ["Sprint 1", "Diseño, requerimientos y prototipo inicial", "Arquitectura base, modelo de datos y estructura SPA"],
          ["Sprint 2", "Backend PHP 8.2, Base de Datos Dual, JWT y RBAC", "API RESTful, MySQL + SQLite WAL, 51 pruebas unitarias y OpenAPI 3.0"],
          ["Sprint 3", "Frontend integrado, validaciones y funcionalidades", "SPA conectada a API, 29 pruebas de integración, UX/UI y accesibilidad"],
          ["Sprint 4", "Pruebas, corrección, despliegue y sustentación", "92/92 pruebas aprobadas, servidor en producción, Word y diapositivas"],
        ],
      ),

      h1("2. Sprint 1 — Planeación, Arquitectura y Base Visual"),
      bullet("Arquitectura desacoplada", "Separación clara entre cliente SPA (React 19 + TypeScript), gateway unificado (server.ts en puerto 3000) y backend RESTful (PHP 8.2 en puerto 8000)."),
      bullet("Por qué se eligió esta arquitectura", "Permite que el aplicativo funcione tanto con XAMPP encendido como de forma autónoma con Express + SQLite WAL, evitando depender de contenedores Docker."),

      h1("3. Sprint 2 — Backend, Base de Datos Dual y Seguridad"),
      bullet("Base de datos relacional dual (MySQL + SQLite WAL)", "Esquema normalizado (libros, autores, categorias, libro_autor, usuarios, prestamos, reservas, salas, logs_sistema) con conmutación automática a SQLite WAL si MySQL está detenido."),
      bullet("Seguridad JWT HS256 + Bcrypt + RBAC", "Autenticación stateless con tokens firmados, contraseñas cifradas con password_hash y 4 perfiles de acceso (ADMIN, DOCENTE, LECTOR y Lector con Mora Demo)."),
      bullet("Documentación API", "Especificación OpenAPI 3.0 (/api/openapi.json), Swagger UI (/api/docs) y colección Postman v2.1."),

      h1("4. Sprint 3 — Frontend Integrado, Validaciones y Diseño"),
      bullet("Módulos funcionales completos", "Catálogo con búsqueda semántica/FTS5, ficha bibliográfica con reservas en cola, mostrador (préstamos +8 días hábiles, devoluciones, mora y hasta 2 renovaciones), evaluaciones, salas y panel administrador."),
      bullet("Panel de acceso obligatorio dividido (LoginModal.tsx)", "Pantalla inicial dividida con fotografía institucional a la izquierda y formulario Iniciar Sesión / Crear Cuenta a la derecha."),
      bullet("Paleta Editorial Azul Zafiro y Medianoche + Glassmorphism", "Modo claro (#F8FAFC / #0F172A), modo oscuro (#0B1120 / #F8FAFC), acento Azul Zafiro (#2563EB / #60A5FA), tarjetas cristal con fallback @supports not, barra superior fija y botón volver arriba."),
      bullet("Rendimiento y WCAG 2.1 AA", "Lazy loading en rutas e imágenes, eliminación de dependencia sin uso (@google/genai), diseño responsive y botón flotante de accesibilidad (AccessibilityMenu.tsx)."),

      h1("5. Sprint 4 — Pruebas, Corrección, Despliegue y Sustentación"),
      bullet("Pruebas funcionales y de integración (92/92 pasadas)", "51/51 pruebas unitarias PHP (test_sprint2.php), 12/12 pruebas HTTP en vivo (test_http_endpoints.php) y 29/29 pruebas de integración (test_integracion_sprint3.php)."),
      bullet("Corrección de errores", "Contraste de títulos sobre imágenes en tema claro (src/index.css y CategoriasView.tsx), activación de Apache/MySQL en XAMPP para phpMyAdmin y compilación limpia (tsc --noEmit + vite build)."),
      bullet("Despliegue activo (MVP)", "Frontend en producción (http://localhost:3000), API PHP 8.2 (http://localhost:8000/api), phpMyAdmin (http://localhost/phpmyadmin) y presentación interactiva de 14 diapositivas (http://localhost:3000/presentacion-bibliosmart.html)."),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx", buffer);
console.log("OK: docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx generado");
