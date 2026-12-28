export type MemberId = 'ethan' | 'mason' | 'dylan' | 'cameron';
export interface Member {
  id: MemberId;
  name: string;
  role: string;
  description: string;
  strength: string;
  weakness: string;
  color: string;
  speed: number;
  weight: number;
  height: number;
}
export const MEMBERS: Member[] = [
  { id: 'ethan', name: 'Ethan', role: 'Bass · Skateboarder', description: 'Short, fluffy brown hair and brown eyes. The smallest brother.',
    strength: 'The fastest climber. Light enough for thinner branches.', weakness: 'His fans shake the tree once or twice each level.',
    color: '#749bb7', speed: 1.35, weight: 0.7, height: 0.88 },
  { id: 'mason', name: 'Mason', role: 'Vocals · Rhythm guitar', description: 'Fluffy dark-brown hair, brown eyes, a sage shirt and a skater spirit.',
    strength: 'Sing once per level to bring every remaining cat closer.', weakness: 'One song per level. Make it count.',
    color: '#8e9a79', speed: 1.06, weight: 0.82, height: 0.96 },
  { id: 'dylan', name: 'Dylan', role: 'Lead guitar', description: 'Dark curls, brown eyes and his unmistakable red cat sweater.',
    strength: 'Electric riffs chase squirrels away. Supercharged in level 5!', weakness: 'Rain disables electricity in level 3.',
    color: '#d94f59', speed: 1, weight: 0.9, height: 1 },
  { id: 'cameron', name: 'Cameron', role: 'Drums', description: 'Tall, blond curls, blue eyes and round glasses. A red hoodie.',
    strength: 'Strong arms and legs give a longer window to grip.', weakness: 'A hard fall can knock his glasses off and blur the view.',
    color: '#bf5553', speed: 0.92, weight: 1, height: 1.12 },
];
export const CAT_NAMES = ['Hobbs', 'Calvin', 'Cassie', 'Andie', 'Ed Sheeran'];
export const LEVELS = [
  { name: 'A little help', subtitle: 'One little tabby. One very big tree.', weather: 'clear', seconds: 65 },
  { name: 'Against the wind', subtitle: 'Two brothers are hiding in the leaves.', weather: 'wind', seconds: 95 },
  { name: 'Rain check', subtitle: 'Three cats. Slippery bark. Steady hands.', weather: 'rain', seconds: 125 },
  { name: 'Nut a good time', subtitle: 'Four cats, and some territorial squirrels.', weather: 'squirrels', seconds: 150 },
  { name: 'The final encore', subtitle: 'Five cats. One wild thunderstorm.', weather: 'storm', seconds: 185 },
] as const;
export const WIDTH = 420;
export const HEIGHT = 700;
export const GROUND = 640;
export const REACH = 155;
export interface Point { x: number; y: number }
export interface Branch extends Point {
  id: number;
  side: number;
  length: number;
  strength: number;
  safe: boolean;
  broken: boolean;
}
export interface Cat { id: number; branchId: number; rescued: boolean; concealed: boolean }
export interface Tree { branches: Branch[]; cats: Cat[]; top: number }

export function seededRandom(seed: string): () => number {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTree(seed: string, level: number): Tree {
  if (!Number.isInteger(level) || level < 1 || level > 5) throw new Error('Level must be between 1 and 5.');
  const random = seededRandom(`${seed}:tree:${level}`);
  const branches: Branch[] = [];
  const rows = 12 + level * 4;
  let y = GROUND;
  let last: Point = { x: WIDTH / 2, y };
  for (let row = 0; row < rows; row++) {
    y -= 70 + random() * 21;
    const side = random() > 0.5 ? 1 : -1;
    let x = WIDTH / 2 + side * (37 + random() * 38);
    // The sturdy spine is always reachable, even when a side branch snaps.
    if (Math.hypot(x - last.x, y - last.y) > REACH - 8) x = WIDTH / 2 + side * 36;
    branches.push({ id: branches.length, x, y, side, length: 75 + random() * 70,
      strength: 1.08 + random() * 0.4, safe: true, broken: false });
    last = { x, y };
    const twigSide = -side;
    const twigX = WIDTH / 2 + twigSide * (78 + random() * 60);
    branches.push({ id: branches.length, x: twigX,
      y: y + 18 + random() * 30, side: twigSide, length: Math.max(90 + random() * 100, Math.abs(twigX - WIDTH / 2) + 12),
      strength: 0.4 + random() * 0.58, safe: false, broken: false });
  }
  const cats = Array.from({ length: level }, (_, id) => ({
    id,
    branchId: Math.min(rows - 1, Math.floor((id + 1) * (rows - 2) / level) + 1) * 2,
    rescued: false,
    concealed: level >= 3 && (id === level - 1 || level >= 4 && id === 1 || level === 5 && id === 3),
  }));
  return { branches, cats, top: y - 170 };
}

export function canReach(from: Point, branch: Branch): boolean {
  return !branch.broken && Math.abs(branch.y - from.y) > 12 && Math.hypot(branch.x - from.x, branch.y - from.y) <= REACH;
}
export function willBreak(branch: Branch, member: Member): boolean {
  return branch.strength < member.weight;
}
export function landingBranch(tree: Tree, from: Point, previous: Point): Branch | undefined {
  return tree.branches.filter(b => b.safe && !b.broken && b.y > Math.max(from.y, previous.y) + 12)
    .sort((a, b) => a.y - b.y)[2];
}
export function rescueOnBranch(tree: Tree, branchId: number): Cat[] {
  const cats = tree.cats.filter(c => c.branchId === branchId && !c.rescued);
  for (const cat of cats) cat.rescued = true;
  return cats;
}
export function singCatsCloser(tree: Tree, player: Point): void {
  for (const cat of tree.cats.filter(c => !c.rescued)) {
    const original = tree.branches[cat.branchId];
    const lower = tree.branches.filter(b => b.safe && !b.broken && b.y > original.y && b.y < player.y - 25)
      .sort((a, b) => a.y - b.y)[1];
    if (lower) cat.branchId = lower.id;
  }
}
export function electricityAvailable(level: number): boolean { return level !== 3 }
export function gripWindow(member: Member): number { return member.id === 'cameron' ? 3.2 : 1.8 }

export function solveIK(root: Point, target: Point, upper: number, lower: number, bend: number): Point {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const distance = Math.max(0.001, Math.min(upper + lower - 0.001, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const angle = Math.acos(Math.max(-1, Math.min(1, (upper * upper + distance * distance - lower * lower) / (2 * upper * distance))));
  return { x: root.x + Math.cos(base + bend * angle) * upper, y: root.y + Math.sin(base + bend * angle) * upper };
}
