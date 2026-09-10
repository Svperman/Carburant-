import React from 'react';
import './PriceHistory.css';

function getVariationClass(variation) {
  if (!variation || typeof variation !== 'string') return '';
  if (variation.includes('hausse')) return 'up';
  if (variation.includes('baisse')) return 'down';
  return 'stable';
}

function PriceHistory({ prices }) {
  return (
    <div className="price-history">
      <h2>📊 Historique des Prix</h2>
      <div className="history-table-wrapper">
        <table className="history-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Gazole (€/L)</th>
              <th>Variation</th>
              <th>SP95 (€/L)</th>
              <th>Variation</th>
              <th>Butane (€/L)</th>
              <th>Variation</th>
            </tr>
          </thead>
          <tbody>
            {!prices || prices.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-message">
                  Aucune donnée disponible
                </td>
              </tr>
            ) : (
              prices.map((price, index) => (
                <tr key={index} className={price.error_message ? 'error-row' : ''}>
                  <td className="date">{price.date}</td>
                  <td>{price.gazole !== null && price.gazole !== undefined ? Number(price.gazole).toFixed(2) : 'N/D'}</td>
                  <td className={`variation ${getVariationClass(price.variation_gazole)}`}>
                    {price.variation_gazole || '-'}
                  </td>
                  <td>{price.sp95 !== null && price.sp95 !== undefined ? Number(price.sp95).toFixed(2) : 'N/D'}</td>
                  <td className={`variation ${getVariationClass(price.variation_sp95)}`}>
                    {price.variation_sp95 || '-'}
                  </td>
                  <td>{price.butane !== null && price.butane !== undefined ? Number(price.butane).toFixed(2) : 'N/D'}</td>
                  <td className={`variation ${getVariationClass(price.variation_butane)}`}>
                    {price.variation_butane || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PriceHistory;
