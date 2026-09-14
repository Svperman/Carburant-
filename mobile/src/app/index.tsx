import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';

const API_URL = 'http://192.168.1.26:5000';

export default function HomeScreen() {
  const [fuel, setFuel] = useState<any>(null);
  const [stations, setStations] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [stationsLoading, setStationsLoading] = useState(true);

  const [error, setError] = useState('');
  const [stationsError, setStationsError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/fuel/latest`)
      .then(response => response.json())
      .then(result => {
        setFuel(result.data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erreur API carburant:', error);
        setError(String(error));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/stations`)
      .then(response => response.json())
      .then(result => {
        setStations(result);
        setStationsLoading(false);
      })
      .catch(error => {
        console.error('Erreur API stations:', error);
        setStationsError(String(error));
        setStationsLoading(false);
      });
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Carburant Réunion</Text>

      <Text style={styles.subtitle}>
        Trouvez les stations-service autour de vous
      </Text>

      <TextInput
        style={styles.search}
        placeholder="Rechercher une ville ou une station..."
        placeholderTextColor="#777"
      />

      <TouchableOpacity style={styles.button}>
        <Text style={styles.buttonText}>
          Rechercher autour de moi
        </Text>
      </TouchableOpacity>

      <View style={styles.stationContainer}>
        <Text style={styles.stationTitle}>Prix actuels</Text>

        {loading ? (
          <Text style={styles.emptyText}>
            Chargement des prix...
          </Text>
        ) : error ? (
          <Text style={styles.emptyText}>
            Erreur : {error}
          </Text>
        ) : fuel ? (
          <>
            <Text style={styles.validity}>
              Prix valables au {fuel.date_validity}
            </Text>

            <View style={styles.pricesContainer}>
              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>Gazole</Text>
                <Text style={styles.price}>
                  {fuel.gazole} €/L
                </Text>
                <Text style={styles.variation}>
                  {fuel.variation_gazole}
                </Text>
              </View>

              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>SP95</Text>
                <Text style={styles.price}>
                  {fuel.sp95} €/L
                </Text>
                <Text style={styles.variation}>
                  {fuel.variation_sp95}
                </Text>
              </View>

              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>Butane</Text>
                <Text style={styles.price}>
                  {fuel.butane} €
                </Text>
                <Text style={styles.variation}>
                  {fuel.variation_butane}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>
            Impossible de récupérer les prix.
          </Text>
        )}
      </View>

      <View style={styles.stationContainer}>
        <Text style={styles.stationTitle}>
          Stations-service ({stations.length})
        </Text>

        {stationsLoading ? (
          <Text style={styles.emptyText}>
            Chargement des stations...
          </Text>
        ) : stationsError ? (
          <Text style={styles.emptyText}>
            Erreur : {stationsError}
          </Text>
        ) : (
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: -21.1351,
              longitude: 55.5364,
              latitudeDelta: 0.45,
              longitudeDelta: 0.45,
            }}
          >
            {stations.map(station => (
              <Marker
                key={station.station_id}
                coordinate={{
                  latitude: Number(station.latitude),
                  longitude: Number(station.longitude),
                }}
                title={station.name || 'Station-service'}
                description={
                  station.brand
                    ? `${station.brand}${station.address ? ` - ${station.address}` : ''}`
                    : station.address || 'Station-service'
                }
              />
            ))}
          </MapView>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 70,
    backgroundColor: '#F2F0E6',
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 16,
    color: '#555',
    marginBottom: 25,
  },

  search: {
    height: 50,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 12,
  },

  button: {
    height: 50,
    backgroundColor: '#222',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  stationContainer: {
    marginTop: 35,
  },

  stationTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  validity: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },

  pricesContainer: {
    gap: 12,
  },

  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
  },

  fuelName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },

  price: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  variation: {
    fontSize: 14,
    color: '#666',
  },

  map: {
    width: '100%',
    height: 450,
    borderRadius: 16,
    marginTop: 10,
  },

  emptyText: {
    fontSize: 15,
    color: '#666',
  },
});
