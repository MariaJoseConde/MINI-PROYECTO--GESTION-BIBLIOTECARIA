/**
 * Generador de Informe Técnico Detallado en Word (.docx)
 * biblioSmart - Cómo se realizó, qué se utilizó, qué se implementó y por qué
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

const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 160, after: 60 },
  children: [new TextRun({ text, bold: true, size: 23, color: DARK, font: "Calibri" })],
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
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "biblioSmart · Informe Técnico Detallado del Mini Proyecto", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Sistema de Gestión Bibliotecaria Integral (SGBI) · Arquitectura, Implementación y Decisiones", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    children: [
      title("biblioSmart · Informe Técnico Detallado"),
      subtitle("Cómo se realizó el mini proyecto, qué se utilizó, qué se implementó y por qué"),
      meta("Repositorio: MariaJoseConde/MINI-PROYECTO--GESTION-BIBLIOTECARIA (rama main)"),
      meta("Aplicativo Web y Móvil · API RESTful PHP 8.2 + Express · Base de Datos Dual MySQL / SQLite WAL"),

      h1("1. Propósito del Proyecto y Problema Resuelto"),
      p("biblioSmart nació para reemplazar los procesos manuales de una biblioteca tradicional (registros en papel o Excel, desconocimiento de copias disponibles en tiempo real, ausencia de turnos para libros agotados y falta de ubicación física en salas) por un aplicativo web y móvil centralizado, rápido y seguro."),

      h1("2. Cómo se Construyó: Arquitectura Desacoplada"),
      p("Se diseñó una arquitectura cliente-servidor en cuatro capas para garantizar que el sistema funcione tanto con XAMPP encendido como de manera autónoma sin depender de contenedores Docker:"),
      bullet("1. Cliente SPA (src/)", "Desarrollado con React 19, TypeScript y Tailwind CSS v4. Consume exclusivamente rutas /api/* a través de src/lib/apiClient.ts con tokens JWT Bearer."),
      bullet("2. Gateway y Respaldo Node/Express (server.ts)", "Corre en el puerto 3000. En modo producción (NODE_ENV=production) sirve el paquete compilado dist/ para carga ultrarrápida en red local y redirige /api/* al backend PHP; si PHP no está activo, atiende las rutas automáticamente sobre SQLite WAL."),
      bullet("3. Backend API RESTful (backend-php/)", "Escrito en PHP 8.2 nativo (index.php + router.php) en el puerto 8000 con controladores MVC por dominio, validación centralizada (Validator.php) y respuestas JSON uniformes (Response.php)."),
      bullet("4. Persistencia Dual (MySQL + SQLite WAL)", "Usa MySQL (base de datos sgbi en XAMPP, puerto 3306) como motor principal y conmuta automáticamente a SQLite WAL (data/sgbi.db) si MySQL está detenido."),

      h1("3. Qué se Utilizó y Por Qué (Decisiones Tecnológicas)"),
      makeTable(
        ["Capa", "Tecnología Elegida", "Por qué se implementó y por qué se descartó lo otro"],
        [
          ["Frontend", "React 19 + TypeScript + Vite 8 + Tailwind CSS v4", "Tipado estricto (tsc --noEmit), compilación rápida con chunks separados y tokens CSS claros/oscuros. Se descartó jQuery/Bootstrap por código rígido y Angular/Next.js por peso innecesario."],
          ["Backend", "PHP 8.2 nativo (PDO + MVC) + Express Fallback", "Arranque inmediato en XAMPP sin sobrecarga de frameworks (Laravel/Symfony), control total de consultas SQL preparadas y disponibilidad 24/7 gracias al respaldo Express."],
          ["Base de Datos", "MySQL (XAMPP) + SQLite WAL + FTS5", "Integridad referencial estricta para copias, préstamos y colas de reserva. Se descartó NoSQL (MongoDB) porque las transacciones ACID son críticas en circulación bibliotecaria."],
          ["Seguridad", "JWT HS256 + Bcrypt + RBAC (4 roles)", "Autenticación stateless estándar y validación en servidor. Se descartó validar solo en frontend o usar sesiones simples en archivo."],
          ["Despliegue Local", "Servidor nativo (NODE_ENV=production) + XAMPP", "Elimina la necesidad de encender contenedores Docker manualmente y acelera la carga en celulares/tablets por Wi-Fi."],
        ],
      ),

      h1("4. Qué se Implementó (Módulos y Funcionalidades)"),
      h2("4.1. Acceso Obligatorio y Control por Roles (RBAC)"),
      bullet("Panel dividido de entrada (LoginModal.tsx)", "Al abrir el aplicativo sin sesión activa, se exige iniciar sesión o crear cuenta. Incluye fotografía institucional a la izquierda, formulario limpio a la derecha, selector de tema claro/oscuro, visibilidad de contraseña y cuentas demo (ADMIN, DOCENTE, LECTOR y Mora Demo)."),
      bullet("Validaciones centralizadas", "Todo formulario valida formato de correo, longitud de documento, contraseñas (mínimo 6 caracteres) y reglas de negocio tanto en UI como en backend (HTTP 422)."),

      h2("4.2. Catálogo, Circulación, Reservas, Salas y Administración"),
      bullet("Catálogo y Búsqueda Semántica", "Exploración por colecciones CDU, filtro de disponibilidad, ordenamiento y búsqueda híbrida/FTS5."),
      bullet("Préstamos, Renovaciones y Mostrador", "Registro transaccional (+8 días hábiles), devoluciones con cálculo automático de mora, bloqueo a usuarios sancionados y hasta 2 renovaciones en línea."),
      bullet("Cola Automática de Reservas", "Permite reservar libros agotados (0 copias); al devolverse un ejemplar, la reserva pasa automáticamente a DISPONIBLE para su entrega en mostrador."),
      bullet("Salas, Evaluaciones y Panel Admin", "Mapa físico de salas/pasillos, cuestionarios de lectura, CRUD completo de libros/autores/categorías/usuarios, exportación CSV, respaldo .db y auditoría."),

      h1("5. Diseño Visual, Paleta de Colores, Glassmorphism y Accesibilidad"),
      bullet("Paleta Editorial Azul Zafiro y Medianoche (src/index.css)", "Modo claro en papel suave (#F8FAFC) con tinta profunda (#0F172A), modo oscuro en azul medianoche (#0B1120) y acento Azul Zafiro (#2563EB / #60A5FA). Se reemplazó el beige pesado (#F3EBDD) y las etiquetas 'IA' para lograr una estética sobria y profesional."),
      bullet("Glassmorphism con respaldo", "Tarjetas, barra lateral y barra superior con efecto vidrio esmerilado (backdrop-filter), brillo interno y regla @supports not para navegadores sin soporte."),
      bullet("Estructura y Usabilidad", "Barra superior fija en escritorio (sección activa, botón Actualizar y rol), colecciones en etiquetas compactas, botón 'Volver arriba', diseño responsive sin desbordes y botón flotante WCAG 2.1 AA (AccessibilityMenu.tsx)."),

      h1("6. Pruebas, Documentación y Cierre en GitHub"),
      bullet("Pruebas Automatizadas (92/92 pasadas)", "51 pruebas unitarias/esquema PHP (test_sprint2.php), 12 pruebas HTTP en vivo (test_http_endpoints.php) y 29 pruebas de integración (test_integracion_sprint3.php), además de tsc --noEmit y vite build sin errores."),
      bullet("Documentación y Sustentación", "Presentación interactiva de 14 diapositivas (public/presentacion-bibliosmart.html), Swagger UI (/api/docs), OpenAPI 3.0, Postman v2.1 y README.md."),
      bullet("Cierre de Ramas", "Se cerraron las ramas DEV y QA en GitHub, dejando únicamente la rama main activa con el MVP funcionando."),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx", buffer);
console.log("OK: docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx actualizado");
