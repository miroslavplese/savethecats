export const CAT_POINTS = 250;
export const URGENT_SECONDS = 10;
const KEY = 'trueblood-best-v1';

export interface BestScore { score: number; member: string; level: number }

export function levelScore(rescued: number, remaining: number): number {
  return rescued * CAT_POINTS + 10 * Math.max(0, Math.floor(remaining));
}

export function readBest(storage: Pick<Storage, 'getItem'>): BestScore | undefined {
  const value = storage.getItem(KEY);
  if (!value) return undefined;
  const record: Partial<BestScore> | null = JSON.parse(value);
  if (record && typeof record.score === 'number' && Number.isSafeInteger(record.score) && record.score > 0
    && typeof record.member === 'string' && typeof record.level === 'number' && Number.isInteger(record.level)
    && record.level >= 1 && record.level <= 5) {
    return { score: record.score, member: record.member, level: record.level };
  }
  throw new Error('Invalid saved Trueblood high score');
}

export function writeBest(storage: Pick<Storage, 'setItem'>, record: BestScore): void {
  storage.setItem(KEY, JSON.stringify(record));
}
