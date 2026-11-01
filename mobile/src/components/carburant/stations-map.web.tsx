import type { Ref } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type MapView from 'react-native-maps';

import type { FuelPrices, Station } from '@/types/carburant';

import { C } from './shared-styles';

type Props = {
  mapRef: Ref<MapView>;
  stations: Station[];
  totalCount: number;
  prices: FuelPrices | null;
  nearbyMode: boolean;
  onSelectStation: (station: Station) => void;
};

/**
 * Version web : react-native-maps n'existe pas dans le navigateur.
 * On affiche la liste des stations, avec un lien vers Google Maps.
 */
export function StationsMap({ stations, totalCount, nearbyMode, onSelectStation }: Props) {
  const visible = stations.slice(0, 30);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {nearbyMode ? 'Stations proches' : 'Stations-service'} · {stations.length}/{totalCount}
      </Text>
      <Text style={styles.hint}>La carte interactive est disponible dans l'appli mobile.</Text>

      <ScrollView style={styles.list} nestedScrollEnabled>
        {visible.map(station => (
          <Pressable
            key={station.station_id}
            style={styles.row}
            onPress={() => onSelectStation(station)}
          >
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {station.name || station.brand || 'Station'}
              </Text>
              <Text style={styles.address} numberOfLines={1}>
                {[station.address, station.city].filter(Boolean).join(', ')}
              </Text>
            </View>
            {station.latitude != null && station.longitude != null ? (
              <Text
                style={styles.link}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${station.latitude},${station.longitude}`
                  )
                }
              >
                Itinéraire
              </Text>
            ) : null}
          </Pressable>
        ))}
        {stations.length > visible.length ? (
          <Text style={styles.more}>+ {stations.length - visible.length} autres stations</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 16,
  },
  title: { fontSize: 16, fontWeight: '700', color: C.title },
  hint: { fontSize: 12, color: C.muted, marginTop: 2, marginBottom: 10 },
  list: { maxHeight: 340 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
    gap: 10,
  },
  rowText: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: C.text },
  address: { fontSize: 12, color: C.subtle, marginTop: 2 },
  link: { fontSize: 13, fontWeight: '600', color: '#1D6FD8' },
  more: { fontSize: 12, color: C.muted, textAlign: 'center', paddingVertical: 10 },
});
