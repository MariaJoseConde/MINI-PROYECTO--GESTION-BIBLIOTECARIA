# biblioSmart · Plataforma Educativa y Sistema de Gestión Bibliotecaria Inteligente

Aplicación web **full-stack integrada y responsive** para gestión bibliotecaria y apoyo pedagógico con IA. Cuenta con frontend en **React 19 + TypeScript + Tailwind CSS 4 + Vite 8**, arquitectura dual de backend (**PHP 8.2 RESTful** con MySQL 8 InnoDB y respaldo automático en SQLite WAL, más servidor autónomo **Node.js / Express + SQLite** con paridad completa de rutas), autenticación **JWT (RFC 7519)**, control de acceso basado en roles (**RBAC**), validaciones de entrada/consistencia y documentación interactiva **Swagger UI / OpenAPI 3.0.3**.

---

## 🚀 Enlaces de Acceso Local y Documentación

Una vez iniciados los servidores, los servicios están disponibles en las siguientes direcciones:

| Servicio / Módulo | URL de Acceso | Descripción |
| :--- | :--- | :--- |
| **🎨 Aplicativo Web / Sitio Web (Escritorio)** | [http://localhost:3000](http://localhost:3000) | Aplicativo web completo de gestión bibliotecaria en navegador (tema claro/oscuro, accesibilidad WCAG y consumo total de API REST). |
| **📱 Aplicativo Móvil (Responsive / Red Local)** | [http://localhost:3000](http://localhost:3000) | Misma interfaz adaptada a móvil con barra inferior de navegación; accesible desde el celular en la misma red Wi-Fi (`http://<TU_IP_LOCAL>:3000`) o en modo dispositivo del navegador (`F12`). |
| **⚙️ Backend API RESTful (PHP 8.2)** | [http://localhost:8000/api](http://localhost:8000/api) | API principal en PHP 8.2 (`index.php`) con MySQL/SQLite, JWT, RBAC y validaciones centralizadas. |
| **🗄️ Base de Datos MySQL (XAMPP / phpMyAdmin)** | [http://localhost/phpmyadmin](http://localhost/phpmyadmin) | Base de datos relacional `sgbi` corriendo con MySQL de XAMPP (puerto `3306`, esquema en `database/schema.sql`). *Requiere tener **Apache** y **MySQL** iniciados en XAMPP.* |
| **🔄 API Autónoma de Respaldo (Express)** | [http://localhost:3000/api](http://localhost:3000/api) | Gateway y servidor Express (`server.ts`) con paridad completa sobre SQLite WAL si el servidor PHP no está iniciado. |
| **📖 Documentación Swagger UI** | [http://localhost:8000/api/docs](http://localhost:8000/api/docs) | Explorador interactivo con soporte de autorización Bearer JWT. |
| **📄 Especificación OpenAPI 3.0** | [http://localhost:8000/api/openapi.json](http://localhost:8000/api/openapi.json) | Esquema estándar en JSON para integración e importación. |
| **🩺 Health Check & Estado BD** | [http://localhost:8000/api/health](http://localhost:8000/api/health) | Diagnóstico en tiempo real: versión de PHP/Node y motor activo (`mysql` o `sqlite`). |
| **📮 Colección Postman v2.1** | `docs/SGBI_Sprint2_Postman_Collection.json` | Colección lista para importar en Postman con tokens autogestionados. |
| **📘 Informes Técnicos (.docx)** | `docs/biblioSmart_Aplicacion_Integrada.docx` | Documentación detallada de integración, optimización responsive/rendimiento y sprints. |

---

## ✨ Funcionalidades Principales de la Aplicación Actual

- **Catálogo Inteligente y Búsqueda Semántica (`/api/ia/buscar`)**: Exploración por colecciones CDU, filtros de disponibilidad, ordenamiento y búsqueda híbrida con IA / SQLite FTS5.
- **Ficha Bibliográfica y Reservas (`/api/libros/:id`, `/api/reservas`)**: Detalle completo de obra, disponibilidad en sala, reserva automática para libros agotados (0 copias) y evaluación de lectura.
- **Práctica y Tutoría Pedagógica IA (`/api/pruebas`, `/api/ia/generar-prueba`, `/api/ia/tutor`)**: Cuestionarios interactivos con retroalimentación inmediata, impresión en modo estudiante/clave docente y consultas al Tutor IA conectadas al backend.
- **Circulación, Renovaciones y Mostrador (`/api/prestamos`, `/api/reservas`)**: Registro transaccional de préstamos (+8 días hábiles), devoluciones con cálculo de mora y activación automática de reservas en cola, renovación en línea (hasta 2 veces) y gestión de cola de reservas desde mostrador (entregar o cancelar).
- **Salas y Pasillos (`/api/salas`)**: Mapa interactivo de salas y directorio físico sincronizado con API (creación, edición y eliminación para administradores).
- **Panel de Administración Completo (`/api/usuarios`, `/api/categorias`, `/api/admin/*`)**: CRUD completo de libros, autores, categorías (con edición y eliminación segura), usuarios RBAC (crear, editar rol/estado, sancionar/reactivar, eliminar), monitoreo de infraestructura, limpieza de caché semántica (`/api/admin/cache/limpiar`), exportación CSV, respaldo SQLite (`.db`) descargable con JWT y auditoría de eventos.
- **Rendimiento y Diseño Responsive**: Carga asíncrona de fuentes, separación de chunks (`vendor-react`, `vendor-motion`, `vendor-icons`), barra de navegación inferior para móvil con `safe-area` y contraste optimizado para tema claro y oscuro.

---

## 🔑 Credenciales de Acceso Demo

| Rol | Correo Electrónico | Contraseña por Defecto | Permisos / Alcance |
| :--- | :--- | :--- | :--- |
| **ADMIN (Bibliotecario)** | `admin@sgbi.edu` | `sgbi2026` | Control total: mostrador, reservas, inventario CRUD, categorías, salas, usuarios, infraestructura y auditoría. |
| **DOCENTE** | `docente@sgbi.edu` | `sgbi2026` | Consulta de catálogo, generación/gestión de pruebas de comprensión lectora y tutoría IA. |
| **LECTOR (Estudiante)** | `lector@sgbi.edu` | `sgbi2026` | Catálogo, reservas de libros agotados, seguimiento, cancelación de reservas y renovación de préstamos. |
| **LECTOR (Mora Demo)** | `mateo.mora@sgbi.edu` | `sgbi2026` | Perfil bloqueado para probar restricciones de mora activa en mostrador y reservas. |

---

## 🛠️ Requisitos del Sistema e Instalación

### Requisitos Previos
1. **PHP 8.2 o superior** con extensiones `pdo`, `pdo_mysql`, `pdo_sqlite`, `openssl`, `json`, `session`, `mbstring`, `filter` (incluidas por defecto en XAMPP).
2. **MySQL 8.0+ / MariaDB** (opcional en puerto `3306`; si está detenido, la aplicación conmuta automáticamente a SQLite WAL en `data/sgbi.db`).
3. **Node.js LTS v20+ / v24+**.

### Instalación y Variables de Entorno
```powershell
npm install
cp .env.example .env
```

---

## ⚡ Instrucciones de Inicio Rápido

### Opción 1: Modo Completo (Backend PHP 8.2 + Frontend React)
1. **Iniciar Backend PHP (Puerto 8000)** (doble clic en `iniciar_servidor_php.bat` o en terminal):
```powershell
& "C:\xampp\php\php.exe" backend-php/migrate.php
& "C:\xampp\php\php.exe" -S 0.0.0.0:8000 index.php
```
2. **Iniciar Frontend + Gateway (Puerto 3000)**:
```powershell
npm run dev
```

### Opción 2: Modo Autónomo Node/Express + SQLite (Sin PHP)
Si el puerto `8000` no está activo, `server.ts` atiende automáticamente todas las rutas `/api/*` con SQLite WAL:
```powershell
npm run dev
```

---

## 🧪 Verificación, Build y Pruebas de Integración

```powershell
# 1. Verificación de tipos TypeScript y compilación de producción
npx tsc --noEmit
npm run build

# 2. Pruebas unitarias y de esquema Backend PHP (51 verificaciones)
& "C:\xampp\php\php.exe" backend-php/test_sprint2.php

# 3. Pruebas HTTP en vivo y de integración Sprint 3 contra servidor PHP activo (12 + 29 verificaciones)
& "C:\xampp\php\php.exe" backend-php/test_http_endpoints.php 8000
& "C:\xampp\php\php.exe" backend-php/test_integracion_sprint3.php 8000

# 4. Pruebas de integración end-to-end contra servidor autónomo Express + SQLite (21 verificaciones)
node scripts/test_integration_express.mjs
```

---

## 📁 Estructura del Proyecto

```text
├── index.php                       # Punto de entrada PHP (enrutador central)
├── server.ts                       # Gateway Express + proxy a PHP + fallback API SQLite + Vite
├── src/
│   ├── App.tsx                     # Enrutamiento SPA, tema claro/oscuro, navegación desktop/móvil
│   ├── components/                 # CatalogoView, EvaluacionesView, SalasView, MostradorView, MisPrestamosView, AdminView, modales
│   ├── lib/apiClient.ts            # Cliente HTTP unificado con JWT Bearer, cookies y descargas Blob
│   └── server/                     # Backend autónomo Express (auth, db, middleware, routes, services)
├── backend-php/
│   ├── config/                     # Auth.php, Database.php, Jwt.php, Response.php, Validator.php
│   ├── controllers/                # Auth, Catalogo, Circulacion, Reserva, Admin, Ia, Salas, Health, Docs
│   ├── migrate.php                 # Migración idempotente MySQL / SQLite
│   ├── router.php                  # Enrutador RESTful /api/* y /api/v1/*
│   ├── test_sprint2.php            # Suite unitaria/backend (51 pruebas)
│   ├── test_http_endpoints.php     # Suite HTTP en vivo (12 pruebas)
│   └── test_integracion_sprint3.php # Suite integración validaciones/reservas/IA (29 pruebas)
├── scripts/
│   ├── test_integration_express.mjs # Suite integración Express + SQLite (21 pruebas)
│   └── generate_*_docx.mjs         # Generadores de informes Word (.docx)
└── docs/                           # Documentación OpenAPI, Postman e informes técnicos (.md / .docx)
```
