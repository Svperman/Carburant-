import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DAY_NAMES, formatDay, getOpenStatus, isAlways24h, parseHours, todayIndex } from '@/utils/hours';

import { C } from './shared-styles';

// Couleurs réservées à l'état ouvert / fermé (toujours accompagnées du texte)
const OPEN = '#2F855A';
const CLOSED = '#C53030';

// Re-calcule l'état chaque minute (ex : passage de "Ouvert" à "Fermé")
export function useNow(intervalMs = 60000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

type StatusProps = {
  openingHours?: string | null;
  now?: Date;
  size?: 'small' | 'normal';
};

// Pastille "● Ouvert · ferme à 20h" / "● Fermé · ouvre à 6h"
export function OpenStatus({ openingHours, now, size = 'normal' }: StatusProps) {
  const week = parseHours(openingHours);

  if (!week) {
    return <Text style={[styles.unknown, size === 'small' && styles.small]}>Horaires non renseignés</Text>;
  }

  const status = getOpenStatus(week, now);

  return (
    <View style={styles.statusRow}>
      <View style={[styles.dot, { backgroundColor: status.open ? OPEN : CLOSED }]} />
      <Text style={[styles.statusText, size === 'small' && styles.small]}>{status.label}</Text>
    </View>
  );
}

// Tableau des horaires de la semaine, jour courant en gras
export function WeekHoursTable({ openingHours }: { openingHours?: string | null }) {
  const week = parseHours(openingHours);
  if (!week) return null;

  const today = todayIndex();

  if (isAlways24h(week)) {
    return (
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <Text style={[styles.tableDay, styles.today]}>Tous les jours</Text>
          <Text style={[styles.tableHours, styles.today]}>24h/24</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.table}>
      {week.map((day, index) => (
        <View key={DAY_NAMES[index]} style={styles.tableRow}>
          <Text style={[styles.tableDay, index === today && styles.today]}>{DAY_NAMES[index]}</Text>
          <Text style={[styles.tableHours, index === today && styles.today]}>{formatDay(day)}</Text>
        </View>
      ))}
    </View>
  );
}

export function isOpenNow(openingHours?: string | null, now = new Date()) {
  const week = parseHours(openingHours);
  return week ? getOpenStatus(week, now).open : false;
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },

  unknown: {
    fontSize: 13,
    fontStyle: 'italic',
    color: C.subtle,
  },

  small: {
    fontSize: 12,
  },

  table: {
    marginTop: 4,
  },

  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },

  tableDay: {
    fontSize: 13,
    color: C.muted,
  },

  tableHours: {
    fontSize: 13,
    color: C.text,
  },

  today: {
    fontWeight: '800',
    color: C.title,
  },
});
