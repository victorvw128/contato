import 'dotenv/config';
import { inicializarBaseDeDatos, restablecerNegocios, rutaDb } from './db.js';

inicializarBaseDeDatos();
restablecerNegocios();

console.log(`✅ Base de datos preparada en ${rutaDb}`);
console.log('   Se restauraron los 6 negocios de ejemplo.');
console.log(`   Administrador: ${(process.env.ADMIN_USER || 'admin').toLowerCase()}`);
