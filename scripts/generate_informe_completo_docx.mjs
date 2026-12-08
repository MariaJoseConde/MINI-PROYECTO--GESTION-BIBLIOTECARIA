/**
 * Generador de Informe Técnico Detallado en Word (.docx) por Áreas Separadas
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
  spacing: { before: 140, after: 60 },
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
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "biblioSmart · Informe Técnico por Áreas", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Sistema de Gestión Bibliotecaria Integral (SGBI) · Documentación Técnica", size: 17, color: MUTED, font: "Calibri" })] })] }) },
    children: [
      title("biblioSmart · Informe Técnico por Áreas"),
      subtitle("Descripción detallada de cada capa: qué se escogió, qué se implementó y por qué"),
      meta("Repositorio: MariaJoseConde/MINI-PROYECTO--GESTION-BIBLIOTECARIA (rama main)"),

      h1("1. Frontend (Interfaz de Usuario)"),
      h2("Opción escogida"),
      p("React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Lucide React + Motion."),
      h2("Por qué se escogió y por qué no otras opciones"),
      bullet("React 19 + TypeScript", "Permite construir componentes modulares (Catálogo, Mostrador, Salas, Evaluaciones, Admin) con tipado estricto (tsc --noEmit) que previene errores antes de ejecutar."),
      bullet("Vite 8", "Empaqueta la aplicación en segundos y divide el código en chunks (vendor-react, vendor-motion, vendor-icons) para acelerar la carga en red local."),
      bullet("Tailwind CSS v4", "Facilita mantener un sistema de diseño coherente para tema claro y oscuro sin escribir miles de líneas de CSS repetitivo."),
      bullet("Por qué no Bootstrap, jQuery, Angular o Next.js", "jQuery/Bootstrap generan manipulación manual del DOM y estilos rígidos; Angular y Next.js añaden complejidad innecesaria cuando ya existe un backend REST propio en PHP."),

      h1("2. Backend (Lógica de Negocio y API RESTful)"),
      h2("Opción escogida"),
      p("PHP 8.2 nativo con arquitectura MVC (index.php + router.php) en el puerto 8000, acompañado de un Gateway/Respaldo autónomo en Node/Express (server.ts) en el puerto 3000."),
      h2("Por qué se escogió y por qué no otras opciones"),
      bullet("PHP 8.2 nativo (PDO)", "Corre directamente sobre XAMPP sin instalar dependencias pesadas ni consumir memoria extra, permitiendo control total sobre cada consulta preparada SQL y transacción."),
      bullet("Respaldo autónomo en Express (server.ts)", "Si el servidor PHP está apagado, server.ts atiende automáticamente las mismas rutas /api/* sobre SQLite WAL para que el aplicativo nunca se caiga."),
      bullet("Por qué no Laravel, Symfony o solo Docker", "Laravel/Symfony añaden cientos de archivos innecesarios para un mini proyecto ágil; Docker obligaba a encender contenedores manualmente en cada sesión."),

      h1("3. Base de Datos (Persistencia Dual)"),
      h2("Opción escogida"),
      p("Base de datos relacional MySQL (sgbi en XAMPP, puerto 3306 / phpMyAdmin) con conmutación automática a SQLite WAL + FTS5 (data/sgbi.db)."),
      h2("Por qué se escogió y por qué no otras opciones"),
      bullet("Modelo relacional normalizado", "Tablas libros, autores, libro_autor, categorias, usuarios, prestamos, reservas, salas y logs_sistema con llaves foráneas y restricciones CHECK."),
      bullet("Conmutación automática MySQL -> SQLite WAL", "Si MySQL en XAMPP no está activo, Database.php cambia automáticamente a SQLite WAL sin perder disponibilidad."),
      bullet("Por qué no NoSQL (MongoDB)", "La gestión bibliotecaria exige integridad referencial estricta y transacciones ACID (descontar copias, registrar mora y activar colas de reserva sin inconsistencias)."),

      h1("4. Seguridad, Autenticación y Validaciones"),
      h2("Opción escogida"),
      p("Tokens JWT HS256 (Jwt.php), contraseñas cifradas con Bcrypt (password_hash), Control de Acceso por Roles (RBAC) y validación centralizada (Validator.php)."),
      h2("Por qué se escogió y por qué no otras opciones"),
      bullet("4 Roles RBAC", "ADMIN (control total), DOCENTE (evaluaciones y claves), LECTOR (catálogo, reservas y renovaciones) y Mora Demo (mateo.mora@sgbi.edu para probar bloqueos)."),
      bullet("Validación en servidor (HTTP 422)", "Impide registros inválidos (copias_disp > copias_totales, correos inválidos, préstamos duplicados o reservas sobre libros disponibles) aunque alguien intente saltarse el frontend."),

      h1("5. Diseño UI/UX, Paleta de Colores y Glassmorphism"),
      h2("Opción escogida"),
      p("Paleta Editorial Azul Zafiro (#2563EB / #60A5FA) con Modo Claro Papel (#F8FAFC / #0F172A) y Modo Oscuro Medianoche (#0B1120 / #F8FAFC), más efecto cristal (Glassmorphism)."),
      h2("Qué se implementó y por qué"),
      bullet("Panel de acceso obligatorio dividido (LoginModal.tsx)", "Al entrar sin sesión se muestra una pantalla dividida (foto institucional a la izquierda, Iniciar Sesión / Crear Cuenta a la derecha) con selector de tema y visibilidad de contraseña."),
      bullet("Glassmorphism con respaldo @supports not", "Tarjetas, barra lateral y barra superior translúcidas con desenfoque (backdrop-filter) y degradados radiales sutiles de fondo, más respaldo sólido para navegadores antiguos."),
      bullet("Estructura limpia y profesional", "Se eliminaron etiquetas 'IA', orbes difuminados y el fondo beige pesado; se añadieron barra superior fija en escritorio, colecciones en etiquetas compactas y botón 'Volver arriba'."),

      h1("6. Rendimiento, Diseño Responsivo y Accesibilidad (WCAG 2.1 AA)"),
      bullet("Optimización de carga", "Servidor en modo producción (NODE_ENV=production) sirviendo dist/, carga diferida de vistas (React.lazy) e imágenes (loading=\"lazy\"), y eliminación de la dependencia sin uso @google/genai."),
      bullet("Diseño responsivo universal", "Barra lateral en escritorio, drawer y barra inferior táctil en móvil (min-h-[52px], safe-area) y control de desbordes (overflow-x-clip)."),
      bullet("Accesibilidad WCAG 2.1 AA", "Botón flotante (AccessibilityMenu.tsx) para tamaño de texto, alto contraste y reducción de animaciones, foco visible y contraste corregido en títulos sobre imágenes."),

      h1("7. Pruebas, Despliegue y Control de Versiones"),
      makeTable(
        ["Área", "Resultado / Estado", "Detalle"],
        [
          ["Pruebas PHP Unitarias y BD", "51/51 pasadas", "backend-php/test_sprint2.php"],
          ["Pruebas HTTP en vivo", "12/12 pasadas", "backend-php/test_http_endpoints.php 8000"],
          ["Pruebas Integración Negocio", "29/29 pasadas", "backend-php/test_integracion_sprint3.php 8000"],
          ["Despliegue Local Activo", "Operativo", "Frontend :3000, PHP :8000, XAMPP phpMyAdmin :80/3306"],
          ["Control de Versiones (Git)", "Solo rama main", "Ramas DEV y QA cerradas y eliminadas en GitHub"],
        ],
      ),

      h1("8. Roles, Responsabilidades y Funciones (RBAC)"),
      p("El sistema implementa Control de Acceso Basado en Roles (RBAC) tanto en la interfaz del frontend como en cada endpoint del backend PHP/Express:"),
      makeTable(
        ["Rol", "Cuenta Demo", "Responsabilidades y Funciones", "Restricciones"],
        [
          ["ADMIN (Bibliotecario)", "admin@sgbi.edu", "Control total: catálogo, evaluaciones, salas, mostrador (préstamos +8 días, devoluciones, mora, reservas) y panel de administración (CRUD libros/autores/categorías/usuarios, respaldo .db, CSV y auditoría).", "Ninguna."],
          ["DOCENTE", "docente@sgbi.edu", "Consulta de catálogo y salas, generación/gestión de evaluaciones de lectura, visualización de clave docente, y gestión de sus préstamos/reservas.", "Sin acceso a Mostrador ni Administración."],
          ["LECTOR (Estudiante)", "lector@sgbi.edu", "Consulta de catálogo y salas, realización de evaluaciones en modo estudiante, reserva de libros agotados, cancelación de reservas y renovación en línea (hasta 2 veces).", "No crea evaluaciones; sin acceso a Mostrador ni Administración."],
          ["LECTOR (Mora Demo)", "mateo.mora@sgbi.edu", "Consulta de catálogo y salas para verificar disponibilidad.", "Bloqueado para nuevos préstamos o reservas por mora activa."],
        ],
      ),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx", buffer);
console.log("OK: docs/biblioSmart_Informe_Completo_Todos_los_Sprints.docx reestructurado por areas");
