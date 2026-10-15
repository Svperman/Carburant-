import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FuelCalculator } from '@/components/carburant/fuel-calculator';
import { HomeHeader } from '@/components/carburant/home-header';
import { LocationControls } from '@/components/carburant/location-controls';
import { PriceHistoryChart } from '@/components/carburant/price-history-chart';
import { PriceSection } from '@/components/carburant/price-section';
import { SearchBar } from '@/components/carburant/search-bar';
import { SelectedStationCard } from '@/components/carburant/selected-station-card';
import { C, shared } from '@/components/carburant/shared-styles';
import { StationFilters } from '@/components/carburant/station-filters';
import { StationsMap } from '@/components/carburant/stations-map';
import { useFavorites } from '@/hooks/use-favorites';
import { useFuelPrices } from '@/hooks/use-fuel-prices';
import { usePriceHistory } from '@/hooks/use-price-history';
import { useStations } from '@/hooks/use-stations';
import { sendTestNotification } from '@/lib/price-notifications';
import { registerForPushNotifications } from '@/lib/push-notifications';
import type { FuelFilter, Station } from '@/types/carburant';
import { calculateDistance, REUNION_REGION } from '@/utils/geo';

// Nombre de stations affichées en mode "autour de moi"
const NEARBY_LIMIT = 20;

export default function HomeScreen() {
  const { fuel, loading: fuelLoading, error: fuelError } = useFuelPrices();
  const { stations, loading: stationsLoading, error: stationsError } = useStations();
  const { favorites, toggleFavorite, isFavorite } = useFavorites();
  const {
    history,
    loading: historyLoading,
    error: historyError,
  } = usePriceHistory();

  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] = useState<FuelFilter>('Tous');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);

  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [nearbyMode, setNearbyMode] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    registerForPushNotifications();
  }, []);

  // Stations correspondant à la recherche, au carburant et aux favoris
  const filteredStations = useMemo(() => {
    const text = search.toLowerCase().trim();

    const matches = stations.filter(station => {
      const matchesSearch =
        !text ||
        [station.name, station.city, station.address, station.brand].some(field =>
          field?.toLowerCase().includes(text)
        );

      const matchesFuel =
        fuelFilter === 'Tous' ||
        (fuelFilter === 'Gazole' && station.gazole === 1) ||
        (fuelFilter === 'SP95' && station.sp95 === 1) ||
        (fuelFilter === 'SP98' && station.sp98 === 1) ||
        (fuelFilter === 'E10' && station.e10 === 1) ||
        (fuelFilter === 'GPL' && station.gpl === 1);

      const matchesFavorite = !favoritesOnly || favorites.includes(station.station_id);

      return matchesSearch && matchesFuel && matchesFavorite;
    });

    if (!nearbyMode || !userLocation) {
      return matches;
    }

    // Mode "autour de moi" : les plus proches d'abord
    return matches
      .map(station => ({
        ...station,
        distance: calculateDistance(
          userLocation.coords.latitude,
          userLocation.coords.longitude,
          Number(station.latitude),
          Number(station.longitude)
        ),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, NEARBY_LIMIT);
  }, [stations, search, fuelFilter, favoritesOnly, favorites, nearbyMode, userLocation]);

  const findNearbyStations = async () => {
    setLocationError('');
    setLocationLoading(true);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setLocationError('Permission de localisation refusée.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setUserLocation(location);
      setSearch('');
      setNearbyMode(true);

      mapRef.current?.animateToRegion(
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        1000
      );
    } catch (error) {
      console.error('Erreur localisation:', error);
      setLocationError('Impossible de récupérer votre position.');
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
    mapRef.current?.animateToRegion(REUNION_REGION, 1000);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <HomeHeader stationCount={stations.length} />

        {__DEV__ && (
          <TouchableOpacity style={styles.devButton} onPress={sendTestNotification}>
            <Text style={styles.devButtonText}>Tester la notification (dev)</Text>
          </TouchableOpacity>
        )}

        <SearchBar
          value={search}
          onChangeText={text => {
            setSearch(text);
            setNearbyMode(false);
          }}
        />

        <LocationControls
          loading={locationLoading}
          error={locationError}
          nearbyMode={nearbyMode}
          onFindNearby={findNearbyStations}
          onShowAll={showAllStations}
        />

        <PriceSection fuel={fuel} loading={fuelLoading} error={fuelError} />

        <PriceHistoryChart
          history={history}
          loading={historyLoading}
          error={historyError}
        />

        <StationFilters
          resultCount={filteredStations.length}
          fuelFilter={fuelFilter}
          onFuelFilterChange={filter => {
            setFuelFilter(filter);
            setNearbyMode(false);
          }}
          favoritesOnly={favoritesOnly}
          favoritesCount={favorites.length}
          onToggleFavoritesOnly={() => {
            setFavoritesOnly(current => !current);
            setNearbyMode(false);
          }}
        />

        <FuelCalculator prices={fuel?.prices ?? null} />

        {stationsLoading ? (
          <View style={shared.loadingCard}>
            <Text style={shared.emptyText}>Chargement des stations...</Text>
          </View>
        ) : stationsError ? (
          <View style={shared.loadingCard}>
            <Text style={shared.emptyText}>Erreur : {stationsError}</Text>
          </View>
        ) : (
          <>
            <StationsMap
              mapRef={mapRef}
              stations={filteredStations}
              totalCount={stations.length}
              prices={fuel?.prices ?? null}
              nearbyMode={nearbyMode}
              onSelectStation={setSelectedStation}
            />

            {selectedStation && (
              <SelectedStationCard
                station={selectedStation}
                isFavorite={isFavorite(selectedStation.station_id)}
                onToggleFavorite={() => toggleFavorite(selectedStation.station_id)}
                onClose={() => setSelectedStation(null)}
              />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },

  container: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  devButton: {
    alignSelf: 'flex-start',
    backgroundColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },

  devButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
  },
});
