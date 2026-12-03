import 'dotenv/config';
import {
  cerrarDb,
  inicializarBaseDeDatos,
  restablecerNegocios,
  rutaDb,
} from './db.js';

await inicializarBaseDeDatos();
await restablecerNegocios();

console.log(`✅ Base de datos preparada en ${rutaDb}`);
console.log('   Se restauraron los 6 negocios de ejemplo.');
console.log(`   Administrador: ${(process.env.ADMIN_USER || 'admin').toLowerCase()}`);

await cerrarDb();
