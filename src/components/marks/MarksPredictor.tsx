import { useEffect, useState } from 'preact/hooks';
import type { FunctionalComponent } from 'preact';
import { FALLBACK_SHIFTS, fetchShifts, formatShift, groupShifts, parseMarks } from './api';
import { predictWithBackup, type BackedPrediction } from './saved';

const fmtRank = (n: number) => n.toLocaleString('en-IN');
const fmtPct = (n: number) => n.toFixed(3);

const MarksPredictor: FunctionalComponent = () => {
  const [marks, setMarks] = useState('');
  const [shift, setShift] = useState('');
  const [shifts, setShifts] = useState<string[]>(FALLBACK_SHIFTS);
  const [result, setResult] = useState<BackedPrediction | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  // Load the live shift list. This also wakes the model server, which sleeps when idle.
  useEffect(() => {
    let alive = true;
    fetchShifts()
      .then((list) => alive && setShifts(list))
      .catch(() => {
        /* keep the fallback list */
      });
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(e: Event) {
    e.preventDefault();
    setError('');
    const parsed = parseMarks(marks);
    if (!parsed.ok) {
      setResult(null);
      setError(parsed.error);
      return;
    }
    setLoading(true);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 2500);
    try {
      setResult(await predictWithBackup(parsed.value, shift || null));
    } catch (err) {
      setResult(null);
      const msg = err instanceof Error ? err.message : '';
      setError(
        msg && !/abort|network|fetch/i.test(msg)
          ? msg
          : 'The prediction server did not answer. It may still be waking up: please wait a moment and try again.',
      );
    } finally {
      clearTimeout(slowTimer);
      setLoading(false);
      setSlow(false);
    }
  }

  return (
    <section class="tool" aria-labelledby="marks-heading">
      <h2 id="marks-heading">Marks to percentile and rank predictor</h2>
      <form onSubmit={onSubmit} noValidate>
        <div class="form-grid">
          <div class="field">
            <label for="marks-value">Your JEE Main marks (out of 300)</label>
            <input
              id="marks-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 180"
              value={marks}
              onInput={(e) => setMarks((e.target as HTMLInputElement).value)}
              aria-describedby="marks-hint"
            />
            <p class="hint" id="marks-hint">Use your expected score from the answer key, after negative marking.</p>
          </div>
          <div class="field">
            <label for="marks-shift">Your exam shift</label>
            <select id="marks-shift" value={shift} onChange={(e) => setShift((e.target as HTMLSelectElement).value)} aria-describedby="shift-hint">
              <option value="">Not sure, or not listed (show the range across shifts)</option>
              {groupShifts(shifts).map((g) => (
                <optgroup label={g.label}>
                  {g.ids.map((id) => (
                    <option value={id}>{formatShift(id)}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p class="hint" id="shift-hint">Your shift is on your admit card. Percentiles differ from shift to shift. For JEE Main 2027, keep “Not sure”: a 2027 shift can only be modelled after NTA declares the result.</p>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn" disabled={loading}>
            {loading ? 'Predicting…' : 'Predict percentile and rank'}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {loading && slow && (
          <p class="hint" style={{ marginTop: '1rem' }}>
            The prediction server is slow right now. Please wait a moment.
          </p>
        )}
        {error && <p class="error" style={{ marginTop: '1rem' }}>{error}</p>}
        {result && !loading && (
          <div class="results">
            <p class="results-summary">
              <strong>
                Estimated percentile: {fmtPct(result.percentile)} · Estimated rank: {fmtRank(result.rank)}
              </strong>
            </p>
            {result.shift ? (
              <p>For {result.marks} marks in the {formatShift(result.shift)} shift.</p>
            ) : (
              result.range && (
                <p>
                  For {result.marks} marks, this is the middle estimate across all the shifts the model covers. Depending
                  on the shift, the percentile ranges from {fmtPct(result.range.low)} to {fmtPct(result.range.high)},
                  which is a rank of about {fmtRank(result.range.rankBest)} to {fmtRank(result.range.rankWorst)}.
                  Choose your shift for a single estimate.
                </p>
              )
            )}
            {result.saved && (
              <p class="hint">
                The live server was slow, so this comes from a saved copy of the same model.
                {result.marks < 20 && ' Below 20 marks it can differ from the live result by a few percentile points.'}
              </p>
            )}
            <p>
              <a href={`/jee-main-college-predictor?rank=${result.rank}`}>See colleges for rank {fmtRank(result.rank)}</a>
            </p>
          </div>
        )}
      </div>

      <p class="disclaimer">
        An estimate from a statistical model of JEE Main 2026 shift results, not an official NTA figure. NTA publishes the
        real percentile on your score card and the final rank list. The rank uses the 15,38,468 candidates NTA reported
        for 2026.
      </p>
    </section>
  );
};

export default MarksPredictor;
