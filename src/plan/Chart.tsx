import { useId, useState } from "react";
import { ChartSpline, ChevronLeft, ChevronRight, Table2 } from "lucide-react";
import type { Result } from "./engine";

import { show, compact, rate } from "./format";

function DataTable({ data, unit }: { data: NonNullable<Result["schedule"]>; unit: string }) {
  const [page, change] = useState(0);
  const pages = Math.max(1, Math.ceil(data.rows.length / 12));
  const index = Math.min(page, pages - 1);
  return <>
    <div className="sp-scroll" role="region" tabIndex={0} aria-label="טבלת נתונים">
      <table className="sp-table">
        <thead><tr>{data.columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{data.rows.slice(index * 12, index * 12 + 12).map((row, i) =>
          <tr key={i}>{row.map((v, j) => <td key={j}><bdi dir="ltr">{j === 0 || unit === "%" ? rate.format(v) : show(v)}</bdi></td>)}</tr>)}</tbody>
      </table>
    </div>
    {pages > 1 && <div className="sp-pagination">
      <button aria-label="לעמוד הקודם" disabled={!index} onClick={() => change(index - 1)}><ChevronRight /></button>
      <span>עמוד {index + 1} מתוך {pages}</span>
      <button aria-label="לעמוד הבא" disabled={index + 1 >= pages} onClick={() => change(index + 1)}><ChevronLeft /></button>
    </div>}
  </>;
}

export default function Chart({ result, initialX }: { result: Result; initialX?: number }) {
  const { series, line, altLine, unit, xLabel, schedule } = result;
  const [table, setTable] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const fill = "plot" + useId().replace(/:/g, "");
  if (!series.length) return null;
  const end = series.length - 1;
  const values = series.flatMap(p => p.alt === undefined ? [p.y] : [p.y, p.alt]);
  const bottom = Math.min(0, ...values), max = Math.max(0, ...values);
  const top = bottom === max ? max + 1 : max;
  const x = (n: number) => end ? 100 * (n - series[0].x) / (series[end].x - series[0].x || 1) : 50;
  const y = (n: number) => (top - n) / (top - bottom) * 100;
  const path = (key: "y" | "alt") => series.map((p,i) => (i ? "L" : "M") + x(p.x) * 6 + "," + y(p[key] ?? 0) * 2).join(" ");
  const selected = series.findIndex(s => s.x === initialX);
  const pos = Math.min(end, cursor ?? (selected < 0 ? end : selected));
  const p = series[pos];
  const period = (n: number) => xLabel === "חודשים" && n >= 12 && n % 12 === 0
    ? (n === 12 ? "שנה" : n === 24 ? "שנתיים" : show(n / 12) + " שנים") : show(n, xLabel);
  const ticks = [0, 1, 2, 3, 4].map(n => top - n * (top - bottom) / 4);
  const pointText = [period(p.x), line + " " + show(p.y, unit), altLine && altLine + " " + show(p.alt!, unit)].filter(Boolean).join(", ");
  const data = schedule ?? {
    columns: [xLabel, line + " (" + unit + ")", ...(altLine ? [altLine + " (" + unit + ")"] : [])],
    rows: series.map(s => s.alt === undefined ? [s.x, s.y] : [s.x, s.y, s.alt]),
  };
  return <section className="sp-visual" aria-label="פירוט החישוב">
    <div className="sp-chart-top">
      <div className="sp-segment no-print">
        <button aria-pressed={!table} onClick={() => setTable(false)}><ChartSpline size={17} />גרף</button>
        <button aria-pressed={table} onClick={() => setTable(true)}><Table2 size={17} />{schedule ? "לוח חודשי" : "טבלה"}</button>
      </div>
      <span>{table ? (schedule ? "סכומים בש״ח" : "נקודות הגרף") : xLabel + " · " + unit}</span>
    </div>
    {table ? <DataTable key={JSON.stringify(data.rows[0])} data={data} unit={unit} /> : <>
      <div className="sp-plot" dir="ltr" onPointerMove={e => {
        const box = e.currentTarget.getBoundingClientRect();
        const at = (e.clientX - box.left) / box.width * 100;
        setCursor(series.reduce((a, v, i) => Math.abs(x(v.x) - at) < Math.abs(x(series[a].x) - at) ? i : a, 0));
      }} onPointerLeave={e => { if (e.pointerType === "mouse") setCursor(null); }}>
        {ticks.map((t, i) => <div key={i} className="sp-gridline" style={{ top: (i * 25) + "%" }}>
          <bdi dir="ltr">{compact.format(t)}</bdi>
        </div>)}
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".22" /><stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient></defs>
          <path fill={"url(#" + fill + ")"} d={path("y") + " L600," + y(0) * 2 + " L0," + y(0) * 2 + " Z"} />
          {altLine && <path d={path("alt")} stroke="var(--sp-alt)" fill="none" strokeWidth="2.5" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />}
          <path d={path("y")} stroke="currentColor" fill="none" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="sp-cross" style={{ left: x(p.x) + "%" }}>
          <i style={{ top: y(p.y) + "%" }} />
          {p.alt !== undefined && <i style={{ top: y(p.alt) + "%", color: "var(--sp-alt)" }} />}
        </div>
        <div className="sp-axis"><span>{compact.format(series[0].x)}</span>{end > 3 && <span>{compact.format((series[0].x + series[end].x) / 2)}</span>}{end > 0 && <span>{compact.format(series[end].x)}</span>}</div>
        <input className="sp-scrub" aria-label="בחירת נקודה בגרף" aria-valuetext={pointText} type="range" min={0} max={end} value={pos}
          onChange={e => setCursor(+e.target.value)} onBlur={() => setCursor(null)} />
      </div>
      <div className="sp-legend">
        <strong>{period(p.x)}</strong>
        <span>{line} <bdi dir="ltr">{show(p.y, unit)}</bdi></span>
        {p.alt !== undefined && <span>{altLine} <bdi dir="ltr">{show(p.alt, unit)}</bdi></span>}
      </div>
    </>}
  </section>;
}
