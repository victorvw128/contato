import { useState } from 'react';
import { Heart, Star, Phone, MapPin, Store, Wrench, Utensils, ChevronRight, Send, Trash2 } from 'lucide-react';
import { construirWaUrl, rutaNegocio } from '../utils/contacto';

const getCategoriaIcon = (cat) => {
  switch (cat) {
    case 'Tecnico':
      return <Wrench className="w-3.5 h-3.5" />;
    case 'Restaurante':
      return <Utensils className="w-3.5 h-3.5" />;
    default:
      return <Store className="w-3.5 h-3.5" />;
  }
};

const getBadgeStyle = (cat) => {
  switch (cat) {
    case 'Tecnico':
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    case 'Restaurante':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
    default:
      return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  }
};

const leerCalificacionGuardada = (id) => {
  try {
    return Number(localStorage.getItem(`directorio:calificacion:${id}`)) || 0;
  } catch {
    return 0;
  }
};

export const BusinessCard = ({
  negocio,
  alCalificar,
  alToggleFavorito,
  alVerDetalle,
  alEliminar,
  esAdmin = false,
}) => {
  const [hoverEstrella, setHoverEstrella] = useState(0);
  const [miCalificacion, setMiCalificacion] = useState(() => leerCalificacionGuardada(negocio.id));
  const [enviandoCalificacion, setEnviandoCalificacion] = useState(false);

  const waUrl = construirWaUrl(negocio.telefono, negocio.nombre);
  const calificacion = Number(negocio.calificacion) || 0;
  const estrellasMarcadas = hoverEstrella || miCalificacion;

  const manejarCalificacion = async (estrellas) => {
    if (miCalificacion || enviandoCalificacion) return;

    setEnviandoCalificacion(true);
    const exito = await alCalificar(negocio.id, estrellas, negocio.nombre);
    setEnviandoCalificacion(false);

    if (!exito) return;

    setMiCalificacion(estrellas);
    try {
      localStorage.setItem(`directorio:calificacion:${negocio.id}`, String(estrellas));
    } catch {
      // localStorage puede no estar disponible (modo privado); no es crítico.
    }
  };

  const abrirDetalle = () => alVerDetalle(negocio);

  // El enlace real permite que Google rastree cada negocio; el clic se
  // intercepta para abrir el detalle sin recargar la página.
  const manejarEnlace = (evento) => {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.button !== 0) return;
    evento.preventDefault();
    abrirDetalle();
  };

  return (
    <article className="group relative bg-white/5 backdrop-blur-xl border border-white/10 hover:border-indigo-500/40 rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between overflow-hidden">
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all pointer-events-none" />

      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${getBadgeStyle(negocio.categoria)}`}>
            {getCategoriaIcon(negocio.categoria)}
            {negocio.categoria}
          </span>

          <button
            type="button"
            onClick={() => alToggleFavorito(negocio.id)}
            aria-label={negocio.favorito ? `Quitar ${negocio.nombre} de favoritos` : `Guardar ${negocio.nombre} en favoritos`}
            aria-pressed={negocio.favorito}
            className={`p-2 rounded-full border transition-all ${
              negocio.favorito
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Heart className={`w-4 h-4 ${negocio.favorito ? 'fill-rose-400' : ''}`} />
          </button>
        </div>

        <h3 className="mb-2">
          <a
            href={rutaNegocio(negocio)}
            onClick={manejarEnlace}
            className="block text-left text-xl font-bold text-white no-underline group-hover:text-indigo-300 transition-colors cursor-pointer line-clamp-1"
          >
            {negocio.nombre}
          </a>
        </h3>

        <p className="text-slate-300/80 text-xs leading-relaxed mb-4 line-clamp-2">
          {negocio.descripcion || 'Sin descripción disponible.'}
        </p>

        <div className="bg-black/20 rounded-2xl p-3 border border-white/5 mb-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium">Calificación promedio</span>
            <span className="text-amber-400 font-bold flex items-center gap-1">
              {calificacion.toFixed(1)}
              <span className="text-slate-500 font-normal">({negocio.resenas})</span>
            </span>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= Math.round(calificacion) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="bg-indigo-950/30 rounded-2xl p-3 border border-indigo-500/10 mb-4">
          <span className="text-xs text-indigo-200/80 block mb-1.5 font-medium">
            {miCalificacion ? `¡Gracias! Tu valoración: ${miCalificacion}/5` : '¿Recomiendas este servicio?'}
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                disabled={Boolean(miCalificacion) || enviandoCalificacion}
                onMouseEnter={() => setHoverEstrella(s)}
                onMouseLeave={() => setHoverEstrella(0)}
                onClick={() => manejarCalificacion(s)}
                aria-label={`Calificar a ${negocio.nombre} con ${s} estrella${s === 1 ? '' : 's'}`}
                className="p-0.5 transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded disabled:cursor-default disabled:hover:scale-100"
              >
                <Star
                  className={`w-5 h-5 transition-colors ${
                    s <= estrellasMarcadas
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-600 hover:text-amber-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-300 mb-5">
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="font-mono">{negocio.telefono}</span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
            <span className="truncate">{negocio.direccion || 'Dirección no especificada'}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-white/5">
        <a
          href={rutaNegocio(negocio)}
          onClick={manejarEnlace}
          className="flex-1 py-2.5 px-3 bg-white/5 hover:bg-white/10 text-white no-underline rounded-xl text-xs font-semibold border border-white/10 transition-all flex items-center justify-center gap-1"
        >
          Detalles
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </a>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 py-2.5 px-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          WhatsApp
        </a>

        {esAdmin && (
          <button
            type="button"
            onClick={() => alEliminar(negocio)}
            title={`Eliminar ${negocio.nombre}`}
            aria-label={`Eliminar ${negocio.nombre}`}
            className="py-2.5 px-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded-xl transition-colors flex items-center justify-center"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
};
