import { StyleSheet, Text, View } from 'react-native';

import type { FuelData } from '@/types/carburant';
import { formatPeriod, formatPrice } from '@/utils/format';

import { C, shared } from './shared-styles';

type Props = {
  fuel: FuelData | null;
  loading: boolean;
  error: string;
};

// Section "Prix maximums officiels" : gazole, super, butane
export function PriceSection({ fuel, loading, error }: Props) {
  const period = formatPeriod(fuel);

  return (
    <>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={shared.sectionTitle}>Prix maximums officiels</Text>
          <Text style={shared.sectionSubtitle}>
            {period ? `Arrêté préfectoral • ${period}` : 'Arrêté préfectoral'}
          </Text>
        </View>

        {!!fuel?.date_validity && (
          <Text style={styles.dateText}>Depuis le {fuel.date_validity}</Text>
        )}
      </View>

      {loading ? (
        <View style={shared.loadingCard}>
          <Text style={shared.emptyText}>Chargement des prix...</Text>
        </View>
      ) : error ? (
        <View style={shared.loadingCard}>
          <Text style={shared.emptyText}>Erreur : {error}</Text>
        </View>
      ) : fuel ? (
        <View style={styles.pricesContainer}>
          <PriceCard
            label="GAZOLE"
            price={fuel.prices.gazole}
            unit="€/L"
            variation={fuel.variation_gazole}
          />
          <PriceCard
            label="SUPER"
            price={fuel.prices.supercarburant}
            unit="€/L"
            variation={fuel.variation_sp95}
          />
          <PriceCard
            label="BUTANE"
            price={fuel.prices.butane}
            unit="€"
            variation={fuel.variation_butane}
          />
        </View>
      ) : (
        <View style={shared.loadingCard}>
          <Text style={shared.emptyText}>Impossible de récupérer les prix.</Text>
        </View>
      )}
    </>
  );
}

type PriceCardProps = {
  label: string;
  price: number | null;
  unit: string;
  variation?: string;
};

function PriceCard({ label, price, unit, variation }: PriceCardProps) {
  return (
    <View style={styles.priceCard}>
      <Text style={styles.priceFuel}>{label}</Text>

      <Text style={styles.priceValue}>
        {formatPrice(price)}
        <Text style={styles.priceUnit}> {unit}</Text>
      </Text>

      {!!variation && <Text style={styles.variation}>{variation}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 28,
    marginBottom: 12,
  },

  dateText: {
    fontSize: 12,
    color: C.subtle,
  },

  pricesContainer: {
    flexDirection: 'row',
    gap: 10,
  },

  priceCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 17,
    padding: 14,
    minHeight: 116,
  },

  priceFuel: {
    fontSize: 11,
    fontWeight: '800',
    color: C.subtle,
    letterSpacing: 0.7,
    marginBottom: 8,
  },

  priceValue: {
    fontSize: 23,
    fontWeight: '800',
    color: C.title,
  },

  priceUnit: {
    fontSize: 13,
    fontWeight: '600',
  },

  variation: {
    fontSize: 11,
    color: C.subtle,
    marginTop: 7,
  },
});
