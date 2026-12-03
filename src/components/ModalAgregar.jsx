import { useEffect, useState } from 'react';
import { X, Building2, AlertCircle, Loader2 } from 'lucide-react';

const FORM_INICIAL = {
  nombre: '',
  categoria: 'Tecnico',
  telefono: '',
  direccion: '',
  horario: 'Lunes a Viernes: 8:00 AM - 6:00 PM',
  descripcion: '',
};

const validarFormulario = (form) => {
  const errores = {};
  const nombre = form.nombre.trim();
  const digitos = form.telefono.replace(/\D/g, '');

  if (nombre.length < 3) {
    errores.nombre = 'Escribe un nombre de al menos 3 caracteres.';
  }
  if (digitos.length < 10 || digitos.length > 15) {
    errores.telefono = 'Ingresa un teléfono válido (entre 10 y 15 dígitos).';
  }

  return errores;
};

export const ModalAgregar = ({ isOpen, onClose, alAgregar }) => {
  const [form, setForm] = useState(FORM_INICIAL);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actualizarCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
    setErrorServidor('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const erroresValidacion = validarFormulario(form);
    if (Object.keys(erroresValidacion).length > 0) {
      setErrores(erroresValidacion);
      return;
    }

    setEnviando(true);
    setErrorServidor('');

    try {
      await alAgregar({
        ...form,
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim() || 'Dirección no especificada',
        horario: form.horario.trim() || 'Horario no especificado',
        descripcion: form.descripcion.trim() || 'Sin descripción disponible.',
      });

      setForm(FORM_INICIAL);
      setErrores({});
      onClose();
    } catch (error) {
      setErrorServidor(error.message || 'No se pudo guardar el negocio. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-overlay overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-agregar"
        className="bg-slate-900 border border-white/15 rounded-3xl max-w-lg w-full p-6 text-white shadow-2xl relative animate-panel my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar formulario"
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-500/30 text-indigo-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 id="titulo-modal-agregar" className="text-xl font-bold">Registrar Nuevo Negocio</h2>
            <p className="text-xs text-slate-400">Añade un comercio o técnico al directorio</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="campo-nombre" className="text-xs text-slate-300 font-medium mb-1 block">
              Nombre del Negocio / Servicio *
            </label>
            <input
              id="campo-nombre"
              type="text"
              required
              maxLength={80}
              placeholder="Ej. Taller Mecánico San José"
              value={form.nombre}
              onChange={(e) => actualizarCampo('nombre', e.target.value)}
              aria-invalid={Boolean(errores.nombre)}
              aria-describedby={errores.nombre ? 'error-nombre' : undefined}
              className={`w-full bg-white/5 border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors ${
                errores.nombre ? 'border-rose-500' : 'border-white/10 focus:border-indigo-500'
              }`}
            />
            {errores.nombre && (
              <p id="error-nombre" className="mt-1 flex items-center gap-1 text-xs text-rose-400">
                <AlertCircle className="w-3.5 h-3.5" /> {errores.nombre}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="campo-categoria" className="text-xs text-slate-300 font-medium mb-1 block">
                Categoría *
              </label>
              <select
                id="campo-categoria"
                value={form.categoria}
                onChange={(e) => actualizarCampo('categoria', e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="Tecnico">🔧 Técnico de Reparación</option>
                <option value="Negocio">🏪 Negocio / Comercio</option>
                <option value="Restaurante">🍕 Restaurante / Comida</option>
              </select>
            </div>

            <div>
              <label htmlFor="campo-telefono" className="text-xs text-slate-300 font-medium mb-1 block">
                Teléfono / WhatsApp *
              </label>
              <input
                id="campo-telefono"
                type="tel"
                required
                maxLength={20}
                placeholder="Ej. 8095550000"
                value={form.telefono}
                onChange={(e) => actualizarCampo('telefono', e.target.value)}
                aria-invalid={Boolean(errores.telefono)}
                aria-describedby={errores.telefono ? 'error-telefono' : undefined}
                className={`w-full bg-white/5 border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors ${
                  errores.telefono ? 'border-rose-500' : 'border-white/10 focus:border-indigo-500'
                }`}
              />
              {errores.telefono && (
                <p id="error-telefono" className="mt-1 flex items-center gap-1 text-xs text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5" /> {errores.telefono}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="campo-direccion" className="text-xs text-slate-300 font-medium mb-1 block">
              Dirección Física
            </label>
            <input
              id="campo-direccion"
              type="text"
              maxLength={120}
              placeholder="Ej. Av. Principal #45, Sector Centro"
              value={form.direccion}
              onChange={(e) => actualizarCampo('direccion', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="campo-horario" className="text-xs text-slate-300 font-medium mb-1 block">
              Horario de Atención
            </label>
            <input
              id="campo-horario"
              type="text"
              maxLength={80}
              placeholder="Ej. Lunes a Sábado: 8:00 AM - 6:00 PM"
              value={form.horario}
              onChange={(e) => actualizarCampo('horario', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="campo-descripcion" className="text-xs text-slate-300 font-medium mb-1 block">
              Breve Descripción
            </label>
            <textarea
              id="campo-descripcion"
              rows="3"
              maxLength={280}
              placeholder="Describe los principales productos o servicios que ofrece..."
              value={form.descripcion}
              onChange={(e) => actualizarCampo('descripcion', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors resize-none"
            />
            <p className="mt-1 text-right text-[11px] text-slate-500">{form.descripcion.length}/280</p>
          </div>

          {errorServidor && (
            <p role="alert" className="flex items-start gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {errorServidor}
            </p>
          )}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={enviando}
              className="flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-semibold text-slate-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition-colors flex items-center justify-center gap-2"
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Guardando…
                </>
              ) : (
                'Guardar Negocio'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
