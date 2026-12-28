import { WIDTH, seededRandom } from './model';
import { easeToward, type HazardKind } from './tree-motion';

type Brush = CanvasRenderingContext2D;
const palette = ['#c95d57', '#3f777a', '#ad8855', '#645c85', '#3c5468', '#9d5370'];
const skins = ['#f0bb91', '#be825d', '#db9c79', '#895940', '#f5cfac'];
const crowd = Array.from({ length: 25 }, (_, i) => {
  const r = seededRandom(`crowd:${i}`);
  return { x: 12 + (i % 9) * 49 + (r() - .5) * 20, row: Math.floor(i / 9),
    skin: skins[i % skins.length], shirt: palette[i % palette.length], hair: ['#352936', '#593b37', '#a67344'][i % 3],
    sign: i % 7 === 0 || i === 17, longHair: i % 2 === 1, scale: .67 + r() * .21, phase: r() * 8 };
});
function fill(c: Brush, data: string, color: string, edge?: string): void {
  const path = new Path2D(data);
  c.fillStyle = color; c.fill(path);
  if (edge) { c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke(path) }
}
function line(c: Brush, x: number, y: number, xx: number, yy: number, color: string, width: number): void {
  c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

const fanSprites = crowd.map(f => {
  const canvas = document.createElement('canvas');
  canvas.width = 94; canvas.height = 98;
  const c = canvas.getContext('2d')!;
  c.translate(54, 42);
  c.lineCap = 'round';
  line(c, -12, 19, -24, 3, '#332a36', 8);
  line(c, 12, 20, 23, 4, '#332a36', 8);
  line(c, -12, 19, -24, 3, f.skin, 5);
  line(c, 12, 20, 23, 4, f.skin, 5);
  fill(c, 'M-16 22Q-13 11 0 12T16 22L16 53-16 53Z', f.shirt, '#332a36');
  fill(c, 'M-15 29L-8 34-6 53H-16Z', '#332a365b');
  fill(c, 'M-5 10 6 10 5 17Q0 22-5 16Z', f.skin);
  fill(c, 'M-12-5Q-11-19 1-17T13-5V6Q8 16 0 16T-12 7Z', f.skin, '#332a36');
  fill(c, f.longHair ? 'M-15 9Q-19-11-8-16Q4-25 15-12L16 4 11 3 6-9Q1-1-10 0L-10 13Z' : 'M-14 3-16-9-11-16-4-15 1-20 7-16 13-16 17-8 13 2 9-7 2-3-3-8-11 0Z', f.hair, '#332a36');
  line(c, -6, 3, -4, 3, '#392938', 1.8); line(c, 5, 3, 7, 3, '#392938', 1.8);
  fill(c, 'M-4 8Q0 10 5 7Q1 16-4 8Z', '#603642');
  if (f.sign) {
    line(c, -24, 2, -24, -22, '#a67b54', 3);
    c.translate(-23, -28); c.rotate(-.1);
    fill(c, 'M-23-9 23-9 23 9-23 9Z', '#efe0ad', '#493748');
    c.fillStyle = '#763c54'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(f.row === 0 ? 'ETHAN!' : 'ENCORE', 0, 3);
  }
  return canvas;
});

export function drawCrowd(c: Brush, ground: number, clock: number, reduced: boolean): void {
  for (let i = 0; i < crowd.length; i++) {
      const f = crowd[i];
      const bounce = reduced ? 0 : Math.sin(clock * 12 + f.phase) * (3 + f.row * 1.1);
      c.save();
      c.translate(f.x + (f.row % 2 ? 18 : 0), ground + f.row * 22 - 21 + bounce);
      c.scale(f.scale, f.scale); c.rotate(bounce * .017);
      c.drawImage(fanSprites[i], -54, -42);
      c.restore();
  }
}

export class WeatherMotion {
  gust = 0;
  downpour = 0;
  fans = 0;
  squirrel = 0;
  windTravel = 0;
  rainTravel = 0;

  step(kind: HazardKind | undefined, dt: number): void {
    this.gust = easeToward(this.gust, Number(kind === 'wind' || kind === 'storm'), dt, 3.1);
    this.downpour = easeToward(this.downpour, Number(kind === 'storm' || kind === 'rain'), dt, 3.1);
    this.fans = easeToward(this.fans, Number(kind === 'fans'), dt, 4);
    this.squirrel = easeToward(this.squirrel, Number(kind === 'squirrel'), dt, 7);
    this.windTravel += dt * (108 + 137 * this.gust);
    this.rainTravel += dt * (.58 + .42 * this.downpour);
  }
}

export function drawWeather(c: Brush, level: number, clock: number, weather: WeatherMotion, flash: number, reduced: boolean): void {
  const height = c.canvas.height;
  const { gust, downpour, fans, squirrel } = weather;
  const rain = level === 3 || level === 5;
  const time = reduced ? 0 : clock;
  const alert = Math.max(fans, squirrel);
  if (gust || rain || alert) {
    c.save();
    const vignette = c.createRadialGradient(WIDTH / 2, height / 2, 110, WIDTH / 2, height / 2, 405);
    vignette.addColorStop(0, '#24243800');
    vignette.addColorStop(1, vignetteColor(level, alert));
    c.globalAlpha = Math.max(alert, gust, rain ? .75 : 0);
    c.fillStyle = vignette; c.fillRect(0, 0, WIDTH, height);
    c.restore();
  }
  if (rain) {
    const force = .58 + .42 * downpour;
    const travel = reduced ? 0 : weather.rainTravel;
    for (let i = 0; i < (reduced ? 30 : 140); i++) {
      const x = (i * 131 + travel * (90 + i % 5 * 12)) % (WIDTH + 67) - 20;
      const y = (i * 83 + travel * (330 + i % 6 * 44)) % (height + 70) - 40;
      const depth = i % 5;
      line(c, x, y, x - (15 + depth * 3) * force, y + 18 + depth * 7,
        depth > 2 ? '#e9f7f491' : '#a0c9d36b', .65 + depth * .37);
    }
  }
  if (gust || level === 2 || level === 5) {
    c.save();
    for (let i = 0; i < 25; i++) {
      c.globalAlpha = i < 10 && (level === 2 || level === 5) ? .48 + .52 * gust : gust;
      const x = (i * 129 + (reduced ? 0 : weather.windTravel)) % (WIDTH + 200) - 140;
      const y = (i * 113 + time * 39) % height;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 45, y + 4, x + 105 + i % 5 * 12, y - 27);
      c.strokeStyle = '#f9f3d98f'; c.lineWidth = 1 + i % 4 * .52; c.stroke();
      if (gust && i % 2 === 0) {
        c.save(); c.globalAlpha = gust; c.translate(x + 23, y); c.rotate(time * 3 + i);
        fill(c, 'M0 0Q9-9 20-4 12 6 0 0', palette[i % palette.length]); c.restore();
      }
    }
    c.restore();
  }
  if (flash >= 0 && flash < .62) {
    const alpha = Math.max(0, 1 - flash / .62);
    c.save(); c.globalAlpha = alpha;
    c.fillStyle = reduced ? '#baccff16' : '#d5ddff42'; c.fillRect(0, 0, WIDTH, height);
    const bolt = new Path2D('M319-5 281 73 317 63 268 143 288 86 257 97 292-5Z');
    c.shadowColor = '#a2b7ff'; c.shadowBlur = 21; c.fillStyle = '#fff3d8'; c.fill(bolt);
    fill(c, 'M299 55 352 79 371 109 346 86 291 62Z M291 82 245 108 222 102 249 101 289 73Z', '#f2ddff');
    c.restore();
  }
}

function vignetteColor(level: number, alert: number): string {
  const base = level === 5 ? [27, 28, 66] : [41, 52, 72];
  return `rgba(${base.map((value, i) => Math.round(value + ([107, 49, 57][i] - value) * alert)).join(',')}, .36)`;
}
