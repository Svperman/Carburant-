import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isOpenNow, useNow } from '@/components/carburant/opening-hours';
import { SearchBar } from '@/components/carburant/search-bar';
import { C, shared } from '@/components/carburant/shared-styles';
import { StationRow } from '@/components/carburant/station-row';
import { useFavorites } from '@/hooks/use-favorites';
import { useStations } from '@/hooks/use-stations';
import { FUEL_FILTERS, type FuelFilter, type Station } from '@/types/carburant';
import { calculateDistance } from '@/utils/geo';

type Sort = 'name' | 'distance';

const FUEL_COLUMN: Record<Exclude<FuelFilter, 'Tous'>, keyof Station> = {
  Gazole: 'gazole',
  SP95: 'sp95',
  SP98: 'sp98',
  E10: 'e10',
  GPL: 'gpl',
};

// Onglet "Stations" : toutes les stations en liste, triées par nom ou par distance
export default function StationsScreen() {
  const { stations, loading, error } = useStations();
  const { favorites, toggleFavorite } = useFavorites();

  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] = useState<FuelFilter>('Tous');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const now = useNow();
  const [sort, setSort] = useState<Sort>('name');
  const [position, setPosition] = useState<Location.LocationObject | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const sortByDistance = async () => {
    setLocationError('');
    if (position) {
      setSort('distance');
      return;
    }

    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Permission de localisation refusée.');
        return;
      }
      setPosition(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setSort('distance');
    } catch {
      setLocationError('Impossible de récupérer votre position.');
    } finally {
      setLocating(false);
    }
  };

  const list = useMemo(() => {
    const text = search.toLowerCase().trim();

    let result = stations.filter(station => {
      const matchesSearch =
        !text ||
        [station.name, station.city, station.address, station.brand].some(field =>
          field?.toLowerCase().includes(text)
        );
      const matchesFuel = fuelFilter === 'Tous' || station[FUEL_COLUMN[fuelFilter]] === 1;
      const matchesFavorite = !favoritesOnly || favorites.includes(station.station_id);
      const matchesOpen = !openOnly || isOpenNow(station.opening_hours, now);
      return matchesSearch && matchesFuel && matchesFavorite && matchesOpen;
    });

    if (position) {
      result = result.map(station => ({
        ...station,
        distance: calculateDistance(
          position.coords.latitude,
          position.coords.longitude,
          Number(station.latitude),
          Number(station.longitude)
        ),
      }));
    }

    return [...result].sort((a, b) =>
      sort === 'distance' && a.distance !== undefined && b.distance !== undefined
        ? a.distance - b.distance
        : (a.name || '').localeCompare(b.name || '', 'fr')
    );
  }, [stations, search, fuelFilter, favoritesOnly, favorites, sort, position, openOnly, now]);

  const header = (
    <View>
      <Text style={styles.title}>Stations</Text>
      <Text style={styles.subtitle}>
        {loading ? 'Chargement...' : `${list.length} station${list.length > 1 ? 's' : ''} sur ${stations.length}`}
      </Text>

      <SearchBar value={search} onChangeText={setSearch} />

      <View style={styles.sortRow}>
        <Chip label="A → Z" active={sort === 'name'} onPress={() => setSort('name')} />
        <Chip
          label={locating ? 'Localisation...' : '◎ Plus proches'}
          active={sort === 'distance'}
          onPress={sortByDistance}
        />
        <Chip
          label={`${favoritesOnly ? '★' : '☆'} Favoris (${favorites.length})`}
          active={favoritesOnly}
          onPress={() => setFavoritesOnly(v => !v)}
        />
        <Chip
          label="● Ouvert maintenant"
          active={openOnly}
          onPress={() => setOpenOnly(v => !v)}
        />
      </View>

      {!!locationError && <Text style={[shared.emptyText, styles.message]}>{locationError}</Text>}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fuelRow}
      >
        {FUEL_FILTERS.map(filter => (
          <Chip
            key={filter}
            label={filter}
            active={fuelFilter === filter}
            onPress={() => setFuelFilter(filter)}
            small
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={loading || error ? [] : list}
        keyExtractor={station => station.station_id}
        renderItem={({ item }) => (
          <StationRow
            station={item}
            isFavorite={favorites.includes(item.station_id)}
            onToggleFavorite={toggleFavorite}
            now={now}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={shared.loadingCard}>
            <Text style={shared.emptyText}>
              {loading
                ? 'Chargement des stations...'
                : error
                  ? `Erreur : ${error}`
                  : openOnly
                    ? 'Aucune station ouverte ne correspond à ces critères.'
                    : 'Aucune station ne correspond à ces critères.'}
            </Text>
          </View>
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
      />
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  onPress,
  small,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, small && styles.chipSmall, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },

  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: C.title,
    marginTop: 12,
  },

  subtitle: {
    fontSize: 14,
    color: C.muted,
    marginTop: 2,
    marginBottom: 16,
  },

  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },

  fuelRow: {
    gap: 8,
    paddingBottom: 14,
  },

  message: {
    marginBottom: 10,
  },

  chip: {
    backgroundColor: C.card,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },

  chipSmall: {
    paddingVertical: 7,
  },

  chipActive: {
    backgroundColor: C.dark,
  },

  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },

  chipTextActive: {
    color: C.white,
  },
});
