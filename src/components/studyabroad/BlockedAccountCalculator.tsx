import { useState } from 'preact/hooks';
import type { FunctionalComponent } from 'preact';
import { PURPOSES, calculateBlocked, eur, inr } from './blocked';
import type { BlockedInput, BlockedResult, Purpose } from './blocked';

const FIELDS = {
  months: '12',
  scholarship: '',
  setupFee: '',
  monthlyFee: '',
  rate: '',
  buffer: '0',
  bankCharges: '',
};
type Field = keyof typeof FIELDS;

const num = (s: string) => {
  if (s.trim() === '') return 0;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

const BlockedAccountCalculator: FunctionalComponent = () => {
  const [purpose, setPurpose] = useState<Purpose>('study');
  const [v, setV] = useState({ ...FIELDS });
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ r: BlockedResult; i: BlockedInput } | null>(null);

  const set = (k: Field) => (e: Event) => setV((s) => ({ ...s, [k]: (e.target as HTMLInputElement).value }));

  function onSubmit(e: Event) {
    e.preventDefault();
    const months = num(v.months);
    if (!Number.isInteger(months) || months < 1 || months > 24) {
      setError('Enter the number of months as a whole number from 1 to 24. Most students need 12.');
      return;
    }
    const rate = num(v.rate);
    if (!(rate > 0)) {
      setError('Enter the exchange rate: how many rupees one euro costs today at your bank.');
      return;
    }
    const i: BlockedInput = {
      purpose,
      months,
      scholarshipMonthly: num(v.scholarship),
      setupFee: num(v.setupFee),
      monthlyFee: num(v.monthlyFee),
      rate,
      bufferPct: num(v.buffer),
      bankChargesInr: num(v.bankCharges),
    };
    if (Object.values(i).some((x) => typeof x === 'number' && Number.isNaN(x))) {
      setError('Use plain numbers without letters or symbols.');
      return;
    }
    setError('');
    setResult({ r: calculateBlocked(i), i });
  }

  const field = (k: Field, label: string, hint?: string) => (
    <div class="field">
      <label for={`ba-${k}`}>{label}</label>
      <input id={`ba-${k}`} type="text" inputMode="decimal" autoComplete="off" value={v[k]} onInput={set(k)}
        aria-describedby={hint ? `ba-${k}-hint` : undefined} />
      {hint && <p class="hint" id={`ba-${k}-hint`}>{hint}</p>}
    </div>
  );

  return (
    <section class="tool" aria-labelledby="ba-heading">
      <h2 id="ba-heading">Calculate your blocked account amount</h2>
      <form onSubmit={onSubmit} noValidate>
        <fieldset>
          <legend>Your plan</legend>
          <div class="form-grid">
            <div class="field">
              <label for="ba-purpose">Why you are going to Germany</label>
              <select id="ba-purpose" value={purpose} onChange={(e) => setPurpose((e.target as HTMLSelectElement).value as Purpose)}>
                {(Object.keys(PURPOSES) as Purpose[]).map((p) => (
                  <option value={p}>{PURPOSES[p].label}: {eur(PURPOSES[p].monthly)} a month</option>
                ))}
              </select>
            </div>
            {field('months', 'Months of money to show', 'Usually 12. If your course is shorter, ask the German mission how many months it needs.')}
            {field('scholarship', 'Scholarship per month (€, optional)', 'Only if the German mission accepts it as part of your proof.')}
          </div>
        </fieldset>

        <fieldset>
          <legend>Costs of sending the money</legend>
          <div class="form-grid">
            {field('rate', 'Rupees for 1 euro', 'Use today’s rate from your bank, not the rate shown on Google.')}
            {field('setupFee', 'Provider’s one-time fee (€, optional)', 'Add it only if it is charged on top of the deposit.')}
            {field('monthlyFee', 'Provider’s monthly fee (€, optional)', 'Add it only if it is charged on top of the deposit.')}
            {field('buffer', 'Extra margin for a weaker rupee (%)', 'For example 2. Use 0 if you send the money today.')}
            {field('bankCharges', 'Bank charges in India (₹, optional)', 'Ask your bank. Tax collected at source (TCS) is not included.')}
          </div>
        </fieldset>

        <div class="form-actions">
          <button type="submit" class="btn">Calculate</button>
          {error && <p class="error" role="alert" style={{ marginTop: '.75rem' }}>{error}</p>}
        </div>
      </form>

      <div aria-live="polite">
        {result && (
          <div class="results">
            <p class="results-summary">
              Amount to block: <strong>{eur(result.r.blocked)}</strong> for {result.i.months} months.
              {' '}You need about <strong>{inr(result.r.totalInr)}</strong> in total.
            </p>
            <div class="table-wrap">
              <table>
                <caption>How the amount is worked out</caption>
                <tbody>
                  <tr><th scope="row">Money you must show each month</th><td class="num">{eur(result.r.monthlyRequired)}</td></tr>
                  {result.i.scholarshipMonthly > 0 && (
                    <tr><th scope="row">Less your scholarship each month</th><td class="num">−{eur(Math.min(result.i.scholarshipMonthly, result.r.monthlyRequired))}</td></tr>
                  )}
                  <tr><th scope="row">To block each month</th><td class="num">{eur(result.r.monthlyToBlock)}</td></tr>
                  <tr><th scope="row">× {result.i.months} months = amount to block</th><td class="num">{eur(result.r.blocked)}</td></tr>
                  {result.r.providerFees > 0 && <tr><th scope="row">Provider fees</th><td class="num">{eur(result.r.providerFees)}</td></tr>}
                  <tr><th scope="row">Euros to send</th><td class="num">{eur(result.r.euroToSend)}</td></tr>
                  <tr><th scope="row">In rupees at ₹{result.i.rate} per euro</th><td class="num">{inr(result.r.inrForEuro)}</td></tr>
                  {result.r.bufferInr > 0 && <tr><th scope="row">Margin for a weaker rupee ({result.i.bufferPct}%)</th><td class="num">{inr(result.r.bufferInr)}</td></tr>}
                  {result.i.bankChargesInr > 0 && <tr><th scope="row">Bank charges</th><td class="num">{inr(result.i.bankChargesInr)}</td></tr>}
                  <tr><th scope="row">Total in rupees</th><td class="num"><strong>{inr(result.r.totalInr)}</strong></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <p class="disclaimer">
        This is a guide based on the amounts in German law. The German mission that handles your visa decides what it
        accepts, so check its current requirements before you transfer any money.
      </p>
    </section>
  );
};

export default BlockedAccountCalculator;
