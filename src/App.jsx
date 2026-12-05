import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  X,
  Heart,
  SlidersHorizontal,
  Lock,
  LogOut,
  ShieldCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import { api } from './api/api';
import { idDesdeRuta, normalizarTexto, rutaNegocio } from './utils/contacto';
import { useAdminAuth } from './hooks/useAdminAuth';
import { Toast } from './components/Toast';
import { BusinessCard } from './components/BusinessCard';
import { LoginModal } from './components/LoginModal';
import { ModalAgregar } from './components/ModalAgregar';
import { ModalDetalle } from './components/ModalDetalle';

const CLAVE_FAVORITOS = 'directorio:favoritos-v1';

const TITULO_BASE = 'Directorio de negocio y servicio';
const DESCRIPCION_BASE =
  'Directorio local interactivo para encontrar técnicos, comercios y restaurantes con reseñas y contacto directo por WhatsApp.';

const actualizarMetaDescripcion = (texto) => {
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', texto);
};

const cargarFavoritos = () => {
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || '[]');
    return Array.isArray(guardados) ? guardados : [];
  } catch {
    return [];
  }
};

export default function App() {
  const { esAdmin, usuario, cargandoSesion, iniciarSesion, cerrarSesion } = useAdminAuth();

  const [negocios, setNegocios] = useState([]);
  const [cargandoNegocios, setCargandoNegocios] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const [favoritos, setFavoritos] = useState(cargarFavoritos);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [orden, setOrden] = useState('calificacion');
  const [soloFavoritos, setSoloFavoritos] = useState(false);

  const [notificacion, setNotificacion] = useState('');
  const [modalLoginAbierto, setModalLoginAbierto] = useState(false);
  const [accionPendiente, setAccionPendiente] = useState(null);
  const [modalAgregarAbierto, setModalAgregarAbierto] = useState(false);
  const [negocioDetalle, setNegocioDetalle] = useState(null);

  const cargarNegocios = useCallback(async () => {
    setCargandoNegocios(true);
    setErrorCarga('');

    try {
      const datos = await api.listarNegocios();
      setNegocios(datos);
    } catch (error) {
      setErrorCarga(error.message);
    } finally {
      setCargandoNegocios(false);
    }
  }, []);

  useEffect(() => {
    cargarNegocios();
  }, [cargarNegocios]);

  // Los favoritos viven en este navegador; no requieren cuenta.
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritos));
    } catch {
      // Sin localStorage los favoritos duran mientras la pestaña esté abierta.
    }
  }, [favoritos]);

  // Cada negocio tiene una URL pública (/negocio/:id/:slug) que también
  // funciona al recargar o al compartir el enlace.
  const abrirDetalle = useCallback((negocio) => {
    if (!negocio) return;
    setNegocioDetalle(negocio);

    const ruta = rutaNegocio(negocio);
    if (window.location.pathname !== ruta) {
      window.history.pushState({ negocio: negocio.id }, '', ruta);
    }
  }, []);

  const cerrarDetalle = useCallback(() => {
    setNegocioDetalle(null);

    if (window.location.pathname.startsWith('/negocio/')) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  // Mantiene el detalle abierto sincronizado con la URL (carga directa,
  // botones atrás/adelante del navegador y datos actualizados).
  useEffect(() => {
    const sincronizar = () => {
      const id = idDesdeRuta(window.location.pathname);

      if (!id) {
        setNegocioDetalle(null);
        return;
      }

      const encontrado = negocios.find((item) => item.id === id);
      if (encontrado) setNegocioDetalle(encontrado);
      else if (!cargandoNegocios) setNegocioDetalle(null);
    };

    sincronizar();
    window.addEventListener('popstate', sincronizar);
    return () => window.removeEventListener('popstate', sincronizar);
  }, [negocios, cargandoNegocios]);

  // Actualiza título y descripción al navegar sin recargar.
  useEffect(() => {
    if (negocioDetalle) {
      const categoria =
        negocioDetalle.categoria === 'Restaurante'
          ? 'Restaurante'
          : negocioDetalle.categoria === 'Tecnico'
            ? 'Servicio técnico'
            : 'Negocio';
      const ubicacion = negocioDetalle.direccion
        ? ` en ${negocioDetalle.direccion}`
        : ' en tu localidad';
      const descripcion = negocioDetalle.descripcion?.trim()
        ? `${negocioDetalle.descripcion.trim()} ${categoria}${ubicacion}.`
        : `${negocioDetalle.nombre}: ${categoria}${ubicacion}.`;

      document.title = `${negocioDetalle.nombre} | Directorio Local`;
      actualizarMetaDescripcion(descripcion.slice(0, 160));
      return;
    }

    document.title = TITULO_BASE;
    actualizarMetaDescripcion(DESCRIPCION_BASE);
  }, [negocioDetalle]);

  const mostrarNotificacion = useCallback((msg) => {
    setNotificacion(msg);
  }, []);

  const cerrarNotificacion = useCallback(() => {
    setNotificacion('');
  }, []);

  const negociosConFavoritos = useMemo(() => {
    const idsFavoritos = new Set(favoritos);
    return negocios.map((negocio) => ({
      ...negocio,
      favorito: idsFavoritos.has(negocio.id),
    }));
  }, [negocios, favoritos]);

  const manejarCalificacion = async (id, nuevasEstrellas, nombre) => {
    try {
      const actualizado = await api.calificarNegocio(id, nuevasEstrellas);
      setNegocios((prev) => prev.map((item) => (item.id === id ? actualizado : item)));
      mostrarNotificacion(`¡Calificaste a ${nombre} con ${nuevasEstrellas} estrella(s)!`);
      return true;
    } catch (error) {
      mostrarNotificacion(error.message || 'No se pudo guardar tu calificación.');
      return false;
    }
  };

  const toggleFavorito = (id) => {
    const objetivo = negociosConFavoritos.find((item) => item.id === id);
    if (!objetivo) return;

    setFavoritos((prev) =>
      prev.includes(id) ? prev.filter((favoritoId) => favoritoId !== id) : [...prev, id]
    );

    mostrarNotificacion(
      objetivo.favorito
        ? `Quitaste "${objetivo.nombre}" de favoritos`
        : `Guardaste "${objetivo.nombre}" en favoritos`
    );
  };

  const agregarNuevoNegocio = async (nuevo) => {
    if (!esAdmin) {
      setModalAgregarAbierto(false);
      setAccionPendiente('agregar');
      setModalLoginAbierto(true);
      throw new Error('Debes iniciar sesión como administrador.');
    }

    const creado = await api.crearNegocio(nuevo);
    setNegocios((prev) => [creado, ...prev]);
    mostrarNotificacion(`¡Se ha registrado "${creado.nombre}" con éxito!`);
    return true;
  };

  const eliminarNegocio = async (negocio) => {
    if (!esAdmin) {
      mostrarNotificacion('Debes iniciar sesión como administrador para eliminar negocios.');
      return;
    }

    const confirmado = window.confirm(
      `¿Eliminar "${negocio.nombre}"? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    try {
      await api.eliminarNegocio(negocio.id);
      setNegocios((prev) => prev.filter((item) => item.id !== negocio.id));
      setFavoritos((prev) => prev.filter((id) => id !== negocio.id));
      setNegocioDetalle((prev) => (prev?.id === negocio.id ? null : prev));
      if (window.location.pathname.startsWith('/negocio/')) {
        window.history.pushState({}, '', '/');
      }
      mostrarNotificacion(`Se eliminó "${negocio.nombre}" del directorio.`);
    } catch (error) {
      mostrarNotificacion(error.message || 'No se pudo eliminar el negocio.');
    }
  };

  const restablecerEnServidor = async () => {
    const datos = await api.restablecerNegocios();
    setNegocios(datos);
    setBusqueda('');
    setCategoria('Todas');
    setOrden('calificacion');
    setSoloFavoritos(false);
    mostrarNotificacion('Directorio restablecido a los datos de ejemplo');
  };

  const restablecerDirectorio = async () => {
    if (!esAdmin) {
      setAccionPendiente('restablecer');
      setModalLoginAbierto(true);
      return;
    }

    const confirmado = window.confirm(
      'Se borrarán los negocios agregados y se restaurarán los de ejemplo. ¿Continuar?'
    );
    if (!confirmado) return;

    try {
      await restablecerEnServidor();
    } catch (error) {
      mostrarNotificacion(error.message || 'No se pudo restablecer el directorio.');
    }
  };

  const solicitarAgregarNegocio = () => {
    if (esAdmin) {
      setModalAgregarAbierto(true);
      return;
    }

    setAccionPendiente('agregar');
    setModalLoginAbierto(true);
  };

  const manejarInicioSesion = async (credenciales) => {
    const exito = await iniciarSesion(credenciales);
    if (!exito) return false;

    setModalLoginAbierto(false);
    mostrarNotificacion(`Bienvenido, ${credenciales.usuario.trim()}. Sesión de administrador iniciada.`);

    if (accionPendiente === 'agregar') setModalAgregarAbierto(true);

    if (accionPendiente === 'restablecer') {
      try {
        await restablecerEnServidor();
      } catch (error) {
        mostrarNotificacion(error.message || 'No se pudo restablecer el directorio.');
      }
    }

    setAccionPendiente(null);
    return true;
  };

  const manejarCerrarSesion = () => {
    cerrarSesion();
    setModalAgregarAbierto(false);
    setModalLoginAbierto(false);
    setAccionPendiente(null);
    mostrarNotificacion('Sesión de administrador cerrada');
  };

  const negociosFiltrados = useMemo(() => {
    const termino = normalizarTexto(busqueda);

    return negociosConFavoritos
      .filter((n) => {
        const coincideCat = categoria === 'Todas' || n.categoria === categoria;
        const coincideBusqueda =
          !termino ||
          normalizarTexto(n.nombre).includes(termino) ||
          normalizarTexto(n.descripcion).includes(termino) ||
          normalizarTexto(n.direccion).includes(termino);
        const coincideFavorito = soloFavoritos ? Boolean(n.favorito) : true;

        return coincideCat && coincideBusqueda && coincideFavorito;
      })
      .sort((a, b) => {
        if (orden === 'calificacion') return (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0);
        if (orden === 'resenas') return (Number(b.resenas) || 0) - (Number(a.resenas) || 0);
        if (orden === 'nombre') return a.nombre.localeCompare(b.nombre, 'es');
        return 0;
      });
  }, [negociosConFavoritos, busqueda, categoria, orden, soloFavoritos]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoria('Todas');
    setSoloFavoritos(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white pb-16">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-indigo-900/30 via-purple-900/10 to-transparent blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 relative z-10">
        <header className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-4">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Directorio Comercial & Servicios Locales
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-3 bg-gradient-to-r from-white via-slate-200 to-indigo-200 bg-clip-text text-transparent">
            Directorio Local Interactivo
          </h1>
          <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
            Encuentra técnicos certificados, comercios de confianza y restaurantes evaluados por la comunidad.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={solicitarAgregarNegocio}
              className="inline-flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-sm shadow-xl shadow-indigo-600/25 transition-all hover:scale-105"
            >
              {esAdmin ? <Plus className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              Registrar un Negocio
            </button>

            {esAdmin ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  {usuario || 'admin'} · Administrador
                </span>
                <button
                  type="button"
                  onClick={manejarCerrarSesion}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión de administrador"
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : cargandoSesion ? (
              <span className="inline-flex items-center gap-2 px-3 py-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Verificando sesión…
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAccionPendiente(null);
                  setModalLoginAbierto(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 rounded-2xl font-semibold text-sm transition-colors"
              >
                <Lock className="w-4 h-4" />
                Acceso admin
              </button>
            )}
          </div>
        </header>

        {/* Barra de Búsqueda y Filtros */}
        <section aria-label="Buscador y filtros" className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-6 mb-8 shadow-2xl">
          <div className="relative mb-5">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Buscar negocios"
              placeholder="Buscar por nombre, servicio, dirección..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-black/30 border border-white/10 rounded-2xl pl-12 pr-10 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Borrar búsqueda"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none" role="group" aria-label="Filtrar por categoría">
              {['Todas', 'Tecnico', 'Negocio', 'Restaurante'].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategoria(cat)}
                  aria-pressed={categoria === cat}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    categoria === cat
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/5'
                  }`}
                >
                  {cat === 'Todas' ? '🌐 Todas las categorías' : cat === 'Tecnico' ? '🔧 Técnicos' : cat === 'Negocio' ? '🏪 Negocios' : '🍕 Restaurantes'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSoloFavoritos(!soloFavoritos)}
                aria-pressed={soloFavoritos}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  soloFavoritos
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${soloFavoritos ? 'fill-rose-400 text-rose-400' : ''}`} />
                Favoritos
              </button>

              <div className="flex items-center gap-2 bg-black/30 border border-white/10 px-3 py-1.5 rounded-xl text-xs">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="Ordenar resultados"
                  value={orden}
                  onChange={(e) => setOrden(e.target.value)}
                  className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="calificacion" className="bg-slate-900 text-white">Mejor Calificados</option>
                  <option value="resenas" className="bg-slate-900 text-white">Más Opinados</option>
                  <option value="nombre" className="bg-slate-900 text-white">Nombre (A-Z)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Listado de Negocios */}
        {cargandoNegocios ? (
          <div className="bg-white/5 border border-white/10 rounded-3xl p-12 text-center max-w-md mx-auto">
            <Loader2 className="w-10 h-10 text-indigo-400 mx-auto mb-4 animate-spin" />
            <p className="text-slate-300 text-sm">Cargando directorio…</p>
          </div>
        ) : errorCarga ? (
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-3xl p-10 text-center max-w-md mx-auto">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-1">No se pudo cargar el directorio</h3>
            <p className="text-slate-400 text-xs mb-6">{errorCarga}</p>
            <button
              type="button"
              onClick={cargarNegocios}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 rounded-xl text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reintentar
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400 mb-4" aria-live="polite">
              {negociosFiltrados.length} de {negocios.length} negocio(s) encontrados
            </p>

            {negociosFiltrados.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {negociosFiltrados.map((item) => (
                  <BusinessCard
                    key={item.id}
                    negocio={item}
                    alCalificar={manejarCalificacion}
                    alToggleFavorito={toggleFavorito}
                    alVerDetalle={abrirDetalle}
                    alEliminar={eliminarNegocio}
                    esAdmin={esAdmin}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-12 text-center max-w-md mx-auto">
                <Search className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-white mb-1">Sin resultados</h3>
                <p className="text-slate-400 text-xs mb-6">
                  No se encontraron negocios con el filtro o término de búsqueda ingresado.
                </p>
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="px-4 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/30 text-indigo-200 rounded-xl text-xs font-semibold transition-colors"
                >
                  Restablecer Filtros
                </button>
              </div>
            )}
          </>
        )}

        <footer className="mt-16 pt-8 border-t border-white/10 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Directorio Local · React + Express + SQLite</p>
          <button
            type="button"
            onClick={restablecerDirectorio}
            className="mt-3 text-slate-400 hover:text-rose-300 underline underline-offset-4 transition-colors"
          >
            {esAdmin ? 'Restablecer datos de ejemplo' : 'Restablecer datos de ejemplo (requiere admin)'}
          </button>
        </footer>
      </div>

      <Toast mensaje={notificacion} onClose={cerrarNotificacion} />

      <LoginModal
        isOpen={modalLoginAbierto}
        onClose={() => {
          setModalLoginAbierto(false);
          setAccionPendiente(null);
        }}
        alIniciarSesion={manejarInicioSesion}
      />

      {esAdmin && (
        <ModalAgregar
          isOpen={modalAgregarAbierto}
          onClose={() => setModalAgregarAbierto(false)}
          alAgregar={agregarNuevoNegocio}
        />
      )}

      <ModalDetalle
        negocio={negocioDetalle}
        onClose={cerrarDetalle}
        esAdmin={esAdmin}
        alEliminar={eliminarNegocio}
      />
    </div>
  );
}
