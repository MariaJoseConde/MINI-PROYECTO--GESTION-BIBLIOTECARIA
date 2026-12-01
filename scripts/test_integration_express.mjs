/**
 * Pruebas de integración end-to-end contra el servidor Express + SQLite (server.ts).
 * Usa una base de datos SQLite temporal aislada y un puerto dedicado (3099).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}/api`;
const TMP_DB = path.join(os.tmpdir(), `bibliosmart-int-${Date.now()}.db`);

let passed = 0;
let failed = 0;

function check(cond, label, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${label}`);
  } else {
    failed++;
    console.log(`  [FAIL] ${label}${detail ? ` -> ${detail}` : ''}`);
  }
}

async function req(method, endpoint, body = null, token = null) {
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }
  return { status: res.status, body: json };
}

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Express server did not start in time');
}

async function main() {
  const tsxCli = path.resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const child = spawn(process.execPath, [tsxCli, 'server.ts'], {
    env: {
      ...process.env,
      PORT: String(PORT),
      DB_PATH: TMP_DB,
      NODE_ENV: 'production',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer();

    console.log('======================================================================');
    console.log('   biblioSmart - PRUEBAS INTEGRACIÓN EXPRESS + SQLITE (PARIDAD FULL)');
    console.log('======================================================================\n');

    // 1. Login & Auth
    const loginAdmin = await req('POST', '/auth/login', { email: 'admin@sgbi.edu', password: 'sgbi2026' });
    const adminToken = loginAdmin.body.token || '';
    check(loginAdmin.status === 200 && adminToken.length > 10, 'Login ADMIN con token Bearer');

    const meRes = await req('GET', '/auth/me', null, adminToken);
    check(meRes.status === 200 && meRes.body.user?.rol === 'ADMIN', 'GET /api/auth/me valida token Bearer');

    // 2. Register Lector
    const uid = Math.floor(10000 + Math.random() * 89999);
    const regBad = await req('POST', '/auth/register', {
      numero_documento: '12',
      nombre_completo: 'Ab',
      email: 'bad-email',
      password: '123',
    });
    check(regBad.status === 400 || regBad.status === 422, 'Registro rechaza datos inválidos');

    const reg1 = await req('POST', '/auth/register', {
      numero_documento: `EXDOC1-${uid}`,
      nombre_completo: `Lector Uno ${uid}`,
      email: `lector1.${uid}@sgbi.edu`,
      password: 'clave1234',
    });
    const lector1Id = reg1.body.user?.id_usuario;
    const lector1Token = reg1.body.token;
    check(reg1.status === 201 && lector1Id > 0, `Registro Lector 1 exitoso (#${lector1Id})`);

    const reg2 = await req('POST', '/auth/register', {
      numero_documento: `EXDOC2-${uid}`,
      nombre_completo: `Lector Dos ${uid}`,
      email: `lector2.${uid}@sgbi.edu`,
      password: 'clave1234',
    });
    const lector2Token = reg2.body.token;
    check(reg2.status === 201, 'Registro Lector 2 exitoso');

    // 3. Validaciones de Libros & Salas
    const badBook = await req('POST', '/libros', {
      isbn: `978-BAD-${uid}`,
      titulo: 'Stock Malo',
      copias_totales: 1,
      copias_disp: 3,
    }, adminToken);
    check(badBook.status === 422, `Rechaza libro con copias_disp > copias_totales (${badBook.status})`);

    const badSala = await req('POST', '/salas', { nombre: 'Sala Cero', capacidad: 0 }, adminToken);
    check(badSala.status === 422, `Rechaza sala con capacidad 0 (${badSala.status})`);

    // 4. Flujo completo: Libro -> Préstamo -> Renovación -> Reserva -> Bloqueo Renovación -> Devolución -> Completar Reserva
    const bookRes = await req('POST', '/libros', {
      isbn: `978-EX-${uid}`,
      titulo: `Libro Express ${uid}`,
      sinopsis: 'Sinopsis extensa para validar búsqueda semántica, tutoría pedagógica e integración.',
      categoria: 'Ciencia Ficción',
      copias_totales: 1,
      copias_disp: 1,
    }, adminToken);
    const bookId = bookRes.body.libro?.id_libro;
    check(bookRes.status === 201 && bookId > 0, `Libro creado sin autor obligatorio (#${bookId})`);

    const resAvail = await req('POST', '/reservas', { id_libro: bookId }, lector2Token);
    check(resAvail.status === 409 && resAvail.body.code === 'BOOK_AVAILABLE_FOR_LOAN', 'Impide reservar libro disponible');

    const loanRes = await req('POST', '/prestamos', { id_libro: bookId, id_usuario: lector1Id }, adminToken);
    const loanId = loanRes.body.prestamo?.id_prestamo;
    check(loanRes.status === 201 && loanId > 0, `Préstamo #${loanId} creado`);

    const dupLoan = await req('POST', '/prestamos', { id_libro: bookId, id_usuario: lector1Id }, adminToken);
    check(dupLoan.status === 409 && dupLoan.body.code === 'DUPLICATE_ACTIVE_LOAN', 'Impide préstamo duplicado');

    const renew1 = await req('POST', `/prestamos/${loanId}/renovar`, null, lector1Token);
    check(renew1.status === 200 && renew1.body.prestamo?.renovaciones === 1, 'Renovación 1/2 exitosa');

    const resv = await req('POST', '/reservas', { id_libro: bookId }, lector2Token);
    const reservaId = resv.body.reserva?.id_reserva;
    check(resv.status === 201 && reservaId > 0, `Reserva #${reservaId} creada en estado PENDIENTE`);

    const renewBlocked = await req('POST', `/prestamos/${loanId}/renovar`, null, lector1Token);
    check(renewBlocked.status === 409 && renewBlocked.body.code === 'BOOK_HAS_RESERVATIONS', 'Bloquea renovación por reserva pendiente');

    const ret = await req('POST', `/prestamos/${loanId}/devolver`, {}, adminToken);
    check(ret.status === 200 && ret.body.ok === true, 'Devolución exitosa');

    const listResv = await req('GET', '/reservas', null, lector2Token);
    const updatedResv = (listResv.body.reservas || []).find((r) => r.id_reserva === reservaId);
    check(updatedResv?.estado === 'DISPONIBLE', 'Reserva actualizada automáticamente a DISPONIBLE');

    const comp = await req('POST', `/reservas/${reservaId}/completar`, null, adminToken);
    check(comp.status === 200 && comp.body.id_prestamo > 0, 'Reserva convertida en nuevo préstamo');

    // 5. IA Buscar + IA Tutor + Admin Métricas + Salas CRUD
    const iaSearch = await req('POST', '/ia/buscar', { query: 'Express', useIa: false });
    check(iaSearch.status === 200 && Array.isArray(iaSearch.body.libros) && iaSearch.body.libros.length >= 1, 'POST /api/ia/buscar devuelve libros');

    const iaTutor = await req('POST', '/ia/tutor', { query: '¿Cuál es el tema?', id_libro: bookId });
    check(iaTutor.status === 200 && Boolean(iaTutor.body.respuesta?.concepto), 'POST /api/ia/tutor responde correctamente');

    const met = await req('GET', '/admin/metricas', null, adminToken);
    const aud = await req('GET', '/admin/auditoria', null, adminToken);
    const clr = await req('POST', '/admin/cache/limpiar', null, adminToken);
    check(met.status === 200 && aud.status === 200 && clr.status === 200, 'Endpoints admin (/metricas, /auditoria, /cache/limpiar) operativos');

    const salaC = await req('POST', '/salas', { nombre: `Sala EX ${uid}`, capacidad: 20 }, adminToken);
    const salaId = salaC.body.sala?.id_sala;
    const salaU = await req('PUT', `/salas/${salaId}`, { nombre: `Sala EX2 ${uid}`, capacidad: 35 }, adminToken);
    const salaD = await req('DELETE', `/salas/${salaId}`, null, adminToken);
    check(salaC.status === 201 && salaU.status === 200 && salaD.status === 200, 'CRUD Salas completo operativo');

    console.log(`\nRESUMEN EXPRESS: ${passed} pasadas, ${failed} fallidas (Total: ${passed + failed})`);
    assert.equal(failed, 0);
  } finally {
    child.kill('SIGKILL');
    await new Promise((r) => setTimeout(r, 200));
    try {
      for (const suffix of ['', '-wal', '-shm']) {
        if (fs.existsSync(TMP_DB + suffix)) fs.unlinkSync(TMP_DB + suffix);
      }
    } catch {
      // ignore temp cleanup
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
