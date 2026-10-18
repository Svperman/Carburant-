/**
 * Horaires d'ouverture des stations.
 *
 * Format reçu de l'API (champ opening_hours, texte JSON) :
 * 7 jours du lundi au dimanche, chacun une liste de plages [ouverture, fermeture].
 *   []                     → fermé
 *   [["00:00","24:00"]]    → 24h/24
 *   [["06:00","26:00"]]    → de 6h à 2h du matin le lendemain
 */
export type DayHours = [string, string][];
export type WeekHours = DayHours[];

export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export function parseHours(raw: unknown): WeekHours | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const week = JSON.parse(raw);
    return Array.isArray(week) && week.length === 7 ? week : null;
  } catch {
    return null;
  }
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

// 330 → "5h30", 1200 → "20h", 1440 → "minuit"
function formatTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m === 0) return 'minuit';
  const h = Math.floor(m / 60);
  const min = m % 60;
  return min ? `${h}h${String(min).padStart(2, '0')}` : `${h}h`;
}

// Lundi = 0 … dimanche = 6
const dayIndex = (date: Date) => (date.getDay() + 6) % 7;

const is24h = (day: DayHours) =>
  day.length === 1 && day[0][0] === '00:00' && toMinutes(day[0][1]) >= 1440;

export const isAlways24h = (week: WeekHours) => week.every(is24h);

export type OpenStatus = {
  open: boolean;
  label: string; // "Ouvert · ferme à 20h", "Fermé · ouvre à 6h", "Ouvert 24h/24"
};

/**
 * Ouvert ou fermé à l'instant donné, et prochain changement.
 */
export function getOpenStatus(week: WeekHours, now = new Date()): OpenStatus {
  if (isAlways24h(week)) return { open: true, label: 'Ouvert 24h/24' };

  const today = dayIndex(now);
  const minutes = now.getHours() * 60 + now.getMinutes();

  // Plages ouvertes en ce moment : celles d'aujourd'hui, et celles d'hier
  // qui débordent après minuit (ex : 06:00-26:00)
  const yesterday = (today + 6) % 7;
  const current = [
    ...week[today].map(([a, b]) => [toMinutes(a), toMinutes(b)]),
    ...week[yesterday].map(([a, b]) => [toMinutes(a) - 1440, toMinutes(b) - 1440]),
  ].find(([a, b]) => minutes >= a && minutes < b);

  if (current) {
    const closesAt = current[1];
    // Fermeture à minuit mais réouverture immédiate le lendemain : pas de vraie fermeture
    const tomorrow = week[(today + 1) % 7];
    if (closesAt >= 1440 && tomorrow.some(([a]) => a === '00:00')) {
      return { open: true, label: 'Ouvert · 24h/24' };
    }
    return { open: true, label: `Ouvert · ferme à ${formatTime(closesAt)}` };
  }

  // Prochaine ouverture (aujourd'hui plus tard, ou un des jours suivants)
  for (let offset = 0; offset < 7; offset++) {
    const day = (today + offset) % 7;
    const next = week[day]
      .map(([a]) => toMinutes(a))
      .filter(start => offset > 0 || start > minutes)
      .sort((x, y) => x - y)[0];

    if (next !== undefined) {
      const when =
        offset === 0 ? '' : offset === 1 ? 'demain ' : `${DAY_NAMES[day].toLowerCase()} `;
      return { open: false, label: `Fermé · ouvre ${when}à ${formatTime(next)}` };
    }
  }

  return { open: false, label: 'Fermé' };
}

// Texte d'une journée : "5h – 20h", "6h – 12h, 13h30 – 19h", "24h/24", "Fermé"
export function formatDay(day: DayHours): string {
  if (day.length === 0) return 'Fermé';
  if (is24h(day)) return '24h/24';
  return day.map(([a, b]) => `${formatTime(toMinutes(a))} – ${formatTime(toMinutes(b))}`).join(', ');
}

export const todayIndex = () => dayIndex(new Date());
