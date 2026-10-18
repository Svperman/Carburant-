import { memo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { Station } from '@/types/carburant';
import { openDirections } from '@/utils/geo';

import { OpenStatus, WeekHoursTable } from './opening-hours';
import { C } from './shared-styles';

type Props = {
  station: Station;
  isFavorite: boolean;
  onToggleFavorite: (stationId: string) => void;
  now: Date;
};

const FUEL_LABELS: { key: keyof Station; label: string }[] = [
  { key: 'gazole', label: 'Gazole' },
  { key: 'sp95', label: 'SP95' },
  { key: 'sp98', label: 'SP98' },
  { key: 'e10', label: 'E10' },
  { key: 'gpl', label: 'GPL' },
];

// Une ligne de la liste des stations
function StationRowBase({ station, isFavorite, onToggleFavorite, now }: Props) {
  const [showHours, setShowHours] = useState(false);
  const fuels = FUEL_LABELS.filter(f => station[f.key] === 1);
  const place = [station.address, station.city].filter(Boolean).join(', ');

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <TouchableOpacity
          style={styles.info}
          onPress={() => setShowHours(v => !v)}
          disabled={!station.opening_hours}
          accessibilityLabel="Afficher les horaires"
        >
          <Text style={styles.name} numberOfLines={1}>
            {station.name || 'Station-service'}
          </Text>
          {!!place && (
            <Text style={styles.place} numberOfLines={1}>
              {place}
            </Text>
          )}
          <View style={styles.status}>
            <OpenStatus openingHours={station.opening_hours} now={now} size="small" />
            {!!station.opening_hours && (
              <Text style={styles.hoursToggle}>{showHours ? 'Masquer' : 'Horaires'}</Text>
            )}
          </View>
        </TouchableOpacity>

        {station.distance !== undefined && (
          <Text style={styles.distance}>{station.distance.toFixed(1).replace('.', ',')} km</Text>
        )}

        <TouchableOpacity
          onPress={() => onToggleFavorite(station.station_id)}
          hitSlop={12}
          accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          <Text style={[styles.star, isFavorite && styles.starActive]}>
            {isFavorite ? '★' : '☆'}
          </Text>
        </TouchableOpacity>
      </View>

      {showHours && <WeekHoursTable openingHours={station.opening_hours} />}

      <View style={styles.bottom}>
        <View style={styles.fuels}>
          {fuels.map(f => (
            <View key={f.key} style={styles.fuelChip}>
              <Text style={styles.fuelText}>{f.label}</Text>
            </View>
          ))}
          {station.fuels_estimated === 1 && <Text style={styles.estimated}>à confirmer</Text>}
        </View>

        <TouchableOpacity
          style={styles.directions}
          onPress={() => openDirections(Number(station.latitude), Number(station.longitude))}
        >
          <Text style={styles.directionsText}>Itinéraire →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export const StationRow = memo(StationRowBase);

const styles = StyleSheet.create({
  row: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },

  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  info: {
    flex: 1,
  },

  name: {
    fontSize: 16,
    fontWeight: '800',
    color: C.title,
  },

  place: {
    fontSize: 13,
    color: C.muted,
    marginTop: 2,
  },

  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },

  hoursToggle: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
    textDecorationLine: 'underline',
  },

  distance: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },

  star: {
    fontSize: 22,
    color: C.subtle,
  },

  starActive: {
    color: C.dark,
  },

  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },

  fuels: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },

  fuelChip: {
    backgroundColor: C.background,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  fuelText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.text,
  },

  estimated: {
    fontSize: 11,
    fontStyle: 'italic',
    color: C.subtle,
  },

  directions: {
    backgroundColor: C.dark,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  directionsText: {
    color: C.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
