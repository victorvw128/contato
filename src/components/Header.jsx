const Header = ({ filtro, setFiltro }) => (
  <div className="header-section">
    <h1 style={{ fontSize: '2.5em', margin: '0 0 10px 0', color: '#ffffff' }}>Contacto El Pocito</h1>
    <p style={{ fontSize: '1.1em', opacity: 0.8, marginBottom: '25px' }}>
      Encuentra servicios técnicos, comercios y restaurantes cerca de ti
    </p>
    
    <select className="filter-select" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
      <option value="">🔍 Todas las categorías</option>
      <option value="Tecnico">🔧 Técnicos de Reparación</option>
      <option value="Negocio">🏪 Negocios y Comercios</option>
      <option value="Restaurante">🍕 Restaurantes y Comida</option>
    </select>
  </div>
);
export default Header;