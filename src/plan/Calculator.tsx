import { useId, useRef, useState } from "react";
import { ArrowDown, BookmarkPlus, ExternalLink, Info, Printer, RotateCcw } from "lucide-react";
import { calculate, type Field, type Metric, type Result, type Tool } from "./engine";
import type { Inputs } from "./storage";
import Chart from "./Chart";
import { show } from "./format";

type Props = {
  tool: Tool;
  initial?: Inputs;
  onDraft: (data: Inputs) => void;
  onSave: (data: Inputs, metrics: Metric[]) => void;
};
type Raw = Record<string,string>;
const printNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 10 });
const valueOf = (s: string) => /^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(s)
  ? Number(s.replace(/,/g, "")) : NaN;
function fieldsOf(tool: Tool, inputs?: Inputs) {
  return Object.fromEntries(tool.fields.map(f => {
    const check = tool.id === "exemption" && ["eligible", "verified"].includes(f.key);
    return [f.key, check ? "0" : String(inputs?.[f.key] ?? (f.manual ? "" : f.initial))];
  }));
}

function issue(f: Field, value: number) {
  if (!Number.isFinite(value)) return "יש להזין מספר תקין.";
  if (value < f.min || value > f.max) return f.min === 1 / 12
    ? "התקופה חייבת להיות בין חודש אחד ל־100 שנים."
    : "הטווח האפשרי הוא " + printNumber.format(f.min) + " עד " + printNumber.format(f.max) + ".";
  if (f.step === 1 && !Number.isInteger(value)) return "יש להזין מספר שלם.";
  return "";
}

function InputRow({ field: f, raw, update }: { field: Field; raw: string; update: (value: string) => void }) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const [touched, setTouched] = useState(false);
  const n = valueOf(raw);
  const error = raw || touched ? issue(f, n) : "";
  const period = f.unit === "שנים";
  const handle = period ? Math.min(100, Math.max(40, Math.ceil(n || 0))) : 0;
  const note = error || f.hint;
  return <div className={"sp-field" + (f.options || f.hint ? " sp-wide" : "")}>
    {f.options ? <fieldset aria-describedby={note ? id + "-note" : undefined}>
      <legend>{f.label}</legend>
      <div className="sp-segment">
        {f.options.map(o => <button type="button" key={o.value} onClick={() => update(String(o.value))}
          aria-pressed={o.value === n}>{o.label}</button>)}
      </div>
    </fieldset> : <>
      <label htmlFor={id}>{f.label}</label>
      <div className="sp-input" data-invalid={!!error}>
        <input id={id} autoComplete="off" inputMode={f.step === 1 ? "numeric" : "decimal"} type="text" dir="ltr"
          placeholder={f.manual ? "להזנה" : ""} aria-invalid={!!error} required
          aria-describedby={note ? id + "-note" : undefined} maxLength={32}
          value={focus || !Number.isFinite(n) || f.key === "year" ? raw : printNumber.format(n)}
          onFocus={e => { setFocus(true); e.currentTarget.select(); }}
          onBlur={() => { setFocus(false); setTouched(true); }}
          onChange={e => {
            const s = e.target.value.trim().replace(/−/g, "-");
            update(/^[\d.,+-]{0,32}$/.test(s) ? s : "");
          }} />
        <span>{f.unit}</span>
      </div>
      {period && <input className="sp-range no-print" type="range" aria-label={f.label + " בשנים"}
        value={Math.min(handle, Math.max(1, Math.round(n || 0)))} min={1} max={handle} step={1}
        onChange={e => update(e.target.value)} />}
    </>}
    {note && <small className={error ? "sp-error" : ""} id={id + "-note"}>{note}</small>}
  </div>;
}

export default function Calculator({ tool, initial, onDraft, onSave }: Props) {
  const [form, setForm] = useState<Raw>(() => fieldsOf(tool, initial));
  const [revision, setRevision] = useState(0);
  const resultRef = useRef<HTMLElement>(null);
  function edit(key: string, value: string) {
    const data = { ...form, [key]: value };
    if (tool.id === "exemption" && key !== "verified") {
      data.verified = "0";
      if (key === "year") data.eligible = "0";
    }
    setForm(data);
    onDraft(data);
  }
  const values = Object.fromEntries(tool.fields.map(f => [f.key, valueOf(form[f.key])]));
  const invalid = tool.fields.find(f => issue(f, values[f.key]));
  const sample = !tool.fields.some(f => f.manual || f.initial !== values[f.key]);
  let result: Result | undefined;
  let problem = "";
  if (invalid) problem = "כדי לראות תוצאה יש להשלים את השדה ״" + invalid.label + "״.";
  else {
    try { result = calculate(tool.id, values); }
    catch (e) { problem = (e as Error).message; }
  }
  const main = result?.metrics[0];
  const defaulted = fieldsOf(tool);
  const reset = () => {
    setForm(defaulted);
    onDraft(defaulted);
    setRevision(n => n + 1);
  };
  const reveal = () => {
    resultRef.current?.focus({ preventScroll: true });
    resultRef.current?.scrollIntoView({ block: "start" });
  };
  return <div className="sp-work">
    <section className="sp-panel sp-assumptions">
      <div className="sp-row"><h2>נתוני החישוב</h2><button type="button" className="sp-plain no-print" onClick={reset}><RotateCcw size={16} />איפוס</button></div>
      <div className="sp-fields" key={revision}>
        {tool.fields.map(f =>
          <InputRow key={f.key} field={f} raw={form[f.key]} update={v => edit(f.key, v)} />)}
      </div>
      <button className="sp-btn sp-jump no-print" onClick={reveal}>לתוצאה <ArrowDown size={17}/></button>
    </section>
    <section className="sp-panel sp-output" ref={resultRef} tabIndex={-1} aria-label="תוצאת החישוב">
      <div aria-live="polite" aria-atomic="true">
        {main && result ? <div className="sp-number">
          <div><h2>{main.label}</h2><output dir="ltr" className={show(main.value, main.unit).length > 14 ? "sp-long" : ""}>{show(main.value, main.unit)}</output></div>
          <small>{sample ? "דוגמה להמחשה" : "לפי הנתונים שהוזנו"}</small>
        </div> : <div className="sp-wait"><Info /><div><h2>השלמת הנתונים</h2><p>{problem}</p></div></div>}
      </div>
      {result && <>
        <dl className="sp-metrics">{result.metrics.slice(1).map(m =>
          <div key={m.label}><dt>{m.label}</dt><dd><bdi dir="ltr">{show(m.value, m.unit)}</bdi></dd></div>)}
        </dl>
        {result.explanation && <p className="sp-explain">{result.explanation}</p>}
        <Chart result={result} initialX={tool.id === "exemption" ? values.pension : tool.id === "capital-tax" ? values.target : values.factor} />
      </>}
      <div className="sp-note">
        <p>{tool.note}</p>
        {tool.source && <a href={tool.source.url} target="_blank" rel="noreferrer">{tool.source.label}<ExternalLink size={15} /></a>}
      </div>
      {result && <div className="sp-actions no-print">
        <button className="sp-btn" onClick={() => onSave(values, result!.metrics)}><BookmarkPlus size={18}/>שמירת תרחיש</button>
        <button className="sp-plain" onClick={() => window.print()}><Printer size={17}/>הדפסה או PDF</button>
      </div>}
    </section>
  </div>;
}
