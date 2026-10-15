import type { Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';

import type { FuelPrices, Station } from '@/types/carburant';
import { REUNION_REGION } from '@/utils/geo';

import { C } from './shared-styles';
import { StationCallout } from './station-callout';

type Props = {
  mapRef: Ref<MapView>;
  stations: Station[];
  totalCount: number;
  prices: FuelPrices | null;
  nearbyMode: boolean;
  onSelectStation: (station: Station) => void;
};

// Carte des stations-service avec un marqueur par station
export function StationsMap({
  mapRef,
  stations,
  totalCount,
  prices,
  nearbyMode,
  onSelectStation,
}: Props) {
  return (
    <View style={styles.mapContainer}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={REUNION_REGION}
        showsUserLocation
        showsMyLocationButton
      >
        {stations.map(station => (
          <Marker
            key={station.station_id}
            coordinate={{
              latitude: Number(station.latitude),
              longitude: Number(station.longitude),
            }}
            onPress={() => onSelectStation(station)}
          >
            <Callout>
              <StationCallout
                station={station}
                prices={prices}
                showDistance={nearbyMode}
              />
            </Callout>
          </Marker>
        ))}
      </MapView>

      <View style={styles.overlay}>
        <Text style={styles.overlayText}>
          {nearbyMode
            ? 'Stations les plus proches'
            : `${totalCount} stations à La Réunion`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
  },

  map: {
    width: '100%',
    height: 500,
  },

  overlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: C.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  overlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.dark,
  },
});
