import React from 'react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-6 px-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Columna 1: Branding / Sobre Nosotros */}
        <div className="flex flex-col gap-3">
          <h2 className="text-white text-xl font-bold tracking-wider">MI MARCA</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Creamos experiencias web modernas utilizando las tecnologías más eficientes del mercado.
          </p>
        </div>

        {/* Columna 2: Enlaces de Navegación */}
        <div>
          <h3 className="text-white font-semibold mb-4 uppercase text-xs tracking-wider">Enlaces</h3>
          <ul className="space-y-2 text-sm">
            <li><a href="#inicio" className="hover:text-white transition-colors">Inicio</a></li>
            <li><a href="#servicios" className="hover:text-white transition-colors">Servicios</a></li>
            <li><a href="#proyectos" className="hover:text-white transition-colors">Proyectos</a></li>
            <li><a href="#contacto" className="hover:text-white transition-colors">Contacto</a></li>
          </ul>
        </div>

        {/* Columna 3: Información Legal */}
        <div>
          <h3 className="text-white font-semibold mb-4 uppercase text-xs tracking-wider">Legal</h3>
          <ul className="space-y-2 text-sm">
            <li><a href="/privacidad" className="hover:text-white transition-colors">Política de Privacidad</a></li>
            <li><a href="/terminos" className="hover:text-white transition-colors">Términos de Servicio</a></li>
            <li><a href="/cookies" className="hover:text-white transition-colors">Cookies</a></li>
          </ul>
        </div>

        {/* Columna 4: Redes Sociales */}
        <div>
          <h3 className="text-white font-semibold mb-4 uppercase text-xs tracking-wider">Síguenos</h3>
          <div className="flex gap-4">
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 hover:text-white transition-all" aria-label="Twitter">
              🐦
            </a>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 hover:text-white transition-all" aria-label="GitHub">
              💻
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 hover:text-white transition-all" aria-label="LinkedIn">
              👔
            </a>
          </div>
        </div>

      </div>

      {/* Barra Inferior: Copyright */}
      <div className="max-w-6xl mx-auto border-t border-slate-800 mt-12 pt-6 text-center text-xs text-slate-500">
        <p>&copy; {currentYear} Mi Marca. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
