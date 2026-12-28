import { describe, expect, it } from 'vitest';
import { GROUND, MEMBERS, canReach, electricityAvailable, generateTree, gripWindow, landingBranch, rescueOnBranch, singCatsCloser, solveIK, willBreak } from '../src/model';
import { levelScore, readBest, writeBest } from '../src/score';

describe('seeded trees', () => {
  it('repeats a seed and changes different seeds', () => {
    expect(generateTree('encore', 3)).toEqual(generateTree('encore', 3));
    expect(generateTree('encore', 3)).not.toEqual(generateTree('other', 3));
  });
  it('provides an unbreakable, reachable path to every cat for all five levels', () => {
    for (let seed = 0; seed < 80; seed++) for (let level = 1; level <= 5; level++) {
      const tree = generateTree(String(seed), level);
      let position = { x: 210, y: GROUND };
      for (const branch of tree.branches.filter(b => b.safe)) {
        expect(canReach(position, branch)).toBe(true);
        for (const member of MEMBERS) expect(willBreak(branch, member)).toBe(false);
        position = branch;
      }
      expect(tree.cats).toHaveLength(level);
      for (const branch of tree.branches) expect(branch.length).toBeGreaterThanOrEqual(Math.abs(branch.x - 210));
      expect(new Set(tree.cats.map(c => c.branchId)).size).toBe(level);
      for (const cat of tree.cats) expect(tree.branches[cat.branchId].safe).toBe(true);
      expect(tree.top).toBeLessThan(-600);
    }
  });
  it('rejects invalid levels', () => {
    expect(() => generateTree('seed', 0)).toThrow();
    expect(() => generateTree('seed', 6)).toThrow();
  });
});

describe('climbing and rescue', () => {
  it('makes thin branches sensitive to the selected member weight', () => {
    const twig = { ...generateTree('seed', 1).branches[1], strength: 0.8 };
    expect(willBreak(twig, MEMBERS[0])).toBe(false);
    expect(willBreak(twig, MEMBERS[3])).toBe(true);
    twig.broken = true;
    expect(canReach({ x: twig.x, y: twig.y + 50 }, twig)).toBe(false);
  });
  it('allows climbing back down to a missed cat, but not grabbing the current branch', () => {
    const branch = generateTree('seed', 1).branches[0];
    expect(canReach({ x: branch.x, y: branch.y - 80 }, branch)).toBe(true);
    expect(canReach(branch, branch)).toBe(false);
  });
  it('drops three sturdy branches below the takeoff point after a crack', () => {
    const tree = generateTree('seed', 1);
    expect(landingBranch(tree, tree.branches[13], tree.branches[10])).toBe(tree.branches[4]);
    expect(landingBranch(tree, tree.branches[3], tree.branches[2])).toBeUndefined();
  });
  it('awards each cat once and only when its actual branch is reached', () => {
    const tree = generateTree('seed', 2);
    const cat = tree.cats[0];
    expect(rescueOnBranch(tree, cat.branchId - 1)).toEqual([]);
    expect(rescueOnBranch(tree, cat.branchId)).toEqual([cat]);
    expect(rescueOnBranch(tree, cat.branchId)).toEqual([]);
  });
  it('conceals only some higher-level cats without changing their rescue conditions', () => {
    expect(generateTree('seed', 2).cats.some(c => c.concealed)).toBe(false);
    const tree = generateTree('seed', 5);
    const concealed = tree.cats.filter(c => c.concealed);
    expect(concealed).toHaveLength(3);
    expect(rescueOnBranch(tree, concealed[0].branchId)).toEqual([concealed[0]]);
  });

  describe('scores', () => {
    it('banks cat points and full seconds of time bonus, without a negative bonus', () => {
      expect(levelScore(3, 12.8)).toBe(870);
      expect(levelScore(2, -1)).toBe(500);
    });
    it('saves and reads a high score and rejects corrupt data', () => {
      const values = new Map<string, string>();
      const storage = {
        setItem: (key: string, value: string) => { values.set(key, value) },
        getItem: (key: string) => values.get(key) ?? null,
      };
      const record = { score: 4120, member: 'Dylan', level: 4 };
      writeBest(storage, record);
      expect(readBest(storage)).toEqual(record);
      expect(() => readBest({ getItem: () => '{"score":-1}' })).toThrow();
    });
  });
  it('moves unrescued cats down only onto safe branches above the player', () => {
    const tree = generateTree('seed', 3);
    tree.cats[0].rescued = true;
    const original = tree.cats.map(c => c.branchId);
    singCatsCloser(tree, { x: 210, y: GROUND });
    expect(tree.cats[0].branchId).toBe(original[0]);
    for (const cat of tree.cats.slice(1)) {
      const b = tree.branches[cat.branchId];
      expect(b.safe).toBe(true);
      expect(b.y).toBeGreaterThan(tree.branches[original[cat.id]].y);
      expect(b.y).toBeLessThan(GROUND);
    }
  });
});

describe('member powers and IK', () => {
  it('disables Dylan in rain but grants the explicit final-storm override', () => {
    expect(electricityAvailable(3)).toBe(false);
    expect(electricityAvailable(5)).toBe(true);
    expect(gripWindow(MEMBERS[3])).toBeGreaterThan(gripWindow(MEMBERS[0]));
  });
  it('solves an elbow with fixed upper and lower limb lengths', () => {
    const root = { x: 0, y: 0 };
    const target = { x: 25, y: -14 };
    for (const direction of [-1, 1]) {
      const elbow = solveIK(root, target, 22, 22, direction);
      expect(Math.hypot(elbow.x, elbow.y)).toBeCloseTo(22);
      expect(Math.hypot(elbow.x - target.x, elbow.y - target.y)).toBeCloseTo(22);
    }
  });
});
