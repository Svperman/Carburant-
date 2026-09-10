import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';

// ⚠️ Remplace par l'IP locale de ton PC (celle affichée par Expo, ex: 192.168.1.26)
const API_URL = 'http://192.168.1.26:5000/api/fuel';

function getVariationStyle(variation) {
  if (!variation || typeof variation !== 'string') return styles.varStable;
  if (variation.includes('hausse')) return styles.varUp;
  if (variation.includes('baisse')) return styles.varDown;
  return styles.varStable;
}

function formatPrice(price) {
  if (price === null || price === undefined) return 'N/D';
  return Number(price).toFixed(2);
}

function PriceCard({ title, price, variation, dateValidity }) {
  const isError = price === null || price === undefined;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {isError ? (
        <Text style={styles.errorText}>N/D</Text>
      ) : (
        <View style={styles.priceRow}>
          <Text style={styles.priceAmount}>{formatPrice(price)}</Text>
          <Text style={styles.priceUnit}> €/L</Text>
        </View>
      )}
      {!!variation && (
        <Text style={[styles.variation, getVariationStyle(variation)]}>
          {variation}
        </Text>
      )}
      {!!dateValidity && (
        <Text style={styles.dateValidity}>Depuis le {dateValidity}</Text>
      )}
    </View>
  );
}

function HistoryRow({ item }) {
  return (
    <View style={styles.historyRow}>
      <Text style={styles.historyDate}>{item.date}</Text>
      <View style={styles.historyCol}>
        <Text style={styles.historyValue}>{formatPrice(item.gazole)}</Text>
        <Text style={[styles.historyVar, getVariationStyle(item.variation_gazole)]}>
          {item.variation_gazole || '-'}
        </Text>
      </View>
      <View style={styles.historyCol}>
        <Text style={styles.historyValue}>{formatPrice(item.sp95)}</Text>
        <Text style={[styles.historyVar, getVariationStyle(item.variation_sp95)]}>
          {item.variation_sp95 || '-'}
        </Text>
      </View>
      <View style={styles.historyCol}>
        <Text style={styles.historyValue}>{formatPrice(item.butane)}</Text>
        <Text style={[styles.historyVar, getVariationStyle(item.variation_butane)]}>
          {item.variation_butane || '-'}
        </Text>
      </View>
    </View>
  );
}

export default function App() {
  const [prices, setPrices] = useState([]);
  const [latest, setLatest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);

  const fetchPrices = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch(API_URL);
      const json = await response.json();
      if (json.success) {
        setPrices(json.data);
        if (json.data.length > 0) setLatest(json.data[0]);
      }
    } catch (err) {
      console.error(err);
      setError('Impossible de charger les données. Vérifie que le serveur backend tourne et que ton téléphone est sur le même Wi-Fi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPrices();
  };

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      const response = await fetch(`${API_URL}/update`, { method: 'POST' });
      const json = await response.json();
      if (json.success) {
        await fetchPrices();
      } else {
        setError(json.error || 'Échec de la mise à jour');
      }
    } catch (err) {
      console.error(err);
      setError('Erreur lors de la mise à jour.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Chargement des prix...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.header}>⛽ Carburant Réunion</Text>

        {error && <Text style={styles.errorBanner}>⚠️ {error}</Text>}

        <TouchableOpacity
          style={styles.updateButton}
          onPress={handleUpdate}
          disabled={updating}
        >
          <Text style={styles.updateButtonText}>
            {updating ? '⏳ Mise à jour...' : '🔄 Mettre à jour maintenant'}
          </Text>
        </TouchableOpacity>

        {latest && !latest.error_message && (
          <View style={styles.cardsGrid}>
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
          </View>
        )}

        {prices.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>📊 Historique</Text>
            <View style={styles.historyHeader}>
              <Text style={styles.historyDate}>Date</Text>
              <Text style={styles.historyColHeader}>Gazole</Text>
              <Text style={styles.historyColHeader}>SP95</Text>
              <Text style={styles.historyColHeader}>Butane</Text>
            </View>
            {prices.map((item, idx) => (
              <HistoryRow key={item.id ?? idx} item={item} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loadingText: { marginTop: 12, color: '#64748b' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  header: { fontSize: 24, fontWeight: '700', marginBottom: 16, color: '#0f172a' },
  errorBanner: { backgroundColor: '#fef2f2', color: '#b91c1c', padding: 12, borderRadius: 8, marginBottom: 12 },
  updateButton: { backgroundColor: '#2563eb', padding: 14, borderRadius: 10, alignItems: 'center', marginBottom: 16 },
  updateButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  cardsGrid: { gap: 12, marginBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTitle: { fontSize: 14, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  priceAmount: { fontSize: 32, fontWeight: '700', color: '#0f172a' },
  priceUnit: { fontSize: 14, color: '#64748b' },
  errorText: { fontSize: 24, color: '#94a3b8' },
  variation: { marginTop: 6, fontWeight: '600' },
  varUp: { color: '#dc2626' },
  varDown: { color: '#16a34a' },
  varStable: { color: '#64748b' },
  dateValidity: { marginTop: 4, fontSize: 12, color: '#94a3b8' },
  historySection: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  historyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: '#0f172a' },
  historyHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 8, marginBottom: 4 },
  historyColHeader: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#64748b' },
  historyRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', alignItems: 'center' },
  historyDate: { width: 70, fontSize: 11, color: '#475569' },
  historyCol: { flex: 1, alignItems: 'center' },
  historyValue: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  historyVar: { fontSize: 10, marginTop: 2 },
});