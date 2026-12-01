import { Router } from 'express';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../auth.ts';
import { db, logSystemEvent } from '../db.ts';
import { getClientIp } from '../middleware/observability.ts';
import { calcularFechaLimite, formatIsoDate } from '../services/circulacionService.ts';
import type { Reserva } from '../../types/sgbi.ts';

export const reservasRouter = Router();

reservasRouter.get('/reservas', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const isAdmin = user.rol === 'ADMIN';

  const sql = `
    SELECT
      r.*,
      l.titulo AS libro_titulo,
      l.isbn AS libro_isbn,
      l.copias_disp AS libro_copias_disp,
      u.nombre_completo AS usuario_nombre,
      u.numero_documento AS usuario_documento
    FROM reservas r
    JOIN libros l ON l.id_libro = r.id_libro
    JOIN usuarios u ON u.id_usuario = r.id_usuario
    ${isAdmin ? '' : 'WHERE r.id_usuario = ?'}
    ORDER BY
      CASE
        WHEN r.estado = 'DISPONIBLE' THEN 0
        WHEN r.estado = 'PENDIENTE' THEN 1
        ELSE 2
      END,
      r.id_reserva DESC
  `;

  const reservas = (isAdmin
    ? db.prepare(sql).all()
    : db.prepare(sql).all(user.id_usuario)) as Reserva[];

  return res.json({ reservas });
});

reservasRouter.post('/reservas', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = (req.body || {}) as { id_libro?: unknown; id_usuario?: unknown };

  const idLibro = Number(body.id_libro ?? 0);
  const idUsuario =
    user.rol === 'ADMIN' && body.id_usuario ? Number(body.id_usuario) : user.id_usuario;

  if (!Number.isInteger(idLibro) || idLibro <= 0 || !Number.isInteger(idUsuario) || idUsuario <= 0) {
    return res.status(422).json({
      error: 'Debe indicar un libro válido para reservar.',
      code: 'VALIDATION_ERROR',
    });
  }

  const lector = db
    .prepare('SELECT id_usuario, nombre_completo, estado FROM usuarios WHERE id_usuario = ?')
    .get(idUsuario) as { id_usuario: number; nombre_completo: string; estado: string } | undefined;

  if (!lector) {
    return res.status(404).json({ error: 'Usuario no encontrado.', code: 'USER_NOT_FOUND' });
  }
  if (lector.estado !== 'ACTIVO') {
    return res.status(409).json({
      error: `No puedes realizar reservas mientras tu cuenta esté en estado ${lector.estado}.`,
      code: 'USUARIO_BLOQUEADO',
    });
  }

  const libro = db
    .prepare('SELECT id_libro, titulo, copias_disp FROM libros WHERE id_libro = ?')
    .get(idLibro) as { id_libro: number; titulo: string; copias_disp: number } | undefined;

  if (!libro) {
    return res.status(404).json({ error: 'El libro seleccionado no existe.', code: 'BOOK_NOT_FOUND' });
  }
  if (libro.copias_disp > 0) {
    return res.status(409).json({
      error: `El libro "${libro.titulo}" tiene ejemplares disponibles actualmente. Puedes solicitarlo directamente en mostrador sin reserva.`,
      code: 'BOOK_AVAILABLE_FOR_LOAN',
    });
  }

  const activeLoan = db
    .prepare('SELECT COUNT(*) AS c FROM prestamos WHERE id_usuario = ? AND id_libro = ? AND fecha_entrega IS NULL')
    .get(idUsuario, idLibro) as { c: number };
  if (activeLoan.c > 0) {
    return res.status(409).json({
      error: 'Ya tienes un préstamo vigente de este libro.',
      code: 'DUPLICATE_ACTIVE_LOAN',
    });
  }

  const activeRes = db
    .prepare(
      "SELECT COUNT(*) AS c FROM reservas WHERE id_usuario = ? AND id_libro = ? AND estado IN ('PENDIENTE', 'DISPONIBLE')",
    )
    .get(idUsuario, idLibro) as { c: number };
  if (activeRes.c > 0) {
    return res.status(409).json({
      error: 'Ya cuentas con una reserva activa para este libro.',
      code: 'DUPLICATE_RESERVATION',
    });
  }

  const hoy = new Date();
  const fechaReserva = formatIsoDate(hoy);
  const fechaExpiracion = calcularFechaLimite(hoy, 5);

  const insert = db
    .prepare(
      `INSERT INTO reservas (id_libro, id_usuario, fecha_reserva, fecha_expiracion, estado)
       VALUES (?, ?, ?, ?, 'PENDIENTE')`,
    )
    .run(idLibro, idUsuario, fechaReserva, fechaExpiracion);

  const newId = Number(insert.lastInsertRowid);
  logSystemEvent(
    'RESERVA_CREADA',
    `Reserva #${newId} registrada para "${libro.titulo}" por ${lector.nombre_completo}.`,
    user.id_usuario,
    getClientIp(req),
  );

  const reserva = db
    .prepare(
      `SELECT r.*, l.titulo AS libro_titulo, l.isbn AS libro_isbn, l.copias_disp AS libro_copias_disp,
              u.nombre_completo AS usuario_nombre, u.numero_documento AS usuario_documento
       FROM reservas r
       JOIN libros l ON l.id_libro = r.id_libro
       JOIN usuarios u ON u.id_usuario = r.id_usuario
       WHERE r.id_reserva = ?`,
    )
    .get(newId) as Reserva;

  return res.status(201).json({ reserva });
});

