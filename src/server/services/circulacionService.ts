import { db, logSystemEvent } from '../db.ts';
import type { Prestamo, Usuario } from '../../types/sgbi.ts';

export class CirculacionError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Suma exactamente N días hábiles (por defecto 8) omitiendo sábados y domingos.
 */
export function calcularFechaLimite(inicio: Date = new Date(), diasHabiles: number = 8): string {
  const cursor = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
  let contados = 0;
  while (contados < diasHabiles) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay(); // 0 = Domingo, 6 = Sábado
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      contados++;
    }
  }
  return formatIsoDate(cursor);
}

export function getPrestamoConDetalles(idPrestamo: number): Prestamo | null {
  const row = db
    .prepare(
      `SELECT
        p.*,
        l.titulo AS libro_titulo,
        l.isbn AS libro_isbn,
        u.nombre_completo AS usuario_nombre,
        u.numero_documento AS usuario_documento,
        u.estado AS usuario_estado
      FROM prestamos p
      JOIN libros l ON l.id_libro = p.id_libro
      JOIN usuarios u ON u.id_usuario = p.id_usuario
      WHERE p.id_prestamo = ?`,
    )
    .get(idPrestamo) as Prestamo | undefined;
  return row ?? null;
}

export function registrarPrestamo(
  libroId: number,
  usuarioId: number,
  actorId: number | null,
  ipOrigen: string | null,
): Prestamo {
  const tx = db.transaction(() => {
    const usuario = db
      .prepare('SELECT id_usuario, nombre_completo, numero_documento, estado FROM usuarios WHERE id_usuario = ?')
      .get(usuarioId) as Pick<Usuario, 'id_usuario' | 'nombre_completo' | 'numero_documento' | 'estado'> | undefined;

    if (!usuario) {
      throw new CirculacionError('El lector especificado no existe en el sistema.', 404, 'USUARIO_NO_ENCONTRADO');
    }

    if (usuario.estado === 'SANCIONADO' || usuario.estado === 'INACTIVO') {
      throw new CirculacionError(
        `El lector ${usuario.nombre_completo} se encuentra en estado ${usuario.estado} y no puede retirar ejemplares.`,
        409,
        'USUARIO_BLOQUEADO',
      );
    }

    const moraActiva = db
      .prepare(
        `SELECT COUNT(*) AS total FROM prestamos WHERE id_usuario = ? AND estado = 'MORA' AND fecha_entrega IS NULL`,
      )
      .get(usuarioId) as { total: number };

    if (moraActiva.total > 0) {
      throw new CirculacionError(
        'El lector tiene préstamos vencidos en mora pendientes de devolución.',
        409,
        'USUARIO_CON_MORA',
      );
    }

    const sameBookLoan = db
      .prepare(
        `SELECT COUNT(*) AS total FROM prestamos WHERE id_usuario = ? AND id_libro = ? AND fecha_entrega IS NULL`,
      )
      .get(usuarioId, libroId) as { total: number };

    if (sameBookLoan.total > 0) {
      throw new CirculacionError(
        `El lector ${usuario.nombre_completo} ya tiene un préstamo vigente de este mismo título.`,
        409,
        'DUPLICATE_ACTIVE_LOAN',
      );
    }

    const activeLoansCount = db
      .prepare(
        `SELECT COUNT(*) AS total FROM prestamos WHERE id_usuario = ? AND fecha_entrega IS NULL`,
      )
      .get(usuarioId) as { total: number };

    if (activeLoansCount.total >= 5) {
      throw new CirculacionError(
        `El lector ${usuario.nombre_completo} alcanzó el límite máximo de 5 préstamos simultáneos.`,
        409,
        'MAX_ACTIVE_LOANS_REACHED',
      );
    }

    const libro = db
      .prepare('SELECT id_libro, titulo, copias_disp FROM libros WHERE id_libro = ?')
      .get(libroId) as { id_libro: number; titulo: string; copias_disp: number } | undefined;

    if (!libro) {
      throw new CirculacionError('El libro solicitado no existe en el catálogo.', 404, 'LIBRO_NO_ENCONTRADO');
    }

    // Actualización atómica condicional con bloqueo inmediato de escritura en SQLite WAL
    const updateStock = db
      .prepare(
        `UPDATE libros
         SET copias_disp = copias_disp - 1
         WHERE id_libro = ? AND copias_disp > 0`,
      )
      .run(libroId);

    if (updateStock.changes === 0) {
      throw new CirculacionError(
        'Ejemplar no disponible. No quedan copias disponibles en sala.',
        409,
        'SIN_STOCK',
      );
    }

    const hoy = new Date();
    const fechaPrestamo = formatIsoDate(hoy);
    const fechaLimite = calcularFechaLimite(hoy, 8);

    const insertRes = db
      .prepare(
        `INSERT INTO prestamos (id_libro, id_usuario, fecha_prestamo, fecha_limite, estado)
         VALUES (?, ?, ?, ?, 'ACTIVO')`,
      )
      .run(libroId, usuarioId, fechaPrestamo, fechaLimite);

    const newLoanId = Number(insertRes.lastInsertRowid);

    logSystemEvent(
      'PRESTAMO_REGISTRADO',
      `Folio #${newLoanId}: "${libro.titulo}" prestado a ${usuario.nombre_completo} (Doc: ${usuario.numero_documento}). Límite: ${fechaLimite}.`,
      actorId,
      ipOrigen,
    );

    const created = getPrestamoConDetalles(newLoanId);
    if (!created) {
      throw new CirculacionError('Error al recuperar el comprobante del préstamo.', 500, 'ERROR_INTERNO');
    }
    return created;
  });

  // .immediate() adquiere un bloqueo RESERVED desde el inicio para evitar condiciones de carrera
  return tx.immediate();
}

