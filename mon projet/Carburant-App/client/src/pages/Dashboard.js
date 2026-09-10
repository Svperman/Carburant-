import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';
import PriceCard from '../components/PriceCard';
import PriceHistory from '../components/PriceHistory';

function Dashboard() {
  const [prices, setPrices] = useState([]);
  const [latest, setLatest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 60000); // Actualiser chaque minute
    return () => clearInterval(interval);
  }, []);

  const fetchPrices = async () => {
    try {
      setError(null);
      const response = await axios.get('/api/fuel');
      if (response.data.success) {
        setPrices(response.data.data);
        if (response.data.data.length > 0) {
          setLatest(response.data.data[0]);
          setLastUpdate(new Date());
        }
      }
    } catch (err) {
      console.error('Erreur lors du chargement des prix:', err);
      setError('Impossible de charger les données. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualUpdate = async () => {
    setUpdating(true);
    try {
      const response = await axios.post('/api/fuel/update');
      if (response.data.success) {
        await fetchPrices();
        alert('✅ Prix mis à jour avec succès!');
      }
    } catch (err) {
      console.error('Erreur lors de la mise à jour:', err);
      alert('❌ Erreur lors de la mise à jour. Vérifiez la console.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading">
          <div className="spinner"></div>
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {error && (
        <div className="error-banner">
          ⚠️ {error}
        </div>
      )}

      <div className="dashboard-controls">
        <button 
          className="update-button"
          onClick={handleManualUpdate}
          disabled={updating}
        >
          {updating ? '⏳ Mise à jour...' : '🔄 Mettre à jour maintenant'}
        </button>
        {lastUpdate && (
          <div className="last-update">
            Dernière mise à jour: {lastUpdate.toLocaleString('fr-FR')}
          </div>
        )}
      </div>

      {latest && !latest.error_message && (
        <div className="prices-grid">
          <PriceCard
            title="Gazole"
            price={latest.gazole}
            variation={latest.variation_gazole}
            dateValidity={latest.date_validity}
          />
          <PriceCard
            title="SP95"
            price={latest.sp95}
            variation={latest.variation_sp95}
            dateValidity={latest.date_validity}
          />
          <PriceCard
            title="Gaz Butane"
            price={latest.butane}
            variation={latest.variation_butane}
            dateValidity={latest.date_validity}
          />
        </div>
      )}

      {latest && latest.error_message && (
        <div className="error-message">
          <h3>❌ Erreur lors de l'extraction</h3>
          <p>{latest.error_message}</p>
        </div>
      )}

      {prices.length > 0 && (
        <PriceHistory prices={prices} />
      )}
    </div>
  );
}

export default Dashboard;
