import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calculator, CarFront, Check, ChevronDown, CircleDollarSign, RotateCcw, Save, Sparkles } from 'lucide-react';
import './styles.css';

const initial = { price: 38500, down: 15, downMode: 'percent', trade: 0, payoff: 0, tax: 7.25, fees: 850, term: 60, apr: 6.4, extra: 0, addCosts: false, insurance: 145, maintenance: 65 };
const presets = {
  Conservative: { down: 25, term: 48, apr: 6.4, extra: 0 },
  Standard: { down: 15, term: 60, apr: 6.4, extra: 0 },
  'Low monthly': { down: 10, term: 84, apr: 6.4, extra: 0 },
};
const money = (value, digits = 0) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);
const numberValue = (value) => Math.max(0, Number(value) || 0);

function paymentFor(principal, apr, months) {
  if (principal <= 0 || months <= 0) return 0;
  const rate = apr / 1200;
  return rate === 0 ? principal / months : principal * rate / (1 - (1 + rate) ** -months);
}
function buildSchedule(principal, apr, months, extra = 0) {
  const rate = apr / 1200;
  const basePayment = paymentFor(principal, apr, months);
  let balance = principal;
  let interest = 0;
  let month = 0;
  const rows = [];
  while (balance > 0.005 && month < 1200) {
    month += 1;
    const interestPart = balance * rate;
    const payment = Math.min(balance + interestPart, basePayment + extra);
    const principalPart = payment - interestPart;
    balance = Math.max(0, balance - principalPart);
    interest += interestPart;
    rows.push({ month, payment, principal: principalPart, interest: interestPart, balance });
  }
  return { rows, interest, months: month, basePayment };
}
function Field({ label, hint, children }) {
  return <label className="field"><span className="field-heading">{label}{hint && <small>{hint}</small>}</span>{children}</label>;
}
function App() {
  const [values, setValues] = useState(initial);
  const [preset, setPreset] = useState('Standard');
  const [saved, setSaved] = useState([]);
  const [showSchedule, setShowSchedule] = useState(false);
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const downAmount = values.downMode === 'percent' ? values.price * numberValue(values.down) / 100 : numberValue(values.down);
  const taxAmount = values.price * numberValue(values.tax) / 100;
  const principal = Math.max(0, values.price + taxAmount + numberValue(values.fees) - downAmount - numberValue(values.trade) + numberValue(values.payoff));
  const standard = useMemo(() => buildSchedule(principal, numberValue(values.apr), Number(values.term), 0), [principal, values.apr, values.term]);
  const schedule = useMemo(() => buildSchedule(principal, numberValue(values.apr), Number(values.term), numberValue(values.extra)), [principal, values.apr, values.term, values.extra]);
  const monthlyExtras = values.addCosts ? numberValue(values.insurance) + numberValue(values.maintenance) : 0;
  const totalVehicleCost = numberValue(values.price) + taxAmount + numberValue(values.fees) + schedule.interest;
  const chartTotal = principal + schedule.interest + taxAmount + numberValue(values.fees);
  const downPct = values.price > 0 ? downAmount / values.price * 100 : 0;
  const chart = `conic-gradient(#f06c4e 0% ${chartTotal ? principal / chartTotal * 100 : 0}%, #f6bd60 ${chartTotal ? principal / chartTotal * 100 : 0}% ${chartTotal ? (principal + schedule.interest) / chartTotal * 100 : 0}%, #b8d7c6 ${chartTotal ? (principal + schedule.interest) / chartTotal * 100 : 0}% 100%)`;

  function updateDownMode(mode) {
    setValues((current) => ({ ...current, downMode: mode, down: mode === 'percent' ? (current.price ? Math.round((current.downMode === 'amount' ? numberValue(current.down) / current.price * 100 : current.down) * 10) / 10 : 0) : Math.round((current.downMode === 'percent' ? current.price * numberValue(current.down) / 100 : current.down) * 100) / 100 }));
  }
  function updatePrice(raw) {
    const price = numberValue(raw);
    setValues((current) => ({ ...current, price, down: current.downMode === 'percent' ? current.down : Math.round(price * numberValue(current.down) / Math.max(current.price, 1) * 100) / 100 }));
  }
  function applyPreset(name) {
    setPreset(name);
    setValues((current) => ({ ...current, ...presets[name] }));
  }
  function reset() { setValues(initial); setPreset('Standard'); setSaved([]); }
  function saveScenario() {
    const name = saved.length === 0 ? 'Scenario A' : 'Scenario B';
    setSaved((current) => [{ name, payment: schedule.basePayment + numberValue(values.extra), financed: principal, interest: schedule.interest, term: schedule.months, down: downAmount, apr: numberValue(values.apr) }, ...current].slice(0, 2));
  }

  const visibleRows = showSchedule ? schedule.rows : schedule.rows.filter((row) => row.month % 12 === 0 || row.month === schedule.rows.length).map((row) => ({ ...row, label: row.month === schedule.rows.length ? `Month ${row.month} · final` : `Year ${row.month / 12}` }));
  const shownRows = showSchedule ? visibleRows.slice(0, 18) : visibleRows;
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#top"><span className="brand-icon"><CarFront size={21} /></span>carcalc<span className="brand-dot">.</span></a><span className="top-note"><span className="live-dot" /> A clearer road to your next car</span><button className="reset-button" onClick={reset}><RotateCcw size={15} /> Reset</button></header>
    <main id="top" className="page-wrap">
      <section className="intro"><div><div className="eyebrow"><Sparkles size={14} /> YOUR NEXT CAR, MADE CLEAR</div><h1>Make the numbers<br /><span>work for you.</span></h1><p>Build your car loan, see what it really costs, and find a monthly payment that feels right.</p></div><div className="intro-art"><div className="art-sun"/><CarFront size={104} strokeWidth={1.15}/><span className="art-road"/></div></section>
      <div className="preset-row"><span className="preset-label">START WITH A PLAN</span>{Object.keys(presets).map((name) => <button key={name} onClick={() => applyPreset(name)} className={`preset-chip ${preset === name ? 'active' : ''}`}>{name === 'Conservative' ? '◒' : name === 'Standard' ? '✳' : '↓'} <span>{name}</span></button>)}</div>
      <div className="dashboard">
        <section className="panel inputs-panel"><div className="panel-heading"><div><span className="step-number">01</span><div><h2>Build your loan</h2><p>Adjust the details to fit your plan.</p></div></div><Calculator size={19}/></div>
          <div className="form-grid">
            <Field label="Vehicle price"><div className="input-wrap"><span className="prefix">$</span><input aria-label="Vehicle price" type="number" min="0" step="500" value={values.price} onChange={(e) => updatePrice(e.target.value)}/></div></Field>
            <Field label="Down payment" hint={`${money(downAmount)} · ${downPct.toFixed(1)}%`}><div className="input-wrap"><span className="prefix">{values.downMode === 'percent' ? '' : '$'}</span><input aria-label="Down payment" type="number" min="0" step={values.downMode === 'percent' ? '1' : '100'} value={values.down} onChange={(e) => set('down', numberValue(e.target.value))}/><div className="segmented"><button className={values.downMode === 'amount' ? 'selected' : ''} onClick={() => updateDownMode('amount')} type="button">$</button><button className={values.downMode === 'percent' ? 'selected' : ''} onClick={() => updateDownMode('percent')} type="button">%</button></div></div></Field>
            <Field label="Trade-in value" hint="Optional"><div className="input-wrap"><span className="prefix">$</span><input aria-label="Trade-in value" type="number" min="0" value={values.trade} onChange={(e) => set('trade', numberValue(e.target.value))}/></div></Field>
            <Field label="Loan payoff on trade-in" hint="Optional"><div className="input-wrap"><span className="prefix">$</span><input aria-label="Loan payoff on trade-in" type="number" min="0" value={values.payoff} onChange={(e) => set('payoff', numberValue(e.target.value))}/></div></Field>
            <Field label="Sales tax" hint="Rate"><div className="input-wrap"><input aria-label="Sales tax rate" type="number" min="0" max="100" step="0.1" value={values.tax} onChange={(e) => set('tax', numberValue(e.target.value))}/><span className="suffix">%</span></div></Field>
            <Field label="Upfront fees" hint="Title, registration, dealer"><div className="input-wrap"><span className="prefix">$</span><input aria-label="Upfront fees" type="number" min="0" value={values.fees} onChange={(e) => set('fees', numberValue(e.target.value))}/></div></Field>
          </div>
          <div className="field-block"><div className="field-heading"><span>Loan term</span><small>MONTHS</small></div><div className="term-grid">{[36,48,60,72,84].map((term) => <button key={term} onClick={() => set('term', term)} className={Number(values.term) === term ? 'selected' : ''}>{term}<small>mo</small></button>)}</div></div>
          <div className="field-block apr-block"><Field label="Annual interest rate" hint="APR"><div className="input-wrap"><input aria-label="Annual interest rate APR" type="number" min="0" max="100" step="0.1" value={values.apr} onChange={(e) => set('apr', numberValue(e.target.value))}/><span className="suffix">%</span></div></Field><div className="rate-note"><span>ⓘ</span> Your rate depends on credit, lender, and market.</div></div>
          <div className="extra-block"><div className="extra-title"><div><strong>Pay a little extra?</strong><small>Extra monthly principal can save interest.</small></div><label className="switch"><input aria-label="Add extra monthly payment" type="checkbox" checked={numberValue(values.extra) > 0} onChange={(e) => set('extra', e.target.checked ? 50 : 0)}/><span/></label></div>{numberValue(values.extra) > 0 && <div className="input-wrap extra-input"><span className="prefix">+$</span><input aria-label="Extra monthly payment" type="number" min="0" step="25" value={values.extra} onChange={(e) => set('extra', numberValue(e.target.value))}/><span className="suffix">/ month</span></div>}</div>
        </section>
        <section className="results-column"><div className="payment-card"><div className="payment-top"><span>YOUR ESTIMATED PAYMENT</span><span className="payment-spark">✳</span></div><div className="payment-value">{money(schedule.basePayment + numberValue(values.extra))}<span>/mo</span></div><div className="payment-caption">Principal &amp; interest <strong>{money(schedule.basePayment + numberValue(values.extra))}</strong></div><div className="payment-divider"/><label className="cost-toggle"><span><strong>Include estimated ownership costs</strong><small>Insurance + maintenance</small></span><span className="switch"><input type="checkbox" checked={values.addCosts} onChange={(e) => set('addCosts', e.target.checked)}/><span/></span></label>{values.addCosts && <div className="ownership-inputs"><label>Insurance <span>$<input aria-label="Monthly insurance estimate" type="number" min="0" value={values.insurance} onChange={(e) => set('insurance', numberValue(e.target.value))}/></span></label><label>Maintenance <span>$<input aria-label="Monthly maintenance estimate" type="number" min="0" value={values.maintenance} onChange={(e) => set('maintenance', numberValue(e.target.value))}/></span></label><div className="ownership-total">Est. total monthly <strong>{money(schedule.basePayment + numberValue(values.extra) + monthlyExtras)}</strong></div></div>}<div className="payment-foot"><span>Financed over {values.term} months</span><span>{numberValue(values.apr).toFixed(2)}% APR</span></div></div>
          <div className="metric-grid"><div className="metric-card"><span>AMOUNT FINANCED</span><strong>{money(principal)}</strong><small>After down payment &amp; trade-in</small></div><div className="metric-card"><span>TOTAL INTEREST</span><strong>{money(schedule.interest)}</strong><small>{numberValue(values.extra) ? <>{money(standard.interest - schedule.interest)} saved with extra</> : `Over ${schedule.months} payments`}</small></div><div className="metric-card"><span>TOTAL VEHICLE COST</span><strong>{money(totalVehicleCost)}</strong><small>Price, tax, fees + interest</small></div></div>
          <div className="panel breakdown-panel"><div className="subpanel-heading"><div><span className="step-number">02</span><div><h3>Where your money goes</h3><p>Loan principal, interest, and upfront costs</p></div></div><CircleDollarSign size={19}/></div><div className="chart-content"><div className="donut" style={{ background: chart }}><div className="donut-hole"><strong>{money(chartTotal / 1000, 1)}k</strong><small>TOTAL</small></div></div><div className="legend"><div><i className="legend-dot principal-dot"/><span>Principal</span><strong>{money(principal)}</strong></div><div><i className="legend-dot interest-dot"/><span>Total interest</span><strong>{money(schedule.interest)}</strong></div><div><i className="legend-dot fees-dot"/><span>Taxes &amp; fees</span><strong>{money(taxAmount + numberValue(values.fees))}</strong></div></div></div><div className="breakdown-note">Down payment: <strong>{money(downAmount)}</strong>{numberValue(values.trade) > 0 && <> <span>·</span> Net trade-in: <strong>{money(values.trade - values.payoff)}</strong></>}</div></div>
        </section>
      </div>
      <section className="panel schedule-panel"><div className="schedule-header"><div className="subpanel-heading"><div><span className="step-number">03</span><div><h3>Payment timeline</h3><p>{numberValue(values.extra) ? <>Paying {money(values.extra)} extra saves <strong>{money(standard.interest - schedule.interest)}</strong> in interest and pays off {Math.max(0, standard.months - schedule.months)} months sooner.</> : 'See how each payment moves you closer to owning your car.'}</p></div></div></div><button className="schedule-toggle" onClick={() => setShowSchedule((current) => !current)}>{showSchedule ? 'Yearly view' : 'Monthly view'}<ChevronDown size={15}/></button></div><div className="table-scroll"><table><thead><tr><th>{showSchedule ? 'MONTH' : 'PERIOD'}</th><th>PAYMENT</th><th>PRINCIPAL</th><th>INTEREST</th><th>REMAINING BALANCE</th></tr></thead><tbody>{shownRows.map((row) => <tr key={row.month}><td>{showSchedule ? `Month ${row.month}` : row.label}</td><td>{money(row.payment)}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.balance)}</td></tr>)}</tbody></table>{showSchedule && schedule.rows.length > shownRows.length && <div className="table-more">Showing first 18 of {schedule.rows.length} monthly payments</div>}</div></section>
      <section className="compare-section"><div className="compare-copy"><span className="eyebrow">A LITTLE PERSPECTIVE</span><h2>Compare your options.</h2><p>Save your current numbers and see how another plan stacks up.</p><button className="save-button" onClick={saveScenario} disabled={saved.length >= 2}><Save size={16}/>{saved.length >= 2 ? 'Two scenarios saved' : 'Save this scenario'}</button></div><div className="scenario-grid">{saved.map((scenario) => <article className="scenario-card" key={scenario.name}><div className="scenario-name"><span>{scenario.name}</span><span>{scenario.apr.toFixed(2)}% APR</span></div><strong>{money(scenario.payment)}<small>/mo</small></strong><div className="scenario-details"><span><span>Amount financed</span><b>{money(scenario.financed)}</b></span><span><span>Total interest</span><b>{money(scenario.interest)}</b></span><span><span>Term</span><b>{scenario.term} months</b></span></div></article>)}{saved.length < 2 && <div className="compare-empty"><span>＋</span><strong>{saved.length === 0 ? 'Your comparison starts here' : 'Save another plan'}</strong><small>Try a different term, rate, or down payment.</small></div>}</div></section>
      <footer className="footer"><span><CarFront size={16}/> carcalc<span className="brand-dot">.</span></span><span>Estimates for planning purposes only. Actual loan terms and costs may vary.</span><span><ArrowDownRight size={14}/> Drive smart.</span></footer>
    </main>
  </div>;
}
export default App;
