// Every sound the game plays, by name.
//
// The SOUNDS catalogue stays a set of plain object literals so the game's
// audio manifest can be audited without running the renderer. MP3 files are
// decoded through Web Audio and routed through a small bus graph (ui, sfx,
// ambience, radio, voice, music). A failed decode stays silent: there is no
// synthesized fallback left in the runtime.
//
//   kind        'buffer' (real audio file)
//   volume      0-1 gain layered on top of the bus gain
//   src         project-relative path to an audio file
//   loop        whether it loops
//   bus         which mix bus receives it

import * as THREE from 'three';
import { FOOTSTEP_SETTINGS, pickFootstep } from './soundPools.js';

export const SOUNDS = {
  // UI button press
  'click': { kind: 'buffer', src: 'assets/audio/sfx/ui/click.mp3', volume: 0.5, bus: 'ui' },
  // Success chime / tour complete
  'complete': { kind: 'buffer', src: 'assets/audio/sfx/ui/complete.mp3', volume: 0.55, bus: 'ui' },
  // Denied action: soft wooden knock
  'deny': { kind: 'buffer', src: 'assets/audio/sfx/ui/deny.mp3', volume: 0.45, bus: 'ui' },
  // Legacy door-open alias (exterior glass door)
  'doorOpen': { kind: 'buffer', src: 'assets/audio/sfx/door/door-exterior.mp3', volume: 0.5, bus: 'sfx' },
  // Legacy door-close alias (interior door)
  'doorClose': { kind: 'buffer', src: 'assets/audio/sfx/door/door-interior.mp3', volume: 0.5, bus: 'sfx' },
  'doorExterior': { kind: 'buffer', src: 'assets/audio/sfx/door/door-exterior.mp3', volume: 0.5, bus: 'sfx' },
  'doorInterior': { kind: 'buffer', src: 'assets/audio/sfx/door/door-interior.mp3', volume: 0.45, bus: 'sfx' },
  'doorHeavy': { kind: 'buffer', src: 'assets/audio/sfx/door/door-heavy.mp3', volume: 0.55, bus: 'sfx' },
  'liftDoorOpen': { kind: 'buffer', src: 'assets/audio/sfx/lift/lift-door-open.mp3', volume: 0.45, bus: 'sfx' },
  'liftDoorClose': { kind: 'buffer', src: 'assets/audio/sfx/lift/lift-door-close.mp3', volume: 0.5, bus: 'sfx' },
  'liftDing': { kind: 'buffer', src: 'assets/audio/sfx/lift/lift-ding.mp3', volume: 0.4, bus: 'sfx' },
  'liftMotor': { kind: 'buffer', src: 'assets/audio/sfx/lift/lift-motor.mp3', volume: 0.45, bus: 'sfx' },
  'gateClack': { kind: 'buffer', src: 'assets/audio/sfx/transit/gate-clack.mp3', volume: 0.45, bus: 'sfx' },
  'gateBeep': { kind: 'buffer', src: 'assets/audio/sfx/transit/gate-beep.mp3', volume: 0.35, bus: 'sfx' },
  'mount': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/mount.mp3', volume: 0.45, bus: 'sfx' },
  'dismount': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/dismount.mp3', volume: 0.4, bus: 'sfx' },
  'mountScooter': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/mount-scooter.mp3', volume: 0.4, bus: 'sfx' },
  'dismountScooter': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/dismount-scooter.mp3', volume: 0.38, bus: 'sfx' },
  'carDoor': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/car-door.mp3', volume: 0.5, bus: 'sfx' },
  'bikeFreewheel': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/bike-freewheel.mp3', volume: 0.28, bus: 'sfx', loop: true },
  'scooterWhirr': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/scooter-whirr.mp3', volume: 0.2, bus: 'sfx', loop: true },
  'carIdle': { kind: 'buffer', src: 'assets/audio/sfx/vehicle/car-idle.mp3', volume: 0.25, bus: 'sfx', loop: true },
  'escalatorHum': { kind: 'buffer', src: 'assets/audio/sfx/lift/escalator-hum.mp3', volume: 0.24, bus: 'sfx', loop: true },
  'teleport': { kind: 'buffer', src: 'assets/audio/sfx/movement/teleport.mp3', volume: 0.5, bus: 'sfx' },
  'sleep': { kind: 'buffer', src: 'assets/audio/sfx/movement/sleep.mp3', volume: 0.35, bus: 'sfx' },
  'wake': { kind: 'buffer', src: 'assets/audio/sfx/movement/wake.mp3', volume: 0.4, bus: 'sfx' },
  'weather': { kind: 'buffer', src: 'assets/audio/sfx/weather/weather.mp3', volume: 0.3, bus: 'sfx' },
  'evening': { kind: 'buffer', src: 'assets/audio/sfx/weather/evening.mp3', volume: 0.3, bus: 'sfx' },
  'rainSwell': { kind: 'buffer', src: 'assets/audio/sfx/weather/weather.mp3', volume: 0.32, bus: 'sfx' },
  'windSwell': { kind: 'buffer', src: 'assets/audio/sfx/weather/wind.mp3', volume: 0.3, bus: 'sfx' },
  'eveningHush': { kind: 'buffer', src: 'assets/audio/sfx/weather/evening.mp3', volume: 0.32, bus: 'sfx' },
  'trainDoorOpen': { kind: 'buffer', src: 'assets/audio/sfx/transit/train-door-open.mp3', volume: 0.5, bus: 'sfx' },
  'trainDoorClose': { kind: 'buffer', src: 'assets/audio/sfx/transit/train-door-close.mp3', volume: 0.55, bus: 'sfx' },
  'trainChime': { kind: 'buffer', src: 'assets/audio/sfx/transit/train-chime.mp3', volume: 0.45, bus: 'sfx' },
  'trainBrake': { kind: 'buffer', src: 'assets/audio/sfx/transit/train-brake.mp3', volume: 0.55, bus: 'sfx' },
  'railJoint': { kind: 'buffer', src: 'assets/audio/sfx/transit/rail-joint.mp3', volume: 0.35, bus: 'sfx' },
  'traction1996': { kind: 'buffer', src: 'assets/audio/sfx/transit/traction-1996.mp3', volume: 0.3, bus: 'sfx', loop: true },
  'tractionS8': { kind: 'buffer', src: 'assets/audio/sfx/transit/traction-s8.mp3', volume: 0.26, bus: 'sfx', loop: true },
  'buskerTipCoin': { kind: 'buffer', src: 'assets/audio/sfx/transit/busker-tip-coin.mp3', volume: 0.5, bus: 'sfx' },
  'buskerReply-wembley': { kind: 'buffer', src: 'assets/audio/npc/buskers/wembley.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-baker': { kind: 'buffer', src: 'assets/audio/npc/buskers/baker.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-green-park': { kind: 'buffer', src: 'assets/audio/npc/buskers/green-park.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-westminster': { kind: 'buffer', src: 'assets/audio/npc/buskers/westminster.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-waterloo': { kind: 'buffer', src: 'assets/audio/npc/buskers/waterloo.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-southwark': { kind: 'buffer', src: 'assets/audio/npc/buskers/southwark.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-london-bridge': { kind: 'buffer', src: 'assets/audio/npc/buskers/london-bridge.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-canary-wharf': { kind: 'buffer', src: 'assets/audio/npc/buskers/canary-wharf.mp3', volume: 0.8, bus: 'voice' },
  'buskerReply-north-greenwich': { kind: 'buffer', src: 'assets/audio/npc/buskers/north-greenwich.mp3', volume: 0.8, bus: 'voice' },
  // Layered ambience beds
  'ambient-street': { kind: 'buffer', src: 'assets/audio/ambience/street/city.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-station': { kind: 'buffer', src: 'assets/audio/ambience/station/hall.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-platform': { kind: 'buffer', src: 'assets/audio/ambience/platform/deep.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-train': { kind: 'buffer', src: 'assets/audio/ambience/train/carriage.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-lobby': { kind: 'buffer', src: 'assets/audio/ambience/interior/hall.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-courtyard': { kind: 'buffer', src: 'assets/audio/ambience/courtyard/quiet.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-suite': { kind: 'buffer', src: 'assets/audio/ambience/suite/quiet.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-thames': { kind: 'buffer', src: 'assets/audio/ambience/thames/river.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-park': { kind: 'buffer', src: 'assets/audio/ambience/park/birds.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-hall': { kind: 'buffer', src: 'assets/audio/ambience/interior/hall.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-hotel': { kind: 'buffer', src: 'assets/audio/ambience/interior/hotel.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-theatre': { kind: 'buffer', src: 'assets/audio/ambience/interior/theatre.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-gallery': { kind: 'buffer', src: 'assets/audio/ambience/interior/gallery.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-retail': { kind: 'buffer', src: 'assets/audio/ambience/interior/retail.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-student': { kind: 'buffer', src: 'assets/audio/ambience/interior/student.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-boxpark': { kind: 'buffer', src: 'assets/audio/ambience/boxpark/foodhall.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-market': { kind: 'buffer', src: 'assets/audio/ambience/market/market.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-outlet': { kind: 'buffer', src: 'assets/audio/ambience/outlet/mall.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-wharf': { kind: 'buffer', src: 'assets/audio/ambience/wharf/plaza.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-stadium': { kind: 'buffer', src: 'assets/audio/ambience/stadium/crowd.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-o2': { kind: 'buffer', src: 'assets/audio/ambience/o2/arena.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-airport': { kind: 'buffer', src: 'assets/audio/ambience/airport/terminal.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-arena': { kind: 'buffer', src: 'assets/audio/ambience/arena/concourse.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-library': { kind: 'buffer', src: 'assets/audio/ambience/library/reading-room.mp3', volume: 0.8, bus: 'ambience', loop: true },
  'ambient-dining': { kind: 'buffer', src: 'assets/audio/ambience/dining/cafe.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-outlet-avenue': { kind: 'buffer', src: 'assets/audio/ambience/outlet/avenue.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-campus': { kind: 'buffer', src: 'assets/audio/ambience/campus/fields.mp3', volume: 0.9, bus: 'ambience', loop: true },
  'ambient-rail-shed': { kind: 'buffer', src: 'assets/audio/ambience/station/rail-shed.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-wharf-mall': { kind: 'buffer', src: 'assets/audio/ambience/wharf/mall.mp3', volume: 0.85, bus: 'ambience', loop: true },
  'ambient-rain': { kind: 'buffer', src: 'assets/audio/ambience/weather/rain.mp3', volume: 0.75, bus: 'ambience', loop: true },
  'ambient-rain-roof': { kind: 'buffer', src: 'assets/audio/ambience/weather/rain-roof.mp3', volume: 0.72, bus: 'ambience', loop: true },
  'ambient-wind': { kind: 'buffer', src: 'assets/audio/ambience/weather/wind.mp3', volume: 0.7, bus: 'ambience', loop: true },
  'ambient-evening': { kind: 'buffer', src: 'assets/audio/ambience/weather/evening.mp3', volume: 0.7, bus: 'ambience', loop: true },
  // Occasional spatial ambience spots
  'spot-taxi': { kind: 'buffer', src: 'assets/audio/sfx/spot/taxi-pass.mp3', volume: 0.55, bus: 'sfx' },
  'spot-siren': { kind: 'buffer', src: 'assets/audio/sfx/spot/siren.mp3', volume: 0.55, bus: 'sfx' },
  'spot-plane': { kind: 'buffer', src: 'assets/audio/sfx/spot/plane.mp3', volume: 0.55, bus: 'sfx' },
  'spot-crowd': { kind: 'buffer', src: 'assets/audio/sfx/spot/crowd.mp3', volume: 0.55, bus: 'sfx' },
  'spot-pigeon': { kind: 'buffer', src: 'assets/audio/sfx/spot/pigeon.mp3', volume: 0.55, bus: 'sfx' },
  'spot-gull': { kind: 'buffer', src: 'assets/audio/sfx/spot/gull.mp3', volume: 0.55, bus: 'sfx' },
  'spot-boat': { kind: 'buffer', src: 'assets/audio/sfx/spot/boat.mp3', volume: 0.55, bus: 'sfx' },
  'spot-bridge': { kind: 'buffer', src: 'assets/audio/sfx/spot/bridge.mp3', volume: 0.55, bus: 'sfx' },
  'spot-waterfowl': { kind: 'buffer', src: 'assets/audio/sfx/spot/waterfowl.mp3', volume: 0.55, bus: 'sfx' },
  'spot-creak': { kind: 'buffer', src: 'assets/audio/sfx/spot/creak.mp3', volume: 0.55, bus: 'sfx' },
  'spot-door': { kind: 'buffer', src: 'assets/audio/sfx/spot/door.mp3', volume: 0.55, bus: 'sfx' },
  'spot-till': { kind: 'buffer', src: 'assets/audio/sfx/spot/till.mp3', volume: 0.55, bus: 'sfx' },
  'spot-cutlery': { kind: 'buffer', src: 'assets/audio/sfx/spot/cutlery.mp3', volume: 0.55, bus: 'sfx' },
  'spot-shout': { kind: 'buffer', src: 'assets/audio/sfx/spot/shout.mp3', volume: 0.55, bus: 'sfx' },
  'spot-birds': { kind: 'buffer', src: 'assets/audio/sfx/spot/birds.mp3', volume: 0.55, bus: 'sfx' },
  'spot-crowd-swell': { kind: 'buffer', src: 'assets/audio/sfx/spot/crowd-swell.mp3', volume: 0.55, bus: 'sfx' },
  'spot-suitcase': { kind: 'buffer', src: 'assets/audio/sfx/spot/suitcase.mp3', volume: 0.55, bus: 'sfx' },
  'spot-gate-chime': { kind: 'buffer', src: 'assets/audio/sfx/spot/gate-chime.mp3', volume: 0.5, bus: 'sfx' },
  'spot-arena-roar': { kind: 'buffer', src: 'assets/audio/sfx/spot/arena-roar.mp3', volume: 0.55, bus: 'sfx' },
  'spot-cycle-bell': { kind: 'buffer', src: 'assets/audio/sfx/spot/cycle-bell.mp3', volume: 0.5, bus: 'sfx' },
  'spot-bus-airbrake': { kind: 'buffer', src: 'assets/audio/sfx/spot/bus-airbrake.mp3', volume: 0.5, bus: 'sfx' },
  'spot-dlr': { kind: 'buffer', src: 'assets/audio/sfx/spot/dlr.mp3', volume: 0.5, bus: 'sfx' },
  'spot-page-turn': { kind: 'buffer', src: 'assets/audio/sfx/spot/page-turn.mp3', volume: 0.5, bus: 'sfx' },
  'spot-espresso': { kind: 'buffer', src: 'assets/audio/sfx/spot/espresso.mp3', volume: 0.55, bus: 'sfx' },
  'spot-shop-chime': { kind: 'buffer', src: 'assets/audio/sfx/spot/shop-chime.mp3', volume: 0.5, bus: 'sfx' },
  'spot-tannoy': { kind: 'buffer', src: 'assets/audio/sfx/spot/tannoy-echo.mp3', volume: 0.5, bus: 'sfx' },
  // Seasonal cues
  'seasonal-spring': { kind: 'buffer', src: 'assets/audio/sfx/seasonal/spring.mp3', volume: 0.6, bus: 'sfx' },
  'seasonal-summer': { kind: 'buffer', src: 'assets/audio/sfx/seasonal/summer.mp3', volume: 0.6, bus: 'sfx' },
  'seasonal-autumn': { kind: 'buffer', src: 'assets/audio/sfx/seasonal/autumn.mp3', volume: 0.6, bus: 'sfx' },
  'seasonal-christmas': { kind: 'buffer', src: 'assets/audio/sfx/seasonal/christmas.mp3', volume: 0.6, bus: 'sfx' },
  // Busker and tube lounge music loops
  'busker-guitar': { kind: 'buffer', src: 'assets/audio/music/busker-guitar.mp3', volume: 0.55, bus: 'music', loop: true },
  'busker-violin': { kind: 'buffer', src: 'assets/audio/music/busker-violin.mp3', volume: 0.55, bus: 'music', loop: true },
  'busker-sax': { kind: 'buffer', src: 'assets/audio/music/busker-sax.mp3', volume: 0.55, bus: 'music', loop: true },
  'busker-keys': { kind: 'buffer', src: 'assets/audio/music/busker-keys.mp3', volume: 0.55, bus: 'music', loop: true },
  'tube-lofi': { kind: 'buffer', src: 'assets/audio/music/tube-lofi.mp3', volume: 0.5, bus: 'music', loop: true },
  'tube-ambient': { kind: 'buffer', src: 'assets/audio/music/tube-ambient.mp3', volume: 0.5, bus: 'music', loop: true },
  'busker-handpan': { kind: 'buffer', src: 'assets/audio/music/busker-handpan.mp3', volume: 0.55, bus: 'music', loop: true },
  'busker-harp': { kind: 'buffer', src: 'assets/audio/music/busker-harp.mp3', volume: 0.55, bus: 'music', loop: true },
  'busker-beatbox': { kind: 'buffer', src: 'assets/audio/music/busker-beatbox.mp3', volume: 0.55, bus: 'music', loop: true },
  'tube-jazz': { kind: 'buffer', src: 'assets/audio/music/tube-jazz.mp3', volume: 0.5, bus: 'music', loop: true },
  'tube-acoustic': { kind: 'buffer', src: 'assets/audio/music/tube-acoustic.mp3', volume: 0.5, bus: 'music', loop: true },
  // Legacy requests and the surface-specific footstep pools.
  'footstepWalk': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'footstepRun': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-1.mp3', volume: 0.23, bus: 'sfx' },
  // Footstep pools: 10 surfaces x walk/run x 5 takes
  'foot-pavement-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-pavement-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-pavement-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-pavement-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-pavement-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-pavement-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-pavement-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-pavement-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-pavement-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-pavement-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/pavement-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-bridge-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-bridge-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-bridge-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-bridge-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-bridge-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-bridge-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-bridge-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-bridge-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-bridge-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-bridge-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/bridge-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-gravel-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-gravel-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-gravel-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-gravel-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-gravel-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-gravel-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-gravel-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-gravel-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-gravel-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-gravel-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/gravel-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-grass-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-grass-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-grass-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-grass-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-grass-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-grass-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-grass-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-grass-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-grass-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-grass-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/grass-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-station-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-station-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-station-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-station-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-station-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-station-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-station-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-station-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-station-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-station-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/station-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-train-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-train-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-train-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-train-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-train-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-train-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-train-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-train-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-train-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-train-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/train-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-tile-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-tile-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-tile-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-tile-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-tile-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-tile-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-tile-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-tile-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-tile-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-tile-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/tile-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-wood-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-wood-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-wood-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-wood-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-wood-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-wood-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-wood-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-wood-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-wood-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-wood-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/wood-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-carpet-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-carpet-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-carpet-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-carpet-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-carpet-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-carpet-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-carpet-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-carpet-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-carpet-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-carpet-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/carpet-run-5.mp3', volume: 0.23, bus: 'sfx' },
  'foot-mall-walk-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-walk-1.mp3', volume: 0.16, bus: 'sfx' },
  'foot-mall-walk-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-walk-2.mp3', volume: 0.16, bus: 'sfx' },
  'foot-mall-walk-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-walk-3.mp3', volume: 0.16, bus: 'sfx' },
  'foot-mall-walk-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-walk-4.mp3', volume: 0.16, bus: 'sfx' },
  'foot-mall-walk-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-walk-5.mp3', volume: 0.16, bus: 'sfx' },
  'foot-mall-run-1': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-run-1.mp3', volume: 0.23, bus: 'sfx' },
  'foot-mall-run-2': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-run-2.mp3', volume: 0.23, bus: 'sfx' },
  'foot-mall-run-3': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-run-3.mp3', volume: 0.23, bus: 'sfx' },
  'foot-mall-run-4': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-run-4.mp3', volume: 0.23, bus: 'sfx' },
  'foot-mall-run-5': { kind: 'buffer', src: 'assets/audio/sfx/footsteps/mall-run-5.mp3', volume: 0.23, bus: 'sfx' },
};

export const BUS_LEVELS = Object.freeze({
  ui: 1,
  sfx: 1.12,
  ambience: 1.05,
  radio: 1,
  voice: 1.2,
  music: 0.9,
});

// Spatial and time-of-day beds keyed by the sound zone reported by BootScene.
export const AMBIENCE_ZONES = {
  street: { bed: 'ambient-street', spots: ['spot-taxi', 'spot-siren', 'spot-plane', 'spot-crowd', 'spot-pigeon', 'spot-cycle-bell', 'spot-bus-airbrake'], outdoor: true },
  airport: { bed: 'ambient-airport', spots: ['spot-suitcase', 'spot-gate-chime', 'spot-crowd'], roofRain: true },
  thames: { bed: 'ambient-thames', spots: ['spot-gull', 'spot-boat', 'spot-bridge'], outdoor: true },
  park: { bed: 'ambient-park', spots: ['spot-waterfowl', 'spot-birds'], outdoor: true },
  station: { bed: 'ambient-station', spots: ['spot-crowd', 'spot-door', 'spot-till'], roofRain: true },
  platform: { bed: 'ambient-platform', spots: ['spot-crowd', 'spot-door'] },
  train: { bed: 'ambient-train', spots: [], skipWeather: true },
  hall: { bed: 'ambient-hall', spots: ['spot-door', 'spot-creak'] },
  hotel: { bed: 'ambient-hotel', spots: ['spot-door', 'spot-creak'] },
  theatre: { bed: 'ambient-theatre', spots: ['spot-crowd', 'spot-door'] },
  gallery: { bed: 'ambient-gallery', spots: ['spot-creak', 'spot-door'] },
  retail: { bed: 'ambient-retail', spots: ['spot-till', 'spot-door', 'spot-shop-chime'] },
  dining: { bed: 'ambient-dining', spots: ['spot-espresso', 'spot-cutlery', 'spot-door', 'spot-till'], level: .59 },
  library: { bed: 'ambient-library', spots: ['spot-page-turn', 'spot-creak', 'spot-door'], level: .46 },
  student: { bed: 'ambient-student', spots: ['spot-door', 'spot-creak'] },
  boxpark: { bed: 'ambient-boxpark', spots: ['spot-cutlery', 'spot-till', 'spot-shout'], roofRain: true },
  market: { bed: 'ambient-market', spots: ['spot-shout', 'spot-till'], roofRain: true },
  outlet: { bed: 'ambient-outlet', spots: ['spot-door', 'spot-till', 'spot-shop-chime'], roofRain: true },
  'outlet-avenue': { bed: 'ambient-outlet-avenue', spots: ['spot-cycle-bell', 'spot-crowd', 'spot-bus-airbrake', 'spot-shop-chime'], outdoor: true },
  campus: { bed: 'ambient-campus', spots: ['spot-birds', 'spot-crowd', 'spot-cycle-bell'], outdoor: true },
  'rail-shed': { bed: 'ambient-rail-shed', spots: ['spot-crowd', 'spot-door'], roofRain: true },
  suite: { bed: 'ambient-suite', spots: ['spot-creak', 'spot-door'] },
  courtyard: { bed: 'ambient-courtyard', spots: ['spot-birds', 'spot-creak'], outdoor: true },
  wharf: { bed: 'ambient-wharf', spots: ['spot-bridge', 'spot-crowd', 'spot-door', 'spot-dlr'], outdoor: true },
  'wharf-mall': { bed: 'ambient-wharf-mall', spots: ['spot-door', 'spot-till', 'spot-crowd', 'spot-shop-chime'], roofRain: true },
  pitch: { bed: 'ambient-stadium', spots: ['spot-crowd-swell', 'spot-tannoy'], outdoor: true, eveningLevel: 0.55 },
  stadium: { bed: 'ambient-stadium', spots: ['spot-crowd-swell', 'spot-tannoy'], outdoor: true, eveningLevel: 0.55 },
  arena: { bed: 'ambient-arena', spots: ['spot-arena-roar', 'spot-crowd-swell', 'spot-tannoy'], eveningLevel: 0.55 },
  o2: { bed: 'ambient-o2', spots: ['spot-crowd', 'spot-crowd-swell', 'spot-tannoy'], roofRain: true, eveningLevel: 0.55 },
};

const LEGACY_AMBIENCE = {
  street: 'street', station: 'station', platform: 'platform', train: 'train',
  lobby: 'hall', courtyard: 'courtyard', suite: 'suite',
};

let context = null;
let masterGain = null;
let audioUnlocked = false;
let requests = null;
const buses = new Map();
const busDuck = new Map();
const voices = new Map();
const playing = new Set();
const buffers = new Map();
const fetching = new Map();
const failedUntil = new Map();
let cacheBytes = 0;
const CACHE_BUDGET = 48 * 1024 * 1024;

let listener;
let listenerCamera;
const listenerPosition = new THREE.Vector3();
const listenerForward = new THREE.Vector3();

let ambientRequested = null;
let ambientRequest = 0;
let ambientKey = '';
let ambientZone = null;
let ambientBeds = new Map();
let ambientSpotPool = [];
let ambientSpotTimer = 0;

const lastStepAt = new Map();

/// The audio context, created lazily on the first use.
function ensureContext() {
  if (context) return context;
  const AudioContext = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioContext) return null;
  try {
    context = new AudioContext();
    requests = new AbortController();
    listener = context.listener;
    masterGain = context.createGain();
    const safety = context.createDynamicsCompressor();
    safety.threshold.value = -5;
    safety.knee.value = 3;
    safety.ratio.value = 12;
    safety.attack.value = 0.003;
    safety.release.value = 0.16;
    masterGain.gain.value = 1;
    masterGain.connect(safety).connect(context.destination);
    for (const name of Object.keys(BUS_LEVELS)) {
      const gain = context.createGain();
      gain.gain.value = busGain(name);
      gain.connect(masterGain);
      buses.set(name, gain);
    }
    return context;
  } catch (error) {
    console.warn('Web Audio is unavailable; sound is disabled.', error);
    context = null;
    masterGain = null;
    return null;
  }
}

function playbackContext() {
  return audioUnlocked && context?.state !== 'closed' && !globalThis.document?.hidden ? context : null;
}

function busFor(name) {
  return buses.get(name) || buses.get('sfx') || masterGain;
}

/// Resumes the audio context from the first user interaction.
export function soundUnlock() {
  if (globalThis.document?.hidden) return false;
  const audio = ensureContext();
  if (!audio || audio.state === 'closed') return false;
  audioUnlocked = true;
  if (audio.state !== 'running') audio.resume().catch(() => {});
  if (ambientRequested) soundAmbient(ambientRequested);
  return true;
}

export function soundAttachListener(camera) {
  listenerCamera = camera;
}

/// Updates the listener and occasional ambience spots. Pass dt from the scene.
export function soundTick(dt = 0) {
  if (!listener || !listenerCamera || context?.state !== 'running') return;
  const t = context.currentTime;
  listenerCamera.getWorldPosition(listenerPosition);
  listenerCamera.getWorldDirection(listenerForward);
  const { x, y, z } = listenerPosition;
  const forward = listenerForward;
  if (listener.positionX) {
    listener.positionX.value = x; listener.positionY.value = y; listener.positionZ.value = z;
    listener.forwardX.value = forward.x; listener.forwardY.value = forward.y; listener.forwardZ.value = forward.z;
  } else {
    listener.setPosition(x, y, z);
    listener.setOrientation(forward.x, forward.y, forward.z, 0, 1, 0);
  }

  if (dt > 0 && ambientZone && ambientSpotPool.length && playbackContext()) {
    ambientSpotTimer -= dt;
    if (ambientSpotTimer <= 0) {
      ambientSpotTimer = 11 + Math.random() * 12;
      const spot = ambientSpotPool[Math.floor(Math.random() * ambientSpotPool.length)];
      const entry = SOUNDS[spot];
      if (entry) {
        const zone = ambientZone;
        const angle = Math.random() * 2 * Math.PI, distance = 6 + Math.random() * 10;
        const x = listenerPosition.x + Math.cos(angle) * distance;
        const y = listenerPosition.y + (spot === 'spot-plane' ? 8 : .35);
        const z = listenerPosition.z + Math.sin(angle) * distance;
        void playPositionalBuffer(entry, t, null, x, y, z, false, context, {
          bus: 'ambience', volumeScale: .4, valid: () => zone === ambientZone,
        });
      }
    }
  }
}

export function soundMaster(value) {
  const audio = ensureContext();
  if (!audio || !masterGain) return;
  if (value !== undefined) {
    const volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    masterGain.gain.setTargetAtTime(volume, audio.currentTime, 0.02);
  }
  return masterGain.gain.value;
}

/// Duck a whole bus by a linear factor (e.g. 0.4 for -8 dB). Used by PA and
/// NPC conversations; the bus returns to its configured level at factor 1.
export function duckBus(name, factor = 1, owner = 'default') {
  const f = Math.max(0, Math.min(1, Number(factor) || 0));
  const before = busGain(name);
  let ducks = busDuck.get(name);
  if (!ducks) busDuck.set(name, ducks = new Map());
  if (f === 1) ducks.delete(owner);
  else ducks.set(owner, f);
  const level = busGain(name);
  if (context && context.state !== 'closed' && before !== level) {
    const gain = buses.get(name)?.gain;
    gain?.cancelScheduledValues(context.currentTime);
    gain?.setTargetAtTime(level, context.currentTime, level < before ? .045 : .13);
  }
}

export function busGain(name) {
  return (BUS_LEVELS[name] ?? 1) * Math.min(1, ...(busDuck.get(name)?.values() ?? []));
}

/// Plays a named sound at the listener. Unknown names are ignored.
export function sound(name, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  void playBuffer(entry, start, id, !!entry.loop, audio);
}

/// Start a looping sound under an id, so soundUpdate() and soundStop() can
/// control it. Used by vehicle engines, escalators and tube channels.
export function soundLoop(name, id, bus, volumeScale = 1, position = null) {
  const entry = SOUNDS[name];
  if (!entry) return null;
  const audio = playbackContext();
  if (!audio) return null;
  return playBuffer(entry, audio.currentTime, id, true, audio, { bus, volumeScale, position });
}

/// Plays a named sound at a world position. Game coords are (x across, s
/// inward, y up); Web Audio uses z = -s.
export function soundPosition(name, x, s, y, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  const z = -s;
  void playPositionalBuffer(entry, start, id, x, y, z, !!entry.loop, audio);
}

/// Footsteps for one surface. Surfaces are the keys in soundPools.js; unknown
/// ones fall back to pavement. Volume and pan get a small random variation and
/// the same take is not repeated back-to-back.
export function soundFootstep(surface = 'pavement', running = false, when = 0) {
  const audio = playbackContext();
  if (!audio) return null;
  const gait = running ? 'run' : 'walk';
  const memoryKey = `${surface}:${gait}`;
  const now = audio.currentTime;
  if (now - (lastStepAt.get(memoryKey) ?? -1) < FOOTSTEP_SETTINGS.minRepeatGap) return null;
  lastStepAt.set(memoryKey, now);
  const name = pickFootstep(surface, running);
  const entry = SOUNDS[name];
  if (!entry) return null;
  const db = (Math.random() * 2 - 1) * FOOTSTEP_SETTINGS.jitterDb;
  const volumeScale = Math.pow(10, db / 20);
  const rate = 2 ** ((Math.random() * 2 - 1) * FOOTSTEP_SETTINGS.jitterSemitones / 12);
  const pan = (Math.random() * 2 - 1) * FOOTSTEP_SETTINGS.jitterStereo;
  const start = now + Math.max(0, Number(when) || 0);
  return playBuffer(entry, start, null, false, audio, { volumeScale, playbackRate: rate, pan });
}

/// Changes a sound that is already playing. Only reaches sounds started with an id.
export function soundUpdate(id, params) {
  const slot = voices.get(id);
  if (!slot) return;
  if (!slot.voice) Object.assign(slot.params, params);
  else slot.voice.update(params);
}

/// Stop playing and cancel pending voices. Named loops reserve their ID before
/// decode, so rapid dismounts or channel changes cannot leave an orphan loop.
export function soundStop(id, fade = 0) {
  if (id == null) {
    voices.clear();
    for (const voice of playing) voice.stop(fade);
    return;
  }
  const slot = voices.get(id);
  voices.delete(id);
  slot?.voice?.stop(fade);
}

function stopAmbientBeds(fade = 1.4) {
  for (const bed of ambientBeds.values()) bed.voice?.stop(fade);
  ambientBeds.clear();
}

function cancelAmbient() {
  ambientRequest++;
  ambientKey = '';
  ambientZone = null;
  ambientSpotPool = [];
  stopAmbientBeds(1.2);
}

export function soundStopAmbient() {
  ambientRequested = null;
  cancelAmbient();
}

function normalizeAmbientRequest(input) {
  if (!input) return null;
  if (typeof input === 'string') {
    const zone = LEGACY_AMBIENCE[input] || input;
    return { zone, weather: null, evening: false };
  }
  return {
    zone: input.zone || LEGACY_AMBIENCE[input.context] || 'street',
    weather: input.weather || null,
    evening: !!input.evening,
    windowed: !!input.windowed,
  };
}

// Move within a room without starting another loop or invalidating an
// in-flight decode. The same sky-access field drives visual and acoustic spill.
let windowMix = 0;
function ambientLevel(slot, level) {
  if (slot === 'exterior') return level * (.14 + .86 * windowMix);
  if (slot === 'weather' && ambientRequested?.windowed) return level * (.63 + .83 * windowMix);
  return level;
}
export function soundWindowMix(value) {
  const mix = Math.round(Math.max(0, Math.min(1, value)) * 64) / 64;
  if (mix === windowMix) return;
  windowMix = mix;
  if (!ambientRequested?.windowed) return;
  for (const [slot, bed] of ambientBeds) {
    if (slot !== 'exterior' && slot !== 'weather') continue;
    bed.voice.update({volume:SOUNDS[bed.name].volume * ambientLevel(slot,bed.level), smoothing:.23});
  }
}

/// Plays (or crossfades to) a layered ambience bed. Accepts the legacy string
/// contexts (street, station, platform, train, lobby, courtyard, suite) or an
/// object { zone, weather, evening }. Beds, weather layers and the evening
/// layer crossfade independently; occasional spots are scheduled by soundTick.
export function soundAmbient(input) {
  const request = normalizeAmbientRequest(input);
  ambientRequested = request;
  if (!request) {
    cancelAmbient();
    return false;
  }
  const key = `${request.zone}|${request.weather || ''}|${request.evening ? 1 : 0}|${request.windowed ? 1 : 0}`;
  if (key === ambientKey) return true;
  const audio = playbackContext();
  if (!audio) return false;

  const config = AMBIENCE_ZONES[request.zone] || AMBIENCE_ZONES.street;
  ambientKey = key;
  if (ambientZone !== request.zone) ambientSpotTimer = 7 + Math.random() * 8;
  ambientZone = request.zone;
  ambientSpotPool = config.spots;

  const desired = new Map([['base', [config.bed, config.level ?? (request.evening && config.outdoor ? .72 : .9)]]]);
  if (request.windowed && !config.outdoor) desired.set('exterior', ['ambient-street', request.evening ? .085 : .15]);
  if (!config.skipWeather && request.zone !== 'platform') {
    if (request.evening) desired.set('evening', ['ambient-evening', config.eveningLevel ?? (config.outdoor ? .62 : .28)]);
    if (request.weather === 'rain') {
      desired.set('weather', [config.outdoor ? 'ambient-rain' : 'ambient-rain-roof', config.outdoor ? .78 : config.roofRain ? .65 : .26]);
    } else if (request.weather === 'wind' || request.weather === 'snow' || ['thames', 'park'].includes(request.zone)) {
      desired.set('weather', ['ambient-wind', request.weather ? (config.outdoor ? .7 : .22) : .24]);
    }
  }

  const token = ++ambientRequest;
  for (const [slot, active] of ambientBeds) {
    if (desired.has(slot)) continue;
    active.voice.stop(1.4);
    ambientBeds.delete(slot);
  }
  for (const [slot, [name, level]] of desired) {
    const entry = SOUNDS[name], previous = ambientBeds.get(slot);
    const volumeScale = ambientLevel(slot, level);
    if (previous?.name === name) {
      if (previous.level !== level || slot === 'weather' || slot === 'exterior') {
        previous.level = level;
        previous.voice.update({ volume: entry.volume * volumeScale, smoothing: .24 });
      }
      continue;
    }
    void playBuffer(entry, audio.currentTime, null, true, audio, {
      volumeScale, fadeIn: 1.4, valid: () => token === ambientRequest,
      lowpass: slot === 'exterior' ? 760 : 0,
    }).then(voice => {
      if (token !== ambientRequest) { voice?.stop(0); return; }
      if (!voice) return;
      previous?.voice.stop(1.4);
      ambientBeds.set(slot, { name, voice, level });
      const current = ambientLevel(slot, level);
      if (current !== volumeScale) voice.update({volume:entry.volume * current, smoothing:.32});
    });
  }
  return true;
}

export function soundNow(effect, id, when) {
  if (!effect?.src) return;
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  void playBuffer(effect, start, id, !!effect.loop, audio);
}

/// Plays a short synthesized phrase on the shared sfx bus. The seasonal chime
/// has no recorded asset, so it is built from oscillators on the same mixer.
export function soundPhrase(frequencies, { spacing = .22, volume = .028, bell = false } = {}) {
  const audio = playbackContext();
  if (!audio || !frequencies?.length) return false;
  const bus = busFor('sfx');
  const origin = audio.currentTime + .02;
  frequencies.forEach((hz, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain();
    const start = origin + i * spacing, tail = bell ? 1.0 : .7;
    osc.type = bell ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, start);
    osc.detune.setValueAtTime(bell ? 4 : 0, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume * (bell ? 1.6 : 1), start + .008);
    gain.gain.exponentialRampToValueAtTime(.0008, start + tail);
    osc.connect(gain).connect(bus);
    osc.onended = () => disconnectNodes([osc, gain]);
    osc.start(start);
    osc.stop(start + tail + .02);
  });
  return true;
}

async function playBuffer(entry, start, id, loop = false, audio = context, options = {}) {
  if (!entry?.src) return null;
  if (!audio || audio !== playbackContext()) return null;
  const slot = id == null ? null : { params: {}, voice: null };
  if (slot) {
    soundStop(id, .025);
    voices.set(id, slot);
  }
  const buffer = await loadBuffer(entry.src, audio);
  if (slot && voices.get(id) !== slot) return null;
  if (!buffer || (options.valid && !options.valid()) || context !== audio || (!loop && !playbackContext())) {
    if (slot) voices.delete(id);
    return null;
  }
  const voice = startBuffer(audio, buffer, {
    bus: entry.bus, at: start, loop, volume: (entry.volume ?? 1) * (options.volumeScale ?? 1),
    ...Object.fromEntries(Object.entries(options).filter(([, value]) => value != null)), ...slot?.params,
  });
  if (slot) {
    slot.voice = voice;
    if (voice) void voice.ended.then(() => { if (voices.get(id) === slot) voices.delete(id); });
    else voices.delete(id);
  }
  return voice;
}

function playPositionalBuffer(entry, start, id, x, y, z, loop, audio, options = {}) {
  return playBuffer(entry, start, id, loop, audio, { ...options, position: { x, y, z } });
}

function startBuffer(audio, buffer, { bus, at, loop = false, position, pan, lowpass = 0,
  playbackRate = 1, volume = 1, fadeIn = 0, fadeOut = 0, duration } = {}) {
  if (!buffer || context !== audio || audio.state === 'closed' || !masterGain) return null;
  const t = Math.max(at ?? audio.currentTime, audio.currentTime);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  source.playbackRate.value = playbackRate;
  const gain = audio.createGain();
  const end = loop ? Infinity : t + (duration ?? buffer.duration) / playbackRate;
  const rise = Math.min(fadeIn, (end - t) / 3);
  const fall = Math.min(fadeOut, (end - t) / 3);
  gain.gain.setValueAtTime(rise ? 0 : volume, t);
  if (rise) gain.gain.linearRampToValueAtTime(volume, t + rise);
  if (fall && !loop) {
    gain.gain.setValueAtTime(volume, end - fall);
    gain.gain.linearRampToValueAtTime(0, end);
  }
  let spatial = null;
  if (position) {
    spatial = audio.createPanner();
    spatial.panningModel = 'HRTF';
    spatial.distanceModel = 'linear';
    spatial.refDistance = position.voice ? 0.65 : 2.2;
    spatial.maxDistance = position.range ?? 32;
    spatial.rolloffFactor = 1;
    if (position.voice) {
      spatial.coneInnerAngle = 150;
      spatial.coneOuterAngle = 300;
      spatial.coneOuterGain = 0.4;
    }
    setPosition(spatial, position);
  } else if (pan != null && typeof audio.createStereoPanner === 'function') {
    spatial = audio.createStereoPanner();
    spatial.pan.value = pan;
  }
  const filter = lowpass && audio.createBiquadFilter ? audio.createBiquadFilter() : null;
  if (filter) {
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    filter.Q.value = .55;
  }
  const signal = filter ? source.connect(filter) : source;
  if (spatial) signal.connect(spatial).connect(gain);
  else signal.connect(gain);
  gain.connect(busFor(bus));

  let finish, stopAt = end;
  const ended = new Promise(resolve => { finish = resolve; });
  const voice = { source, gain, ended, stop, update };
  function cleanup() {
    playing.delete(voice);
    disconnectNodes([source, gain, spatial, filter]);
    finish();
  }
  function stop(fade = 0) {
    if (!playing.has(voice)) return;
    const now = audio.currentTime;
    const stopTime = now < t ? now : now + fade;
    if (stopTime >= stopAt && fade > 0) return;
    stopAt = stopTime;
    try {
      if (stopAt > now) {
        const param = gain.gain;
        if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
        else { param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); }
        param.linearRampToValueAtTime(0, stopAt);
      }
      source.stop(stopAt);
    } catch (error) { cleanup(); }
    if (stopAt === now) cleanup();
  }
  function update(params) {
    if (!playing.has(voice)) return;
    const now = audio.currentTime;
    if (Number.isFinite(params.volume)) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(Math.max(0, Math.min(1, params.volume)), now, params.smoothing ?? .045);
    }
    if (Number.isFinite(params.playbackRate)) {
      source.playbackRate.cancelScheduledValues(now);
      source.playbackRate.setTargetAtTime(Math.max(.05, params.playbackRate), now, .05);
    }
    if (Number.isFinite(params.pan) && spatial?.pan) spatial.pan.value = params.pan;
    if (params.position && spatial?.positionX) setPosition(spatial, params.position);
  }
  source.onended = cleanup;
  try {
    playing.add(voice);
    if (duration != null && !loop) source.start(t, 0, duration);
    else source.start(t);
    return voice;
  } catch (error) {
    cleanup();
    console.warn('An audio source could not start.', error);
    return null;
  }
}

function setPosition(panner, { x, y, z }) {
  if (!panner.positionX) panner.setPosition(x, y, z);
  else { panner.positionX.value = x; panner.positionY.value = y; panner.positionZ.value = z; }
}

function loadBuffer(src, audio = context) {
  if (!audio || audio !== context || audio.state === 'closed') return Promise.resolve(null);
  const hit = buffers.get(src);
  if (hit) {
    buffers.delete(src); buffers.set(src, hit);
    return Promise.resolve(hit);
  }
  if (fetching.has(src)) return fetching.get(src);
  if ((failedUntil.get(src) || 0) > Date.now()) return Promise.resolve(null);
  const signal = requests.signal;
  const promise = Promise.resolve().then(async () => {
    if (src == null || src === 'undefined' || src === '') {
      console.warn(`Sound "${src}" failed to load: invalid source.`);
      return null;
    }
    try {
      const response = await fetch(src, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await audio.decodeAudioData(await response.arrayBuffer());
      if (audio !== context || signal.aborted) return null;
      buffers.set(src, buffer);
      cacheBytes += 4 * buffer.length * buffer.numberOfChannels;
      while (cacheBytes > CACHE_BUDGET && buffers.size > 1) {
        const [key, evicted] = buffers.entries().next().value;
        buffers.delete(key);
        cacheBytes -= 4 * evicted.length * evicted.numberOfChannels;
      }
      return buffer;
    } catch (error) {
      if (!signal.aborted) {
        failedUntil.set(src, Date.now() + 30000);
        console.warn(`Sound "${src}" failed to load.`, error);
      }
      return null;
    } finally {
      if (fetching.get(src) === promise) fetching.delete(src);
    }
  });
  fetching.set(src, promise);
  return promise;
}

export function soundDispose() {
  silencePA();
  stopMotor(0.05);
  soundStopAmbient();
  soundStop();
  requests?.abort();
  requests = null;
  cacheBytes = 0;
  buffers.clear(); fetching.clear(); failedUntil.clear();
  ambientRequested = null;
  windowMix = 0;
  lastStepAt.clear();
  listener = listenerCamera = null;
  audioUnlocked = false;
  buses.clear(); busDuck.clear();
  const audio = context;
  context = masterGain = null;
  if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
}

// Rail joints are synthesised. The sampled clip kept speaking the prompt.
let jointNoise = null;
export function metalJoint() {
  const audio = playbackContext();
  if (!audio || !masterGain) return;
  if (!jointNoise || jointNoise.sampleRate !== audio.sampleRate) {
    const frames = Math.floor(audio.sampleRate * 0.22);
    jointNoise = audio.createBuffer(1, frames, audio.sampleRate);
    const data = jointNoise.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.028));
  }
  const hit = (delay, hz, level) => {
    const source = audio.createBufferSource();
    source.buffer = jointNoise;
    const band = audio.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = hz;
    band.Q.value = 0.9;
    const gain = audio.createGain();
    gain.gain.value = level;
    source.connect(band).connect(gain).connect(busFor('sfx'));
    source.start(audio.currentTime + delay);
    source.onended = () => { source.disconnect(); band.disconnect(); gain.disconnect(); };
  };
  // A single clean clack per rail joint — no double hit, no lingering tail.
  hit(0, 420, 0.72);
}

// ------------------------------------------------------------------ traction
let motor = null;
let motorPending = false;
let motorToken = 0;

function stopMotor(fade = 0.08) {
  motorToken++;
  motorPending = false;
  if (motor?.voice) motor.voice.stop(fade);
  motor = null;
}

/// Distinct sampled traction loops for the Jubilee 1996 Stock and Metropolitan S8.
export function traction(met, speed) {
  if (!speed) {
    if (motor || motorPending) stopMotor(0.1);
    return;
  }
  if (!audioUnlocked || !context || context.state === 'closed' || !masterGain) return;
  const name = met ? 'tractionS8' : 'traction1996';
  if (motor && motor.met !== !!met) stopMotor(0.08);
  if (!motor && !motorPending) {
    const audio = context;
    const token = ++motorToken;
    motorPending = true;
    const entry = SOUNDS[name];
    void playBuffer(entry, audio.currentTime, null, true, audio, {
      volumeScale: .01, valid: () => token === motorToken,
    }).then(voice => {
      if (token !== motorToken) { voice?.stop(0); return; }
      motorPending = false;
      if (!voice) return;
      motor = { met: !!met, voice };
      applyMotor(met, speed, audio);
    });
    return;
  }
  if (motor) applyMotor(met, speed, context);
}

function applyMotor(met, speed, audio) {
  if (!motor?.voice || !audio || audio.state === 'closed') return;
  const now = audio.currentTime;
  const targetGain = (met ? 0.32 : 0.4) * Math.min(1, Math.sqrt(Math.max(0, speed)));
  const rate = met ? 0.86 + 0.22 * speed : 0.72 + 0.38 * speed;
  motor.voice.gain.gain.setTargetAtTime(targetGain, now, 0.05);
  motor.voice.source.playbackRate.setTargetAtTime(rate, now, 0.05);
}

// ------------------------------------------------------------------------ PA
let pa = null;
const paListeners = new Set();

function notifyPA(active) {
  for (const fn of paListeners) {
    try { fn(active); } catch (error) {}
  }
}

export function onPAState(fn) {
  paListeners.add(fn);
  return () => paListeners.delete(fn);
}

export function soundGraph() {
  const audio = playbackContext();
  if (!audio || !masterGain) return null;
  return {
    audio, masterGain, buses,
    loadBuffer: src => loadBuffer(src, audio),
    playBuffer: (buffer, options) => startBuffer(audio, buffer, options),
  };
}

function disconnectNodes(nodes) {
  for (const node of nodes || []) {
    try { node.disconnect(); } catch (error) {}
  }
}

export function silencePA() {
  const channel = pa;
  if (!channel) return;
  pa = null;
  duckBus('music', 1, 'pa');
  duckBus('radio', 1, 'pa');
  notifyPA(false);
  const audio = channel.audio;
  if (!audio || audio.state === 'closed') {
    for (const source of channel.sources) try { source.stop(); } catch (error) {}
    disconnectNodes(channel.nodes);
    return;
  }
  const now = audio.currentTime;
  channel.bus.gain.cancelScheduledValues(now);
  channel.bus.gain.setValueAtTime(channel.bus.gain.value, now);
  channel.bus.gain.linearRampToValueAtTime(0, now + 0.035);
  for (const source of channel.sources) {
    try { source.stop(now + 0.05); } catch (error) {}
  }
  const nodes = channel.nodes;
  if (typeof setTimeout === 'function') setTimeout(() => disconnectNodes(nodes), 120);
}

/// Plays the existing TfL PA archive clips through a period PA chain
/// (bandpass 300-3500 Hz, compressor and a short 90 ms slapback).
export async function playPA(clips, delay = 0) {
  silencePA();
  if (!Array.isArray(clips) || !clips.length) return false;
  const audio = playbackContext();
  if (!audio) return false;
  const out = audio.createGain();
  const input = audio.createGain();
  const highpass = audio.createBiquadFilter();
  highpass.type = 'highpass'; highpass.frequency.value = 300;
  const lowpass = audio.createBiquadFilter();
  lowpass.type = 'lowpass'; lowpass.frequency.value = 3500;
  const comp = audio.createDynamicsCompressor();
  comp.threshold.value = -24; comp.knee.value = 12; comp.ratio.value = 4;
  comp.attack.value = 0.004; comp.release.value = 0.22;
  const slap = audio.createDelay(0.4);
  slap.delayTime.value = 0.09;
  const feedback = audio.createGain(); feedback.gain.value = 0.16;
  const wet = audio.createGain(); wet.gain.value = 0.18;

  input.connect(highpass).connect(lowpass).connect(comp).connect(out);
  comp.connect(slap);
  slap.connect(feedback).connect(slap);
  slap.connect(wet).connect(out);
  out.connect(busFor('voice'));

  const channel = pa = {
    audio, bus: out, sources: [],
    nodes: [input, highpass, lowpass, comp, slap, feedback, wet, out],
  };
  const start = audio.currentTime + Math.max(0, Number(delay) || 0);
  duckBus('music', .24, 'pa');
  duckBus('radio', .4, 'pa');
  notifyPA(true);
  const decoded = (await Promise.all(clips.map(clip => loadBuffer('assets/audio/tube/' + clip + '.mp3', audio)))).filter(Boolean);
  if (pa !== channel || !decoded.length || context !== audio || audio.state === 'closed') {
    if (pa === channel) silencePA();
    disconnectNodes(channel.nodes);
    return false;
  }
  try {
    const volume = clips[0].startsWith('met-') ? 0.84 : 0.48;
    channel.bus.gain.setValueAtTime(0, audio.currentTime);
    channel.bus.gain.setTargetAtTime(volume, audio.currentTime, 0.02);
    let time = Math.max(start, audio.currentTime);
    for (const buffer of decoded) {
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(input);
      channel.sources.push(source);
      source.start(time);
      time += buffer.duration + 0.08;
    }
    channel.sources.at(-1).onended = () => {
      // Let the PA reflection finish before dropping its nodes and duck.
      setTimeout(() => {
        if (pa === channel) silencePA();
        disconnectNodes([...channel.sources, ...channel.nodes]);
      }, 240);
    };
    return true;
  } catch (error) {
    for (const source of channel.sources) try { source.stop(); } catch (stopError) {}
    disconnectNodes(channel.nodes);
    if (pa === channel) silencePA();
    console.warn('Tube announcement could not start.', error);
    return false;
  }
}

// Suspend the context with the tab; resume it only if audio was already unlocked.
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => {
    if (!context || context.state === 'closed') return;
    if (document.hidden) {
      if (context.state === 'running') context.suspend().catch(() => {});
    } else if (audioUnlocked && context.state !== 'running') {
      context.resume().catch(() => {});
    }
  });
}
