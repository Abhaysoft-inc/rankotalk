import { describe, expect, it, vi } from 'vitest';
import saved from '../../data/marks-percentile-shifts-2026.json';
import median from '../../data/marks-percentile-2026.json';
import { FALLBACK_SHIFTS, type Prediction } from './api';
import { predictWithBackup, savedPrediction } from './saved';
import type { ShiftData } from './shiftTables';

const data = saved as ShiftData;
const loadSaved = async () => data;
const liveAnswer: Prediction = { marks: 150, percentile: 97.19, rank: 43231, shift: '2026-01-22_S1', model: 'live' };

describe('savedPrediction', () => {
  it('matches the live model for one shift', () => {
    expect(savedPrediction(data, 150, '2026-01-22_S1')).toMatchObject({ percentile: 97.19, rank: 43_231, shift: '2026-01-22_S1' });
  });

  it('matches the live model at every saved mark when no shift is chosen', () => {
    for (const r of median.rows) {
      const p = savedPrediction(data, r.marks, null)!;
      expect(Math.abs(p.percentile - r.percentile), `${r.marks} marks`).toBeLessThanOrEqual(0.0011);
      expect(p.range!.low).toBeCloseTo(r.low, 2);
      expect(p.range!.high).toBeCloseTo(r.high, 2);
    }
  });

  it('covers every shift offered in the dropdown', () => {
    for (const id of FALLBACK_SHIFTS) expect(savedPrediction(data, 152.5, id), id).not.toBeNull();
    expect(savedPrediction(data, 150, '2027-01-20_S1')).toBeNull();
  });
});

describe('predictWithBackup', () => {
  it('uses the live answer when it arrives in time, without loading the saved file', async () => {
    const load = vi.fn(loadSaved);
    const p = await predictWithBackup(150, '2026-01-22_S1', { live: async () => liveAnswer, loadSaved: load });
    expect(p).toMatchObject({ saved: false, model: 'live' });
    expect(load).not.toHaveBeenCalled();
  });

  it('uses the saved data when the live model fails', async () => {
    const p = await predictWithBackup(150, '2026-01-22_S1', { live: async () => { throw new Error('down'); }, loadSaved });
    expect(p).toMatchObject({ saved: true, percentile: 97.19, rank: 43_231 });
  });

  it('uses the saved data when the live model is slow', async () => {
    const p = await predictWithBackup(150, null, { live: () => new Promise(() => {}), loadSaved, waitMs: 10 });
    expect(p.saved).toBe(true);
    expect(p.range).toBeDefined();
  });

  it('keeps waiting for the live answer when the shift is not in the saved data', async () => {
    const live = () => new Promise<Prediction>((r) => setTimeout(() => r({ ...liveAnswer, shift: '2027-01-20_S1' }), 40));
    expect(await predictWithBackup(150, '2027-01-20_S1', { live, loadSaved, waitMs: 5 })).toMatchObject({ saved: false });
  });

  it('passes on the live error when there is no backup', async () => {
    const live = async () => { throw new Error('Invalid shift'); };
    await expect(predictWithBackup(150, '2027-01-20_S1', { live, loadSaved })).rejects.toThrow('Invalid shift');
    const broken = async () => { throw new Error('offline'); };
    await expect(predictWithBackup(150, null, { live, loadSaved: broken })).rejects.toThrow('Invalid shift');
  });
});
