/**
 * Generador de Guía Detallada en Word (.docx) para Video de Sustentación
 * biblioSmart - Explicación paso a paso de cada componente del aplicativo web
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
  spacing: { before: 200, after: 80 },
  children: [new TextRun({ text, bold: true, size: 46, color: DARK, font: "Calibri" })],
});

const subtitle = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 180 },
  children: [new TextRun({ text, italics: true, size: 24, color: PRIMARY, font: "Calibri" })],
});

const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 240, after: 90 },
  border: { bottom: { color: PRIMARY, space: 4, style: BorderStyle.SINGLE, size: 12 } },
  children: [new TextRun({ text, bold: true, size: 27, color: PRIMARY, font: "Calibri" })],
});

const p = (text) => new Paragraph({
  spacing: { after: 85 },
  children: [new TextRun({ text, size: 21, color: BODY, font: "Calibri" })],
});

const bullet = (label, desc) => new Paragraph({
  bullet: { level: 0 },
  spacing: { after: 55 },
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
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "biblioSmart · Guía Detallada para Video de Sustentación", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Explicación módulo por módulo del aplicativo web biblioSmart", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    children: [
      title("biblioSmart · Guía de Sustentación en Video"),
      subtitle("Explicación detallada de cada módulo, botón, rol y arquitectura del aplicativo web"),

      h1("1. Pantalla de Acceso Obligatorio (Inicio del Video)"),
      p("Al abrir http://localhost:3000 sin haber iniciado sesión, el sistema muestra una pantalla dividida de acceso obligatorio:"),
      bullet("Panel izquierdo (Fotografía institucional)", "Muestra la identidad visual de la biblioteca y el propósito del sistema."),
      bullet("Panel derecho (Formulario)", "Tiene dos pestañas: 'Iniciar Sesión' y 'Crear Cuenta' (para registrar lectores nuevos validando documento, nombre, correo y contraseña mínimo de 6 caracteres)."),
      bullet("Botón de Tema (Sol / Luna)", "Permite cambiar entre Modo Claro y Modo Oscuro desde antes de entrar."),
      bullet("Cuentas Demo por Rol", "Al hacer clic en cualquiera de las 4 tarjetas (Bibliotecario, Docente, Lectora Activa o Lector Sancionado) se llenan automáticamente las credenciales (contraseña sgbi2026)."),

      h1("2. Estructura General del Aplicativo (Qué se ve al entrar)"),
      bullet("Barra Lateral Izquierda (Menú)", "Agrupa 'Explorar' (Catálogo, Evaluaciones, Salas y Pasillos, Categorías y CDU), 'Operación y Cuenta' (según el rol), 'Colecciones' en etiquetas compactas con contador de libros, selector de Tema, usuario activo y botón Cerrar Sesión."),
      bullet("Barra Superior Fija (Escritorio)", "Muestra la ruta actual, un botón rápido 'Actualizar' para recargar datos del servidor y la insignia del rol activo (ADMIN, DOCENTE o LECTOR)."),
      bullet("Botón Flotante de Accesibilidad (Esquina inferior derecha)", "Cumple WCAG 2.1 AA: permite agrandar el texto, activar alto contraste y reducir animaciones."),
      bullet("Botón Volver Arriba y Barra Móvil", "Al bajar en listas largas aparece un botón azul para subir; en celulares se muestra una barra inferior táctil."),

      h1("3. Módulos de Exploración (Visibles para todos los roles)"),
      bullet("Catálogo Bibliográfico", "Muestra contadores de Obras, Colecciones y Disponibles, buscador con modo 'Semántica' o 'Local', tarjetas de colecciones y listado de libros. Al hacer clic en un libro se abre su ficha completa y, si tiene 0 copias, permite hacer una Reserva en cola."),
      bullet("Evaluaciones de Lectura", "Cuestionarios interactivos con retroalimentación inmediata. El rol LECTOR solo responde; el rol DOCENTE puede generar nuevas pruebas y ver la clave de respuestas."),
      bullet("Salas y Pasillos", "Plano arquitectónico de la biblioteca y directorio físico de en qué sala y pasillo está cada colección."),
      bullet("Categorías y CDU", "Muestra cada categoría con su código CDU (Clasificación Decimal Universal), ubicación física, público recomendado y enfoque lector."),

      h1("4. Módulos según el Rol (Para demostrar en el video)"),
      makeTable(
        ["Rol a mostrar", "Qué módulos mostrar", "Qué explicar en el video"],
        [
          ["LECTOR (lector@sgbi.edu)", "Mis Préstamos y Reservas", "Mostrar préstamos activos, renovación en línea (máximo 2 veces) y cancelación de reservas."],
          ["MORA (mateo.mora@sgbi.edu)", "Catálogo / Mostrador", "Explicar que el sistema bloquea nuevos préstamos o reservas a usuarios con mora activa."],
          ["DOCENTE (docente@sgbi.edu)", "Evaluaciones", "Mostrar que el docente tiene acceso para crear evaluaciones y consultar claves docentes."],
          ["ADMIN (admin@sgbi.edu)", "Mostrador y Administración", "Mostrar préstamos (+8 días hábiles), devoluciones con mora, cola de reservas, CRUD completo, respaldo .db y auditoría."],
        ],
      ),

      h1("5. Cierre Técnico para la Sustentación"),
      bullet("Frontend", "React 19 + TypeScript + Vite 8 + Tailwind CSS v4 con diseño Glassmorphism y paleta Azul Zafiro / Medianoche."),
      bullet("Backend y Base de Datos", "API RESTful en PHP 8.2 (puerto 8000) con respaldo autónomo en Express (puerto 3000) y base de datos dual MySQL (XAMPP / phpMyAdmin) + SQLite WAL."),
      bullet("Pruebas y Documentación", "92/92 pruebas automatizadas aprobadas, documentación interactiva en Swagger UI (/api/docs) y presentación en /presentacion-bibliosmart.html."),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("docs/biblioSmart_Guia_Sustentacion_Video.docx", buffer);
console.log("OK: docs/biblioSmart_Guia_Sustentacion_Video.docx generado");
