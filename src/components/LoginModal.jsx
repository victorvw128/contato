import { useEffect, useRef, useState } from 'react';
import { X, Lock, ShieldCheck, Eye, EyeOff, AlertCircle, LogIn } from 'lucide-react';

export const LoginModal = ({ isOpen, onClose, alIniciarSesion }) => {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const inputUsuarioRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const alPresionarTecla = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const overflowPrevio = document.body.style.overflow;

    document.addEventListener('keydown', alPresionarTecla);
    document.body.style.overflow = 'hidden';

    // Enfoca el usuario al abrir.
    const espera = setTimeout(() => inputUsuarioRef.current?.focus(), 50);

    return () => {
      document.removeEventListener('keydown', alPresionarTecla);
      document.body.style.overflow = overflowPrevio;
      clearTimeout(espera);
    };
  }, [isOpen, onClose]);

  // Limpia el formulario cada vez que se abre.
  useEffect(() => {
    if (!isOpen) return;
    setUsuario('');
    setPassword('');
    setMostrarPassword(false);
    setError('');
    setCargando(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cargando) return;

    setError('');
    setCargando(true);

    try {
      const exito = await alIniciarSesion({ usuario, password });
      if (!exito) {
        setError('Usuario o contraseña incorrectos.');
        setPassword('');
      }
    } catch (err) {
      setError(err?.message || 'No se pudo validar el acceso. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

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
        aria-labelledby="titulo-modal-login"
        className="bg-slate-900 border border-white/15 rounded-3xl max-w-md w-full p-6 text-white shadow-2xl relative animate-panel my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar inicio de sesión"
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-500/30 text-indigo-400 mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 id="titulo-modal-login" className="text-xl font-bold">Acceso de administrador</h2>
          <p className="text-xs text-slate-400 mt-1">
            Solo el administrador puede registrar nuevos negocios.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-usuario" className="text-xs text-slate-300 font-medium mb-1 block">
              Usuario
            </label>
            <input
              id="login-usuario"
              ref={inputUsuarioRef}
              type="text"
              autoComplete="username"
              maxLength={40}
              placeholder="admin"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="text-xs text-slate-300 font-medium mb-1 block">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={80}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'error-login' : undefined}
                className={`w-full bg-white/5 border rounded-xl pl-4 pr-11 py-2.5 text-sm text-white focus:outline-none transition-colors ${
                  error ? 'border-rose-500' : 'border-white/10 focus:border-indigo-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p id="error-login" role="alert" className="flex items-center gap-1.5 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-semibold text-slate-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={cargando || !usuario.trim() || !password}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition-colors flex items-center justify-center gap-2"
            >
              {cargando ? 'Verificando…' : (
                <>
                  <LogIn className="w-4 h-4" /> Entrar
                </>
              )}
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
            <Lock className="w-3 h-3" />
            Sesión de administrador protegida con JWT
          </p>
        </form>
      </div>
    </div>
  );
};
