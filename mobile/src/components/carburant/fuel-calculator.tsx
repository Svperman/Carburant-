import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import type { FuelPrices } from '@/types/carburant';
import { formatPrice } from '@/utils/format';

import { C, shared } from './shared-styles';

type Mode = 'euros' | 'litres';
type CalculatorFuel = 'Gazole' | 'SP95';

type Props = {
  prices: FuelPrices | null;
};

// Calculateur de plein : euros → litres ou litres → euros
export function FuelCalculator({ prices }: Props) {
  const [mode, setMode] = useState<Mode>('euros');
  const [fuelType, setFuelType] = useState<CalculatorFuel>('Gazole');
  const [input, setInput] = useState('');

  const price =
    fuelType === 'Gazole'
      ? prices?.gazole ?? null
      : prices?.supercarburant ?? null;

  const value = Number(input.replace(',', '.'));
  const result =
    value > 0 && price
      ? mode === 'euros'
        ? { value: value / price, unit: 'L' }
        : { value: value * price, unit: '€' }
      : null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Calculateur de plein</Text>

      <View style={styles.row}>
        <Toggle
          label="€ → Litres"
          active={mode === 'euros'}
          onPress={() => setMode('euros')}
          variant="mode"
        />
        <Toggle
          label="Litres → €"
          active={mode === 'litres'}
          onPress={() => setMode('litres')}
          variant="mode"
        />
      </View>

      <View style={styles.row}>
        <Toggle
          label={`Gazole · ${formatPrice(prices?.gazole)} €`}
          active={fuelType === 'Gazole'}
          onPress={() => setFuelType('Gazole')}
          variant="fuel"
        />
        <Toggle
          label={`Super · ${formatPrice(prices?.supercarburant)} €`}
          active={fuelType === 'SP95'}
          onPress={() => setFuelType('SP95')}
          variant="fuel"
        />
      </View>

      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        keyboardType="decimal-pad"
        placeholder={mode === 'euros' ? 'Montant en euros' : 'Nombre de litres'}
      />

      {result !== null && (
        <View style={styles.result}>
          <Text style={styles.resultLabel}>Résultat</Text>
          <Text style={styles.resultValue}>
            {formatPrice(result.value)} {result.unit}
          </Text>
        </View>
      )}

      {!price && input.length > 0 && (
        <Text style={shared.emptyText}>
          Prix indisponible : connexion au serveur nécessaire.
        </Text>
      )}
    </View>
  );
}

type ToggleProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  variant: 'mode' | 'fuel';
};

function Toggle({ label, active, onPress, variant }: ToggleProps) {
  const isMode = variant === 'mode';

  return (
    <TouchableOpacity
      style={[
        isMode ? styles.modeButton : styles.fuelButton,
        active && (isMode ? styles.modeActive : styles.fuelActive),
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          isMode ? styles.modeText : styles.fuelText,
          active && (isMode ? styles.modeTextActive : styles.fuelTextActive),
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    padding: 16,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },

  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },

  modeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.background,
    alignItems: 'center',
  },

  modeActive: {
    backgroundColor: C.dark,
  },

  modeText: {
    fontSize: 13,
    fontWeight: '700',
  },

  modeTextActive: {
    color: C.white,
  },

  fuelButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: C.background,
    alignItems: 'center',
  },

  fuelActive: {
    backgroundColor: C.border,
    borderWidth: 1,
    borderColor: C.dark,
  },

  fuelText: {
    fontSize: 12,
    fontWeight: '600',
  },

  fuelTextActive: {
    fontWeight: '800',
  },

  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D8D5CA',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: '#FAFAF7',
  },

  result: {
    marginTop: 12,
    padding: 14,
    borderRadius: 10,
    backgroundColor: C.background,
    alignItems: 'center',
  },

  resultLabel: {
    fontSize: 12,
    color: C.muted,
    marginBottom: 4,
  },

  resultValue: {
    fontSize: 24,
    fontWeight: '800',
  },
});
