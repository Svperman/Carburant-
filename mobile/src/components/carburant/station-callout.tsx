import { StyleSheet, Text, View } from 'react-native';

import type { FuelPrices, Station } from '@/types/carburant';
import { formatPrice } from '@/utils/format';

import { OpenStatus } from './opening-hours';
import { C } from './shared-styles';

type Props = {
  station: Station;
  prices: FuelPrices | null;
  showDistance: boolean;
};

// Bulle d'information affichée au-dessus d'un marqueur de la carte
export function StationCallout({ station, prices, showDistance }: Props) {
  const fuels = [
    station.gazole && 'Gazole',
    station.sp95 && 'SP95',
    station.sp98 && 'SP98',
    station.e10 && 'E10',
    station.gpl && 'GPL',
  ].filter(Boolean);

  return (
    <View style={styles.callout}>
      <Text style={styles.title}>{station.name || 'Station-service'}</Text>

      {showDistance && station.distance !== undefined && (
        <View style={styles.distanceBadge}>
          <Text style={styles.distanceText}>{station.distance.toFixed(1)} km</Text>
        </View>
      )}

      {!!station.brand && <Text style={styles.text}>{station.brand}</Text>}
      {!!station.address && <Text style={styles.text}>{station.address}</Text>}
      {!!station.city && <Text style={styles.text}>{station.city}</Text>}

      <View style={styles.statusLine}>
        <OpenStatus openingHours={station.opening_hours} size="small" />
      </View>

      <Text style={styles.subtitle}>Carburants disponibles</Text>
      <Text style={styles.text}>
        {fuels.length > 0 ? fuels.map(f => `• ${f}`).join('\n') : 'Non renseigné'}
      </Text>

      {station.fuels_estimated === 1 && (
        <Text style={styles.note}>
          À confirmer : carburants plafonnés vendus dans les stations de l'île
        </Text>
      )}

      {prices && (
        <>
          <Text style={styles.subtitle}>Plafonds officiels</Text>

          {station.gazole === 1 && (
            <Text style={styles.price}>
              Gazole : {formatPrice(prices.gazole)} €/L max.
            </Text>
          )}

          {(station.sp95 === 1 || station.sp98 === 1) && (
            <Text style={styles.price}>
              Supercarburant : {formatPrice(prices.supercarburant)} €/L max.
            </Text>
          )}

          {station.e10 === 1 && (
            <Text style={styles.price}>
              E10 : inclus dans le plafond supercarburant
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  callout: {
    width: 280,
    padding: 10,
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    color: C.title,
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
    color: C.dark,
  },

  statusLine: {
    marginTop: 4,
  },

  subtitle: {
    fontSize: 13,
    fontWeight: '800',
    color: C.dark,
    marginTop: 9,
    marginBottom: 4,
  },

  text: {
    fontSize: 12,
    color: '#555',
    marginBottom: 3,
  },

  note: {
    fontSize: 11,
    fontStyle: 'italic',
    color: C.subtle,
    marginBottom: 3,
  },

  price: {
    fontSize: 12,
    fontWeight: '700',
    color: C.dark,
    marginBottom: 3,
  },
});
