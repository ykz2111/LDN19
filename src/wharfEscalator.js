import * as THREE from 'three';

// Metres along +s from the lower comb. Geometry and IK share the same
// phase, including the negative remainder on the descending flight.
export const stepsPerLane = 34, treadPitch = 12.6 / stepsPerLane;
export const railOffset = 2.86, railSegments = 36;
export const treadOffset = (time, speed) => THREE.MathUtils.euclideanModulo(time * speed, treadPitch);
export const treadTop = distance => Math.min(0, -4.92 + distance * .4);
export const advanceEscalators = dt => THREE.MathUtils.clamp(dt, 0, .1);

export function handrail(x, z) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, -4.18, -(z + 4.55)),
    new THREE.Vector3(x, -3.96, -(z + 4.85)),
    new THREE.Vector3(x, -3.92, -(z + 5.20)),
    new THREE.Vector3(x, .92, -(z + 17.30)),
    new THREE.Vector3(x, .96, -(z + 17.75)),
    new THREE.Vector3(x, .72, -(z + 18.02))
  ]);
}

// TubeGeometry samples by arc length. Interpolate the actual segments
// rather than assuming the long span between the newels is a straight line.
const rail = handrail(0, -5).getSpacedPoints(railSegments);
export function railY(distance) {
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1], b = rail[i];
    if (-b.z >= distance) return THREE.MathUtils.lerp(a.y, b.y, (distance + a.z) / (a.z - b.z));
  }
  return rail[railSegments].y;
}
