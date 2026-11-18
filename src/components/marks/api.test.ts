import { describe, expect, it, vi } from 'vitest';
import {
  API_BASE,
  FALLBACK_SHIFTS,
  errorMessage,
  fetchShifts,
  fetchWithRetry,
  formatShift,
  groupShifts,
  parseMarks,
  parsePrediction,
  predict,
} from './api';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('formatShift and groupShifts', () => {
  it('formats a shift id', () => {
    expect(formatShift('2026-01-21_S1')).toBe('21 Jan 2026, Shift 1 (morning)');
    expect(formatShift('2026-04-06_S2')).toBe('6 Apr 2026, Shift 2 (afternoon)');
    expect(formatShift('bad')).toBe('bad');
  });

  it('groups shifts by session month', () => {
    const groups = groupShifts(FALLBACK_SHIFTS);
    expect(groups.map((g) => g.label)).toEqual(['January 2026', 'April 2026']);
    expect(groups[0].ids).toHaveLength(10);
    expect(groups[1].ids).toHaveLength(8);
  });
});

describe('parseMarks', () => {
  it('accepts 0 to 300, with decimals', () => {
    expect(parseMarks('180')).toEqual({ ok: true, value: 180 });
    expect(parseMarks(' 0 ')).toEqual({ ok: true, value: 0 });
    expect(parseMarks('300')).toEqual({ ok: true, value: 300 });
    expect(parseMarks('152.5')).toEqual({ ok: true, value: 152.5 });
  });

  it('rejects empty, non-numeric and out-of-range values', () => {
    expect(parseMarks('').ok).toBe(false);
    expect(parseMarks('abc').ok).toBe(false);
    expect(parseMarks('-4').ok).toBe(false);
    expect(parseMarks('301').ok).toBe(false);
  });
});

describe('errorMessage', () => {
  it('handles a string detail (400)', () => {
    expect(errorMessage(400, { detail: 'Marks must be between 0 and 300' })).toBe('Marks must be between 0 and 300');
  });

  it('handles a validation list (422)', () => {
    const body = { detail: [{ type: 'missing', loc: ['body', 'marks'], msg: 'Field required' }] };
    expect(errorMessage(422, body)).toBe('marks: Field required');
  });

  it('falls back to a generic message', () => {
    expect(errorMessage(503, null)).toMatch(/503/);
  });
});

describe('parsePrediction', () => {
  it('parses a single-shift response', () => {
    const p = parsePrediction({ marks: 180, model_used: 'Smooth spline + shift (v2)', shift: '2026-01-21_S1', percentile: 99.507, rank: 7582 });
    expect(p).toEqual({ marks: 180, percentile: 99.507, rank: 7582, shift: '2026-01-21_S1', model: 'Smooth spline + shift (v2)' });
  });

  it('parses an all-shift response with a range', () => {
    const p = parsePrediction({
      marks: 180, model_used: 'x (Ensembled)', shift: null, percentile: 99.238,
      low: 98.776, high: 99.55, rank: 11724, rank_best: 6922, rank_worst: 18838,
    });
    expect(p.shift).toBeNull();
    expect(p.range).toEqual({ low: 98.776, high: 99.55, rankBest: 6922, rankWorst: 18838 });
  });

  it('throws on a malformed response', () => {
    expect(() => parsePrediction({ marks: 180 })).toThrow();
  });
});

describe('fetchWithRetry', () => {
  it('retries once after a network error', async () => {
    const fetchImpl = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(json(200, { ok: true }));
    const res = await fetchWithRetry('u', {}, { fetchImpl });
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries once after a 5xx', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(json(503, {})).mockResolvedValueOnce(json(200, {}));
    const res = await fetchWithRetry('u', {}, { fetchImpl });
    expect(res.status).toBe(200);
  });

  it('does not retry a 4xx', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(400, { detail: 'bad' }));
    const res = await fetchWithRetry('u', {}, { fetchImpl });
    expect(res.status).toBe(400);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('throws after the retry also fails', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('down'));
    await expect(fetchWithRetry('u', {}, { fetchImpl })).rejects.toThrow('down');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe('predict and fetchShifts', () => {
  it('sends marks and shift, and parses the result', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { marks: 180, model_used: 'm', shift: '2026-01-21_S1', percentile: 99.507, rank: 7582 }));
    const p = await predict(180, '2026-01-21_S1', { fetchImpl });
    expect(p.rank).toBe(7582);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(`${API_BASE}/predict`);
    expect(JSON.parse(init.body)).toEqual({ marks: 180, shift: '2026-01-21_S1' });
  });

  it('omits the shift when none is chosen', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { marks: 50, model_used: 'm', shift: null, percentile: 74, rank: 1, low: 63, high: 82, rank_best: 1, rank_worst: 2 }));
    await predict(50, null, { fetchImpl });
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({ marks: 50 });
  });

  it('surfaces the API error message', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(400, { detail: 'Invalid shift. Valid options are: [...]' }));
    await expect(predict(180, '2030-01-01_S1', { fetchImpl })).rejects.toThrow('Invalid shift');
  });

  it('reads the shift list and drops malformed ids', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { valid_shifts: ['2026-01-21_S1', 'nope'] }));
    expect(await fetchShifts({ fetchImpl })).toEqual(['2026-01-21_S1']);
  });
});
