import React from 'react';
import BusinessCard from "./BusinessCard";
const BusinessList = ({ negocios, alCalificar }) => (
  <div className="grid-container">
    {negocios.map(negocio => (
      <BusinessCard key={negocio.id} negocio={negocio} alCalificar={alCalificar} />
    ))}
    
    {negocios.length === 0 && (
      <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '40px' }}>
        <h3>No se encontraron resultados en esta categoría.</h3>
      </div>
    )}
  </div>
);
export default BusinessList;