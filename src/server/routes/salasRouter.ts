import { Router } from 'express';
import { requireRole, type AuthenticatedRequest } from '../auth.ts';
import { db, logSystemEvent } from '../db.ts';
import { getClientIp } from '../middleware/observability.ts';
import type { Sala } from '../../types/sgbi.ts';

export const salasRouter = Router();

salasRouter.get('/salas', (_req, res) => {
  const salas = db.prepare('SELECT * FROM salas ORDER BY nombre ASC').all() as Sala[];
  return res.json({ salas, total: salas.length });
});

salasRouter.get('/salas/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de sala inválido.' });
  }
  const sala = db.prepare('SELECT * FROM salas WHERE id_sala = ?').get(id) as Sala | undefined;
  if (!sala) {
    return res.status(404).json({ error: 'Sala no encontrada.', code: 'SALA_NOT_FOUND' });
  }
  return res.json({ sala });
});

salasRouter.post('/salas', requireRole('ADMIN'), (req: AuthenticatedRequest, res) => {
  const body = (req.body || {}) as { nombre?: unknown; descripcion?: unknown; capacidad?: unknown };
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  const descripcion = typeof body.descripcion === 'string' && body.descripcion.trim() ? body.descripcion.trim() : null;
  const capacidad = Number(body.capacidad ?? 30);

  if (!nombre || nombre.length < 2 || nombre.length > 120) {
    return res.status(422).json({
      error: 'El nombre de la sala es obligatorio (entre 2 y 120 caracteres).',
      code: 'VALIDATION_ERROR',
    });
  }
  if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 1000) {
    return res.status(422).json({
      error: 'La capacidad de la sala debe estar entre 1 y 1000 personas.',
      code: 'VALIDATION_ERROR',
    });
  }

  try {
    const resInsert = db
      .prepare('INSERT INTO salas (nombre, descripcion, capacidad) VALUES (?, ?, ?)')
      .run(nombre, descripcion, capacidad);
    const id = Number(resInsert.lastInsertRowid);
    const sala = db.prepare('SELECT * FROM salas WHERE id_sala = ?').get(id) as Sala;
    logSystemEvent(
      'SALA_CREADA',
      `Sala creada: "${nombre}" (capacidad ${capacidad}).`,
      req.user?.id_usuario ?? null,
      getClientIp(req),
    );
    return res.status(201).json({ sala });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      return res.status(409).json({
        error: `Ya existe una sala registrada con el nombre "${nombre}".`,
        code: 'DUPLICATE_RESOURCE',
      });
    }
    return res.status(500).json({ error: 'Error al crear la sala.' });
  }
});

function handleUpdateSala(req: AuthenticatedRequest, res: import('express').Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de sala inválido.' });
  }
  const existing = db.prepare('SELECT * FROM salas WHERE id_sala = ?').get(id) as Sala | undefined;
  if (!existing) {
    return res.status(404).json({ error: 'Sala no encontrada.', code: 'SALA_NOT_FOUND' });
  }

  const body = (req.body || {}) as { nombre?: unknown; descripcion?: unknown; capacidad?: unknown };
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : existing.nombre;
  const descripcion =
    body.descripcion !== undefined
      ? typeof body.descripcion === 'string' && body.descripcion.trim()
        ? body.descripcion.trim()
        : null
      : existing.descripcion;
  const capacidad =
    body.capacidad !== undefined ? Number(body.capacidad) : existing.capacidad;

  if (!nombre || nombre.length < 2 || nombre.length > 120) {
    return res.status(422).json({
      error: 'El nombre de la sala debe tener entre 2 y 120 caracteres.',
      code: 'VALIDATION_ERROR',
    });
  }
  if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 1000) {
    return res.status(422).json({
      error: 'La capacidad de la sala debe estar entre 1 y 1000 personas.',
      code: 'VALIDATION_ERROR',
    });
  }

  try {
    db.prepare('UPDATE salas SET nombre = ?, descripcion = ?, capacidad = ? WHERE id_sala = ?').run(
      nombre,
      descripcion,
      capacidad,
      id,
    );
    const sala = db.prepare('SELECT * FROM salas WHERE id_sala = ?').get(id) as Sala;
    logSystemEvent(
      'SALA_ACTUALIZADA',
      `Sala actualizada: "${nombre}" (ID ${id}).`,
      req.user?.id_usuario ?? null,
      getClientIp(req),
    );
    return res.json({ sala });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      return res.status(409).json({
        error: `Ya existe otra sala con el nombre "${nombre}".`,
        code: 'DUPLICATE_RESOURCE',
      });
    }
    return res.status(500).json({ error: 'Error al actualizar la sala.' });
  }
}

salasRouter.put('/salas/:id', requireRole('ADMIN'), handleUpdateSala);
salasRouter.patch('/salas/:id', requireRole('ADMIN'), handleUpdateSala);

salasRouter.delete('/salas/:id', requireRole('ADMIN'), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de sala inválido.' });
  }
  const sala = db.prepare('SELECT * FROM salas WHERE id_sala = ?').get(id) as Sala | undefined;
  if (!sala) {
    return res.status(404).json({ error: 'Sala no encontrada.', code: 'SALA_NOT_FOUND' });
  }
  db.prepare('DELETE FROM salas WHERE id_sala = ?').run(id);
  logSystemEvent(
    'SALA_ELIMINADA',
    `Sala eliminada: "${sala.nombre}" (ID ${id}).`,
    req.user?.id_usuario ?? null,
    getClientIp(req),
  );
  return res.json({ ok: true, deleted_id: id });
});
