import { GROUND, HEIGHT, WIDTH, seededRandom, type Branch, type Tree } from './model';
import { swayAtHeight } from './tree-motion';

type Brush = CanvasRenderingContext2D;
const ink = '#382d36';
const greens = ['#233e3e', '#31574a', '#447255', '#597e49', '#85a657', '#b4ba68'];
export const trunk = (y: number): number => WIDTH / 2 + 8 * Math.sin((y - GROUND) / 120) + 9 * Math.sin((y - GROUND) / 260);
function surface(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  return canvas;
}
function ellipse(c: Brush, x: number, y: number, rx: number, ry: number, color: string, angle = 0, outline?: string): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
  if (outline) { c.strokeStyle = outline; c.stroke() }
}
function paint(c: Brush, path: string, fill: string | CanvasGradient, edge?: string, width = 1): void {
  const p = new Path2D(path);
  c.fillStyle = fill; c.fill(p);
  if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(p) }
}
function leaf(c: Brush, x: number, y: number, size: number, angle: number, color: number): void {
  c.save(); c.translate(x, y); c.rotate(angle);
  paint(c, `M0 0 Q${size * .3} ${-size * .62} ${size} 0 Q${size * .39} ${size * .58} 0 0`, greens[color]);
  if (color > 2) {
    c.strokeStyle = '#d6ca7c75'; c.lineWidth = .7;
    c.beginPath(); c.moveTo(1, 0); c.lineTo(size * .83, 0); c.stroke();
  }
  c.restore();
}
function cluster(c: Brush, x: number, y: number, size: number, random: () => number, dense = false): void {
  ellipse(c, x, y, size, size * .53, greens[dense ? 1 : 2], -.16);
  for (let i = 0; i < (dense ? 32 : 22); i++) {
    const a = random() * Math.PI * 2;
    const spread = Math.sqrt(random()) * size;
    leaf(c, x + Math.cos(a) * spread, y + Math.sin(a) * spread * .58, 7 + random() * size * .62,
      a + (random() - .5), Math.floor(random() * 6));
  }
}

export class CanopyArt {
  private readonly backdrop: HTMLCanvasElement;
  private readonly branches: HTMLCanvasElement[];
  private readonly covers: HTMLCanvasElement[];
  private readonly roots: number[];

  constructor(tree: Tree, level: number, seed: string) {
    this.backdrop = surface(WIDTH, HEIGHT);
    const c = this.backdrop.getContext('2d')!;
    const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
    const colors = level === 5 ? ['#29384f', '#526983', '#a4a9a4'] : level === 3 ? ['#49677a', '#829c9b', '#cbd0a9'] : ['#5686a0', '#9dcbcb', '#edd9a7'];
    colors.forEach((color, i) => sky.addColorStop(i === 1 ? .63 : i / 2, color));
    c.fillStyle = sky; c.fillRect(0, 0, WIDTH, HEIGHT);
    const glow = c.createRadialGradient(68, 460, 9, 68, 460, 195);
    glow.addColorStop(0, level === 5 ? '#b8abcb64' : '#fff2bead'); glow.addColorStop(1, '#fff2be00');
    c.fillStyle = glow; c.fillRect(0, 0, WIDTH, HEIGHT);
    const random = seededRandom(`${seed}:${level}:illustration`);
    const rootRandom = seededRandom(`${seed}:${level}:branch-roots`);
    this.roots = tree.branches.map(b => {
      const depth = (b.y - tree.top) / (GROUND - tree.top);
      // Roots stay on the branch's own side of the trunk's center line.
      return (5 + 35 * Math.max(0, Math.min(1, depth)) ** .65) * (.15 + rootRandom() * .75);
    });
    this.branches = tree.branches.map(b => this.branch(b, random));
    this.covers = Array.from({ length: 5 }, () => {
      const cover = surface(120, 75);
      const ctx = cover.getContext('2d')!;
      cluster(ctx, 54, 34, 26, random, true); cluster(ctx, 73, 48, 16, random, true);
      return cover;
    });
  }

