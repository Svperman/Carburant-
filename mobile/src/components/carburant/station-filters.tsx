import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { FUEL_FILTERS, type FuelFilter } from '@/types/carburant';

import { C, shared } from './shared-styles';

type Props = {
  resultCount: number;
  fuelFilter: FuelFilter;
  onFuelFilterChange: (filter: FuelFilter) => void;
  favoritesOnly: boolean;
  favoritesCount: number;
  onToggleFavoritesOnly: () => void;
};

// Titre "Stations-service", filtres par carburant et bouton "Mes favoris"
export function StationFilters({
  resultCount,
  fuelFilter,
  onFuelFilterChange,
  favoritesOnly,
  favoritesCount,
  onToggleFavoritesOnly,
}: Props) {
  return (
    <>
      <View style={styles.sectionHeader}>
        <Text style={shared.sectionTitle}>Stations-service</Text>
        <Text style={shared.sectionSubtitle}>
          {resultCount} résultat{resultCount > 1 ? 's' : ''}
        </Text>
      </View>

      <Text style={styles.filterTitle}>Type de carburant</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {FUEL_FILTERS.map(filter => {
          const active = fuelFilter === filter;
          return (
            <TouchableOpacity
              key={filter}
              style={[styles.filterButton, active && styles.filterButtonActive]}
              onPress={() => onFuelFilterChange(filter)}
            >
              <Text
                style={[styles.filterButtonText, active && styles.textActive]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={[styles.favoritesButton, favoritesOnly && styles.filterButtonActive]}
        onPress={onToggleFavoritesOnly}
      >
        <Text style={[styles.favoritesButtonText, favoritesOnly && styles.textActive]}>
          {favoritesOnly ? '★ Mes favoris' : '☆ Mes favoris'}  ({favoritesCount})
        </Text>
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginTop: 32,
    marginBottom: 10,
  },

  filterTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
    marginBottom: 10,
  },

  filterScroll: {
    marginBottom: 14,
  },

  filterContent: {
    paddingRight: 10,
  },

  filterButton: {
    backgroundColor: C.card,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 8,
  },

  filterButtonActive: {
    backgroundColor: C.dark,
  },

  filterButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },

  textActive: {
    color: C.white,
  },

  favoritesButton: {
    backgroundColor: C.card,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
  },

  favoritesButtonText: {
    color: C.dark,
    fontSize: 14,
    fontWeight: '700',
  },
});
