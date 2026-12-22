import { useState, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft, ChartColumn, Check, Download, FileUp, FolderPlus, Pencil, Printer, Trash2 } from "lucide-react";
import { entryTitle, toolById } from "./catalog";
import { show } from "./format";
import { draftKey, parseWorkspace, type Folder, type Scenario, type Workspace } from "./storage";

type Props = {
  state: Workspace;
  update: Dispatch<SetStateAction<Workspace>>;
  persistent: boolean;
  allow: (on: boolean) => void;
  onOpen: (id: string) => void;
  restore: (s: Scenario) => void;
  edit: (folder: Folder) => void;
  clear: () => void;
  notify: (s: string) => void;
};

function Compare({ a, b }: { a: Scenario; b: Scenario }) {
  const fields = toolById(a.tool)?.fields;
  const common = a.metrics.flatMap(m => {
    const other = b.metrics.find(n => n.label === m.label && n.unit === m.unit);
    return other ? [{...m, second: other.value}] : [];
  });
  if (!common.length) return <p className="sp-panel">לתרחישים שנבחרו אין מדד משותף להשוואה.</p>;
  const first = common[0];
  const differs = fields?.filter(f => a.inputs[f.key] !== b.inputs[f.key]);
  const maximum = first && Math.max(Math.abs(first.value), Math.abs(first.second), 1);
  return <section className="sp-panel sp-comparison" aria-label="השוואת תרחישים">
    <div className="sp-row"><h2>השוואה · {entryTitle(a.tool)}</h2>
      <button className="sp-plain no-print" onClick={() => window.print()}><Printer size={18}/>הדפסה או PDF</button>
    </div>
    {first && <>
      <h3>{first.label}</h3>
      {([[a, first.value], [b, first.second]] as [Scenario,number][]).map(([item, n]: [Scenario, number]) =>
        <div key={item.id} className="sp-comp-line">
          <span>{item.title}</span><bdi dir="ltr">{show(n, first.unit)}</bdi>
          <div><i style={{width: Math.abs(n) / maximum * 100 + "%"}} /></div>
        </div>)}
    </>}
    <div className="sp-scroll" tabIndex={0} role="region" aria-label="פירוט הפערים">
      <table className="sp-table">
        <thead><tr><th>מדד</th><th>{a.title}</th><th>{b.title}</th><th>שני פחות ראשון</th></tr></thead>
        <tbody>{common.map(m => <tr key={m.label}>
          <th scope="row">{m.label}</th>
          <td><bdi dir="ltr">{show(m.value, m.unit)}</bdi></td><td><bdi dir="ltr">{show(m.second, m.unit)}</bdi></td>
          <td><bdi dir="ltr">{show(m.second - m.value, m.unit === "%" ? "" : m.unit)}</bdi>{m.unit === "%" ? " נק׳ אחוז" : ""}</td>
        </tr>)}
        {differs?.map(f => <tr key={f.key}>
          <th scope="row">{f.label}</th>{[a,b].map(s => <td key={s.id}>{f.options?.find(o => o.value === s.inputs[f.key])?.label ??
            <bdi dir="ltr">{show(Number(s.inputs[f.key]), f.unit)}</bdi>}</td>)}<td>—</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="sp-note">רק מדדים משותפים מוצגים. הפער מחושב לפני עיגול. {toolById(a.tool)?.note}</p>
  </section>;
}

function exportPlan(state: Workspace) {
  const data = JSON.stringify(state);
  parseWorkspace(data);
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([data], {type:"application/json"}));
  link.href = url;
  link.download = "SeelD-Plan-" + new Date().toISOString().slice(0,10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function Reports({ state, update, onOpen, restore, edit, clear, notify, allow, persistent }: Props) {
  const [picked, pick] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [query, search] = useState("");
  const [error, setError] = useState("");
  const folder = state.cases.find(c => state.caseId === c.id);
  const saved = state.saved.filter(s => s.caseId === state.caseId);
  const drafts = Object.keys(state.drafts).map(k => JSON.parse(k) as [string, string]).filter(([c]) => c === state.caseId);
  const selected = picked.map(id => saved.find(s => s.id === id)).filter((s):s is Scenario => !!s);
  const items = saved.filter(s => (!filter || filter === s.tool) && (s.title + " " + entryTitle(s.tool)).includes(query.trim()));
  function choose(s: Scenario) {
    if (picked.includes(s.id)) pick(picked.filter(v => v !== s.id));
    else pick([...picked, s.id]);
  }
  function remove(s: Scenario) {
    if (!window.confirm("למחוק את התרחיש ״" + s.title + "״?")) return;
    pick(picked.filter(id => id !== s.id));
    update(prev => ({ ...prev, saved: prev.saved.filter(item => item.id !== s.id) }));
  }
  function backup() {
    try { exportPlan(state); setError(""); }
    catch { setError("לא ניתן לשמור גיבוי תקין. בדקו את הקלט בטיוטות."); }
  }
  async function load(file: File) {
    try {
      if (file.size > 4000000) throw Error("אפשר לטעון קובץ בגודל של עד 4 מגה־בייט.");
      const incoming = parseWorkspace(await file.text());
      if (!window.confirm("בגיבוי " + incoming.cases.length + " תיקים ו־" + incoming.saved.length + " תרחישים. הגיבוי יחליף את העבודה הנוכחית בכל התיקים. להמשיך?")) return;
      if (state.saved.length || state.cases.length || Object.keys(state.drafts).length || state.favorites.length) exportPlan(state);
      update(incoming);
      pick([]); setFilter(""); search(""); setError("");
      notify("הגיבוי נטען. אפשר לפתוח תרחיש ולבדוק את הנתונים.");
    } catch(e) { setError((e as Error).message); }
  }
  return <div className="sp-reports">
    <section className="sp-panel sp-manage no-print">
      <div className="sp-row"><h2>תיק התכנון</h2>
        <button className="sp-plain" disabled={state.cases.length >= 200} onClick={() => edit({ id: "", name: "" })}><FolderPlus size={18}/>תיק חדש</button>
      </div>
      <select className="sp-control" aria-label="בחירת תיק" value={state.caseId} onChange={e => {
        const caseId = e.target.value; update(prev => ({ ...prev, caseId })); pick([]); setFilter(""); search("");
      }}>
        <option value="">תכנון אישי</option>
        {state.cases.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {folder && <div><div className="sp-row"><strong>{folder.status}</strong>
        <button className="sp-plain" onClick={() => edit(folder)}><Pencil size={16}/>עריכה</button></div>
        {folder.task && <p>{folder.task}</p>}{folder.notes && <p className="sp-note">{folder.notes}</p>}
      </div>}
      {!!drafts.length && <div className="sp-drafts">
        <h3>טיוטות בתיק</h3>
        {drafts.map(([c,id]) => <div key={id} className="sp-row">
          <button className="sp-plain" onClick={() => onOpen(id)}>{entryTitle(id)}<ArrowLeft size={17}/></button>
          <button className="sp-icon" aria-label={"מחיקת טיוטה של " + entryTitle(id)} onClick={() => {
            if (!confirm("למחוק את הטיוטה? התרחישים השמורים יישארו בתיק.")) return;
            const next = {...state.drafts}; delete next[draftKey(c,id)]; update(s => ({...s,drafts:next}));
          }}><Trash2 size={16}/></button>
        </div>)}
      </div>}
      <section className="sp-device">
        <h3>שמירה וגיבוי לכל התיקים</h3>
        <label><input type="checkbox" checked={persistent} onChange={e => allow(e.target.checked)} />שמירה בדפדפן הזה</label>
        <small>{persistent ? "כל מי שמשתמש בדפדפן הזה יוכל לראות את התכנון." : "העבודה זמינה רק עד ליציאה מהעמוד או לרענון שלו."} הגיבוי כולל מידע פיננסי ואינו מוצפן. הימנעו מפרטים מזהים.</small>
        <button className="sp-plain" onClick={backup}><Download size={18}/>הורדת גיבוי</button>
        <label className="sp-file"><FileUp size={18}/>טעינת גיבוי <input type="file" accept=".json,application/json" onChange={e => {
          const f = e.target.files?.[0]; if (f) void load(f); e.target.value = "";
        }} /></label>
        {error && <p className="sp-error" role="alert">{error}</p>}
        <button className="sp-plain sp-error" onClick={clear}><Trash2 size={16}/>ניקוי כל הנתונים</button>
      </section>
    </section>
    <div className="sp-records">
      <section className="sp-panel no-print">
        <div className="sp-row"><h2>תרחישים בתיק ({saved.length})</h2>
          <button className="sp-plain" onClick={() => onOpen("calculators")}>למחשבונים <ArrowLeft size={18}/></button>
        </div>
        {!saved.length ? <div className="sp-empty"><ChartColumn size={34}/><h3>עדיין אין תרחישים בתיק הזה</h3>
          <p>מתחילים בחישוב, שומרים תרחיש ומשנים נתון אחד. אחרי שמירת התרחיש השני תוכלו להשוות ביניהם כאן.</p></div> : <>
          <p>בחרו שני תרחישים של אותו כלי להשוואה.</p>
          <div className="sp-filters">
            <input type="search" aria-label="חיפוש תרחיש" className="sp-control" value={query} onChange={e => search(e.target.value)} placeholder="חיפוש תרחיש" />
            <select className="sp-control" aria-label="סינון לפי כלי" value={filter} onChange={e => { setFilter(e.target.value); pick([]); }}>
              <option value="">כל הכלים</option>{[...new Set(saved.map(s => s.tool))].map(id => <option key={id} value={id}>{entryTitle(id)}</option>)}
            </select>
          </div>
          {selected.length > 0 && <div className="sp-row"><strong>נבחרו {selected.length} מתוך 2</strong>
            <button className="sp-plain" onClick={() => pick([])}>ניקוי הבחירה</button></div>}
        </>}
      </section>
      {selected.length === 2 && <Compare a={selected[0]} b={selected[1]}/>}
      {!items.length && saved.length > 0 && <p>אין תרחישים מתאימים לחיפוש.</p>}
      {items.map(s => {
        const m = s.metrics[0], checked = picked.includes(s.id);
        return <article key={s.id} className="sp-saved sp-panel no-print" data-picked={checked}>
          <div className="sp-row"><h3>{s.title}</h3>
            <button className="sp-icon" aria-label={"מחיקת " + s.title} onClick={() => remove(s)}><Trash2 size={17}/></button>
          </div>
          <small>{entryTitle(s.tool)} · {new Date(s.date).toLocaleDateString("he-IL")}</small>
          {m && <p>{m.label} <strong><bdi dir="ltr">{show(m.value,m.unit)}</bdi></strong></p>}
          {s.summary && <p>{s.summary}</p>}
          <div className="sp-row">
            {m && <button className="sp-plain" aria-pressed={checked} disabled={!checked && (selected.length >= 2 || !!selected.length && selected[0].tool !== s.tool)} onClick={() => choose(s)}>
              <span className="sp-check">{checked && <Check size={15}/>}</span>השוואה</button>}
            {!s.tool.startsWith("legacy-") && <button className="sp-plain" onClick={() => restore(s)}>פתיחת התרחיש <ArrowLeft size={17}/></button>}
          </div>
        </article>;
      })}
    </div>
  </div>;
}
