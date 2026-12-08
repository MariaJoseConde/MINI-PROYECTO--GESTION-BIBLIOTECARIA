/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUp,
  BookOpen,
  BookmarkCheck,
  ChevronRight,
  FileCheck2,
  Home,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AccessibilityMenu } from './components/AccessibilityMenu.tsx';
import { CatalogoView } from './components/CatalogoView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { apiClient, ApiRequestError, setAuthToken } from './lib/apiClient.ts';
import type { Categoria, Libro, Usuario } from './types/sgbi.ts';

// Carga perezosa (Lazy loading) de vistas pesadas para optimizar la carga en la intranet
const AdminView = lazy(() =>
  import('./components/AdminView.tsx').then((m) => ({ default: m.AdminView })),
);
const CategoriasView = lazy(() =>
  import('./components/CategoriasView.tsx').then((m) => ({ default: m.CategoriasView })),
);
const EvaluacionesView = lazy(() =>
  import('./components/EvaluacionesView.tsx').then((m) => ({ default: m.EvaluacionesView })),
);
const LibroDetalleModal = lazy(() =>
  import('./components/LibroDetalleModal.tsx').then((m) => ({ default: m.LibroDetalleModal })),
);
const LoginModal = lazy(() =>
  import('./components/LoginModal.tsx').then((m) => ({ default: m.LoginModal })),
);
const MisPrestamosView = lazy(() =>
  import('./components/MisPrestamosView.tsx').then((m) => ({ default: m.MisPrestamosView })),
);
const MostradorView = lazy(() =>
  import('./components/MostradorView.tsx').then((m) => ({ default: m.MostradorView })),
);
const SalasView = lazy(() =>
  import('./components/SalasView.tsx').then((m) => ({ default: m.SalasView })),
);

type ActiveRoute =
  | 'catalogo'
  | 'categorias'
  | 'salas'
  | 'mostrador'
  | 'mis-prestamos'
  | 'evaluaciones'
  | 'admin';

const VALID_ROUTES: ActiveRoute[] = [
  'catalogo',
  'categorias',
  'salas',
  'mostrador',
  'mis-prestamos',
  'evaluaciones',
  'admin',
];

const ROUTE_LABELS: Record<ActiveRoute, { section: string; label: string }> = {
  catalogo: { section: 'Acervo', label: 'Catálogo Bibliográfico' },
  categorias: { section: 'Acervo', label: 'Categorías y Colecciones' },
  salas: { section: 'Orientación', label: 'Salas y Pasillos' },
  mostrador: { section: 'Circulación', label: 'Mostrador de Préstamos' },
  'mis-prestamos': { section: 'Cuenta', label: 'Mis Préstamos' },
  evaluaciones: { section: 'Académico', label: 'Evaluaciones de Lectura' },
  admin: { section: 'Sistema', label: 'Administración' },
};

function parseHashState(): { route: ActiveRoute; category: string } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw || raw === 'inicio') {
    return { route: 'catalogo', category: 'Todas' };
  }
  const [pathPart, queryPart] = raw.split('?');
  const candidate = pathPart as ActiveRoute;
  const route: ActiveRoute = VALID_ROUTES.includes(candidate) ? candidate : 'catalogo';
  let category = 'Todas';
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    const catParam = params.get('cat');
    if (catParam && catParam.trim()) {
      category = catParam.trim();
    }
  }
  return { route, category };
}

function buildHashUrl(route: ActiveRoute, category: string): string {
  if (route === 'catalogo' && category === 'Todas') {
    return '#/inicio';
  }
  if (route === 'catalogo' && category !== 'Todas') {
    return `#/catalogo?cat=${encodeURIComponent(category)}`;
  }
  return `#/${route}`;
}

