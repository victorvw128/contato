import jwt from 'jsonwebtoken';

const SECRETO_DESARROLLO = 'secreto-solo-para-desarrollo-local';

export const obtenerSecreto = () => {
  const secreto = process.env.JWT_SECRET || SECRETO_DESARROLLO;
  if (process.env.NODE_ENV === 'production' && secreto === SECRETO_DESARROLLO) {
    throw new Error('Configura JWT_SECRET antes de usar la aplicación en producción.');
  }
  return secreto;
};

export const firmarToken = (usuario) =>
  jwt.sign({ usuario, rol: 'admin' }, obtenerSecreto(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

export const requiereAdmin = (req, res, next) => {
  const encabezado = req.headers.authorization || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Debes iniciar sesión como administrador.' });
  }

  try {
    req.admin = jwt.verify(token, obtenerSecreto());
    return next();
  } catch {
    return res.status(401).json({ error: 'Sesión expirada o token inválido. Inicia sesión de nuevo.' });
  }
};