function handleCancelarReserva(req: AuthenticatedRequest, res: import('express').Response) {
  const user = req.user!;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de reserva inválido.' });
  }

  const reserva = db.prepare('SELECT * FROM reservas WHERE id_reserva = ?').get(id) as Reserva | undefined;
  if (!reserva) {
    return res.status(404).json({ error: 'Reserva no encontrada.', code: 'RESERVATION_NOT_FOUND' });
  }

  if (user.rol !== 'ADMIN' && reserva.id_usuario !== user.id_usuario) {
    return res.status(403).json({
      error: 'No tienes permisos para cancelar esta reserva.',
      code: 'FORBIDDEN',
    });
  }

  if (reserva.estado === 'COMPLETADA' || reserva.estado === 'CANCELADA') {
    return res.status(409).json({
      error: `La reserva ya se encuentra en estado ${reserva.estado}.`,
      code: 'RESERVATION_CLOSED',
    });
  }

  db.prepare("UPDATE reservas SET estado = 'CANCELADA' WHERE id_reserva = ?").run(id);
  logSystemEvent('RESERVA_CANCELADA', `Reserva #${id} cancelada.`, user.id_usuario, getClientIp(req));

  return res.json({
    ok: true,
    mensaje: `Reserva #${id} cancelada correctamente.`,
    estado: 'CANCELADA',
  });
}

reservasRouter.post('/reservas/:id/cancelar', requireAuth, handleCancelarReserva);
reservasRouter.patch('/reservas/:id/cancelar', requireAuth, handleCancelarReserva);

function handleCompletarReserva(req: AuthenticatedRequest, res: import('express').Response) {
  const admin = req.user!;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de reserva inválido.' });
  }

  const reserva = db.prepare('SELECT * FROM reservas WHERE id_reserva = ?').get(id) as Reserva | undefined;
  if (!reserva) {
    return res.status(404).json({ error: 'Reserva no encontrada.', code: 'RESERVATION_NOT_FOUND' });
  }

  if (reserva.estado === 'COMPLETADA' || reserva.estado === 'CANCELADA') {
    return res.status(409).json({
      error: `La reserva ya se encuentra ${reserva.estado}.`,
      code: 'RESERVATION_CLOSED',
    });
  }

  const tx = db.transaction(() => {
    const updateStock = db
      .prepare('UPDATE libros SET copias_disp = copias_disp - 1 WHERE id_libro = ? AND copias_disp > 0')
      .run(reserva.id_libro);

    if (updateStock.changes === 0) {
      return null;
    }

    const hoy = new Date();
    const fechaPrestamo = formatIsoDate(hoy);
    const fechaLimite = calcularFechaLimite(hoy, 8);

    const loanRes = db
      .prepare(
        `INSERT INTO prestamos (id_libro, id_usuario, fecha_prestamo, fecha_limite, estado)
         VALUES (?, ?, ?, ?, 'ACTIVO')`,
      )
      .run(reserva.id_libro, reserva.id_usuario, fechaPrestamo, fechaLimite);

    const idPrestamo = Number(loanRes.lastInsertRowid);
    db.prepare("UPDATE reservas SET estado = 'COMPLETADA' WHERE id_reserva = ?").run(id);

    logSystemEvent(
      'RESERVA_COMPLETADA',
      `Reserva #${id} entregada y convertida en préstamo #${idPrestamo}.`,
      admin.id_usuario,
      getClientIp(req),
    );
    return idPrestamo;
  });

  const idPrestamo = tx.immediate();
  if (idPrestamo === null) {
    return res.status(409).json({
      error: 'Aún no hay copias disponibles para convertir esta reserva en préstamo.',
      code: 'SIN_COPIAS_DISPONIBLES',
    });
  }

  return res.json({
    ok: true,
    mensaje: `Reserva #${id} convertida en préstamo #${idPrestamo}.`,
    id_prestamo: idPrestamo,
  });
}

reservasRouter.post('/reservas/:id/completar', requireRole('ADMIN'), handleCompletarReserva);
reservasRouter.patch('/reservas/:id/completar', requireRole('ADMIN'), handleCompletarReserva);
