import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

import { useEffect, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, {
  Callout,
  Marker,
} from 'react-native-maps';
import {
  SafeAreaView,
} from 'react-native-safe-area-context';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

import { API_URL } from '@/constants/api';
import { registerForPushNotifications } from '@/lib/push-notifications';

type FuelFilter =
  | 'Tous'
  | 'Gazole'
  | 'SP95'
  | 'SP98'
  | 'E10'
  | 'GPL';

// Affiche un prix avec 2 décimales et une virgule ("1,69"), ou "—" si absent
function formatPrice(value: unknown): string {
  const n = typeof value === 'number' ? value : Number(value);
  if (value === null || value === undefined || Number.isNaN(n)) {
    return '—';
  }
  return n.toFixed(2).replace('.', ',');
}

const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

// "01/10/2026" ou "2026-10-01" → "octobre 2026"
function formatPeriod(fuel: any): string {
  const raw: string = fuel?.date_validity || fuel?.date || '';
  let match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) return `${MONTHS[Number(match[2]) - 1]} ${match[3]}`;
  match = raw.match(/^(\d{4})-(\d{2})/);
  if (match) return `${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
  return '';
}

export default function HomeScreen() {
  useEffect(() => {
    registerForPushNotifications();
  }, []);

  const testNotification = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Carburant Réunion',
        body: 'Test de notification réussi.',
      },
      trigger: null,
    });
  };

  // Notification locale si les prix ont changé depuis la dernière ouverture
  const checkFuelPriceChanges = async (newPrices: any) => {
    if (!newPrices) return;

    try {
      const savedPrices = await AsyncStorage.getItem('lastFuelPrices');

      if (savedPrices) {
        const oldPrices = JSON.parse(savedPrices);

        if (
          oldPrices.gazole !== newPrices.gazole ||
          oldPrices.supercarburant !== newPrices.supercarburant ||
          oldPrices.butane !== newPrices.butane
        ) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Prix du carburant mis à jour',
              body: `Gazole : ${formatPrice(newPrices.gazole)} €/L • Super : ${formatPrice(newPrices.supercarburant)} €/L • Butane : ${formatPrice(newPrices.butane)} €`,
            },
            trigger: null,
          });
        }
      }

      await AsyncStorage.setItem(
        'lastFuelPrices',
        JSON.stringify(newPrices)
      );
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des prix :', error);
    }
  };
  const [fuel, setFuel] = useState<any>(null);
  const [stations, setStations] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [stationsLoading, setStationsLoading] =
    useState(true);

  const [error, setError] = useState('');
  const [stationsError, setStationsError] =
    useState('');

  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] =
    useState<FuelFilter>('Tous');

  const [calculatorMode, setCalculatorMode] =
    useState<'euros' | 'litres'>('euros');
  const [calculatorFuel, setCalculatorFuel] =
    useState<'Gazole' | 'SP95'>('Gazole');
  const [calculatorValue, setCalculatorValue] = useState('');

  // Prix utilisé par le calculateur : celui renvoyé par l'API
  const calculatorPrice: number | null =
    calculatorFuel === 'Gazole'
      ? fuel?.prices?.gazole ?? null
      : fuel?.prices?.supercarburant ?? null;

  const calculateFuel = () => {
    const value = Number(calculatorValue.replace(',', '.'));

    if (!value || value <= 0 || !calculatorPrice) {
      return null;
    }

    if (calculatorMode === 'euros') {
      return {
        value: value / calculatorPrice,
        unit: 'L',
      };
    }

    return {
      value: value * calculatorPrice,
      unit: '€',
    };
  };

  const calculatorResult = calculateFuel();


  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedStation, setSelectedStation] = useState<any | null>(null);

  const [userLocation, setUserLocation] =
    useState<Location.LocationObject | null>(null);

  const [nearbyMode, setNearbyMode] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);

  const [mapRef, setMapRef] =
    useState<MapView | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('carburant_favorites')
      .then(saved => {
        if (saved) {
          setFavorites(JSON.parse(saved));
        }
      })
      .catch(error => console.error('Erreur favoris:', error));
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(
      'carburant_favorites',
      JSON.stringify(favorites)
    ).catch(error => console.error('Erreur sauvegarde favoris:', error));
  }, [favorites]);

  useEffect(() => {
    fetch(`${API_URL}/api/fuel/latest`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Serveur : erreur ${response.status}`);
        }
        return response.json();
      })
      .then(async result => {
        if (!result?.prices) {
          throw new Error('Réponse du serveur invalide');
        }

        setFuel(result);
        setLoading(false);

        await checkFuelPriceChanges(result.prices);
      })
      .catch(error => {
        console.error('Erreur API carburant:', error);
        setError(
          `${error?.message ?? error} — serveur injoignable à ${API_URL} ?`
        );
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/stations`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Serveur : erreur ${response.status}`);
        }
        return response.json();
      })
      .then(result => {
        setStations(Array.isArray(result) ? result : []);
        setStationsLoading(false);
      })
      .catch(error => {
        console.error(
          'Erreur API stations:',
          error
        );
        setStationsError(String(error));
        setStationsLoading(false);
      });
  }, []);

  const calculateDistance = (
    latitude1: number,
    longitude1: number,
    latitude2: number,
    longitude2: number
  ) => {
    const R = 6371;

    const dLatitude =
      ((latitude2 - latitude1) * Math.PI) / 180;

    const dLongitude =
      ((longitude2 - longitude1) * Math.PI) / 180;

    const a =
      Math.sin(dLatitude / 2) ** 2 +
      Math.cos((latitude1 * Math.PI) / 180) *
        Math.cos((latitude2 * Math.PI) / 180) *
        Math.sin(dLongitude / 2) ** 2;

    const c =
      2 *
      Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
      );

    return R * c;
  };

  const toggleFavorite = async (stationId: string) => {
    setFavorites(current => {
      if (current.includes(stationId)) {
        return current.filter(id => id !== stationId);
      }

      return [...current, stationId];
    });
  };

  const searchStations = stations.filter(station => {

    const text = search.toLowerCase().trim();

    const matchesSearch =
      !text ||
      station.name
        ?.toLowerCase()
        .includes(text) ||
      station.city
        ?.toLowerCase()
        .includes(text) ||
      station.address
        ?.toLowerCase()
        .includes(text) ||
      station.brand
        ?.toLowerCase()
        .includes(text);

    let matchesFuel = true;

    if (fuelFilter === 'Gazole') {
      matchesFuel = station.gazole === 1;
    }

    if (fuelFilter === 'SP95') {
      matchesFuel = station.sp95 === 1;
    }

    if (fuelFilter === 'SP98') {
      matchesFuel = station.sp98 === 1;
    }

    if (fuelFilter === 'E10') {
      matchesFuel = station.e10 === 1;
    }

    if (fuelFilter === 'GPL') {
      matchesFuel = station.gpl === 1;
    }

    const matchesFavorite =
      !favoritesOnly ||
      favorites.includes(station.station_id);

  return (
      matchesSearch &&
      matchesFuel &&
      matchesFavorite
    );
  });

  let filteredStations = searchStations;

  if (nearbyMode && userLocation) {
    filteredStations = [...searchStations]
      .map(station => ({
        ...station,
        distance: calculateDistance(
          userLocation.coords.latitude,
          userLocation.coords.longitude,
          Number(station.latitude),
          Number(station.longitude)
        ),
      }))
      .sort(
        (a, b) =>
          a.distance - b.distance
      )
      .slice(0, 20);
  }

  const findNearbyStations = async () => {
    try {
      setLocationLoading(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setStationsError(
          'Permission de localisation refusée.'
        );
        return;
      }

      const location =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      setUserLocation(location);
      setSearch('');
      setNearbyMode(true);

      if (mapRef) {
        mapRef.animateToRegion(
          {
            latitude:
              location.coords.latitude,
            longitude:
              location.coords.longitude,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08,
          },
          1000
        );
      }
    } catch (error) {
      console.error(
        'Erreur localisation:',
        error
      );

      setStationsError(
        'Impossible de récupérer votre position.'
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const showAllStations = () => {
    setNearbyMode(false);
    setUserLocation(null);
    setSearch('');
    setFuelFilter('Tous');
    setFavoritesOnly(false);

    if (mapRef) {
      mapRef.animateToRegion(
        {
          latitude: -21.1351,
          longitude: 55.5364,
          latitudeDelta: 0.45,
          longitudeDelta: 0.45,
        },
        1000
      );
    }
  };

  const openDirections = async (
    latitude: number,
    longitude: number
  ) => {
    const url =
      `https://www.google.com/maps/dir/?api=1` +
      `&destination=${latitude},${longitude}` +
      `&travelmode=driving` +
      `&dir_action=navigate`;

    try {
      const supported =
        await Linking.canOpenURL(url);

      if (supported) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error(
        'Erreur ouverture Google Maps:',
        error
      );
    }
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={
          styles.contentContainer
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              CARBURANT
            </Text>

            <Text style={styles.headerTitle}>
              Réunion
            </Text>
          </View>

          <View style={styles.stationBadge}>
            <Text style={styles.stationBadgeNumber}>
              {stations.length}
            </Text>

            <Text style={styles.stationBadgeText}>
              stations
            </Text>
          </View>
        </View>

        <Text style={styles.subtitle}>
          Trouvez une station-service
          rapidement autour de vous.
        </Text>
        <TouchableOpacity
          style={styles.locationButton}
          onPress={testNotification}
        >
          <Text style={styles.locationTitle}>
            Tester la notification
          </Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>
            ⌕
          </Text>

          <TextInput
            style={styles.search}
            placeholder="Ville, station, marque..."
            placeholderTextColor="#888"
            value={search}
            onChangeText={text => {
              setSearch(text);
              setNearbyMode(false);
            }}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <TouchableOpacity
          style={styles.locationButton}
          onPress={findNearbyStations}
          disabled={locationLoading}
        >
          <Text style={styles.locationIcon}>
            ◎
          </Text>

          <View style={styles.locationContent}>
            <Text style={styles.locationTitle}>
              {locationLoading
                ? 'Localisation en cours...'
                : 'Stations autour de moi'}
            </Text>

            <Text style={styles.locationSubtitle}>
              Utiliser ma position actuelle
            </Text>
          </View>

          <Text style={styles.arrow}>
            ›
          </Text>
        </TouchableOpacity>

        {nearbyMode && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={showAllStations}
          >
            <Text style={styles.resetButtonText}>
              Voir toutes les stations
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Prix maximums officiels
            </Text>

            <Text style={styles.sectionSubtitle}>
              {formatPeriod(fuel)
                ? `Arrêté préfectoral • ${formatPeriod(fuel)}`
                : 'Arrêté préfectoral'}
            </Text>
          </View>

          {!!fuel?.date_validity && (
            <Text style={styles.dateText}>
              Depuis le {fuel.date_validity}
            </Text>
          )}
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <Text style={styles.emptyText}>
              Chargement des prix...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.loadingCard}>
            <Text style={styles.emptyText}>
              Erreur : {error}
            </Text>
          </View>
        ) : fuel ? (
          <View style={styles.pricesContainer}>
            <View style={styles.priceCard}>
              <Text style={styles.priceFuel}>
                GAZOLE
              </Text>

              <Text style={styles.priceValue}>
                {formatPrice(fuel.prices.gazole)}
                <Text style={styles.priceUnit}>
                  {' '}€/L
                </Text>
              </Text>

              {!!fuel.variation_gazole && (
                <Text style={styles.variation}>
                  {fuel.variation_gazole}
                </Text>
              )}
            </View>

            <View style={styles.priceCard}>
              <Text style={styles.priceFuel}>
                SUPER
              </Text>

              <Text style={styles.priceValue}>
                {formatPrice(fuel.prices.supercarburant)}
                <Text style={styles.priceUnit}>
                  {' '}€/L
                </Text>
              </Text>

              {!!fuel.variation_sp95 && (
                <Text style={styles.variation}>
                  {fuel.variation_sp95}
                </Text>
              )}
            </View>

            <View style={styles.priceCard}>
              <Text style={styles.priceFuel}>
                BUTANE
              </Text>

              <Text style={styles.priceValue}>
                {formatPrice(fuel.prices.butane)}
                <Text style={styles.priceUnit}>
                  {' '}€
                </Text>
              </Text>

              {!!fuel.variation_butane && (
                <Text style={styles.variation}>
                  {fuel.variation_butane}
                </Text>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.loadingCard}>
            <Text style={styles.emptyText}>
              Impossible de récupérer les prix.
            </Text>
          </View>
        )}

        <View style={styles.sectionHeaderStations}>
          <View>
            <Text style={styles.sectionTitle}>
              Stations-service
            </Text>

            <Text style={styles.sectionSubtitle}>
              {filteredStations.length} résultat
              {filteredStations.length > 1
                ? 's'
                : ''}
            </Text>
          </View>
        </View>

        <Text style={styles.filterTitle}>
          Type de carburant
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={
            styles.filterContent
          }
        >
          {[
            'Tous',
            'Gazole',
            'SP95',
            'SP98',
            'E10',
            'GPL',
          ].map(filter => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterButton,
                fuelFilter === filter &&
                  styles.filterButtonActive,
              ]}
              onPress={() => {
                setFuelFilter(
                  filter as FuelFilter
                );
                setNearbyMode(false);
              }}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  fuelFilter === filter &&
                    styles.filterButtonTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[
            styles.favoritesButton,
            favoritesOnly && styles.favoritesButtonActive,
          ]}
          onPress={() => {
            setFavoritesOnly(current => !current);
            setNearbyMode(false);
          }}
        >
          <Text
            style={[
              styles.favoritesButtonText,
              favoritesOnly &&
                styles.favoritesButtonTextActive,
            ]}
          >
            {favoritesOnly ? '★ Mes favoris' : '☆ Mes favoris'}
            {'  '}
            ({favorites.length})
          </Text>
        </TouchableOpacity>

        <View style={styles.calculatorCard}>
          <Text style={styles.calculatorTitle}>
            Calculateur de plein
          </Text>

          <View style={styles.calculatorModes}>
            <TouchableOpacity
              style={[
                styles.calculatorModeButton,
                calculatorMode === 'euros' &&
                  styles.calculatorModeActive,
              ]}
              onPress={() => setCalculatorMode('euros')}
            >
              <Text
                style={[
                  styles.calculatorModeText,
                  calculatorMode === 'euros' &&
                    styles.calculatorModeTextActive,
                ]}
              >
                € → Litres
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.calculatorModeButton,
                calculatorMode === 'litres' &&
                  styles.calculatorModeActive,
              ]}
              onPress={() => setCalculatorMode('litres')}
            >
              <Text
                style={[
                  styles.calculatorModeText,
                  calculatorMode === 'litres' &&
                    styles.calculatorModeTextActive,
                ]}
              >
                Litres → €
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.calculatorFuelRow}>
            <TouchableOpacity
              style={[
                styles.calculatorFuelButton,
                calculatorFuel === 'Gazole' &&
                  styles.calculatorFuelActive,
              ]}
              onPress={() => setCalculatorFuel('Gazole')}
            >
              <Text
                style={[
                  styles.calculatorFuelText,
                  calculatorFuel === 'Gazole' &&
                    styles.calculatorFuelTextActive,
                ]}
              >
                Gazole · {formatPrice(fuel?.prices?.gazole)} €
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.calculatorFuelButton,
                calculatorFuel === 'SP95' &&
                  styles.calculatorFuelActive,
              ]}
              onPress={() => setCalculatorFuel('SP95')}
            >
              <Text
                style={[
                  styles.calculatorFuelText,
                  calculatorFuel === 'SP95' &&
                    styles.calculatorFuelTextActive,
                ]}
              >
                Super · {formatPrice(fuel?.prices?.supercarburant)} €
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.calculatorInput}
            value={calculatorValue}
            onChangeText={setCalculatorValue}
            keyboardType="decimal-pad"
            placeholder={
              calculatorMode === 'euros'
                ? 'Montant en euros'
                : 'Nombre de litres'
            }
          />

          {calculatorResult !== null && (
            <View style={styles.calculatorResult}>
              <Text style={styles.calculatorResultLabel}>
                Résultat
              </Text>

              <Text style={styles.calculatorResultValue}>
                {formatPrice(calculatorResult.value)}{' '}
                {calculatorResult.unit}
              </Text>
            </View>
          )}

          {!calculatorPrice && calculatorValue.length > 0 && (
            <Text style={styles.emptyText}>
              Prix indisponible : connexion au serveur nécessaire.
            </Text>
          )}
        </View>

        {stationsLoading ? (
          <View style={styles.loadingCard}>
            <Text style={styles.emptyText}>
              Chargement des stations...
            </Text>
          </View>
        ) : stationsError ? (
          <View style={styles.loadingCard}>
            <Text style={styles.emptyText}>
              Erreur : {stationsError}
            </Text>
          </View>
        ) : (
          <View style={styles.mapContainer}>
            <MapView
              ref={ref => setMapRef(ref)}
              style={styles.map}
              initialRegion={{
                latitude: -21.1351,
                longitude: 55.5364,
                latitudeDelta: 0.45,
                longitudeDelta: 0.45,
              }}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              {filteredStations.map(station => (
                <Marker
                  key={station.station_id}
                  coordinate={{
                    latitude: Number(station.latitude),
                    longitude: Number(station.longitude),
                  }}
                  onPress={() => setSelectedStation(station)}
                >
                  <Callout>
                    <View style={styles.callout}>
                      <Text style={styles.calloutTitle}>
                        {station.name || 'Station-service'}
                      </Text>

                      {nearbyMode &&
                        station.distance !== undefined && (
                          <View style={styles.distanceBadge}>
                            <Text style={styles.distanceText}>
                              {station.distance.toFixed(1)} km
                            </Text>
                          </View>
                        )}

                      {!!station.brand && (
                        <Text style={styles.calloutText}>
                          {station.brand}
                        </Text>
                      )}

                      {!!station.address && (
                        <Text style={styles.calloutText}>
                          {station.address}
                        </Text>
                      )}

                      {!!station.city && (
                        <Text style={styles.calloutText}>
                          {station.city}
                        </Text>
                      )}

                      <Text style={styles.calloutSubtitle}>
                        Carburants disponibles
                      </Text>

                      <Text style={styles.calloutText}>
                        {station.gazole ? '• Gazole\n' : ''}
                        {station.sp95 ? '• SP95\n' : ''}
                        {station.sp98 ? '• SP98\n' : ''}
                        {station.e10 ? '• E10\n' : ''}
                        {station.gpl ? '• GPL' : ''}
                      </Text>

                      {fuel && (
                        <>
                          <Text style={styles.calloutSubtitle}>
                            Plafonds officiels
                          </Text>

                          {station.gazole === 1 && (
                            <Text style={styles.calloutPrice}>
                              Gazole : {formatPrice(fuel.prices?.gazole)} €/L max.
                            </Text>
                          )}

                          {(station.sp95 === 1 || station.sp98 === 1) && (
                            <Text style={styles.calloutPrice}>
                              Supercarburant : {formatPrice(fuel.prices?.supercarburant)} €/L max.
                            </Text>
                          )}

                          {station.e10 === 1 && (
                            <Text style={styles.calloutPrice}>
                              E10 : inclus dans le plafond supercarburant
                            </Text>
                          )}
                        </>
                      )}

                    </View>
                  </Callout>
                </Marker>
              ))}
            </MapView>

            <View style={styles.mapOverlay}>
              <Text style={styles.mapOverlayText}>
                {nearbyMode
                  ? 'Stations les plus proches'
                  : `${stations.length} stations à La Réunion`}
              </Text>
            </View>

            {selectedStation && (
              <View style={styles.selectedStationCard}>
                <View style={styles.selectedStationHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.selectedStationTitle}>
                      {selectedStation.name || 'Station-service'}
                    </Text>

                    {!!selectedStation.brand && (
                      <Text style={styles.selectedStationText}>
                        {selectedStation.brand}
                      </Text>
                    )}

                    {!!selectedStation.address && (
                      <Text style={styles.selectedStationText}>
                        {selectedStation.address}
                      </Text>
                    )}

                    {!!selectedStation.city && (
                      <Text style={styles.selectedStationText}>
                        {selectedStation.city}
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity
                    onPress={() => setSelectedStation(null)}
                  >
                    <Text style={styles.closeStationButton}>×</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.favoriteButton}
                  onPress={() =>
                    toggleFavorite(selectedStation.station_id)
                  }
                >
                  <Text style={styles.favoriteButtonText}>
                    {favorites.includes(selectedStation.station_id)
                      ? '★ Retirer des favoris'
                      : '☆ Ajouter aux favoris'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.selectedDirectionButton}
                  onPress={() =>
                    openDirections(
                      Number(selectedStation.latitude),
                      Number(selectedStation.longitude)
                    )
                  }
                >
                  <Text style={styles.selectedDirectionButtonText}>
                    Itinéraire →
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  calculatorCard: {
    marginBottom: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E2D8',
  },

  calculatorModes: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },

  calculatorModeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F2F0E6',
    alignItems: 'center',
  },

  calculatorModeActive: {
    backgroundColor: '#222222',
  },

  calculatorModeText: {
    fontSize: 13,
    fontWeight: '700',
  },

  calculatorModeTextActive: {
    color: '#FFFFFF',
  },

  calculatorFuelRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },

  calculatorFuelButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F2F0E6',
    alignItems: 'center',
  },

  calculatorFuelActive: {
    backgroundColor: '#E5E2D8',
    borderWidth: 1,
    borderColor: '#222222',
  },

  calculatorFuelText: {
    fontSize: 12,
    fontWeight: '600',
  },

  calculatorFuelTextActive: {
    fontWeight: '800',
  },

  calculatorInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D8D5CA',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: '#FAFAF7',
  },

  calculatorResult: {
    marginTop: 12,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#F2F0E6',
    alignItems: 'center',
  },

  calculatorResultLabel: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },

  calculatorResultValue: {
    fontSize: 24,
    fontWeight: '800',
  },

  calculatorTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },

  selectedStationCard: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E2D8',
  },

  selectedStationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },

  selectedStationTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },

  selectedStationText: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },

  closeStationButton: {
    fontSize: 28,
    color: '#777',
    paddingLeft: 12,
  },

  favoriteButton: {
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F2F0E6',
    alignItems: 'center',
    marginBottom: 8,
  },

  favoriteButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  selectedDirectionButton: {
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#222',
    alignItems: 'center',
  },

  selectedDirectionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  safeArea: {
    flex: 1,
    backgroundColor: '#F2F0E6',
  },

  container: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },

  logo: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#666',
  },

  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#171717',
    marginTop: 2,
  },

  stationBadge: {
    backgroundColor: '#222',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 75,
  },

  stationBadgeNumber: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
  },

  stationBadgeText: {
    color: '#DDD',
    fontSize: 11,
    marginTop: 1,
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#666',
    marginBottom: 20,
    maxWidth: 300,
  },

  searchContainer: {
    height: 54,
    backgroundColor: '#FFF',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  searchIcon: {
    fontSize: 25,
    color: '#555',
    marginRight: 8,
  },

  search: {
    flex: 1,
    height: 54,
    fontSize: 16,
    color: '#222',
  },

  locationButton: {
    minHeight: 68,
    backgroundColor: '#222',
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },

  locationIcon: {
    color: '#FFF',
    fontSize: 27,
    marginRight: 12,
  },

  locationContent: {
    flex: 1,
  },

  locationTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  locationSubtitle: {
    color: '#AAA',
    fontSize: 12,
    marginTop: 3,
  },

  arrow: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '300',
  },

  resetButton: {
    height: 44,
    backgroundColor: '#FFF',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },

  resetButtonText: {
    color: '#222',
    fontSize: 14,
    fontWeight: '700',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 28,
    marginBottom: 12,
  },

  sectionHeaderStations: {
    marginTop: 32,
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#171717',
  },

  sectionSubtitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 3,
  },

  dateText: {
    fontSize: 12,
    color: '#777',
  },

  pricesContainer: {
    flexDirection: 'row',
    gap: 10,
  },

  priceCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 17,
    padding: 14,
    minHeight: 116,
  },

  priceFuel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#777',
    letterSpacing: 0.7,
    marginBottom: 8,
  },

  priceValue: {
    fontSize: 23,
    fontWeight: '800',
    color: '#171717',
  },

  priceUnit: {
    fontSize: 13,
    fontWeight: '600',
  },

  variation: {
    fontSize: 11,
    color: '#777',
    marginTop: 7,
  },

  priceInfo: {
    fontSize: 13,
    color: '#666',
  },

  filterTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 10,
  },

  filterScroll: {
    marginBottom: 14,
  },

  filterContent: {
    paddingRight: 10,
  },

  filterButton: {
    backgroundColor: '#FFF',
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 8,
  },

  filterButtonActive: {
    backgroundColor: '#222',
  },

  filterButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
  },

  filterButtonTextActive: {
    color: '#FFF',
  },

  favoritesButton: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
  },

  favoritesButtonActive: {
    backgroundColor: '#222',
  },

  favoritesButtonText: {
    color: '#222',
    fontSize: 14,
    fontWeight: '700',
  },

  favoritesButtonTextActive: {
    color: '#FFF',
  },

  favoriteCalloutButton: {
    backgroundColor: '#F2F0E6',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 8,
    alignItems: 'center',
  },

  favoriteCalloutText: {
    color: '#222',
    fontSize: 12,
    fontWeight: '800',
  },

  mapContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
  },

  map: {
    width: '100%',
    height: 500,
  },

  mapOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  mapOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#222',
  },

  loadingCard: {
    backgroundColor: '#FFF',
    borderRadius: 17,
    padding: 18,
  },

  emptyText: {
    fontSize: 14,
    color: '#666',
  },

  callout: {
    width: 280,
    padding: 10,
  },

  calloutTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#171717',
    marginBottom: 6,
  },

  distanceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEE',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 6,
  },

  distanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#222',
  },

  calloutSubtitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#222',
    marginTop: 9,
    marginBottom: 4,
  },

  calloutText: {
    fontSize: 12,
    color: '#555',
    marginBottom: 3,
  },

  calloutPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: '#222',
    marginBottom: 3,
  },

  directionButton: {
    backgroundColor: '#222',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginTop: 12,
    alignItems: 'center',
  },

  directionButtonText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
