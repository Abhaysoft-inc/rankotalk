/**
 * Backup for the marks predictor. If the live model is slow or down, the answer is worked out from the model output
 * saved in src/data/marks-percentile-shifts-2026.json (every 5 marks, linear interpolation in between).
 * The saved file is loaded only when it is needed, so it does not slow down the page.
 */
import { predict as livePredict, type Prediction } from './api';
import { percentileAt, rankForPercentile, type ShiftData } from './shiftTables';

/** How long to wait for the live model before using the saved data. */
export const BACKUP_AFTER_MS = 5_000;

export type BackedPrediction = Prediction & { saved: boolean };

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Prediction from the saved model output. Returns null if the shift is not in the saved data. */
export function savedPrediction(data: ShiftData, marks: number, shift: string | null): Prediction | null {
  const rank = (p: number) => rankForPercentile(p, data.candidates);
  if (shift) {
    const found = data.shifts.find((s) => s.id === shift);
    if (!found) return null;
    const percentile = round3(percentileAt(found.rows, marks));
    return { marks, percentile, rank: rank(percentile), shift, model: 'saved' };
  }
  if (!data.shifts.length) return null;
  // No shift: the median and the range across shifts, as the live model does.
  const all = data.shifts.map((s) => percentileAt(s.rows, marks)).sort((a, b) => a - b);
  const mid = Math.floor(all.length / 2);
  const percentile = round3(all.length % 2 ? all[mid] : (all[mid - 1] + all[mid]) / 2);
  const low = round3(all[0]);
  const high = round3(all[all.length - 1]);
  return {
    marks,
    percentile,
    rank: rank(percentile),
    shift: null,
    model: 'saved',
    range: { low, high, rankBest: rank(high), rankWorst: rank(low) },
  };
}

const loadSavedData = async () => (await import('../../data/marks-percentile-shifts-2026.json')).default as ShiftData;

/** Asks the live model first. If it fails or takes longer than waitMs, answers from the saved data. */
export async function predictWithBackup(
  marks: number,
  shift: string | null,
  { live = livePredict as (m: number, s: string | null) => Promise<Prediction>, loadSaved = loadSavedData, waitMs = BACKUP_AFTER_MS } = {},
): Promise<BackedPrediction> {
  const livePromise = live(marks, shift).then((p): BackedPrediction => ({ ...p, saved: false }));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), waitMs);
  });
  try {
    const first = await Promise.race([livePromise.catch(() => null), timeout]);
    if (first) return first;
  } finally {
    clearTimeout(timer);
  }
  const backup = await loadSaved()
    .then((data) => savedPrediction(data, marks, shift))
    .catch(() => null);
  // Nothing saved for this shift: wait for the live answer, or pass on its error.
  return backup ? { ...backup, saved: true } : livePromise;
}
