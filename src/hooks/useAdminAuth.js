import { useCallback, useEffect, useState } from 'react';
import { api, borrarToken, guardarToken, obtenerToken } from '../api/api';

export const useAdminAuth = () => {
  const [usuario, setUsuario] = useState('');
  const [cargandoSesion, setCargandoSesion] = useState(() => Boolean(obtenerToken()));

  // Al recargar, valida el token guardado contra el backend.
  useEffect(() => {
    if (!obtenerToken()) {
      setCargandoSesion(false);
      return;
    }

    let activo = true;

    api
      .obtenerSesion()
      .then((datos) => {
        if (activo) setUsuario(datos.usuario);
      })
      .catch(() => {
        borrarToken();
        if (activo) setUsuario('');
      })
      .finally(() => {
        if (activo) setCargandoSesion(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const iniciarSesion = useCallback(async (credenciales) => {
    try {
      const { token, usuario: usuarioAdmin } = await api.iniciarSesion(credenciales);
      guardarToken(token);
      setUsuario(usuarioAdmin);
      return true;
    } catch (error) {
      // Credenciales incorrectas: el modal muestra su propio mensaje.
      if (error.status === 401) return false;
      throw error;
    }
  }, []);

  const cerrarSesion = useCallback(() => {
    borrarToken();
    setUsuario('');
  }, []);

  return {
    esAdmin: Boolean(usuario),
    usuario,
    cargandoSesion,
    iniciarSesion,
    cerrarSesion,
  };
};
