import { describe, expect, it } from 'vitest';
import { GROUND } from '../src/model';
import { swayAtHeight, TreeMotion } from '../src/tree-motion';

describe('tree motion', () => {
  it('anchors the roots and bends the canopy progressively more with height', () => {
    const top = GROUND - 1800;
    expect(swayAtHeight(GROUND + 24, top)).toBe(0);
    expect(swayAtHeight(GROUND, top)).toBe(0);
    const low = swayAtHeight(GROUND - 150, top);
    const high = swayAtHeight(top + 150, top);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low * 5);
    expect(swayAtHeight(top, top)).toBe(1);
  });

  it('ramps into a storm, then keeps moving as its amplitude and speed decay', () => {
    const motion = new TreeMotion();
    const frame = 1 / 60;
    expect(Math.abs(motion.step('storm', frame))).toBeLessThan(1);
    for (let i = 0; i < 120; i++) motion.step('storm', frame);
    const before = motion.step('storm', frame);
    const { amplitude, frequency } = motion;
    expect(amplitude).toBeGreaterThan(45);
    const after = motion.step(undefined, frame);
    expect(motion.amplitude).toBeGreaterThan(amplitude * .95);
    expect(motion.amplitude).toBeLessThan(amplitude);
    expect(motion.frequency).toBeLessThan(frequency);
    expect(Math.abs(after - before)).toBeLessThan(7);
    for (let i = 0; i < 180; i++) motion.step(undefined, frame);
    expect(motion.amplitude).toBeLessThan(1);
  });
});