export function registrarDevolucion(
  prestamoId: number,
  actorId: number | null,
  ipOrigen: string | null,
): { prestamo: Prestamo; enMora: boolean; usuarioSancionado: boolean } {
  const tx = db.transaction(() => {
    const prestamo = db
      .prepare('SELECT * FROM prestamos WHERE id_prestamo = ?')
      .get(prestamoId) as Prestamo | undefined;

    if (!prestamo) {
      throw new CirculacionError('El préstamo especificado no existe.', 404, 'PRESTAMO_NO_ENCONTRADO');
    }

    if (prestamo.fecha_entrega !== null || prestamo.estado === 'DEVUELTO') {
      throw new CirculacionError('Este préstamo ya fue devuelto anteriormente.', 409, 'YA_DEVUELTO');
    }

    const fechaEntrega = formatIsoDate(new Date());
    const enMora = fechaEntrega > prestamo.fecha_limite || prestamo.estado === 'MORA';
    let diasRetraso = 0;
    let multaTotal = 0;
    if (fechaEntrega > prestamo.fecha_limite) {
      const limMs = new Date(`${prestamo.fecha_limite}T00:00:00`).getTime();
      const entMs = new Date(`${fechaEntrega}T00:00:00`).getTime();
      diasRetraso = Math.max(0, Math.round((entMs - limMs) / 86_400_000));
      multaTotal = diasRetraso * 1500;
    }

    db.prepare(
      `UPDATE prestamos
       SET fecha_entrega = ?, estado = 'DEVUELTO', multa_calculada = ?
       WHERE id_prestamo = ?`,
    ).run(fechaEntrega, multaTotal, prestamoId);

    const stockUpdate = db
      .prepare(
        `UPDATE libros
         SET copias_disp = MIN(copias_totales, copias_disp + 1)
         WHERE id_libro = ?`,
      )
      .run(prestamo.id_libro);

    if (stockUpdate.changes === 0) {
      throw new CirculacionError('No se pudo reintegrar el stock del libro.', 500, 'ERROR_STOCK');
    }

    const otherMora = db
      .prepare(
        `SELECT COUNT(*) AS c FROM prestamos WHERE id_usuario = ? AND id_prestamo != ? AND estado = 'MORA' AND fecha_entrega IS NULL`,
      )
      .get(prestamo.id_usuario, prestamoId) as { c: number };

    if (otherMora.c === 0) {
      db.prepare(`UPDATE usuarios SET estado = 'ACTIVO' WHERE id_usuario = ? AND estado = 'SANCIONADO'`).run(
        prestamo.id_usuario,
      );
    }

    // Marcar la reserva PENDIENTE más antigua como DISPONIBLE si existe
    const nextRes = db
      .prepare(
        `SELECT id_reserva, id_usuario FROM reservas WHERE id_libro = ? AND estado = 'PENDIENTE' ORDER BY id_reserva ASC LIMIT 1`,
      )
      .get(prestamo.id_libro) as { id_reserva: number; id_usuario: number } | undefined;

    if (nextRes) {
      db.prepare(`UPDATE reservas SET estado = 'DISPONIBLE' WHERE id_reserva = ?`).run(nextRes.id_reserva);
      logSystemEvent(
        'RESERVA_DISPONIBLE',
        `Reserva #${nextRes.id_reserva} pasó a DISPONIBLE tras devolución del préstamo #${prestamoId}.`,
        nextRes.id_usuario,
        ipOrigen,
      );
    }

    const updated = getPrestamoConDetalles(prestamoId)!;

    logSystemEvent(
      enMora ? 'DEVOLUCION_CON_MORA' : 'DEVOLUCION_REGISTRADA',
      `Folio #${prestamoId} devuelto el ${fechaEntrega} (límite ${prestamo.fecha_limite}).`,
      actorId,
      ipOrigen,
    );

    return {
      ok: true,
      prestamo: updated,
      enMora,
      usuarioSancionado: false,
      dias_retraso: diasRetraso,
      multa_total: multaTotal,
    };
  });

  return tx.immediate();
}

