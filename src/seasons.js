export const SEASONS = Object.freeze([
  { id: 'autumn', label: 'Autumn', icon: 'leaf', forecast: 'Clear', fallback: 'spring' },
  { id: 'christmas', label: 'Winter', icon: 'snowflake', forecast: 'Snow', fallback: 'autumn' },
  { id: 'spring', label: 'Spring', icon: 'flower-2', forecast: 'Clear', fallback: 'summer' },
  { id: 'summer', label: 'Summer', icon: 'sun', forecast: 'Clear', fallback: 'summer' }
]);

export const SEASON_ORDER = Object.freeze(SEASONS.map(({ id }) => id));
export const DEFAULT_SEASON = 'autumn';

export function normalizeSeasonId(requested) {
  if (requested === 'winter') return 'christmas';
  return SEASON_ORDER.includes(requested) ? requested : DEFAULT_SEASON;
}

// If a seasonal presentation is unavailable on a device, move through these
// authored alternatives rather than leaving the player with a blank mode.
export function resolveSeason(requested, available = SEASON_ORDER) {
  const supported = new Set(available);
  let season = normalizeSeasonId(requested);
  const seen = new Set();
  while (!supported.has(season) && !seen.has(season)) {
    seen.add(season);
    season = SEASONS.find((entry) => entry.id === season)?.fallback || 'summer';
  }
  return supported.has(season) ? season : (available[0] || 'summer');
}
