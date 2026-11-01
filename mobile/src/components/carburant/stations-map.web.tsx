import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type MapView from 'react-native-maps';

import type { FuelPrices, Station } from '@/types/carburant';
import { REUNION_REGION } from '@/utils/geo';

import { C } from './shared-styles';

type Props = {
  mapRef: Ref<MapView>;
  stations: Station[];
  totalCount: number;
  prices: FuelPrices | null;
  nearbyMode: boolean;
  onSelectStation: (station: Station) => void;
};

type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

// Zoom Leaflet approché à partir de l'écart en latitude (react-native-maps)
function zoomFromDelta(latitudeDelta: number) {
  return Math.max(8, Math.min(17, Math.round(Math.log2(360 / latitudeDelta))));
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] as string
  ));
}

function formatPrice(value: number | null | undefined) {
  return value == null ? null : `${value.toFixed(2).replace('.', ',')} €/L`;
}

// Contenu de la bulle d'une station (HTML simple, comme le Callout de l'appli mobile)
function popupHtml(station: Station, prices: FuelPrices | null, showDistance: boolean) {
  const name = escapeHtml(station.name || station.brand || 'Station');
  const address = escapeHtml([station.address, station.city].filter(Boolean).join(', '));
  const lines: string[] = [];
  if (station.gazole && prices?.gazole != null) lines.push(`Gazole · ${formatPrice(prices.gazole)}`);
  if (station.sp95 && prices?.supercarburant != null) lines.push(`SP95 · ${formatPrice(prices.supercarburant)}`);
  const distance =
    showDistance && station.distance != null
      ? `<div style="color:#666;margin-top:4px">à ${station.distance.toFixed(1).replace('.', ',')} km</div>`
      : '';
  const route = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`;

  return `
    <div style="font-family:system-ui,sans-serif;min-width:180px">
      <div style="font-weight:700;font-size:14px;color:#171717">${name}</div>
      ${address ? `<div style="color:#666;font-size:12px;margin-top:2px">${address}</div>` : ''}
      ${lines.map(l => `<div style="font-size:13px;margin-top:4px">${l}</div>`).join('')}
      ${distance}
      <a href="${route}" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;font-weight:600;color:#1D6FD8">Itinéraire ›</a>
    </div>`;
}

/**
 * Version web (ordinateur) de la carte des stations : carte interactive Leaflet
 * avec le fond OpenStreetMap (gratuit, sans clé). Même rôle que la carte
 * react-native-maps de l'appli mobile, qui n'existe pas dans le navigateur.
 */
export function StationsMap({
  mapRef,
  stations,
  totalCount,
  prices,
  nearbyMode,
  onSelectStation,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);

  // Création de la carte (une seule fois)
  useEffect(() => {
    if (!containerRef.current || mapInstance.current) return;

    const map = L.map(containerRef.current, { scrollWheelZoom: true }).setView(
      [REUNION_REGION.latitude, REUNION_REGION.longitude],
      zoomFromDelta(REUNION_REGION.latitudeDelta)
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; contributeurs OpenStreetMap',
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);
    mapInstance.current = map;

    // La carte est créée avant que la mise en page soit finie : on recalcule sa taille
    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapInstance.current = null;
      markersLayer.current = null;
    };
  }, []);

  // Même API que react-native-maps pour la page d'accueil (bouton « autour de moi »)
  useImperativeHandle(
    mapRef,
    () =>
      ({
        animateToRegion: (region: Region) => {
          mapInstance.current?.flyTo(
            [region.latitude, region.longitude],
            zoomFromDelta(region.latitudeDelta),
            { duration: 1 }
          );
        },
      }) as unknown as MapView,
    []
  );

  // Marqueurs des stations
  useEffect(() => {
    const layer = markersLayer.current;
    if (!layer) return;
    layer.clearLayers();

    for (const station of stations) {
      const latitude = Number(station.latitude);
      const longitude = Number(station.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;

      L.circleMarker([latitude, longitude], {
        radius: 7,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#222222',
        fillOpacity: 0.9,
      })
        .bindPopup(popupHtml(station, prices, nearbyMode))
        .on('click', () => onSelectStation(station))
        .addTo(layer);
    }
  }, [stations, prices, nearbyMode, onSelectStation]);

  return (
    <View style={styles.mapContainer}>
      <div ref={containerRef} style={{ width: '100%', height: 500 }} />

      <View style={styles.overlay} pointerEvents="none">
        <Text style={styles.overlayText}>
          {nearbyMode ? 'Stations les plus proches' : `${totalCount} stations à La Réunion`}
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

  overlay: {
    position: 'absolute',
    top: 12,
    left: 56,
    zIndex: 1000,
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
