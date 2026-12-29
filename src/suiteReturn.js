// Door poses are lobby-local; the player's view already uses world yaw.
export function suiteReturn({x,s,rot}, door, view) {
  if (!door) return {x,s,yaw:view.yaw,pitch:view.pitch};
  const pose = door.returnPose;
  return {x:pose.x,s:pose.s,yaw:(pose.yaw ?? 0)-rot,pitch:-.08};
}