  private branch(b: Branch, random: () => number): HTMLCanvasElement {
    const canvas = surface(276, 166);
    const c = canvas.getContext('2d')!;
    const startX = 33 + this.roots[b.id], startY = 115;
    const anchor = b.side * (b.x - trunk(b.y)) - this.roots[b.id];
    const length = b.length - this.roots[b.id];
    const endX = startX + length;
    const rise = 24 + random() * 25;
    const rootY = startY + rise * Math.max(0, anchor / length) ** .82;
    const tipY = rootY - rise;
    const width = b.strength * 15;
    const wood = c.createLinearGradient(0, rootY + 12, endX / 2, tipY - 8);
    wood.addColorStop(0, '#493238'); wood.addColorStop(.56, '#805143'); wood.addColorStop(1, '#ac7650');
    const limb = (a: number, y: number, x: number, v: number, thick: number) =>
      paint(c, `M${a} ${y - thick / 2} Q${(a + x) / 2} ${y - 12} ${x} ${v} Q${(a + x) / 2} ${y + 1} ${a} ${y + thick / 2}Z`, wood, ink, 1.5);
    for (let i = 0; i < (b.safe ? 4 : 3); i++) {
      const at = (i + 1) / (b.safe ? 4.7 : 3.7);
      const x = startX + at * length;
      const y = rootY - rise * at ** .82;
      const tx = x + 14 + random() * 34, ty = y - 27 - random() * 39;
      limb(x, y, tx, ty, 6.5 - i * .8);
      limb(tx - 8, ty + 11, tx - 24 + random() * 16, ty - 9, 3.3);
      cluster(c, tx + 3, ty - 5, 12 + random() * 14, random);
    }
    // Only a short flare: reaching further back would paint wood over the bark to the center line.
    const back = Math.min(5, this.roots[b.id] * .25);
    paint(c, `M${startX - back} ${rootY - width * .68} Q${startX + 30} ${rootY - width * .35} ${startX + anchor} ${startY - 1} Q${endX - 32} ${tipY + 3} ${endX} ${tipY} L${endX - 11} ${tipY + 9} Q${startX + anchor + 4} ${startY + width * .47} ${startX - back} ${rootY + width * .67}Q${startX - back - width * .55} ${rootY} ${startX - back} ${rootY - width * .68}Z`,
      wood, ink, 1.7);
    c.strokeStyle = '#e0a46c81'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(startX - back / 2, rootY - width * .24); c.quadraticCurveTo(startX + anchor, startY + 3, endX - 9, tipY + 3); c.stroke();
    ellipse(c, startX + anchor * .62, rootY - rise * .24, 4, 1.7, '#4d343655', -.26);
    cluster(c, endX - 4, tipY - 9, 19 + random() * 9, random);
    return canvas;
  }

