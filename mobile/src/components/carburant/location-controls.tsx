import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { C, shared } from './shared-styles';

type Props = {
  loading: boolean;
  error: string;
  nearbyMode: boolean;
  onFindNearby: () => void;
  onShowAll: () => void;
};

// Bouton "Stations autour de moi" + retour à toutes les stations
export function LocationControls({
  loading,
  error,
  nearbyMode,
  onFindNearby,
  onShowAll,
}: Props) {
  return (
    <>
      <TouchableOpacity
        style={styles.locationButton}
        onPress={onFindNearby}
        disabled={loading}
      >
        <Text style={styles.locationIcon}>◎</Text>

        <View style={styles.locationContent}>
          <Text style={styles.locationTitle}>
            {loading ? 'Localisation en cours...' : 'Stations autour de moi'}
          </Text>

          <Text style={styles.locationSubtitle}>
            Utiliser ma position actuelle
          </Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      {!!error && <Text style={[shared.emptyText, styles.error]}>{error}</Text>}

      {nearbyMode && (
        <TouchableOpacity style={styles.resetButton} onPress={onShowAll}>
          <Text style={styles.resetButtonText}>Voir toutes les stations</Text>
        </TouchableOpacity>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  locationButton: {
    minHeight: 68,
    backgroundColor: C.dark,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },

  locationIcon: {
    color: C.white,
    fontSize: 27,
    marginRight: 12,
  },

  locationContent: {
    flex: 1,
  },

  locationTitle: {
    color: C.white,
    fontSize: 16,
    fontWeight: '700',
  },

  locationSubtitle: {
    color: '#AAA',
    fontSize: 12,
    marginTop: 3,
  },

  arrow: {
    color: C.white,
    fontSize: 28,
    fontWeight: '300',
  },

  error: {
    marginBottom: 10,
    paddingHorizontal: 4,
  },

  resetButton: {
    height: 44,
    backgroundColor: C.card,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },

  resetButtonText: {
    color: C.dark,
    fontSize: 14,
    fontWeight: '700',
  },
});
