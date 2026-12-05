import { useEffect } from 'react';
import { X, Phone, MapPin, Clock, Star, Send, Trash2 } from 'lucide-react';
import { construirWaUrl } from '../utils/contacto';

export const ModalDetalle = ({ negocio, onClose, esAdmin = false, alEliminar }) => {
  // El hook debe ejecutarse siempre, antes del retorno condicional.
  useEffect(() => {
    if (!negocio) return;

    const alPresionarTecla = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const overflowPrevio = document.body.style.overflow;

    document.addEventListener('keydown', alPresionarTecla);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', alPresionarTecla);
      document.body.style.overflow = overflowPrevio;
    };
  }, [negocio, onClose]);

  if (!negocio) return null;

  const waUrl = construirWaUrl(negocio.telefono, negocio.nombre);
  const calificacion = Number(negocio.calificacion) || 0;

  return (
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-overlay overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-detalle"
        className="bg-slate-900 border border-white/15 rounded-3xl max-w-lg w-full p-6 text-white shadow-2xl relative animate-panel my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar detalle"
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4 pr-10">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 inline-block mb-3">
            {negocio.categoria}
          </span>
          <h2 id="titulo-modal-detalle" className="text-2xl font-bold text-white">
            {negocio.nombre}
          </h2>
        </div>

        <p className="text-slate-300 text-sm leading-relaxed mb-6 bg-white/5 p-4 rounded-2xl border border-white/5">
          {negocio.descripcion || 'Sin descripción disponible.'}
        </p>

        <div className="space-y-3 mb-6 text-sm">
          <div className="flex items-center gap-3 text-slate-300">
            <Phone className="w-4 h-4 text-indigo-400 shrink-0" />
            <a href={`tel:${negocio.telefono.replace(/\s/g, '')}`} className="font-mono hover:text-white transition-colors">
              {negocio.telefono}
            </a>
          </div>

          <div className="flex items-start gap-3 text-slate-300">
            <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-1" />
            <span>{negocio.direccion || 'Dirección no especificada'}</span>
          </div>

          <div className="flex items-center gap-3 text-slate-300">
            <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>{negocio.horario || 'Horario no especificado'}</span>
          </div>

          <div className="flex items-center gap-3 text-slate-300">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
            <span>
              Calificación: <strong>{calificacion.toFixed(1)}</strong> ({negocio.resenas} valoraciones)
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <a
            href={`tel:${negocio.telefono.replace(/\s/g, '')}`}
            className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold text-sm transition-colors text-center flex items-center justify-center gap-2"
          >
            <Phone className="w-4 h-4" />
            Llamar
          </a>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-colors text-center shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            WhatsApp
          </a>
        </div>

        {esAdmin && (
          <button
            type="button"
            onClick={() => alEliminar?.(negocio)}
            className="mt-3 w-full py-2.5 px-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Eliminar negocio
          </button>
        )}
      </div>
    </div>
  );
};
