// Panoramic version of the editor's sidebar. Run node tools/markdown-landscape.mjs
// to redraw the four small PNGs. The page never needs a live canvas.
import { createCanvas } from 'canvas';
import { writeFileSync } from 'node:fs';

function panorama(day, compact) {
  const width = compact ? 286 : 600, height = 276;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  let seed = 42;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = (night, morning) => day ? morning : night;
  const { round, sin, cos, abs } = Math;
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(w), round(h));
  }
  function glow(x, y, radius, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    box(x - radius, y - radius, 2 * radius, 2 * radius, g);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 165);
  const colors = pick(
    ['#0c0d1a', '#1e2149', '#534783', '#b67693', '#ffb885'],
    ['#fffbf4', '#fff4df', '#ffdda9', '#ffa66c', '#ffe6ab']
  );
  [0, .39, .69, .89, 1].forEach((at, i) => sky.addColorStop(at, colors[i]));
  box(0, 0, width, height, sky);
  const moonX = round(width * .842), moonY = compact ? 111 : 61;
  const light = pick('#ffefb2', '#ff843d');
  if (!day) {
    for (let i = 0; i < width * .46; i++) {
      const x = random() * width, y = 6 + random() * 118;
      // Keep the center clear for the headline, including on the social preview.
      if (abs(x / width - .5) < (y < 75 ? .325 : .25)) continue;
      box(x, y, 1, 1, random() < .7 ? '#dfddff66' : '#fff1da');
      if (random() < .065) {
        box(x - 1, y, 3, 1, '#fff0ceae');
        box(x, y - 2, 1, 5, '#fff0ceae');
        glow(x, y, 5, '#ffe0b23d');
      }
    }
  }
  glow(moonX, moonY, 50, pick('#ffb47a44', '#fff6aa94'));
  const radius = compact ? 11 : 14;
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (x*x + y*y > radius*radius) continue;
      if (!day && (x + 6)**2 + (y + 5)**2 < (radius - 1)**2) continue;
      box(moonX + x, moonY + y, 1, 1, light);
    }
  }
  if (day) {
    for (const [x, y] of [[.138, 76], [.158, 69], [.177, 79]]) {
      box(x*width, y, 3, 1, '#725550');
      box(x*width+3, y+1, 1, 1, '#725550');
      box(x*width+4, y-1, 3, 1, '#725550');
    }
  }
  // Break the clouds into horizontal runs with a sunlit lower edge.
  for (let i = 0; i < 36; i++) {
    const x = random()*width, y = 77 + random()*70;
    if (abs(x/width - .5) < .23) continue;
    const length = 10 + random()*34;
    for (let j = 0; j < 6; j++) {
      box(x + random()*length*.7, y - random()*6, length*random(), 1 + random()*2, pick('#ffacbe1a', '#fffdf47a'));
    }
    box(x + 3, y+1, length, 1, pick('#ffb09554', '#fffdf4b0'));
  }
  // Successive ridges recede towards the head of the valley.
  function pine(x, y, h, color) {
    box(x, y-h, h > 50 ? 2 : 1, h+1, color);
    for (let j = 2; j < h*.93; j++) {
      const step = (j % (h > 32 ? 7 : 4)) / (h > 32 ? 7 : 4);
      const w = j * (.11 + .075*step + random()*.06);
      box(x - w, y-h+j, w*2+1, 1, color);
      if (step > .6) box(x-w-1, y-h+j+1, w*2+3, 1, color);
    }
  }
  const ridges = pick(
    ['#986e97','#695888','#494773','#353a61','#222a49','#151c36','#101427'],
    ['#f6b480','#de966c','#b78668','#94835f','#597063','#35584d','#233d39']
  );
  ridges.slice(0, 6).forEach((color, i) => {
    for (let x = 0; x < width; x++) {
      const slope = (1 - Math.sin(Math.PI * x / width)) ** .56;
      const peak = abs(sin(x * .041 + 11 * i)) * 15 + abs(sin(x * .097 + i)) * 6;
      const y = round(145 + 7*i - slope * (46 - i*3) + slope * peak + 3*sin(x*.12 + i) + 1.1*cos(x*.36) + random()*2);
      box(x, y, 1, height-y, color);
      if (i > 2 && random() < .5) pine(x, y + 2, round(3 + random()*(i-2)*4), color);
    }
  });
  const ground = pick('#14182c', '#4c694e');
  for (let x = 0; x < width; x++) {
    const level = 208 - 9*cos(x*.019) + 4*sin(x*.044);
    box(x, level, 1, height-level, ground);
    for (let j = 0; j < 6; j++) box(x, level+random()*40, 1+random()*3, 1, pick('#8c84bc38', '#f7cf696b'));
  }
  // Gabled cabin, with a trail back to the bottom of the frame.
  const house = round(width * (compact ? .21 : .097)), floor = 206;
  const roof = pick('#19192f', '#5a352f'), wood = pick('#694453','#a35836');
  for (let i = 0; i < 70; i++) {
    const x = house - 8 + sin(i*.107)*8 - i*.2;
    box(x - i*.13 + random()*2, floor + i, 5 + i*.37, 1, pick('#7c627e','#e4ba70'));
  }
  box(house-20, floor-20, 41, 20, pick('#3b2b40','#81442b'));
  box(house-20, floor-20, 19, 20, wood);
  for (let i = 0; i < 6; i++) box(house-20, floor-17+i*3, 41, 1, '#190f2628');
  for (let i = 0; i < 14; i++) {
    box(house-11-i, floor-33+i, 2*i+1, 1, wood);
    box(house-11+i, floor-33+i, 24, 1, roof);
    box(house-8+i, floor-32+i, 21, 1, pick('#35334e','#b84d30'));
    box(house-12-i, floor-33+i, 3, 1, roof);
    box(house-13-i, floor-33+i, 1, 1, pick('#ae8390','#ffe0a1'));
  }
  box(house+5, floor-38, 4, 10, roof);
  box(house+4, floor-38, 6, 2, roof);
  for (let i = 0; i < 14; i++) box(house+6-i+sin(i*.55)*3, floor-41-i*2, 3+i*.48, 2, pick('#c3afc5','#fff7df') + (130-i*8).toString(16));
  box(house-15, floor-14, 9, 14, roof);
  box(house-20, floor-2, 41, 2, roof);
  for (const dx of [-13, 3, 12]) {
    const x = house + dx;
    box(x-1, floor-14, 7, 10, roof);
    box(x, floor-13, 5, 8, '#ffae4d');
    box(x, floor-12, 5, 6, '#fff19e');
    box(x+2, floor-13, 1, 8, '#995032');
    box(x, floor-10, 5, 1, '#995032');
    glow(x+2, floor-9, 14, '#ff8c354d');
  }
  glow(house-10, floor, 10, '#ff9b4c52');
  for (const [x, h] of [[1,85],[16,63],[27,35],[92,44],[100,70],[114,39]]) {
    if (!compact || x < 90) pine(x, 212 + 5*sin(x), h, ridges[6]);
  }
  for (let x = width; x > width*.69; x -= 7 + random()*10) pine(x, 212, 35 + (x/width-.68)*random()*196, ridges[6]);
  for (let x = 0; x < width; x++) {
    const y = 257 + 4*cos(x*.067) - 34*(abs(x/width-.5)*2)**6 + random()*3;
    box(x, y, 1, height-y, ridges[6]);
    if (random() < .25) box(x, y - 2, 1, 3, ridges[6]);
    if (random() < .1) box(x, y - 4, 2, 2, pick('#a294b4','#ffcc68'));
  }
  for (let i = 0; i < width*.14; i++) {
    const x = random()*width, y = 179 + random()*64;
    box(x, y, 1, 1, '#ffdc8b');
    glow(x, y, 4, '#ffc43f42');
  }
  const fade = ctx.createLinearGradient(0, 213, 0, height);
  const base = pick('#08090f', '#f6f6f8');
  fade.addColorStop(0, base+'00');
  fade.addColorStop(1, base);
  box(0, 213, width, 63, fade);
  return canvas;
}

for (const day of [false, true]) {
  for (const compact of [false, true]) {
    const file = 'markdown-editor-' + (day ? 'dawn' : 'night') + (compact ? '-compact' : '') + '.png';
    const path = new URL('../src/assets/images/products/' + file, import.meta.url);
    writeFileSync(path, panorama(day, compact).toBuffer('image/png'));
  }
}
