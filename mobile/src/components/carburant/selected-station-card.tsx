import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { Station } from '@/types/carburant';
import { openDirections } from '@/utils/geo';

import { OpenStatus, useNow, WeekHoursTable } from './opening-hours';
import { C } from './shared-styles';

type Props = {
  station: Station;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onClose: () => void;
};

// Carte affichée sous la carte quand on touche une station
export function SelectedStationCard({
  station,
  isFavorite,
  onToggleFavorite,
  onClose,
}: Props) {
  const now = useNow();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{station.name || 'Station-service'}</Text>
          {!!station.brand && <Text style={styles.text}>{station.brand}</Text>}
          {!!station.address && <Text style={styles.text}>{station.address}</Text>}
          {!!station.city && <Text style={styles.text}>{station.city}</Text>}
        </View>

        <TouchableOpacity onPress={onClose} hitSlop={10}>
          <Text style={styles.close}>×</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.hours}>
        <OpenStatus openingHours={station.opening_hours} now={now} />
        <WeekHoursTable openingHours={station.opening_hours} />
      </View>

      <TouchableOpacity style={styles.favoriteButton} onPress={onToggleFavorite}>
        <Text style={styles.favoriteButtonText}>
          {isFavorite ? '★ Retirer des favoris' : '☆ Ajouter aux favoris'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.directionButton}
        onPress={() =>
          openDirections(Number(station.latitude), Number(station.longitude))
        }
      >
        <Text style={styles.directionButtonText}>Itinéraire →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    padding: 16,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },

  text: {
    fontSize: 13,
    color: C.muted,
    marginTop: 2,
  },

  close: {
    fontSize: 28,
    color: C.subtle,
    paddingLeft: 12,
  },

  hours: {
    backgroundColor: C.background,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },

  favoriteButton: {
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: C.background,
    alignItems: 'center',
    marginBottom: 8,
  },

  favoriteButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  directionButton: {
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: C.dark,
    alignItems: 'center',
  },

  directionButtonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
