// Affiche un prix avec 2 décimales et une virgule ("1,69"), ou "—" si absent
export function formatPrice(value: unknown): string {
  const n = typeof value === 'number' ? value : Number(value);
  if (value === null || value === undefined || Number.isNaN(n)) {
    return '—';
  }
  return n.toFixed(2).replace('.', ',');
}

const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

// "01/10/2026" ou "2026-10-01" → "octobre 2026"
export function formatPeriod(
  fuel: { date_validity?: string; date?: string } | null
): string {
  const raw = fuel?.date_validity || fuel?.date || '';
  let match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) return `${MONTHS[Number(match[2]) - 1]} ${match[3]}`;
  match = raw.match(/^(\d{4})-(\d{2})/);
  if (match) return `${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
  return '';
}
