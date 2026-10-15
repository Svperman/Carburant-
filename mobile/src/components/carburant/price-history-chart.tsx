import { useMemo, useState } from 'react';
import {
  type GestureResponderEvent,
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import type { PriceHistoryPoint } from '@/types/carburant';
import { formatPrice } from '@/utils/format';

import { C, shared } from './shared-styles';

type FuelKey = 'gazole' | 'sp95' | 'butane';

const FUELS: { key: FuelKey; label: string; unit: string }[] = [
  { key: 'gazole', label: 'Gazole', unit: '€/L' },
  { key: 'sp95', label: 'Super', unit: '€/L' },
  { key: 'butane', label: 'Butane', unit: '€' },
];

const MONTHS_SHORT = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// "2026-10" → { short: "oct", long: "octobre 2026" }
function monthLabels(month: string) {
  const [year, m] = month.split('-').map(Number);
  return {
    short: MONTHS_SHORT[m - 1] ?? month,
    long: `${MONTHS_LONG[m - 1] ?? month} ${year}`,
    year,
  };
}

// Graduations "rondes" de l'axe vertical (ex : 1,20 / 1,40 / 1,60 ...)
function niceTicks(min: number, max: number, count = 4) {
  const span = max - min || 1;
  const steps = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10];
  const step = steps.find(s => span / s <= count) ?? 10;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) {
    ticks.push(Number(v.toFixed(2)));
  }
  return ticks;
}

// Dimensions du graphique
const HEIGHT = 200;
const PAD = { top: 16, right: 18, bottom: 28, left: 42 };

type Props = {
  history: PriceHistoryPoint[];
  loading: boolean;
  error: string;
};

