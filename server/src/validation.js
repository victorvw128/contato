const CATEGORIAS = new Set(['Tecnico', 'Negocio', 'Restaurante']);

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

export const validarNegocio = (cuerpo = {}) => {
  const errores = [];

  const nombre = texto(cuerpo.nombre);
  const categoria = texto(cuerpo.categoria);
  const telefono = texto(cuerpo.telefono);
  const direccion = texto(cuerpo.direccion);
  const horario = texto(cuerpo.horario);
  const descripcion = texto(cuerpo.descripcion);
  const digitos = telefono.replace(/\D/g, '');

  if (nombre.length < 3 || nombre.length > 80) {
    errores.push('El nombre debe tener entre 3 y 80 caracteres.');
  }
  if (!CATEGORIAS.has(categoria)) {
    errores.push('La categoría debe ser Tecnico, Negocio o Restaurante.');
  }
  if (digitos.length < 10 || digitos.length > 15) {
    errores.push('El teléfono debe tener entre 10 y 15 dígitos.');
  }
  if (direccion.length > 120) {
    errores.push('La dirección no puede superar 120 caracteres.');
  }
  if (horario.length > 80) {
    errores.push('El horario no puede superar 80 caracteres.');
  }
  if (descripcion.length > 280) {
    errores.push('La descripción no puede superar 280 caracteres.');
  }

  return {
    errores,
    datos: {
      nombre,
      categoria,
      telefono,
      direccion: direccion || 'Dirección no especificada',
      horario: horario || 'Horario no especificado',
      descripcion: descripcion || 'Sin descripción disponible.',
    },
  };
};