export default function App() {
  const initialHash = parseHashState();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    }
    return 'light';
  });
  const [user, setUser] = useState<Usuario | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [libros, setLibros] = useState<Libro[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loadingLibros, setLoadingLibros] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [route, setRoute] = useState<ActiveRoute>(initialHash.route);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialHash.category);
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [selectedLibro, setSelectedLibro] = useState<Libro | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  const notify = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchCatalogAndCategories = useCallback(async () => {
    setLoadingLibros(true);
    setCatalogError(null);
    try {
      const [lData, cData] = await Promise.all([
        apiClient.get<{ libros: Libro[] }>('/api/libros'),
        apiClient.get<{ categorias: Categoria[] }>('/api/categorias'),
      ]);
      setLibros(lData.libros ?? []);
      setSelectedLibro((prev) =>
        prev ? (lData.libros ?? []).find((b) => b.id_libro === prev.id_libro) ?? null : null,
      );
      setCategorias(cData.categorias ?? []);
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo conectar con la API de biblioSmart.';
      setCatalogError(msg);
      notify('error', msg);
    } finally {
      setLoadingLibros(false);
    }
  }, [notify]);

  useEffect(() => {
    async function bootstrap() {
      const authPromise = apiClient
        .get<{ user: Usuario | null }>('/api/auth/me')
        .then((meData) => setUser(meData.user ?? null))
        .catch(() => {
          setUser(null);
          setAuthToken(null);
        })
        .finally(() => setAuthChecked(true));

      await Promise.all([authPromise, fetchCatalogAndCategories()]);
    }
    bootstrap();
  }, [fetchCatalogAndCategories]);

  useEffect(() => {
    const expectedHash = buildHashUrl(route, selectedCategory);
    if (window.location.hash !== expectedHash) {
      window.history.replaceState(null, '', expectedHash);
    }
  }, [route, selectedCategory]);

  useEffect(() => {
    function onHashChange() {
      const parsed = parseHashState();
      setRoute(parsed.route);
      setSelectedCategory(parsed.category);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      if (meta) meta.setAttribute('content', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      if (meta) meta.setAttribute('content', 'light');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  async function handleLogout() {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {
      // Clear local session state even if network call fails
    }
    setAuthToken(null);
    setUser(null);
    setRoute('catalogo');
    setSelectedCategory('Todas');
    setMobileMenuOpen(false);
    notify('info', 'Sesión cerrada.');
  }

  function handleLoginSuccess(loggedUser: Usuario) {
    setUser(loggedUser);
    notify('success', `Bienvenido, ${loggedUser.nombre_completo} (${loggedUser.rol}).`);
    if (loggedUser.rol === 'ADMIN') {
      setRoute('mostrador');
    } else if (loggedUser.rol === 'DOCENTE') {
      setRoute('evaluaciones');
    } else {
      setRoute('mis-prestamos');
    }
  }

  function navigateToRoute(nextRoute: ActiveRoute) {
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    if (nextRoute === 'catalogo') {
      requestAnimationFrame(() => {
        const el = document.getElementById('catalogo-obras');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function goToMainScreen() {
    setSelectedCategory('Todas');
    setHomeResetKey((k) => k + 1);
    setRoute('catalogo');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleJumpToCategory(catNombre: string) {
    setSelectedCategory(catNombre);
    setRoute('catalogo');
    setMobileMenuOpen(false);
  }

  const exploreItems: Array<{
    id: ActiveRoute;
    label: string;
    icon: typeof BookOpen;
  }> = [
    { id: 'catalogo', label: 'Catálogo', icon: BookOpen },
    { id: 'evaluaciones', label: 'Evaluaciones', icon: FileCheck2 },
    { id: 'salas', label: 'Salas y Pasillos', icon: MapIcon },
    { id: 'categorias', label: 'Categorías y CDU', icon: Layers },
  ];

  const accountItems: Array<{
    id: ActiveRoute;
    label: string;
    icon: typeof BookOpen;
    visible: boolean;
  }> = [
    {
      id: 'mis-prestamos',
      label: 'Mi Progreso y Préstamos',
      icon: BookmarkCheck,
      visible: Boolean(user),
    },
    {
      id: 'mostrador',
      label: 'Mostrador',
      icon: ArrowRightLeft,
      visible: user?.rol === 'ADMIN',
    },
    {
      id: 'admin',
      label: 'Administración',
      icon: SlidersHorizontal,
      visible: user?.rol === 'ADMIN',
    },
  ];

  const visibleAccountItems = accountItems.filter((item) => item.visible);
  const currentBreadcrumb = ROUTE_LABELS[route];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-transparent">
      {/* Brand Header */}
      <div className="px-5 h-16 min-h-16 flex items-center justify-between border-b border-[#183B4E]/12 dark:border-slate-800/60 shrink-0 bg-transparent">
        <button
          type="button"
          onClick={goToMainScreen}
          className="min-h-[44px] flex items-center gap-2.5 font-sans text-base font-bold tracking-tight text-[#183B4E] dark:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] rounded-md"
        >
          <div className="w-8 h-8 rounded-lg bg-[#287A65] text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
            b
          </div>
          <span className="font-bold text-[#183B4E] dark:text-white tracking-tight">biblioSmart</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65]"
          aria-label="Cerrar menú lateral"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navegación Lateral Estructurada */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
        {/* Sección 1: Explorar */}
        <nav aria-label="Explorar biblioteca" className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#183B4E]/70 dark:text-slate-400">
            Explorar
          </div>
          {exploreItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.id === 'catalogo' ? goToMainScreen() : navigateToRoute(item.id))}
                className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] ${
                  active
                    ? 'bg-[#287A65] text-white font-semibold shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sección 2: Operación y Cuenta (RBAC) */}
        {visibleAccountItems.length > 0 && (
          <nav aria-label="Operación y cuenta" className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-400">
              Operación y Cuenta
            </div>
            {visibleAccountItems.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToRoute(item.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] ${
                    active
                      ? 'bg-[#287A65] text-white font-semibold shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Sección 3: Colecciones por Categoría */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Colecciones
            </span>
            <button
              type="button"
              onClick={() => navigateToRoute('categorias')}
              className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
            >
              Ver todas
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 px-1">
            <button
              type="button"
              onClick={() => handleJumpToCategory('Todas')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                route === 'catalogo' && selectedCategory === 'Todas'
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-2xs'
                  : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/60 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Todas</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums ${
                  route === 'catalogo' && selectedCategory === 'Todas'
                    ? 'bg-white/20 text-white'
                    : 'bg-white/90 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400'
                }`}
              >
                {libros.length}
              </span>
            </button>

            {categorias.map((cat) => {
              const isActiveCat = route === 'catalogo' && selectedCategory === cat.nombre;
              return (
                <button
                  key={cat.id_categoria}
                  type="button"
                  onClick={() => handleJumpToCategory(cat.nombre)}
                  title={cat.descripcion}
                  className={`inline-flex items-center gap-1.5 max-w-full px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    isActiveCat
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-2xs'
                      : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/60 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="truncate">{cat.nombre}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums shrink-0 ${
                      isActiveCat
                        ? 'bg-white/20 text-white'
                        : 'bg-white/90 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cat.libros_count ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pie de barra lateral: Cuenta y Sesión */}
      <div className="p-4 border-t border-slate-200/70 dark:border-slate-800/60 bg-transparent shrink-0">
        {/* Selector de Tema con icono de Sol (Modo Claro / Oscuro) */}
        <div className="mb-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-800/50 backdrop-blur-md hover:bg-white/80 dark:hover:bg-slate-800/80 flex items-center justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] text-xs font-medium text-slate-800 dark:text-slate-200 shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <Sun className={`w-4 h-4 ${theme === 'dark' ? 'text-amber-400 rotate-90' : 'text-amber-500'} transition-transform duration-500`} />
              <span>Tema de pantalla</span>
            </div>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {theme === 'dark' ? 'Oscuro' : 'Claro'}
            </span>
          </button>
        </div>

        {user ? (
          <div className="space-y-3">
            <div className="px-1 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#183B4E]/10 dark:bg-[#183B4E]/40 text-[#183B4E] dark:text-[#a5c4d4] font-bold text-sm flex items-center justify-center shrink-0 border border-[#183B4E]/20">
                {user.nombre_completo.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.nombre_completo}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#287A65]/12 dark:bg-[#287A65]/25 text-[#287A65] dark:text-[#38a58a] border border-[#287A65]/30 mr-1.5">
                    {user.rol}
                  </span>
                  {user.estado}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[44px] rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65]"
            >
              <LogOut className="w-4 h-4" />
              Cerrar Sesión
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setLoginOpen(true);
            }}
            className="w-full min-h-[44px] rounded-lg bg-[#287A65] hover:bg-[#1f6352] text-white text-xs font-medium flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65]"
          >
            <LogIn className="w-4 h-4" />
            Iniciar Sesión
          </button>
        )}
      </div>
    </div>
  );

  if (!authChecked) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'dark bg-[#0B1120] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'} font-sans`}>
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
          <span>Verificando acceso a biblioSmart...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <div className={`${theme === 'dark' ? 'dark bg-[#0B1120] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'} font-sans`}>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
              </div>
            }
          >
            <LoginModal
              open
              required
              onClose={() => {}}
              onSuccess={handleLoginSuccess}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          </Suspense>
          <ToastBanner toasts={toasts} onDismiss={dismissToast} />

        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Volver arriba"
            title="Volver arriba"
            className="no-print fixed bottom-20 lg:bottom-20 right-4 z-30 w-10 h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
          <AccessibilityMenu />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* Enlace de accesibilidad para saltar al contenido principal (WCAG 2.4.1) */}
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <div className={`min-h-screen flex overflow-x-clip ${theme === 'dark' ? 'dark bg-[#0B1120] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'} font-sans relative`}>

        {/* Barra Lateral Izquierda (Escritorio) */}
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 glass-sidebar sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>

        {/* Drawer Lateral Móvil */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación móvil"
              className="no-print fixed inset-0 z-50 lg:hidden flex"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-72 max-w-[85vw] glass-sidebar h-full z-10 shadow-2xl"
              >
                {renderSidebarContent()}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Área Principal */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Barra superior compacta SOLO para móvil (en escritorio la barra lateral unifica navegación, tema y sesión) */}
          <header className="no-print lg:hidden sticky top-0 z-30 h-14 glass-nav px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] cursor-pointer shadow-sm"
                aria-label="Abrir navegación lateral"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={goToMainScreen}
                className="flex items-center gap-2 font-sans text-sm font-bold tracking-tight cursor-pointer rounded-md shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65]"
              >
                <div className="w-7 h-7 rounded-lg bg-[#287A65] text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                  b
                </div>
                <span className="font-bold text-[#183B4E] dark:text-slate-100">
                  biblioSmart
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className="min-h-[40px] px-2.5 flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/70 bg-white/70 dark:bg-slate-800/70 text-amber-600 dark:text-amber-400 hover:bg-white dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] cursor-pointer"
              >
                <Sun className={`w-4 h-4 transition-transform duration-500 ${theme === 'dark' ? 'rotate-180' : ''}`} />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 hidden sm:block">
                  {theme === 'dark' ? 'Oscuro' : 'Claro'}
                </span>
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#287A65] hover:bg-[#1f6352] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] shadow-sm"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Iniciar Sesión</span>
                </button>
              )}
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200/90 dark:border-slate-700/70 bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65]"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:block">Salir</span>
                </button>
              )}
            </div>
          </header>

          {/* Barra superior de estado en escritorio */}
          <div className="no-print hidden lg:flex items-center justify-between gap-4 glass-nav sticky top-0 z-20 px-8 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {ROUTE_LABELS[route]?.section}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {ROUTE_LABELS[route]?.label}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={fetchCatalogAndCategories}
                disabled={loadingLibros}
                title="Actualizar catálogo y colecciones"
                className="min-h-[36px] px-3 rounded-lg border border-slate-200/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-800/70 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#60A5FA] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLibros ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] border border-blue-200/70 dark:border-blue-800/60">
                {user.rol}
              </span>
            </div>
          </div>

          {/* Contenido de la Ruta Activa protegido con ErrorBoundary y Suspense */}
          <main id="main-content" tabIndex={-1} className="flex-1 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 pb-24 lg:py-7 lg:pb-8 focus:outline-none">
            {catalogError && (
              <div
                role="alert"
                className="mb-6 rounded-2xl border border-rose-300/70 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/40 backdrop-blur-md px-5 py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="text-sm font-medium text-rose-800 dark:text-rose-200">
                  <strong>Error de conexión:</strong> {catalogError}
                </div>
                <button
                  type="button"
                  onClick={fetchCatalogAndCategories}
                  className="btn-outline-pill text-xs py-1.5 px-4 cursor-pointer"
                >
                  Reintentar carga
                </button>
              </div>
            )}
            <ErrorBoundary onReset={goToMainScreen}>
              <Suspense
                fallback={
                  <div
                    className="flex flex-col items-center justify-center p-12 min-h-[360px] text-center"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="w-10 h-10 rounded-full border-3 border-[#287A65] border-t-transparent animate-spin mb-3" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Cargando módulo de estudio...
                    </p>
                    <span className="sr-only">Cargando vista...</span>
                  </div>
                }
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={route}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {route === 'catalogo' && (
                      <CatalogoView
                        libros={libros}
                        categorias={categorias}
                        selectedCategory={selectedCategory}
                        onSelectCategory={setSelectedCategory}
                        onOpenSalas={() => navigateToRoute('salas')}
                        homeResetKey={homeResetKey}
                        loadingInitial={loadingLibros}
                        onSelectLibro={setSelectedLibro}
                        onNotify={notify}
                      />
                    )}

                    {route === 'categorias' && (
                      <CategoriasView
                        categorias={categorias}
                        onExploreCategory={handleJumpToCategory}
                      />
                    )}

                    {route === 'salas' && (
                      <SalasView
                        categorias={categorias}
                        libros={libros}
                        user={user}
                        onNotify={notify}
                        onExploreCategory={handleJumpToCategory}
                        onSelectLibro={setSelectedLibro}
                      />
                    )}

                    {route === 'mostrador' && user?.rol === 'ADMIN' && (
                      <MostradorView
                        libros={libros}
                        onRefreshCatalog={fetchCatalogAndCategories}
                        onNotify={notify}
                      />
                    )}

                    {route === 'mis-prestamos' && user && <MisPrestamosView user={user} />}

                    {route === 'evaluaciones' && (
                      <EvaluacionesView
                        libros={libros}
                        onSelectLibro={setSelectedLibro}
                        user={user}
                      />
                    )}

                    {route === 'admin' && user?.rol === 'ADMIN' && (
                      <AdminView
                        libros={libros}
                        categorias={categorias}
                        onRefreshCatalog={fetchCatalogAndCategories}
                        onNotify={notify}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </Suspense>
            </ErrorBoundary>
          </main>

          {/* Pie de página accesible con estilo Glass */}
          <footer className="no-print glass-nav !border-b-0 !border-t border-slate-200/70 dark:border-slate-800/60 py-6 pb-24 lg:pb-6 px-4 sm:px-6 lg:px-8 mt-auto">
            <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#287A65] shrink-0" />
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  biblioSmart · Sistema de Gestión Bibliotecaria
                </span>
              </div>
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => navigateToRoute('catalogo')}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#287A65] dark:hover:text-[#38a58a] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] rounded"
                >
                  Catálogo
                </button>
                <button
                  type="button"
                  onClick={() => navigateToRoute('categorias')}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#287A65] dark:hover:text-[#38a58a] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] rounded"
                >
                  Categorías
                </button>
                <button
                  type="button"
                  onClick={() => navigateToRoute('salas')}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#287A65] dark:hover:text-[#38a58a] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A65] rounded"
                >
                  Salas y Pasillos
                </button>
              </div>
            </div>
          </footer>
        </div>

        {/* Modales y Notificaciones diferidas */}
        <Suspense fallback={null}>
          <LibroDetalleModal
            libro={selectedLibro}
            categorias={categorias}
            user={user}
            onClose={() => setSelectedLibro(null)}
            onNotify={notify}
            onPruebaCreated={fetchCatalogAndCategories}
          />

          <LoginModal
            open={loginOpen}
            onClose={() => setLoginOpen(false)}
            onSuccess={handleLoginSuccess}
          />
        </Suspense>

        <ToastBanner toasts={toasts} onDismiss={dismissToast} />

        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Volver arriba"
            title="Volver arriba"
            className="no-print fixed bottom-20 lg:bottom-20 right-4 z-30 w-10 h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {/* Barra de navegación inferior estilo aplicativo móvil */}
        <nav
          aria-label="Navegación rápida móvil"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 glass-nav !border-b-0 !border-t border-slate-200/70 dark:border-slate-800/70 px-2 py-1 grid grid-cols-4 gap-1"
          style={{ paddingBottom: 'max(4px, env(safe-area-inset-bottom, 4px))' }}
        >
          <button
            type="button"
            onClick={goToMainScreen}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
              route === 'catalogo'
                ? 'text-[#287A65] dark:text-[#52d1b2] font-semibold bg-[#287A65]/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Catálogo</span>
          </button>
          <button
            type="button"
            onClick={() => navigateToRoute('evaluaciones')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
              route === 'evaluaciones'
                ? 'text-[#287A65] dark:text-[#52d1b2] font-semibold bg-[#287A65]/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Evaluaciones</span>
          </button>
          <button
            type="button"
            onClick={() => navigateToRoute('salas')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
              route === 'salas'
                ? 'text-[#287A65] dark:text-[#52d1b2] font-semibold bg-[#287A65]/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>Salas</span>
          </button>
          <button
            type="button"
            onClick={() => (user ? navigateToRoute('mis-prestamos') : setLoginOpen(true))}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
              route === 'mis-prestamos'
                ? 'text-[#287A65] dark:text-[#52d1b2] font-semibold bg-[#287A65]/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {user ? <BookmarkCheck className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            <span>{user ? 'Préstamos' : 'Acceder'}</span>
          </button>
        </nav>

        {/* Botón flotante accesible de configuración universal */}
        <AccessibilityMenu />
      </div>
    </MotionConfig>
  );
}
