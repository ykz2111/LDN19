// Contemporary OSM topology (way 664042713), adapted to the Wembley local frame.
// The channel width, bed, and Bridge Road culvert are illustrative, not surveyed.
export const WEALDSTONE_BROOK = {
  osmWay: '664042713',
  points: [[209,-38],[186,-22],[169,-9],[141,16],[124,26],[98,41],[90,55],[90,65]],
  waterWidth: 3.6,
  bankWidth: 4.8,
  waterY: -0.42
};

// The stream passes beneath the raised Bridge Road deck here; the rectangular
// opening is only a terrain/collision exception for this existing crossing.
export const BROOK_BRIDGE_CROSSING = { x0: 164, x1: 192, s0: -27, s1: -8 };

export function brookCrossingAt(x, s) {
  const c = BROOK_BRIDGE_CROSSING;
  return x >= c.x0 && x <= c.x1 && s >= c.s0 && s <= c.s1;
}

export function distanceToPolyline(x, s, points) {
  let nearest = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax,as] = points[i-1], [bx,bs] = points[i];
    const dx = bx-ax, ds = bs-as, lenSq = dx*dx+ds*ds;
    const t = lenSq ? Math.max(0, Math.min(1, ((x-ax)*dx+(s-as)*ds)/lenSq)) : 0;
    nearest = Math.min(nearest, Math.hypot(x-ax-t*dx, s-as-t*ds));
  }
  return nearest;
}

export function brookAt(x, s) {
  return distanceToPolyline(x,s,WEALDSTONE_BROOK.points) <= WEALDSTONE_BROOK.waterWidth * 0.5;
}

export function brookBlockedAt(x, s) {
  if (brookCrossingAt(x, s)) return false;
  return distanceToPolyline(x,s,WEALDSTONE_BROOK.points) <= WEALDSTONE_BROOK.bankWidth * 0.5;
}

// The terrain mesh uses a relative local datum, not Ordnance Datum elevations.
// Brent's 86 m Barn Hill figure is official; the marker and rendered relief are
// approximate. The Wembley Hill Road ridge is a broad estimated silhouette.
export const WEMBLEY_HILLS = {
  barnHill: { x: -240, s: -1570, officialElevation: 86, rise: 48, radiusX: 190, radiusS: 230 },
  wembleyHillRoad: { points: [[754,383],[855,110]], estimatedElevation: 65, rise: 35, radius: 210 }
};
