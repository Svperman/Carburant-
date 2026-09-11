import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';

export default function HomeScreen() {
  const [fuel, setFuel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('http://192.168.1.26:5000/api/fuel/latest')
      .then(response => response.json())
      .then(result => {
        setFuel(result.data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erreur API:', error);
        setError(String(error));
        setLoading(false);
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
        <Text style={styles.buttonText}>Rechercher autour de moi</Text>
      </TouchableOpacity>

      <View style={styles.stationContainer}>
        <Text style={styles.stationTitle}>Stations-service</Text>

        {loading ? (
          <Text style={styles.emptyText}>Chargement des prix...</Text>
        ) : error ? (
          <Text style={styles.emptyText}>Erreur : {error}</Text>
        ) : fuel ? (
          <>
            <Text style={styles.validity}>Prix valables au {fuel.date_validity}</Text>

            <View style={styles.pricesContainer}>
              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>Gazole</Text>
                <Text style={styles.price}>{fuel.gazole} €/L</Text>
                <Text style={styles.variation}>{fuel.variation_gazole}</Text>
              </View>

              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>SP95</Text>
                <Text style={styles.price}>{fuel.sp95} €/L</Text>
                <Text style={styles.variation}>{fuel.variation_sp95}</Text>
              </View>

              <View style={styles.priceCard}>
                <Text style={styles.fuelName}>Butane</Text>
                <Text style={styles.price}>{fuel.butane} €</Text>
                <Text style={styles.variation}>{fuel.variation_butane}</Text>
              </View>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>Impossible de récupérer les prix.</Text>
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
    color: "#666",
    marginBottom: 12,
  },

  pricesContainer: {
    gap: 12,
  },

  priceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
  },

  fuelName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 6,
  },

  price: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 6,
  },

  variation: {
    fontSize: 14,
    color: "#666",
  },

  emptyText: {
    fontSize: 15,
    color: '#666',
  },
});

