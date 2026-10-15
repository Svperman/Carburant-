import { StyleSheet, Text, View } from 'react-native';

import { C } from './shared-styles';

type Props = {
  stationCount: number;
};

// Titre "CARBURANT Réunion" + badge du nombre de stations
export function HomeHeader({ stationCount }: Props) {
  return (
    <>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>CARBURANT</Text>
          <Text style={styles.headerTitle}>Réunion</Text>
        </View>

        <View style={styles.stationBadge}>
          <Text style={styles.stationBadgeNumber}>{stationCount}</Text>
          <Text style={styles.stationBadgeText}>stations</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Trouvez une station-service rapidement autour de vous.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },

  logo: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    color: C.muted,
  },

  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: C.title,
    marginTop: 2,
  },

  stationBadge: {
    backgroundColor: C.dark,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 75,
  },

  stationBadgeNumber: {
    color: C.white,
    fontSize: 20,
    fontWeight: '800',
  },

  stationBadgeText: {
    color: '#DDD',
    fontSize: 11,
    marginTop: 1,
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: C.muted,
    marginBottom: 20,
    maxWidth: 300,
  },
});
