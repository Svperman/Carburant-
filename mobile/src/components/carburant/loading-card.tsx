import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { C, shared } from './shared-styles';

// Au-delà, on prévient que le serveur gratuit est en train de se réveiller
const SLOW_AFTER_MS = 5000;

type Props = {
  label: string;
};

// Carte de chargement avec indicateur, et explication si l'attente se prolonge
export function LoadingCard({ label }: Props) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={shared.loadingCard} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.row}>
        <ActivityIndicator size="small" color={C.muted} />
        <Text style={shared.emptyText}>{label}</Text>
      </View>
      {slow && (
        <Text style={styles.hint}>
          Le serveur gratuit se réveille, cela peut prendre jusqu'à une minute.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  hint: {
    fontSize: 12,
    color: C.subtle,
    textAlign: 'center',
    marginTop: 8,
  },
});
