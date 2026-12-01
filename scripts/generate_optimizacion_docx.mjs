/**
 * Genera el documento Word con el informe de optimización de rendimiento y responsive.
 * Uso: node scripts/generate_optimizacion_docx.mjs
 */
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, HeadingLevel, ShadingType } from 'docx';
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(__dirname, '..', 'docs', 'biblioSmart_Optimizacion_Rendimiento_Responsive.docx');

// Colores corporativos
const PETROLEO = '183B4E';
const ESMERALDA = '287A65';
const BEIGE = 'F3EBDD';
const WHITE = 'FFFFFF';
const LIGHT_GREEN = 'E6F4F0';
const GRAY = '666666';

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    spacing: { before: 300, after: 150 },
    children: [new TextRun({ text, bold: true, color: PETROLEO, font: 'Calibri', size: level === HeadingLevel.HEADING_1 ? 32 : level === HeadingLevel.HEADING_2 ? 26 : 22 })],
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120 },
    children: [new TextRun({ text, font: 'Calibri', size: 22, color: opts.color || '333333', bold: opts.bold || false, italics: opts.italics || false })],
  });
}

function richPara(runs) {
  return new Paragraph({
    spacing: { after: 120 },
    children: runs.map(r => new TextRun({ font: 'Calibri', size: 22, color: '333333', ...r })),
  });
}

function bullet(text, level = 0) {
  return new Paragraph({
    bullet: { level },
    spacing: { after: 80 },
    children: [new TextRun({ text, font: 'Calibri', size: 22, color: '333333' })],
  });
}

function codeBlock(text) {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    indent: { left: 400 },
    children: [new TextRun({ text, font: 'Consolas', size: 18, color: PETROLEO })],
  });
}

const noBorder = { style: BorderStyle.NONE, size: 0, color: WHITE };
const thinBorder = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' };
const borders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

function tableCell(text, opts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.header ? { type: ShadingType.SOLID, color: PETROLEO, fill: PETROLEO } : opts.shade ? { type: ShadingType.SOLID, color: LIGHT_GREEN, fill: LIGHT_GREEN } : undefined,
    borders,
    children: [new Paragraph({
      spacing: { before: 40, after: 40 },
      children: [new TextRun({ text, font: 'Calibri', size: 20, bold: opts.header || opts.bold || false, color: opts.header ? WHITE : '333333' })],
    })],
  });
}

function tableRow(cells, opts = {}) {
  return new TableRow({ children: cells.map((c, i) => tableCell(c, { ...opts, width: opts.widths?.[i] })) });
}

