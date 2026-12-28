import Phaser from 'phaser';
import { type Member, type Point, solveIK } from './model';

const ink = 0x343f43;
const skin = 0xefbc99;
export function drawMember(g: Phaser.GameObjects.Graphics, member: Member, foot: Point, hand?: Point, time = 0, extension = 0): number {
  const s = member.height;
  const x = foot.x;
  const y = foot.y;
  const body = { x, y: y - (39 + 12 * extension) * s };
  const leftShoulder = { x: x - 12 * s, y: body.y - 16 * s };
  const rightShoulder = { x: x + 12 * s, y: body.y - 16 * s };
  const leftHand = hand ?? { x: x - 23 * s, y: y - 19 * s + Math.sin(time) * 2 };
  const rightHand = hand ? { x: hand.x + 11, y: hand.y + 5 } : { x: x + 23 * s, y: y - 23 * s };
  const limb = (root: Point, target: Point, a: number, b: number, bend: number, color: number, width: number) => {
    const distance = Math.hypot(target.x - root.x, target.y - root.y);
    const limit = (a + b) * s - 0.001;
    if (distance > limit) target = { x: root.x + (target.x - root.x) / distance * limit, y: root.y + (target.y - root.y) / distance * limit };
    const joint = solveIK(root, target, a * s, b * s, bend);
    g.lineStyle(width * s + 3, ink, 1);
    g.beginPath(); g.moveTo(root.x, root.y); g.lineTo(joint.x, joint.y); g.lineTo(target.x, target.y); g.strokePath();
    g.lineStyle(width * s, color, 1);
    g.beginPath(); g.moveTo(root.x, root.y); g.lineTo(joint.x, joint.y); g.lineTo(target.x, target.y); g.strokePath();
    if (color === shirt) { g.fillStyle(skin); g.fillCircle(target.x, target.y, 4 * s); }
  };
  const shirt = Phaser.Display.Color.HexStringToColor(member.color).color;
  const pants = member.id === 'mason' ? 0x292938 : member.id === 'dylan' ? 0x81808b : 0x4c6379;
  limb({ x: x - 7 * s, y: body.y + 10 * s }, { x: x - 12 * s, y: y - 3 }, 19, 20, 1, pants, 9);
  limb({ x: x + 7 * s, y: body.y + 10 * s }, { x: x + 12 * s, y: y - 3 }, 19, 20, -1, pants, 9);
  g.fillStyle(ink); g.fillRoundedRect(x - 21 * s, y - 7, 19 * s, 10, 4); g.fillRoundedRect(x + 4 * s, y - 7, 19 * s, 10, 4);
  g.lineStyle(1.4, 0xe7dbcb); g.lineBetween(x - 20 * s, y + 1, x - 4 * s, y + 1); g.lineBetween(x + 5 * s, y + 1, x + 22 * s, y + 1);
  limb(leftShoulder, leftHand, 22, 22, -1, shirt, 8);
  limb(rightShoulder, rightHand, 22, 22, 1, shirt, 8);
  g.fillStyle(ink); g.fillRoundedRect(x - 16 * s, body.y - 21 * s, 32 * s, 37 * s, 8);
  g.fillStyle(shirt); g.fillRoundedRect(x - 14 * s, body.y - 19 * s, 28 * s, 33 * s, 7);
  g.fillStyle(ink, 0.22); g.fillTriangle(x + 14 * s, body.y - 13 * s, x + 14 * s, body.y + 13 * s, x - 7 * s, body.y + 13 * s);
  if (member.id === 'dylan') {
    // An original kitten emblem, not a reproduction of a licensed character.
    g.fillStyle(0xfff6ec); g.fillTriangle(x - 9 * s, body.y - 5, x - 7 * s, body.y - 15, x - 2 * s, body.y - 7);
    g.fillTriangle(x + 9 * s, body.y - 5, x + 7 * s, body.y - 15, x + 2 * s, body.y - 7);
    g.fillEllipse(x, body.y - 3, 19 * s, 15 * s);
    g.fillStyle(ink); g.fillCircle(x - 4 * s, body.y - 3, 1.2); g.fillCircle(x + 4 * s, body.y - 3, 1.2);
    g.fillStyle(0xdb8b88); g.fillTriangle(x - 2, body.y, x + 2, body.y, x, body.y + 3);
  } else if (member.id === 'cameron') {
    g.fillStyle(0x813b45); g.fillTriangle(x - 13 * s, body.y - 17, x + 13 * s, body.y - 17, x, body.y - 3);
    g.lineStyle(1.3, 0xf2c1aa); g.lineBetween(x - 4, body.y - 9, x - 5, body.y + 5); g.lineBetween(x + 5, body.y - 9, x + 4, body.y + 4);
  } else if (member.id === 'mason') {
    g.lineStyle(4, 0x36343d); g.lineBetween(x + 10, body.y - 15, x - 10, body.y + 11);
    g.lineStyle(1, 0xc09875); g.lineBetween(x + 10, body.y - 15, x - 10, body.y + 11);
  } else {
    g.fillStyle(0xe8d294); g.fillTriangle(x - 2, body.y - 7, x + 8, body.y - 9, x - 2, body.y + 4); g.fillTriangle(x + 2, body.y, x - 8, body.y + 3, x + 1, body.y + 9);
  }
  return body.y - 34 * s;
}

