import { venueLighting } from './venueLighting.js';
import { SURVEY, terrainY } from './coords.js';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { baseRoom, finishRoom, doormat, bulbPendant } from './roomBase.js';

const ink = 0x191820, brass = 0xd9a35a, wine = 0x882340;
const season = [
  ['DINOSAUR WORLD LIVE', '18 JUL – 1 SEP 2019', '#075450', '#cced76'],
  ['SOUL OF SHAOLIN', '26 SEP – 6 OCT 2019', '#a63620', '#ffca58'],
  ['WAR HORSE', '18 OCT – 23 NOV 2019', '#273557', '#ffa670']
];

function fascia(kit, text, x, y, s, w, h, ry = 0) {
  const map = canvasTexture(Math.round(128 * w / h), 128, (g, width) => {
    g.fillStyle = '#211b24';
    g.fillRect(0, 0, width, 128);
    g.fillStyle = '#dbab69';
    for (const top of [5, 120]) g.fillRect(0, top, width, 3);
    fitText(g, text, width / 2, 65, width * .93, 76, '#fff0d5', 800);
  });
  kit.sign(map, x, y, s, w, h, ry);
}

// Original cut-paper motifs: a serrated ridge, a brush circle and a galloping horse.
function poster(kit, index, x, s, facing = 0) {
  const [title, dates, ground, accent] = season[index];
  const art = canvasTexture(512, 768, g => {
    g.fillStyle = ground;
    g.fillRect(0, 0, 512, 768);
    fitText(g, 'T R O U B A D O U R    /    2 0 1 9', 256, 58, 450, 21, '#fff6df');
    g.fillStyle = accent;
    g.beginPath();
    g.arc(256, 315, 180, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = '#151826';
    const cuts = [
      'M0 460 L55 359 92 370 95 270 167 314 199 193 270 280 339 175 369 301 461 265 435 372 512 394 V520 H0Z',
      'M412 240 C231 35 15 390 251 450 C390 480 449 330 388 255 C485 325 417 509 242 482 C-31 436 149 31 412 240 M100 393 L423 235 220 362Z',
      'M34 271 L152 318 300 299 395 198 391 158 426 202 480 263 454 276 407 253 356 341 434 366 383 439 400 386 321 376 214 381 99 465 161 373 36 405 146 346Z'
    ];
    g.fill(new Path2D(cuts[index]));
    fitText(g, title, 256, 590, 470, 68, '#fff6df', 900);
    fitText(g, dates, 256, 681, 460, 32, accent);
  });
  kit.ibox('metal', brass, x, 1.77, s, 1.31, 1.93, .08);
  kit.sign(art, x, 1.77, s - Math.cos(facing) * .045, 1.22, 1.83, facing);
}

export function addTheatreEntrance(scene, surfaces, walls) {
  const x = SURVEY.troubadour.x;
  const kit = new InteriorKit(surfaces);
  kit.group.position.set(x, terrainY(x, 218), -218);
  // Face out to the south. The centre pair of doors stays behind the trigger.
  kit.ibox('matte', ink, 0, 1.65, .04, 12.2, 3.3, .18);
  for (const side of [-1, 1]) {
    kit.ibox('gloss', 0x38505a, side * .82, 1.52, .16, 1.57, 3, .05);
    kit.ibox('metal', brass, side * .16, 1.24, .23, .055, .85, .09);
    poster(kit, side < 0 ? 2 : 1, side * 3.6, .18, Math.PI);
  }
  kit.ibox('metal', ink, 0, 3.65, 1.44, 12.4, .82, 3.1);
  fascia(kit, 'TROUBADOUR   /   WEMBLEY PARK THEATRE', 0, 3.65, 3, 12.3, .8, Math.PI);
  for (let i = -18; i <= 18; i++) kit.iball('glow', 0xffdb94, i * .325, 3.22, 2.85, .085, .085, .085);
  walls.push([x - 23, x + 23, 174, 218.55]);
  scene.add(kit.flush());
}

export function buildTroubadour(surfaces, spec) {
  const base = baseRoom(spec, surfaces, { ceiling: ink });
  const { kit, d, h } = base;
  doormat(kit, 'TROUBADOUR', 'WEMBLEY PARK', '#ad3154');
  fascia(kit, 'EXIT   /   FULTON ROAD', 0, 3.1, .22, 3.6, .43, Math.PI);
  for (const s of [2, 5, 8, 11]) {
    kit.ibox('metal', 0x493945, 0, h - .13, s, 18, .26, .18);
    for (const x of [-6, -2, 2, 6]) bulbPendant(kit, x, s, h - .26, 3.52, 0xffda92, .13);
  }
  // Twin fluted counters and separate service backboards.
  for (const side of [-1, 1]) {
    const x = side * 6.35;
    kit.ibox('matte', wine, x, .53, 5, 4.65, 1.06, 1);
    for (let i = -22; i <= 22; i++) kit.ibox('satin', 0xba6550, x + i * .1, .51, 4.48, .045, .99, .04);
    kit.ibox('metal', brass, x, 1.1, 5, 4.86, .08, 1.17);
    kit.solid(x, 5, 2.63, .82);
    kit.ibox('matte', ink, x, 1.55, 6.8, 4.84, 3.1, .24);
    kit.solid(x, 6.8, 2.62, .35);
    fascia(kit, side < 0 ? 'BOX OFFICE' : 'BAR  /  RESTAURANT', x, 2.63, 6.66, 4.6, .58);
    kit.lamp(0xffcd94, 15, 7, x, 3, 4);
    if (side > 0) {
      for (const y of [1.2, 1.72]) {
        kit.ibox('metal', brass, x, y, 6.51, 4.4, .05, .34);
        for (let i = -8; i <= 8; i++) {
          const bx = x + i * .23;
          kit.icyl('gloss', i % 2 ? 0x35705b : 0xad5424, bx, y + .15, 6.5, .065, .25);
          kit.icyl('gloss', brass, bx, y + .32, 6.5, .033, .1);
        }
      }
    } else {
      for (const dx of [-1, 1]) {
        kit.ibox('metal', ink, x + dx, 1.26, 5, .08, .24, .12);
        kit.ibox('matte', ink, x + dx, 1.51, 5, .65, .4, .08);
      }
    }
    const doorX = side * 4.6;
    kit.ibox('metal', brass, doorX, 1.36, d - .1, 3.1, 2.72, .2);
    for (const leaf of [-1, 1]) {
      kit.ibox('matte', wine, doorX + leaf * .75, 1.32, d - .24, 1.47, 2.64, .1);
      kit.ibox('metal', brass, doorX + leaf * .75, 1.08, d - .34, 1.25, .07, .1);
    }
    kit.solid(doorX, d - .2, 1.75, .53);
    fascia(kit, 'AUDITORIUM   /   CLOSED', doorX, 3, d - .05, 3.5, .43);
  }
  // Brass rail, velvet rope, printed tickets and bar glassware.
  for(const side of [-1,1]){
    for (const x of [4.5,8]) {
      for (const s of [1.73,3.52]) {
        kit.icyl('metal',brass,side*x,.48,s,.036,.96);
        kit.icyl('metal',brass,side*x,.02,s,.17,.04);
        kit.iball('metal',brass,side*x,1,s,.13,.13,.13);
      }
      for(let j=0;j<8;j++){
        const point=t=>[side*x,.92-.26*Math.sin(Math.PI*t),1.73+1.79*t];
        kit.irod('fabric',wine,...point(j/8),...point((j+1)/8),.025);
      }
      kit.solid(x*side,2.63,.32,1.2);
    }
    if(side===1) for(let j=0;j<5;j++){
      kit.icyl('gloss',0x9ca99e,6+j*.19,1.22,4.8,.056,.16);
      kit.ibox('matte',j%2 ? 0xead6ac : 0xe7d8c6,-6.7+j*.17,1.151,4.8,.15,.022,.31,.05);
    }
  }
  venueLighting(kit.group,false,[-1.61,0,1.61].map(x=>[x,h-.28,11]),0xffbd76);
  season.forEach((_, i) => poster(kit, i, (i - 1) * 1.61, d - .055));
  fascia(kit, '↑  STAIRS   /   OPEN-AIR TERRACE  →', 0, 3.19, d - .05, 5, .43);
  fascia(kit, 'FORMER FOUNTAIN STUDIOS   ·   1,000–2,000 SEATS', 0, .48, d - .05, 5, .29);
  return finishRoom(base);
}
