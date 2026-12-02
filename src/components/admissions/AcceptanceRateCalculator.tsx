import { useState } from 'preact/hooks';
import type { FunctionalComponent } from 'preact';
import { computeRates, parseCount } from './rates';

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

const AcceptanceRateCalculator: FunctionalComponent = () => {
  const [applied, setApplied] = useState('');
  const [admitted, setAdmitted] = useState('');
  const [enrolled, setEnrolled] = useState('');

  const touched = applied.trim() !== '' && admitted.trim() !== '';
  const result = touched
    ? computeRates({
        applied: parseCount(applied),
        admitted: parseCount(admitted),
        enrolled: enrolled.trim() === '' ? undefined : parseCount(enrolled),
      })
    : null;

  const field = (id: string, label: string, value: string, set: (v: string) => void, hint: string) => (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onInput={(e) => set((e.target as HTMLInputElement).value)}
        aria-describedby={`${id}-hint`}
      />
      <p class="hint" id={`${id}-hint`}>{hint}</p>
    </div>
  );

  return (
    <section class="tool" aria-labelledby="rate-heading">
      <h2 id="rate-heading">Acceptance rate calculator</h2>
      <div class="form-grid">
        {field('rate-applied', 'Applicants', applied, setApplied, 'Common Data Set C1: first-time, first-year students who applied.')}
        {field('rate-admitted', 'Admitted', admitted, setAdmitted, 'C1: first-time, first-year students admitted.')}
        {field('rate-enrolled', 'Enrolled (optional)', enrolled, setEnrolled, 'C1: admitted students who enrolled. Gives the yield.')}
      </div>
      <div aria-live="polite">
        {result && result.ok && (
          <div class="results">
            <p class="results-summary">
              <strong>Acceptance rate: {fmt(result.acceptanceRate)}%</strong>
              {result.yieldRate !== undefined && <strong>{' '}· Yield: {fmt(result.yieldRate)}%</strong>}
            </p>
            <p>
              {Number.isFinite(result.oneIn)
                ? `About 1 in ${fmt(result.oneIn)} applicants was admitted.`
                : 'No applicants were admitted.'}{' '}
              Use this rate in the <a href="/college-admissions-calculator">college chance &amp; admissions calculator</a>.
            </p>
          </div>
        )}
        {result && !result.ok && <p class="error" style={{ marginTop: '1rem' }}>{result.error}</p>}
      </div>
      <p class="disclaimer">Acceptance rate = admitted ÷ applied × 100. Yield = enrolled ÷ admitted × 100. Use numbers from the same year.</p>
    </section>
  );
};

export default AcceptanceRateCalculator;
