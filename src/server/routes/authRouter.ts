import { Router } from 'express';
import {
  clearSessionCookie,
  setSessionCookie,
  type AuthenticatedRequest,
} from '../auth.ts';
import { db, hashPassword, logSystemEvent, verifyPassword } from '../db.ts';
import { getClientIp } from '../middleware/observability.ts';
import { createRateLimiter } from '../middleware/security.ts';
import { validateBody } from '../middleware/validate.ts';
import type { Usuario } from '../../types/sgbi.ts';

export const authRouter = Router();
const authLimiter = createRateLimiter(20, 60_000);

authRouter.get('/auth/me', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'No autenticado. Inicie sesión.', code: 'UNAUTHORIZED' });
  }
  return res.json({ user: req.user });
});

authRouter.post(
  '/auth/register',
  authLimiter,
  validateBody([
    { field: 'numero_documento', required: true, type: 'string', minLength: 4, message: 'El número de documento es obligatorio (mínimo 4 caracteres).' },
    { field: 'nombre_completo', required: true, type: 'string', minLength: 3, message: 'El nombre completo es obligatorio (mínimo 3 caracteres).' },
    { field: 'email', required: true, type: 'string', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'El formato del correo electrónico es inválido.' },
    { field: 'password', required: true, type: 'string', minLength: 6, message: 'La contraseña debe tener un mínimo de 6 caracteres.' },
  ]),
  (req: AuthenticatedRequest, res) => {
    const { numero_documento, nombre_completo, email, password } = req.body as {
      numero_documento: string;
      nombre_completo: string;
      email: string;
      password: string;
    };

    const doc = numero_documento.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = nombre_completo.trim();

    const existing = db
      .prepare('SELECT id_usuario, email, numero_documento FROM usuarios WHERE lower(email) = ? OR numero_documento = ?')
      .get(cleanEmail, doc) as { id_usuario: number; email: string; numero_documento: string } | undefined;

    if (existing) {
      if (existing.email.toLowerCase() === cleanEmail) {
        return res.status(409).json({
          error: `El correo electrónico '${cleanEmail}' ya se encuentra registrado.`,
          code: 'EMAIL_ALREADY_EXISTS',
        });
      }
      return res.status(409).json({
        error: `El número de documento '${doc}' ya se encuentra registrado.`,
        code: 'DOCUMENT_ALREADY_EXISTS',
      });
    }

    const result = db
      .prepare(
        `INSERT INTO usuarios (numero_documento, nombre_completo, email, password_hash, rol, estado)
         VALUES (?, ?, ?, ?, 'LECTOR', 'ACTIVO')`,
      )
      .run(doc, cleanName, cleanEmail, hashPassword(password));

    const newId = Number(result.lastInsertRowid);
    const token = setSessionCookie(res, newId);
    logSystemEvent('USUARIO_REGISTRADO', `Nuevo registro de lector: ${cleanName} (${cleanEmail}).`, newId, getClientIp(req));

    const user = db
      .prepare(
        `SELECT id_usuario, numero_documento, nombre_completo, email, rol, estado, created_at
         FROM usuarios WHERE id_usuario = ?`,
      )
      .get(newId) as Usuario;

    return res.status(201).json({
      mensaje: 'Usuario registrado exitosamente en el sistema bibliotecario.',
      user,
      token,
      token_type: 'Bearer',
    });
  },
);

authRouter.post(
  '/auth/login',
  authLimiter,
  validateBody([
    { field: 'email', required: true, type: 'string', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Ingrese un correo electrónico válido.' },
    { field: 'password', required: true, type: 'string', message: 'Debe ingresar su contraseña.' },
  ]),
  (req: AuthenticatedRequest, res) => {
    const { email, password } = req.body as { email: string; password: string };

  const row = db
    .prepare('SELECT * FROM usuarios WHERE lower(email) = lower(?)')
    .get(email.trim()) as (Usuario & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    logSystemEvent(
      'LOGIN_FALLIDO',
      `Intento fallido de inicio de sesión para ${email.trim()}.`,
      null,
      getClientIp(req),
    );
    return res.status(401).json({ error: 'Credenciales inválidas. Verifique correo y contraseña.', code: 'INVALID_CREDENTIALS' });
  }

  if (row.estado === 'INACTIVO') {
    return res.status(403).json({ error: 'La cuenta se encuentra inactiva. Contacte al bibliotecario.', code: 'ACCOUNT_INACTIVE' });
  }

  const token = setSessionCookie(res, row.id_usuario);
  logSystemEvent(
    'LOGIN_EXITOSO',
    `Sesión iniciada (${row.rol}): ${row.nombre_completo}.`,
    row.id_usuario,
    getClientIp(req),
  );

  const { password_hash: _ph, ...safeUser } = row;
  return res.json({
    mensaje: 'Autenticación exitosa.',
    user: safeUser,
    token,
    token_type: 'Bearer',
  });
});

authRouter.post('/auth/logout', (req: AuthenticatedRequest, res) => {
  if (req.user) {
    logSystemEvent(
      'LOGOUT',
      `Cierre de sesión de ${req.user.nombre_completo}.`,
      req.user.id_usuario,
      getClientIp(req),
    );
  }
  clearSessionCookie(res);
  return res.json({ ok: true });
});
