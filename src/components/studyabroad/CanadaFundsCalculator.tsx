import { useState } from 'preact/hooks';
import type { FunctionalComponent } from 'preact';
import { calculateCanada, cad, inrFmt } from './canada';
import type { CanadaInput, CanadaResult } from './canada';

const QUEBEC = 'https://www.quebec.ca/en/education/study-quebec/required-conditions/costs-studies';

const FIELDS = { familySize: '1', tuition: '', transport: '', alreadyPaid: '', scholarship: '', rate: '' };
type Field = keyof typeof FIELDS;

const num = (s: string) => {
  if (s.trim() === '') return 0;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

const CanadaFundsCalculator: FunctionalComponent = () => {
  const [province, setProvince] = useState<'other' | 'quebec'>('other');
  const [v, setV] = useState({ ...FIELDS });
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ r: CanadaResult; i: CanadaInput } | null>(null);

  const set = (k: Field) => (e: Event) => setV((s) => ({ ...s, [k]: (e.target as HTMLInputElement).value }));

  function onSubmit(e: Event) {
    e.preventDefault();
    const familySize = num(v.familySize);
    if (!Number.isInteger(familySize) || familySize < 1 || familySize > 15) {
      setError('Enter the number of people coming, including you, as a whole number from 1 to 15.');
      return;
    }
    const i: CanadaInput = {
      familySize,
      tuition: num(v.tuition),
      transport: num(v.transport),
      alreadyPaid: num(v.alreadyPaid),
      scholarship: num(v.scholarship),
      rate: num(v.rate),
    };
    if (Object.values(i).some((x) => Number.isNaN(x))) {
      setError('Use plain numbers without letters or symbols.');
      return;
    }
    if (i.tuition === 0) {
      setError('Enter your first-year tuition fee from your offer letter.');
      return;
    }
    setError('');
    setResult({ r: calculateCanada(i), i });
  }

  const field = (k: Field, label: string, hint?: string) => (
    <div class="field">
      <label for={`ca-${k}`}>{label}</label>
      <input id={`ca-${k}`} type="text" inputMode="decimal" autoComplete="off" value={v[k]} onInput={set(k)}
        aria-describedby={hint ? `ca-${k}-hint` : undefined} />
      {hint && <p class="hint" id={`ca-${k}-hint`}>{hint}</p>}
    </div>
  );

  return (
    <section class="tool" aria-labelledby="ca-heading">
      <h2 id="ca-heading">Calculate the funds you must show</h2>
      <form onSubmit={onSubmit} noValidate>
        <fieldset>
          <legend>Where and who</legend>
          <div class="form-grid">
            <div class="field">
              <label for="ca-province">Where you will study</label>
              <select id="ca-province" value={province} onChange={(e) => { setProvince((e.target as HTMLSelectElement).value as 'other' | 'quebec'); setResult(null); }}>
                <option value="other">Any province or territory except Quebec</option>
                <option value="quebec">Quebec</option>
              </select>
            </div>
            {province === 'other' && field('familySize', 'People coming, including you', 'Count your spouse and children only if they come with you.')}
          </div>
        </fieldset>

        {province === 'quebec' ? (
          <p class="callout" style={{ marginTop: 0 }}>
            Quebec sets its own amounts for the Quebec Acceptance Certificate (CAQ). See the{' '}
            <a href={QUEBEC} rel="noopener" target="_blank">Quebec government’s costs of studies page</a>.
          </p>
        ) : (
          <>
            <fieldset>
              <legend>First-year costs (Canadian dollars)</legend>
              <div class="form-grid">
                {field('tuition', 'First-year tuition (CAD)', 'From your letter of acceptance.')}
                {field('transport', 'Travel to and from Canada for everyone (CAD, optional)', 'Your estimate of flight costs.')}
                {field('alreadyPaid', 'Tuition or housing already paid to the school (CAD, optional)', 'Only if you have the school’s receipt.')}
                {field('scholarship', 'Scholarship for the first year (CAD, optional)')}
              </div>
            </fieldset>
            <fieldset>
              <legend>In rupees</legend>
              <div class="form-grid">
                {field('rate', 'Rupees for 1 Canadian dollar (optional)', 'Use today’s rate from your bank.')}
              </div>
            </fieldset>
            <div class="form-actions">
              <button type="submit" class="btn">Calculate</button>
              {error && <p class="error" role="alert" style={{ marginTop: '.75rem' }}>{error}</p>}
            </div>
          </>
        )}
      </form>

      <div aria-live="polite">
        {result && province === 'other' && (
          <div class="results">
            <p class="results-summary">
              Funds to show for the first year: <strong>{cad(result.r.toShow)}</strong>
              {result.i.rate > 0 && <> (about <strong>{inrFmt(result.r.toShowInr)}</strong>)</>}.
            </p>
            <div class="table-wrap">
              <table>
                <caption>How the amount is worked out</caption>
                <tbody>
                  <tr><th scope="row">Living expenses for {result.i.familySize} {result.i.familySize === 1 ? 'person' : 'people'} (IRCC table)</th><td class="num">{cad(result.r.living)}</td></tr>
                  <tr><th scope="row">First-year tuition</th><td class="num">{cad(result.i.tuition)}</td></tr>
                  <tr><th scope="row">Travel to and from Canada</th><td class="num">{cad(result.i.transport)}</td></tr>
                  <tr><th scope="row">Total first-year cost</th><td class="num">{cad(result.r.totalNeeded)}</td></tr>
                  {result.r.covered > 0 && <tr><th scope="row">Less tuition already paid and scholarship</th><td class="num">−{cad(result.r.covered)}</td></tr>}
                  <tr><th scope="row">Funds you still need to show</th><td class="num"><strong>{cad(result.r.toShow)}</strong></td></tr>
                  {result.i.rate > 0 && <tr><th scope="row">In rupees at ₹{result.i.rate} per CAD</th><td class="num">{inrFmt(result.r.toShowInr)}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <p class="disclaimer">
        This is a guide based on IRCC’s published amounts. The visa officer decides whether your proof is enough, and for a
        course longer than a year you must also explain how you will pay for the later years.
      </p>
    </section>
  );
};

export default CanadaFundsCalculator;
