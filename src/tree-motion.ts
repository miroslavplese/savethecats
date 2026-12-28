import { GROUND } from './model';

export type HazardKind = 'wind' | 'rain' | 'fans' | 'squirrel' | 'storm';
const motion: Record<HazardKind, [amplitude: number, frequency: number]> = {
  wind: [39, 4.7], rain: [13, 3.6], fans: [37, 10], squirrel: [0, 2], storm: [53, 6.3],
};

export function easeToward(value: number, target: number, dt: number, rate: number): number {
  const next = target + (value - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < .001 ? target : next;
}

export function swayAtHeight(worldY: number, treeTop: number): number {
  return Math.min(1, Math.max(0, (GROUND - worldY) / (GROUND - treeTop))) ** 1.35;
}

export class TreeMotion {
  private phase = 0;
  amplitude = 0;
  frequency = 2;

  step(kind: HazardKind | undefined, dt: number): number {
    const [amplitude, frequency] = kind ? motion[kind] : [0, 2];
    this.amplitude = easeToward(this.amplitude, amplitude, dt, amplitude ? 2.9 : 1.8);
    this.frequency = easeToward(this.frequency, frequency, dt, 1.8);
    this.phase += dt * this.frequency;
    return this.amplitude * Math.sin(this.phase);
  }
}
