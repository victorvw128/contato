import React from 'react';
import { Sparkles, X } from 'lucide-react';

export const Toast = ({ mensaje, onClose }) => {
  if (!mensaje) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-emerald-600/90 backdrop-blur-md text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-emerald-400/30 animate-bounce">
      <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
      <span className="font-medium text-sm">{mensaje}</span>
      <button 
        onClick={onClose} 
        className="p-1 hover:bg-white/20 rounded-lg transition-colors"
        aria-label="Cerrar notificación"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};