  draw(c: Brush, tree: Tree, top: number, clock: number, sway: number, storm: number): void {
    const height = c.canvas.height;
    c.drawImage(this.backdrop, 0, 0, WIDTH, height);
    const y = (world: number) => world - top;
    for (let i = 0; i < 13; i++) {
      const cx = ((i * 137 + clock * (storm ? 26 : 4)) % 620) - 100;
      const cy = ((i * 113 - top * .17) % (height + 75)) - 34;
      ellipse(c, cx, cy, 77 + i % 4 * 29, 9 + i % 3 * 12, storm ? '#303b56ab' : '#f6ebcc80', -.08);
      ellipse(c, cx - 18, cy - 12, 48 + i % 3 * 12, 12, storm ? '#47516c9e' : '#f3ece089', -.10);
    }
    const horizon = y(474);
    if (horizon < height) {
      const ocean = c.createLinearGradient(0, horizon, 0, y(GROUND));
      ocean.addColorStop(0, storm ? '#304459' : '#38647b'); ocean.addColorStop(1, storm ? '#75918b' : '#96baac');
      c.fillStyle = ocean; c.fillRect(0, horizon, WIDTH, height - horizon);
      paint(c, `M0 ${horizon + 2} Q22 ${horizon - 29} 65 ${horizon - 15} L132 ${horizon + 10} L0 ${horizon + 16}Z`, storm ? '#48566a' : '#577e7e');
      for (let i = 0; i < 46; i++) {
        const x = (i * 73 + clock * (7 + i % 6)) % 525 - 58;
        const yy = horizon + 3 + i * 3.3;
        c.strokeStyle = ['#d4e8cd86', '#f8ebc891', '#254f6359'][i % 3]; c.lineWidth = 1 + i % 5 * .45;
        c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + 16, yy - 3, x + 28 + i % 5 * 11, yy); c.stroke();
      }
      paint(c, `M0 ${y(639)} Q96 ${y(610)} 211 ${y(631)} Q332 ${y(642)} 420 ${y(613)} V${height + 15} H0Z`, storm ? '#7a786a' : '#c2a779');
      ellipse(c, 218, y(656), 149, 27, '#524b426b');
      for (let i = 0; i < 34; i++) ellipse(c, (i * 61) % WIDTH, y(640 + (i * 11) % 64), 3 + i % 7, 2 + i % 3, i % 2 ? '#756750' : '#e0c697', -.17);
      paint(c, `M171 ${y(577)} Q175 ${y(625)} 133 ${y(648)} L73 ${y(671)} Q121 ${y(663)} 159 ${y(658)} L208 ${y(679)} L247 ${y(660)} 314 ${y(677)} Q249 ${y(636)} 246 ${y(594)}Z`, '#715049', ink, 2.4);
    }
    const bark = c.createLinearGradient(160, 0, 259, 0);
    ['#46343c', '#89604a', '#ab7854', '#543c3b'].forEach((color, i) => bark.addColorStop(i / 3, color));
    const shift = (world: number) => sway * swayAtHeight(world, tree.top);
    const spine = (world: number, edge: number) => {
      const fraction = Math.max(0, Math.min(1, (world - tree.top) / (GROUND - tree.top)));
      return trunk(world) + shift(world) + edge * (5 + 35 * fraction ** .65);
    };
    c.beginPath();
    const start = Math.max(tree.top, top - 20);
    const end = Math.min(GROUND + 24, top + height + 20);
    c.moveTo(spine(start, -1), y(start));
    for (let row = start; row < end; row += 12) c.lineTo(spine(row, -1), y(row));
    for (let row = end; row > start; row -= 12) c.lineTo(spine(row, 1), y(row));
    c.closePath(); c.fillStyle = bark; c.fill(); c.strokeStyle = ink; c.lineWidth = 2.4; c.stroke();
    for (let i = 0; i < 8; i++) {
      const offset = (i - 3.5) * .23;
      c.beginPath();
      for (let row = start; row < end; row += 12) {
        const x = spine(row, offset) + Math.sin(row / (28 + i * 5) + i) * 3.7;
        if (row === start) c.moveTo(x, y(row)); else c.lineTo(x, y(row));
      }
      c.strokeStyle = i % 3 === 0 ? '#e2a97073' : '#33282e66'; c.lineWidth = 1 + i % 4 * .7; c.stroke();
    }
    for (const b of tree.branches) {
      const by = y(b.y);
      if (by < -55 || by > height + 135) continue;
      c.save();
      c.transform(b.side, 0, (shift(b.y + 1) - shift(b.y - 1)) / 2, 1, trunk(b.y) + shift(b.y), by);
      if (b.broken) {
        c.translate(this.roots[b.id], 0);
        paint(c, 'M-13 2 42-5 35 1 47 7 37 9 43 15-12 17Z', '#8d674b', ink, 1.6);
      }
      else c.drawImage(this.branches[b.id], -33, -115);
      c.restore();
    }
  }

  cover(c: Brush, id: number, x: number, y: number, rustle: number): void {
    c.drawImage(this.covers[id], x - 58 + rustle, y - 57);
  }
}

const squirrel = surface(112, 100);
const sc = squirrel.getContext('2d')!;
paint(sc, 'M48 84Q80 86 96 55Q109 28 87 17Q68 6 61 22Q55 33 72 36Q88 34 83 54Q77 69 47 72Z', '#843f36', ink, 3);
paint(sc, 'M57 77Q92 73 96 44Q98 24 80 20Q73 18 68 25Q78 23 85 34Q96 58 57 77Z', '#dd8d54');
paint(sc, 'M20 81Q23 69 30 62Q23 51 30 40Q38 32 47 39L51 29 59 34 57 45Q73 60 62 76Q60 86 47 91H23Z', '#b96540', ink, 2.6);
paint(sc, 'M29 46Q23 30 33 29Q41 31 40 43M29 56 15 61Q14 67 31 69Q34 84 48 82Q53 70 47 62Z', '#f5c48b', ink, 1.8);
paint(sc, 'M42 87Q47 76 57 83L66 91H45ZM23 70Q34 71 37 77L20 80 15 77Z', '#994d36', ink, 1.5);
ellipse(sc, 34, 53, 4.8, 5.5, '#292333'); ellipse(sc, 33, 51.5, 1.6, 1.6, '#fff3cf'); ellipse(sc, 16, 61, 3, 2.3, ink);
paint(sc, 'M22 68l5 1-1 5-4-1z', '#fff0d9', ink, .75);

export function drawSquirrel(c: Brush, x: number, y: number, direction: number, t: number): void {
  c.save(); c.translate(x, y + 3 * Math.sin(t * 26)); c.scale(direction, 1); c.rotate(Math.sin(t * 15) * .08);
  c.drawImage(squirrel, -48, -68, 96, 86); c.restore();
}