// ─── Documento ───
const doc = new Document({
  creator: 'BiblioSmart – Antigravity Agent',
  title: 'Informe de Optimización de Rendimiento y Responsive – BiblioSmart',
  description: 'Resumen técnico de las mejoras de rendimiento web y diseño responsive aplicadas al proyecto BiblioSmart.',
  sections: [{
    properties: {
      page: { margin: { top: 1200, right: 1000, bottom: 1200, left: 1000 } },
    },
    children: [
      // ─── Portada ───
      new Paragraph({ spacing: { before: 2000 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'BiblioSmart', font: 'Calibri', size: 52, bold: true, color: PETROLEO })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [new TextRun({ text: 'Plataforma Educativa y Estudio con IA', font: 'Calibri', size: 28, color: ESMERALDA })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
        children: [new TextRun({ text: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', font: 'Calibri', size: 22, color: ESMERALDA })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Informe de Optimización', font: 'Calibri', size: 40, bold: true, color: PETROLEO })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 150 },
        children: [new TextRun({ text: 'Rendimiento Web y Diseño Responsive', font: 'Calibri', size: 30, color: ESMERALDA })],
      }),
      new Paragraph({ spacing: { after: 800 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Fecha: 30 de noviembre de 2026', font: 'Calibri', size: 22, color: GRAY })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Commit: 851204d | Branch: main', font: 'Consolas', size: 20, color: GRAY })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [new TextRun({ text: 'Generado por Antigravity Agent', font: 'Calibri', size: 20, italics: true, color: GRAY })],
      }),

      // ─── Página 2: Resumen Ejecutivo ───
      new Paragraph({ pageBreakBefore: true }),
      heading('1. Resumen Ejecutivo'),
      para('Este documento detalla las optimizaciones de rendimiento y diseño responsive aplicadas al proyecto BiblioSmart para resolver dos problemas reportados por el usuario:'),
      bullet('El sitio web tarda demasiado en cargar cuando se abre desde otro dispositivo.'),
      bullet('En la versión para navegador móvil/tablet no se visualiza correctamente.'),
      new Paragraph({ spacing: { after: 100 } }),
      para('Se modificaron 4 archivos con un total de 116 líneas añadidas y 11 eliminadas, sin alterar ninguna funcionalidad existente.'),

      // Tabla resumen
      new Paragraph({ spacing: { before: 200 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          tableRow(['Archivo', 'Tipo de cambio', 'Propósito'], { header: true, widths: [30, 30, 40] }),
          tableRow(['index.html', 'Carga asíncrona de fuentes', 'Eliminar recurso render-blocking'], { widths: [30, 30, 40] }),
          tableRow(['src/App.tsx', 'Header móvil rediseñado', 'Contraste, usabilidad y responsive'], { widths: [30, 30, 40], shade: true }),
          tableRow(['src/index.css', 'Utilities responsive + overflow', 'Breakpoint xs, safe-area, anti-scroll'], { widths: [30, 30, 40] }),
          tableRow(['vite.config.ts', 'Chunk splitting + assets inline', 'Mejor caché y carga paralela'], { widths: [30, 30, 40], shade: true }),
        ],
      }),

      // ─── Problema 1: Rendimiento ───
      new Paragraph({ pageBreakBefore: true }),
      heading('2. Problema 1: Lentitud de Carga'),

      heading('2.1 Diagnóstico', HeadingLevel.HEADING_2),
      bullet('Google Fonts bloqueantes: el <link rel="stylesheet"> sincrónico forzaba al navegador a esperar la descarga completa de las fuentes Inter y JetBrains Mono antes de pintar cualquier contenido (bloquea First Contentful Paint).'),
      bullet('Bundle monolítico: todo el JavaScript (React, Motion, Lucide icons, código de la app) estaba empaquetado en un solo chunk de ~409 kB, sin posibilidad de caché granular entre deploys.'),
      bullet('Sin inlining de assets pequeños: imágenes pequeñas (<4 kB) generaban peticiones HTTP extra innecesarias.'),

      heading('2.2 Corrección: Fuentes Asíncronas', HeadingLevel.HEADING_2),
      para('Se reemplazó la carga sincrónica de Google Fonts por una carga asíncrona usando el patrón preload + onload:'),
      codeBlock('ANTES (render-blocking):'),
      codeBlock('<link href="https://fonts.googleapis.com/css2?..." rel="stylesheet" />'),
      new Paragraph({ spacing: { after: 60 } }),
      codeBlock('DESPUÉS (asíncrono):'),
      codeBlock('<link rel="preload" href="..." as="style" onload="this.onload=null;this.rel=\'stylesheet\'" />'),
      codeBlock('<noscript><link href="..." rel="stylesheet" /></noscript>'),
      new Paragraph({ spacing: { after: 100 } }),
      para('El navegador ya no espera las fuentes para hacer First Contentful Paint. El parámetro display=swap (ya incluido en la URL) asegura que el texto sea visible inmediatamente con la fuente del sistema mientras se descargan Inter y JetBrains Mono.'),

      heading('2.3 Corrección: Chunk Splitting', HeadingLevel.HEADING_2),
      para('Se configuró manualChunks en vite.config.ts para separar las dependencias pesadas en chunks independientes:'),
      new Paragraph({ spacing: { before: 150 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          tableRow(['Chunk', 'Contenido', 'Tamaño', 'Gzip'], { header: true, widths: [25, 35, 20, 20] }),
          tableRow(['vendor-react', 'React + ReactDOM', '210 kB', '65.7 kB'], { widths: [25, 35, 20, 20] }),
          tableRow(['vendor-motion', 'Motion/React (animaciones)', '121 kB', '39.4 kB'], { widths: [25, 35, 20, 20], shade: true }),
          tableRow(['vendor-icons', 'Lucide React (iconos)', '21 kB', '7.8 kB'], { widths: [25, 35, 20, 20] }),
          tableRow(['index (app)', 'Código de la aplicación', '73 kB', '17.8 kB'], { widths: [25, 35, 20, 20], shade: true }),
          tableRow(['Vistas (lazy)', '7 componentes lazy-loaded', '10–41 kB c/u', '2.9–8.2 kB'], { widths: [25, 35, 20, 20] }),
        ],
      }),
      new Paragraph({ spacing: { after: 100 } }),
      para('Los chunks de vendor se cachean indefinidamente (hash en el nombre del archivo). Solo el chunk index cambia con cada deploy, reduciendo drásticamente la cantidad de datos que el navegador necesita descargar en visitas repetidas.'),

      heading('2.4 Corrección: Assets Inline', HeadingLevel.HEADING_2),
      para('Se configuró assetsInlineLimit: 4096 en vite.config.ts. Imágenes y archivos menores a 4 kB se convierten automáticamente a base64 inline durante el build, ahorrando peticiones HTTP extra.'),

      // ─── Problema 2: Responsive ───
      new Paragraph({ pageBreakBefore: true }),
      heading('3. Problema 2: Visualización en Dispositivos'),

      heading('3.1 Diagnóstico', HeadingLevel.HEADING_2),
      bullet('Header móvil incompleto: el logo no mostraba el subtítulo "· Estudio IA", no había label de texto junto al ícono de tema, no había botón de logout, y faltaba focus-visible en algunos botones.'),
      bullet('Sin breakpoint xs: pantallas de 320–480px no tenían diferenciación responsive fina, mostrando el mismo diseño que pantallas de 480–640px.'),
      bullet('Overflow horizontal posible: sin protección CSS global contra desbordamiento lateral, causando scroll horizontal indeseado en móviles con contenido ancho.'),
      bullet('Safe area iOS/Android: la barra de navegación inferior (bottom nav) podía quedar tapada por el notch del iPhone o la barra de gestos de Android.'),

      heading('3.2 Corrección: Header Móvil Mejorado', HeadingLevel.HEADING_2),
      para('Se rediseñó completamente el header superior para pantallas < 1024px (lg) en src/App.tsx:'),
      bullet('Logo responsive: muestra "biblioSmart" en pantallas < 480px y "biblioSmart · Estudio IA" en pantallas ≥ 480px usando la clase xs:inline.'),
      bullet('Botón de tema: ahora muestra el label "Claro" u "Oscuro" junto al ícono de sol en pantallas ≥ 640px (sm:block), y solo el ícono en pantallas más pequeñas.'),
      bullet('Botón logout: visible en el header cuando el usuario está autenticado, con ícono y texto "Salir" (oculto en pantallas pequeñas).'),
      bullet('Texto del botón de login: cambiado de "Entrar" a "Iniciar Sesión" para mayor claridad.'),
      bullet('Contraste dark mode: todos los textos con dark:text-slate-100 o dark:text-slate-200 explícito para garantizar legibilidad WCAG AA.'),
      bullet('Focus-visible: ring verde esmeralda (focus-visible:ring-[#287A65]) en TODOS los botones interactivos del header.'),
      bullet('Bordes y sombras: border-slate-200/90 dark:border-slate-700/80 con shadow-sm para mejor definición visual.'),

      heading('3.3 Corrección: Breakpoint xs (480px)', HeadingLevel.HEADING_2),
      para('Se añadió un breakpoint personalizado xs en src/index.css para pantallas ≥ 480px:'),
      codeBlock('@media (min-width: 480px) {'),
      codeBlock('  .xs\\:inline { display: inline !important; }'),
      codeBlock('  .xs\\:hidden { display: none !important; }'),
      codeBlock('}'),
      para('Esto permite diferenciar el diseño entre móviles pequeños (320–479px) y móviles medianos/grandes (480–639px).'),

      heading('3.4 Corrección: Anti-Overflow Global', HeadingLevel.HEADING_2),
      para('Se añadieron reglas CSS globales para prevenir el scroll horizontal (cumplimiento WCAG 1.4.10 Reflow):'),
      codeBlock('html, body, #root { overflow-x: hidden; max-width: 100vw; }'),
      codeBlock('img, video, iframe, svg { max-width: 100%; height: auto; }'),

      heading('3.5 Corrección: Safe Area iOS/Android', HeadingLevel.HEADING_2),
      para('Se añadió soporte CSS para el safe-area-inset-bottom, garantizando que la barra de navegación inferior no quede tapada por el notch del iPhone o la barra de gestos de Android:'),
      codeBlock('@supports (padding-bottom: env(safe-area-inset-bottom)) {'),
      codeBlock('  nav[aria-label="Navegación rápida móvil"] {'),
      codeBlock('    padding-bottom: calc(4px + env(safe-area-inset-bottom, 0px));'),
      codeBlock('  }'),
      codeBlock('}'),

      heading('3.6 Corrección: Contraste Navbar Dark Mode', HeadingLevel.HEADING_2),
      para('Se añadieron tokens CSS específicos para .glass-nav .nav-brand-text con colores correctos para ambos temas (claro: #183B4E azul petróleo, oscuro: #f1f5f9 blanco slate), garantizando contraste WCAG AAA.'),

      // ─── Verificación ───
      new Paragraph({ pageBreakBefore: true }),
      heading('4. Verificación'),
      para('Se ejecutaron las siguientes verificaciones antes de hacer commit y push:'),
      new Paragraph({ spacing: { before: 150 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          tableRow(['Verificación', 'Resultado', 'Detalles'], { header: true, widths: [30, 20, 50] }),
          tableRow(['tsc --noEmit', '✓ PASS', '0 errores de TypeScript'], { widths: [30, 20, 50] }),
          tableRow(['vite build', '✓ PASS', 'Build exitoso en 5.23 segundos'], { widths: [30, 20, 50], shade: true }),
          tableRow(['Chunk splitting', '✓ PASS', '4 chunks vendor + 7 chunks lazy-loaded'], { widths: [30, 20, 50] }),
          tableRow(['git push', '✓ PASS', '5c93d7a..851204d main → main'], { widths: [30, 20, 50], shade: true }),
        ],
      }),

      // ─── Cómo probar ───
      heading('5. Cómo Probar en Distintos Dispositivos'),

      heading('5.1 En navegador de escritorio', HeadingLevel.HEADING_2),
      bullet('Abrir las DevTools del navegador (F12).'),
      bullet('Ir a la pestaña Network, recargar la página y confirmar que las fuentes se cargan como preload.'),
      bullet('Activar Device Mode (Ctrl+Shift+M) y probar en:'),
      bullet('iPhone SE (375px): header compacto, solo logo "biblioSmart", bottom nav visible.', 1),
      bullet('iPhone 12/14 (390px): mismo layout, bottom nav con safe-area.', 1),
      bullet('iPad Mini (768px): header con subtítulo "· Estudio IA" y label de tema "Claro/Oscuro".', 1),
      bullet('iPad Pro (1024px+): sidebar lateral completa, header oculto.', 1),
      bullet('En cada tamaño, alternar entre tema Claro y Oscuro y verificar legibilidad del texto.'),

      heading('5.2 En dispositivo móvil real', HeadingLevel.HEADING_2),
      bullet('Conectar el móvil a la misma red WiFi que el PC.'),
      bullet('Ejecutar: npm run dev -- --host'),
      bullet('Abrir http://<IP-del-PC>:5173 en el navegador del móvil.'),
      bullet('Verificar: no hay scroll horizontal, bottom nav tiene espacio para notch, texto legible en ambos temas.'),

      // ─── Funcionalidad existente ───
      heading('6. Funcionalidad Existente'),
      richPara([
        { text: 'IMPORTANTE: ', bold: true, color: 'CC0000' },
        { text: 'No se eliminó ni modificó ninguna funcionalidad. Los cambios son exclusivamente de rendimiento (carga) y presentación (responsive/contraste). Todas las rutas, llamadas a la API, lógica de autenticación y flujos de préstamos/reservas permanecen intactos.' },
      ]),

      // ─── Pendiente ───
      heading('7. Puntos Pendientes (Decisión del Usuario)'),
      bullet('Compresión de imágenes a WebP: las 17 imágenes JPG en public/ pueden comprimirse a formato WebP para reducir ~40% del peso. Requiere decisión porque cambiaría los formatos de archivo.'),
      bullet('Service Worker / PWA: para carga offline y caché agresivo se puede añadir un Service Worker con Workbox. Requiere decisión de alcance.'),
      bullet('Caché HTTP en backend PHP: el router PHP puede devolver headers Cache-Control y ETag para assets estáticos servidos desde PHP. Requiere modificar index.php.'),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync(OUTPUT, buffer);
console.log(`✅ Documento generado: ${OUTPUT} (${(buffer.length / 1024).toFixed(1)} KB)`);