export function renovarPrestamo(
  prestamoId: number,
  user: Usuario,
  ipOrigen: string | null,
): Prestamo {
  const tx = db.transaction(() => {
    const prestamo = db
      .prepare('SELECT * FROM prestamos WHERE id_prestamo = ?')
      .get(prestamoId) as (Prestamo & { renovaciones?: number }) | undefined;

    if (!prestamo) {
      throw new CirculacionError('Préstamo no encontrado.', 404, 'LOAN_NOT_FOUND');
    }

    if (user.rol !== 'ADMIN' && prestamo.id_usuario !== user.id_usuario) {
      throw new CirculacionError('No tiene permisos para renovar este préstamo.', 403, 'FORBIDDEN');
    }

    if (prestamo.fecha_entrega !== null || prestamo.estado === 'DEVUELTO') {
      throw new CirculacionError('No se puede renovar un préstamo ya devuelto.', 409, 'LOAN_ALREADY_RETURNED');
    }

    const hoyStr = formatIsoDate(new Date());
    if (prestamo.estado === 'MORA' || hoyStr > prestamo.fecha_limite) {
      throw new CirculacionError('No se puede renovar un préstamo vencido o en mora.', 409, 'LOAN_OVERDUE');
    }

    const renovacionesActuales = Number(prestamo.renovaciones ?? 0);
    if (renovacionesActuales >= 2) {
      throw new CirculacionError(
        'Se alcanzó el límite máximo de 2 renovaciones para este préstamo.',
        409,
        'MAX_RENEWALS_REACHED',
      );
    }

    const pendingRes = db
      .prepare(`SELECT COUNT(*) AS c FROM reservas WHERE id_libro = ? AND estado = 'PENDIENTE'`)
      .get(prestamo.id_libro) as { c: number };

    if (pendingRes.c > 0) {
      throw new CirculacionError(
        'No es posible renovar porque existen reservas pendientes para este libro.',
        409,
        'BOOK_HAS_RESERVATIONS',
      );
    }

    const [y, m, d] = prestamo.fecha_limite.split('-').map(Number);
    const nuevaFechaLimite = calcularFechaLimite(new Date(y, m - 1, d), 8);
    const nuevasRenovaciones = renovacionesActuales + 1;

    db.prepare('UPDATE prestamos SET fecha_limite = ?, renovaciones = ? WHERE id_prestamo = ?').run(
      nuevaFechaLimite,
      nuevasRenovaciones,
      prestamoId,
    );

    logSystemEvent(
      'PRESTAMO_RENOVADO',
      `Préstamo #${prestamoId} renovado (${nuevasRenovaciones}/2). Nueva fecha límite: ${nuevaFechaLimite}.`,
      user.id_usuario,
      ipOrigen,
    );

    return getPrestamoConDetalles(prestamoId)!;
  });

  return tx.immediate();
}
