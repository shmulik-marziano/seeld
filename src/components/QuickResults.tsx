import { useState, type ReactNode } from "react";
import { ArrowDown, Pin, PinOff } from "lucide-react";

type Values = Record<string, string | number>;
type Reference = { inputs: Values; metrics: Values };

// Store a temporary reference inside this tool. Format with the calculator's
// own units, including ranges and track names, without parsing rendered text.
export default function QuickResults({ inputs, metrics, children, warning }: Reference & { children: ReactNode; warning?: string }) {
  const [base, pin] = useState<Reference | null>(null);
  const changed = base ? Object.keys(inputs).filter(label => inputs[label] !== base.inputs[label]) : [];
  if (warning) return <p tabIndex={-1} role="status" className="qc-results dna-callout">{warning}</p>;
  return <section className="qc-results" tabIndex={-1} aria-label="תוצאות החישוב">
    <div className="qc-result-title">
      <h2>תוצאות החישוב</h2>
      <button type="button" className="sp-plain no-print" aria-pressed={!!base}
        onClick={() => pin(base ? null : { inputs, metrics })}>
        {base ? <><PinOff size={16}/>סיום השוואה</> : <><Pin size={16}/>הצמדה להשוואה</>}
      </button>
    </div>
    {base && <div className="qc-compare no-print">
      {changed.length ? <>
        <table>
          <caption className="sr-only">השוואת התוצאות והנתונים ששונו</caption>
          <thead><tr><th scope="col">מדד</th><th scope="col">לפני השינוי</th><th scope="col">כעת</th></tr></thead>
          <tbody>
            {Object.keys(metrics).map(label => <tr key={label}>
              <th scope="row">{label}</th>
              <td><bdi dir="ltr">{base.metrics[label]}</bdi></td>
              <td><bdi dir="ltr">{metrics[label]}</bdi></td>
            </tr>)}
          </tbody>
          <tbody>{changed.map(label => <tr key={label}>
            <th scope="row">{label}</th>
            <td><bdi>{base.inputs[label]}</bdi></td>
            <td><bdi>{inputs[label]}</bdi></td>
          </tr>)}</tbody>
        </table>
      </> : <p role="status">התוצאה הוצמדה. שנו נתון כדי להשוות בין התוצאות.</p>}
    </div>}
    {children}
    <div className="qc-result-actions no-print">
      <button type="button" onClick={event => {
        event.currentTarget.closest(".qc-body")?.querySelector<HTMLElement>(".qc-breakdown")?.focus();
      }}>לפירוט החישוב<ArrowDown size={16} aria-hidden /></button>
      <button type="button" onClick={event => {
        event.currentTarget.closest(".qc-body")?.querySelector<HTMLButtonElement>(".qc-save button")?.focus();
      }}>לאפשרויות שמירה<ArrowDown size={16} aria-hidden /></button>
    </div>
  </section>;
}
