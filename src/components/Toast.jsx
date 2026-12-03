import { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';

export const Toast = ({ mensaje, onClose }) => {
  useEffect(() => {
    if (!mensaje) return;

    const temporizador = setTimeout(onClose, 4000);
    return () => clearTimeout(temporizador);
  }, [mensaje, onClose]);

  if (!mensaje) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 left-6 sm:left-auto z-[60] flex items-center gap-3 bg-emerald-600/90 backdrop-blur-md text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-emerald-400/30 animate-toast"
    >
      <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
      <span className="font-medium text-sm flex-1">{mensaje}</span>
      <button
        type="button"
        onClick={onClose}
        className="p-1 hover:bg-white/20 rounded-lg transition-colors"
        aria-label="Cerrar notificación"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
