/**
 * Client for the shift-wise JEE Main marks → percentile → rank model (Hugging Face Space).
 * Docs: POST /predict { marks, shift? }, POST /rank { percentile }, GET /shifts. No auth, CORS open.
 * The Space sleeps when idle, so the first call can take about a minute: use a long timeout and retry once.
 */

export const API_BASE = 'https://abhaytrains-jee-rank-predictor-blend.hf.space';
export const TIMEOUT_MS = 120_000;
export const MAX_MARKS = 300;

// Used until GET /shifts answers (or if it fails). Must match the API's list.
export const FALLBACK_SHIFTS = [
  '2026-01-21_S1', '2026-01-21_S2', '2026-01-22_S1', '2026-01-22_S2',
  '2026-01-23_S1', '2026-01-23_S2', '2026-01-24_S1', '2026-01-24_S2',
  '2026-01-28_S1', '2026-01-28_S2', '2026-04-02_S1', '2026-04-02_S2',
  '2026-04-04_S1', '2026-04-04_S2', '2026-04-05_S1', '2026-04-05_S2',
  '2026-04-06_S1', '2026-04-06_S2',
];

export type Prediction = {
  marks: number;
  percentile: number;
  rank: number;
  shift: string | null;
  model: string;
  /** Present only when no shift was given: the spread across all shifts. */
  range?: { low: number; high: number; rankBest: number; rankWorst: number };
};

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const SHIFT_RE = /^(\d{4})-(\d{2})-(\d{2})_S([12])$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function isShiftId(id: string): boolean {
  return SHIFT_RE.test(id);
}

/** "2026-01-21_S1" → "21 Jan 2026, Shift 1 (morning)" */
export function formatShift(id: string): string {
  const m = SHIFT_RE.exec(id);
  if (!m) return id;
  const [, y, mo, d, s] = m;
  return `${Number(d)} ${MONTHS[Number(mo) - 1]} ${y}, Shift ${s} (${s === '1' ? 'morning' : 'afternoon'})`;
}

/** Groups shift IDs by session label ("January 2026", "April 2026"), keeping order. */
export function groupShifts(ids: string[]): { label: string; ids: string[] }[] {
  const groups: { label: string; ids: string[] }[] = [];
  for (const id of ids) {
    const m = SHIFT_RE.exec(id);
    if (!m) continue;
    const label = `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(m[2]) - 1]} ${m[1]}`;
    const g = groups.find((x) => x.label === label);
    if (g) g.ids.push(id);
    else groups.push({ label, ids: [id] });
  }
  return groups;
}

/** Parses the marks field. Returns the number, or an error message for the user. */
export function parseMarks(input: string): { ok: true; value: number } | { ok: false; error: string } {
  const t = input.trim();
  if (t === '') return { ok: false, error: 'Enter your marks out of 300.' };
  const v = Number(t);
  if (!Number.isFinite(v)) return { ok: false, error: 'Enter a number, for example 180.' };
  if (v < 0 || v > MAX_MARKS) return { ok: false, error: 'Enter marks between 0 and 300. The model does not cover negative totals.' };
  return { ok: true, value: v };
}

/** Turns the API's error body into one readable sentence. 400 → string detail; 422 → list of validation errors. */
export function errorMessage(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0] as { msg?: string; loc?: unknown[] };
    const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : '';
    return [field, first.msg].filter(Boolean).join(': ') || `Request failed (${status}).`;
  }
  return `The prediction service returned an error (${status}). Please try again.`;
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** Validates and normalises a /predict response. Throws if required fields are missing. */
export function parsePrediction(body: unknown): Prediction {
  const b = (body ?? {}) as Record<string, unknown>;
  const marks = num(b.marks);
  const percentile = num(b.percentile);
  const rank = num(b.rank);
  if (marks === undefined || percentile === undefined || rank === undefined) {
    throw new Error('Unexpected response from the prediction service.');
  }
  const low = num(b.low);
  const high = num(b.high);
  const rankBest = num(b.rank_best);
  const rankWorst = num(b.rank_worst);
  return {
    marks,
    percentile,
    rank: Math.round(rank),
    shift: typeof b.shift === 'string' ? b.shift : null,
    model: typeof b.model_used === 'string' ? b.model_used : '',
    ...(low !== undefined && high !== undefined && rankBest !== undefined && rankWorst !== undefined
      ? { range: { low, high, rankBest: Math.round(rankBest), rankWorst: Math.round(rankWorst) } }
      : {}),
  };
}

/**
 * fetch with a timeout and one retry on network errors, timeouts and 5xx (the Space may be waking up).
 * 4xx responses are returned as they are, without a retry.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  { fetchImpl = fetch as FetchLike, timeoutMs = TIMEOUT_MS, retries = 1 } = {},
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { ...init, signal: controller.signal });
      if (res.status >= 500 && attempt < retries) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      return res;
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network error');
}

export async function fetchShifts(opts: { fetchImpl?: FetchLike; timeoutMs?: number } = {}): Promise<string[]> {
  const res = await fetchWithRetry(`${API_BASE}/shifts`, { method: 'GET' }, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as { valid_shifts?: unknown };
  const list = Array.isArray(body.valid_shifts) ? body.valid_shifts.filter((s): s is string => typeof s === 'string' && isShiftId(s)) : [];
  if (!list.length) throw new Error('No shifts returned.');
  return list;
}

export async function predict(
  marks: number,
  shift: string | null,
  opts: { fetchImpl?: FetchLike; timeoutMs?: number } = {},
): Promise<Prediction> {
  const res = await fetchWithRetry(
    `${API_BASE}/predict`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(shift ? { marks, shift } : { marks }),
    },
    opts,
  );
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // fall through with null body
  }
  if (!res.ok) throw new Error(errorMessage(res.status, body));
  return parsePrediction(body);
}
