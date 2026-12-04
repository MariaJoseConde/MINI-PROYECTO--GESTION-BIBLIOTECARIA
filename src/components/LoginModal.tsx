import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, Moon, Sun, UserPlus, X } from 'lucide-react';
import { apiClient, ApiRequestError, setAuthToken } from '../lib/apiClient.ts';
import { LIBRARY_MEDIA } from '../lib/mediaAssets.ts';
import type { Usuario } from '../types/sgbi.ts';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: Usuario) => void;
  required?: boolean;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Bibliotecario',
    role: 'ADMIN',
    email: 'admin@sgbi.edu',
    desc: 'Mostrador, inventario CRUD, usuarios y auditoría',
    badgeClass: 'bg-slate-200/80 text-slate-800 dark:bg-slate-700/80 dark:text-slate-100',
  },
  {
    label: 'Docente',
    role: 'DOCENTE',
    email: 'docente@sgbi.edu',
    desc: 'Generar evaluaciones y claves docentes',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
  },
  {
    label: 'Lectora Activa',
    role: 'LECTOR',
    email: 'lector@sgbi.edu',
    desc: 'Catálogo, reservas y préstamos personales',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
  },
  {
    label: 'Lector Sancionado',
    role: 'MORA',
    email: 'mateo.mora@sgbi.edu',
    desc: 'Perfil bloqueado para probar mora activa',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200',
  },
];

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  onClose,
  onSuccess,
  required = false,
  theme = 'dark',
  onToggleTheme,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [documento, setDocumento] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Ingrese un correo electrónico institucional válido.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Debe ingresar su contraseña.');
        return;
      }
    } else {
      if (documento.trim().length < 4 || documento.trim().length > 30) {
        setError('El número de documento debe tener entre 4 y 30 caracteres.');
        return;
      }
      if (nombreCompleto.trim().length < 3 || nombreCompleto.trim().length > 150) {
        setError('El nombre completo debe tener al menos 3 caracteres.');
        return;
      }
      if (password.length < 6) {
        setError('La contraseña debe tener un mínimo de 6 caracteres.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const data = await apiClient.post<{ user?: Usuario; token?: string; error?: string }>(
          '/api/auth/login',
          { email: cleanEmail, password },
        );
        if (!data.user) {
          setError(data.error || 'No se pudo iniciar sesión.');
          return;
        }
        if (data.token) {
          setAuthToken(data.token);
        }
        onSuccess(data.user);
        onClose();
      } else {
        const data = await apiClient.post<{ user?: Usuario; token?: string; error?: string }>(
          '/api/auth/register',
          {
            numero_documento: documento.trim(),
            nombre_completo: nombreCompleto.trim(),
            email: email.trim(),
            password,
          },
        );
        if (!data.user) {
          setError(data.error || 'No se pudo completar el registro.');
          return;
        }
        if (data.token) {
          setAuthToken(data.token);
        }
        onSuccess(data.user);
        onClose();
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError('Error de conexión con el servidor.');
      }
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setMode('login');
    setEmail(demoEmail);
    setPassword('sgbi2026');
    setError(null);
  }

  const fieldClass =
    'w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#2563EB]/20 transition-colors';

  return (
    <div
      className={
        required
          ? 'min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] p-3 sm:p-6 transition-colors'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm p-3 sm:p-6'
      }
      role={required ? 'main' : 'dialog'}
      aria-modal={required ? undefined : true}
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-4xl rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] max-h-[95vh] overflow-y-auto">
        {/* Panel Izquierdo: Fotografía institucional */}
        <div className="hidden md:flex md:col-span-5 relative flex-col justify-end p-6 bg-slate-900 overflow-hidden">
          <img
            src={LIBRARY_MEDIA.heroBiblioteca}
            alt="Sala de lectura biblioSmart"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20"
            aria-hidden="true"
          />
          <div className="relative z-10 space-y-2 text-white">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-xs border border-white/20 text-[11px] font-semibold tracking-wide uppercase">
              Sistema Bibliotecario
            </span>
            <h3 className="text-xl font-bold leading-snug !text-white">
              Gestión ágil de acervo, préstamos y salas
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              Consulta disponibilidad en sala, solicita reservas en cola y gestiona tus préstamos desde cualquier dispositivo.
            </p>
          </div>
        </div>

        {/* Panel Derecho: Formulario limpio en Claro y Oscuro */}
        <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between bg-white dark:bg-[#0F172A]">
          <div>
            {/* Cabecera del panel */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-xs">
                  b
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                    biblioSmart
                  </div>
                  <h2 id="login-modal-title" className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {mode === 'login' ? 'Bienvenido a biblioSmart' : 'Crear cuenta de lector'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {mode === 'login'
                      ? 'Por favor, inicia sesión con tu correo y contraseña.'
                      : 'Completa tus datos para consultar y solicitar préstamos.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onToggleTheme && (
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                    title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                )}
                {!required && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    aria-label="Cerrar panel de acceso"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Selector Iniciar Sesión / Crear Cuenta */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 text-xs font-medium mb-4 border border-slate-200/70 dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Crear Cuenta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200"
                >
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-doc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Número de documento
                    </label>
                    <input
                      id="reg-doc"
                      type="text"
                      required
                      value={documento}
                      onChange={(e) => setDocumento(e.target.value)}
                      placeholder="Ej. 1020304050"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nombre completo
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Ej. Laura Gómez"
                      className={fieldClass}
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Correo electrónico
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@sgbi.edu"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Contraseña{' '}
                  {mode === 'register' && (
                    <span className="font-normal text-slate-500 dark:text-slate-400">(mínimo 6 caracteres)</span>
                  )}
                </label>
                <div className="relative">
                  <input
                    id="login-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 6 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${fieldClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {loading
                  ? mode === 'login'
                    ? 'Verificando credenciales...'
                    : 'Registrando cuenta...'
                  : mode === 'login'
                    ? 'Iniciar sesión'
                    : 'Registrarme en biblioSmart'}
              </button>
            </form>
          </div>

          {mode === 'login' && (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Cuentas demo por rol{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  (contraseña: <code className="font-mono text-[#2563EB] dark:text-[#60A5FA]">sgbi2026</code>)
                </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemo(acc.email)}
                    className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-2.5 hover:border-[#2563EB] dark:hover:border-[#60A5FA] hover:bg-blue-50/60 dark:hover:bg-blue-950/30 transition-all group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]">
                        {acc.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${acc.badgeClass}`}>
                        {acc.role}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA] mt-0.5 truncate">
                      {acc.email}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {acc.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
