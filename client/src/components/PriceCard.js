import React from 'react';
import './PriceCard.css';

function PriceCard({ title, price, unit = '€/L', variation = '', dateValidity = '' }) {
  const isError = price === 'N/D' || price === null;

  return (
    <div className={`price-card ${isError ? 'error' : ''}`}>
      <h3 className="price-title">{title}</h3>
      <div className="price-content">
        <div className="price-value">
          {isError ? (
            <span className="error-text">N/D</span>
          ) : (
            <>
              <span className="price-amount">{price}</span>
              <span className="price-unit">{unit}</span>
            </>
          )}
        </div>
        {variation && (
          <div className={`variation ${variation.includes('hausse') ? 'up' : variation.includes('baisse') ? 'down' : 'stable'}`}>
            {variation}
          </div>
        )}
      </div>
      {dateValidity && (
        <div className="date-validity">
          Valable depuis: {dateValidity}
        </div>
      )}
    </div>
  );
}

export default PriceCard;