export function drawCat(g: Phaser.GameObjects.Graphics, id: number, x: number, y: number, t = 0, scale = 1): void {
  const colors = [0xaa7951, 0xc18d60, 0x929ca5, 0xf3ece2, 0xe9a15e];
  const c = colors[id];
  const fat = id === 4 ? 1.3 : id === 3 ? 0.85 : 1;
  g.lineStyle(6 * scale, ink); g.beginPath(); g.moveTo(x + 13 * scale, y - 7 * scale);
  g.lineTo(x + 24 * scale, y - 13 * scale + Math.sin(t) * 3); g.lineTo(x + 25 * scale, y - 21 * scale); g.strokePath();
  g.lineStyle(3.5 * scale, c); g.strokePath();
  g.fillStyle(ink); g.fillEllipse(x, y - 11 * scale, 32 * fat * scale, 26 * scale);
  g.fillStyle(c); g.fillEllipse(x, y - 11 * scale, 28 * fat * scale, 23 * scale);
  if (id === 3 || id === 4) { g.fillStyle(id === 3 ? 0xd99054 : 0xffffff); g.fillEllipse(x - 6 * scale, y - 12 * scale, 13 * scale, 15 * scale) }
  const head = y - 27 * scale;
  g.fillStyle(ink); g.fillTriangle(x - 14 * scale, head + 1, x - 13 * scale, head - 16 * scale, x - 3 * scale, head - 5 * scale);
  g.fillTriangle(x + 14 * scale, head + 1, x + 13 * scale, head - 16 * scale, x + 3 * scale, head - 5 * scale);
  g.fillEllipse(x, head, 31 * scale, 27 * scale);
  g.fillStyle(c); g.fillEllipse(x, head, 27 * scale, 24 * scale);
  g.fillTriangle(x - 12 * scale, head, x - 11 * scale, head - 12 * scale, x - 4 * scale, head - 4 * scale);
  g.fillTriangle(x + 12 * scale, head, x + 11 * scale, head - 12 * scale, x + 4 * scale, head - 4 * scale);
  g.fillStyle(0xe9a2a4); g.fillTriangle(x - 10 * scale, head - 4 * scale, x - 10 * scale, head - 10 * scale, x - 6 * scale, head - 5 * scale);
  g.fillTriangle(x + 10 * scale, head - 4 * scale, x + 10 * scale, head - 10 * scale, x + 6 * scale, head - 5 * scale);
  if (id < 2) {
    g.lineStyle(2 * scale, 0x795135); g.lineBetween(x - 5 * scale, head - 10 * scale, x - 3 * scale, head - 5 * scale);
    g.lineBetween(x, head - 11 * scale, x, head - 6 * scale); g.lineBetween(x + 5 * scale, head - 10 * scale, x + 3 * scale, head - 5 * scale);
  }
  if (id === 3) { g.fillStyle(0x6a5b50); g.fillEllipse(x + 7 * scale, head - 2 * scale, 12 * scale, 14 * scale) }
  g.fillStyle(ink); g.fillEllipse(x - 6 * scale, head, 4 * scale, 6 * scale); g.fillEllipse(x + 6 * scale, head, 4 * scale, 6 * scale);
  g.fillStyle(0xffffff); g.fillCircle(x - 7 * scale, head - 1 * scale, 1.1 * scale); g.fillCircle(x + 5 * scale, head - 1 * scale, 1.1 * scale);
  g.fillStyle(0xd7828e); g.fillTriangle(x - 2 * scale, head + 4 * scale, x + 2 * scale, head + 4 * scale, x, head + 7 * scale);
  g.lineStyle(scale, ink); g.lineBetween(x - 4 * scale, head + 9 * scale, x, head + 7 * scale); g.lineBetween(x, head + 7 * scale, x + 4 * scale, head + 9 * scale);
  g.lineStyle(scale, 0xfff6e9, 0.85);
  for (const side of [-1, 1]) { g.lineBetween(x + side * 9 * scale, head + 5 * scale, x + side * 18 * scale, head + 3 * scale); g.lineBetween(x + side * 9 * scale, head + 7 * scale, x + side * 18 * scale, head + 8 * scale) }
  g.fillStyle(c); g.fillEllipse(x - 8 * scale, y, 9 * scale, 6 * scale); g.fillEllipse(x + 8 * scale, y, 9 * scale, 6 * scale);
}
