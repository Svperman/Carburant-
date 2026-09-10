import React from 'react';
import './Header.css';

function Header() {
  return (
    <header className="header">
      <div className="header-content">
        <h1>⛽ Carburant Tracker</h1>
        <p>Suivi mensuel des prix de carburant et gaz à La Réunion</p>
      </div>
      <div className="header-info">
        <span className="info-badge">Source: prix-carburant.eu</span>
      </div>
    </header>
  );
}

export default Header;