// Section "Évolution des prix" : courbe mensuelle par carburant
export function PriceHistoryChart({ history, loading, error }: Props) {
  const [fuel, setFuel] = useState<FuelKey>('gazole');
  const [selected, setSelected] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const [showTable, setShowTable] = useState(false);

  const fuelInfo = FUELS.find(f => f.key === fuel)!;

  // Points du carburant choisi (on ignore les mois sans valeur)
  const points = useMemo(
    () =>
      history
        .filter(p => typeof p[fuel] === 'number')
        .map(p => ({ month: p.month, value: p[fuel] as number })),
    [history, fuel]
  );

  if (loading || error || points.length < 2) {
    return (
      <>
        <SectionHeader subtitle="" />
        <View style={shared.loadingCard}>
          <Text style={shared.emptyText}>
            {loading
              ? "Chargement de l'historique..."
              : error
                ? `Erreur : ${error}`
                : "Pas encore assez de relevés pour afficher l'évolution."}
          </Text>
        </View>
      </>
    );
  }

  const values = points.map(p => p.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const ticks = niceTicks(minValue, maxValue);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const tickStep = ticks.length > 1 ? ticks[1] - ticks[0] : 1;

  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * plotW;
  const y = (v: number) => PAD.top + (1 - (v - yMin) / (yMax - yMin || 1)) * plotH;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(' ');
  const areaPath =
    `${linePath} L${x(points.length - 1).toFixed(1)},${PAD.top + plotH} ` +
    `L${x(0).toFixed(1)},${PAD.top + plotH} Z`;

  // Une étiquette de mois sur deux si la place manque
  const labelEvery = Math.max(1, Math.ceil((points.length * 34) / plotW));

  const activeIndex = selected ?? points.length - 1;
  const active = points[activeIndex];
  const previous = points[activeIndex - 1];
  const delta = previous ? active.value - previous.value : null;

  const first = points[0];
  const last = points[points.length - 1];
  const totalDelta = last.value - first.value;
  const totalPercent = (totalDelta / first.value) * 100;

  // Touche ou glisse le doigt sur le graphique → mois le plus proche
  const selectAt = (event: GestureResponderEvent) => {
    const touchX = event.nativeEvent.locationX;
    const ratio = (touchX - PAD.left) / plotW;
    const index = Math.round(ratio * (points.length - 1));
    setSelected(Math.min(points.length - 1, Math.max(0, index)));
  };

  return (
    <>
      <SectionHeader
        subtitle={`${monthLabels(first.month).long} → ${monthLabels(last.month).long}`}
      />

      <View style={styles.card}>
        <View style={styles.tabs}>
          {FUELS.map(f => {
            const isActive = f.key === fuel;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => {
                  setFuel(f.key);
                  setSelected(null);
                }}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Valeur du mois sélectionné (le dernier par défaut) */}
        <View style={styles.readout}>
          <View>
            <Text style={styles.readoutMonth}>{monthLabels(active.month).long}</Text>
            <Text style={styles.readoutValue}>
              {formatPrice(active.value)}
              <Text style={styles.readoutUnit}> {fuelInfo.unit}</Text>
            </Text>
          </View>

          {delta !== null && (
            <Text style={styles.readoutDelta}>
              {delta > 0.001 ? '▲' : delta < -0.001 ? '▼' : '='}{' '}
              {delta >= 0 ? '+' : '−'}
              {formatPrice(Math.abs(delta))} € vs mois préc.
            </Text>
          )}
        </View>

        <View
          style={styles.chart}
          onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={selectAt}
          onResponderMove={selectAt}
          onResponderTerminationRequest={() => true}
          accessibilityLabel={`Courbe du prix ${fuelInfo.label} par mois`}
        >
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              {/* Grille et graduations */}
              {ticks.map(t => (
                <Line
                  key={`grid-${t}`}
                  x1={PAD.left}
                  x2={PAD.left + plotW}
                  y1={y(t)}
                  y2={y(t)}
                  stroke={C.border}
                  strokeWidth={1}
                />
              ))}
              {ticks.map(t => (
                <SvgText
                  key={`tick-${t}`}
                  x={PAD.left - 8}
                  y={y(t) + 4}
                  fontSize={11}
                  fill={C.subtle}
                  textAnchor="end"
                >
                  {tickStep >= 1 ? String(t) : formatPrice(t)}
                </SvgText>
              ))}

              {/* Mois */}
              {points.map((p, i) =>
                i % labelEvery === 0 || i === points.length - 1 ? (
                  <SvgText
                    key={`month-${p.month}`}
                    x={x(i)}
                    y={HEIGHT - 8}
                    fontSize={11}
                    fill={i === activeIndex ? C.title : C.subtle}
                    fontWeight={i === activeIndex ? '700' : '400'}
                    textAnchor="middle"
                  >
                    {monthLabels(p.month).short}
                  </SvgText>
                ) : null
              )}

              {/* Repère vertical du mois sélectionné */}
              <Line
                x1={x(activeIndex)}
                x2={x(activeIndex)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke={C.muted}
                strokeWidth={1}
              />

              {/* Courbe */}
              <Path d={areaPath} fill={C.dark} fillOpacity={0.08} />
              <Path
                d={linePath}
                fill="none"
                stroke={C.dark}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {points.map((p, i) => (
                <Circle
                  key={`dot-${p.month}`}
                  cx={x(i)}
                  cy={y(p.value)}
                  r={i === activeIndex ? 6 : 4}
                  fill={C.dark}
                  stroke={C.card}
                  strokeWidth={2}
                />
              ))}
            </Svg>
          )}
        </View>

        {/* Résumé de la période */}
        <View style={styles.stats}>
          <Stat label="Plus bas" value={`${formatPrice(minValue)} ${fuelInfo.unit}`} />
          <Stat label="Plus haut" value={`${formatPrice(maxValue)} ${fuelInfo.unit}`} />
          <Stat
            label="Sur la période"
            value={`${totalDelta >= 0 ? '+' : '−'}${Math.abs(totalPercent).toFixed(0)} %`}
          />
        </View>

        <TouchableOpacity onPress={() => setShowTable(v => !v)}>
          <Text style={styles.tableToggle}>
            {showTable ? 'Masquer le tableau' : 'Voir le tableau des prix'}
          </Text>
        </TouchableOpacity>

        {showTable && (
          <View style={styles.table}>
            <View style={styles.tableRow}>
              <Text style={[styles.tableHead, styles.tableMonth]}>Mois</Text>
              <Text style={styles.tableHead}>Gazole</Text>
              <Text style={styles.tableHead}>Super</Text>
              <Text style={styles.tableHead}>Butane</Text>
            </View>
            {[...history].reverse().map(p => (
              <View key={p.month} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.tableMonth]}>
                  {monthLabels(p.month).short} {monthLabels(p.month).year}
                </Text>
                <Text style={styles.tableCell}>{formatPrice(p.gazole)}</Text>
                <Text style={styles.tableCell}>{formatPrice(p.sp95)}</Text>
                <Text style={styles.tableCell}>{formatPrice(p.butane)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </>
  );
}

function SectionHeader({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={shared.sectionTitle}>Évolution des prix</Text>
      {!!subtitle && <Text style={shared.sectionSubtitle}>{subtitle}</Text>}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginTop: 28,
    marginBottom: 12,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 17,
    padding: 14,
  },

  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },

  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: C.background,
    alignItems: 'center',
  },

  tabActive: {
    backgroundColor: C.dark,
  },

  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },

  tabTextActive: {
    color: C.white,
  },

  readout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 6,
  },

  readoutMonth: {
    fontSize: 12,
    color: C.subtle,
    marginBottom: 2,
  },

  readoutValue: {
    fontSize: 26,
    fontWeight: '800',
    color: C.title,
  },

  readoutUnit: {
    fontSize: 14,
    fontWeight: '600',
  },

  readoutDelta: {
    fontSize: 12,
    fontWeight: '600',
    color: C.muted,
    marginBottom: 4,
  },

  chart: {
    height: HEIGHT,
    marginHorizontal: -4,
  },

  stats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
    marginTop: 6,
  },

  stat: {
    flex: 1,
  },

  statLabel: {
    fontSize: 11,
    color: C.subtle,
    marginBottom: 2,
  },

  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: C.title,
  },

  tableToggle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
    textDecorationLine: 'underline',
    marginTop: 12,
  },

  table: {
    marginTop: 10,
  },

  tableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  tableHead: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: C.text,
    textAlign: 'right',
  },

  tableCell: {
    flex: 1,
    fontSize: 13,
    color: C.text,
    textAlign: 'right',
  },

  tableMonth: {
    textAlign: 'left',
  },
});
