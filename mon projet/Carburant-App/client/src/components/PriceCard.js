import React from 'react';
import './PriceCard.css';

function PriceCard({ title, price, unit = '€/L', variation = '', dateValidity = '' }) {
  const isError = price === 'N/D' || price === null || price === undefined;
  const formattedPrice = isError ? 'N/D' : (typeof price === 'number' ? price.toFixed(2) : price);
  const varStr = typeof variation === 'string' ? variation : '';
  const varClass = varStr.includes('hausse') ? 'up' : varStr.includes('baisse') ? 'down' : varStr ? 'stable' : '';

  return (
    <div className={`price-card ${isError ? 'error' : ''}`}>
      <h3 className="price-title">{title}</h3>
      <div className="price-content">
        <div className="price-value">
          {isError ? (
            <span className="error-text">N/D</span>
          ) : (
            <>
              <span className="price-amount">{formattedPrice}</span>
              <span className="price-unit">{unit}</span>
            </>
          )}
        </div>
        {varStr && (
          <div className={`variation ${varClass}`}>
            {varStr}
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
