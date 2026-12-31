import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, ChevronLeft, FolderOpen, Search, Star, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "@/components/sd/sd.css";
import { areas, entryTitle, linkTo, tone, toolById } from "@/plan/catalog";
import { Directory, Art } from "@/plan/Directory";
import Calculator from "@/plan/Calculator";
import Reports from "@/plan/Reports";
import Planning from "@/plan/Planning";
import { draftKey, fresh, parseWorkspace, STORAGE_KEY, type Workspace, type Inputs, type Scenario, type Folder } from "@/plan/storage";
import "@/plan/plan.css";

function initialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return { data: parseWorkspace(raw), persistent: true, error: "" };
  } catch {
    return { data: fresh(), persistent: false, error: "השמירה המקומית לא נטענה. המידע הקיים לא יידרס. אפשר לעבוד זמנית או לטעון גיבוי." };
  }
  return { data: fresh(), persistent: false, error: "" };
}

function Wordmark() {
  return <span className="sp-brand" lang="en" dir="ltr">SeelD <span>Plan</span>
    <svg viewBox="0 0 44 40" fill="none" aria-hidden="true">
      <rect x="3" y="22" width="8" height="15" rx="3" fill="#93c5a8"/>
      <rect x="16" y="16" width="8" height="21" rx="3" fill="#8e86cc"/>
      <rect x="29" y="10" width="8" height="27" rx="3" fill="#514c80"/>
      <path d="M4 16Q18 15 32 3M26 3l7-1v7" stroke="#003d30" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="5" cy="16" r="3" fill="#003d30"/>
    </svg>
  </span>;
}

type Edit = { kind: "folder"; data: Folder } | { kind: "scenario"; data: Scenario };
export default function SeeldPlan() {
  const [session] = useState(initialState);
  const [state, update] = useState<Workspace>(session.data);
  const [persistent, allow] = useState(session.persistent);
  const [error, warn] = useState(session.error);
  const [query, change] = useState("");
  const [editing, setEdit] = useState<Edit | null>(null);
  const [message, notify] = useState("");
  const [revision, reload] = useState(0);
  const { search, key } = useLocation();
  const navigate = useNavigate();
  const requested = new URLSearchParams(search).get("tool") || "home";
  const tool = toolById(requested);
  const area = areas.find(a => a.id === requested && a.id !== "compare");
  const view = tool || area || requested === "reports" ? requested : "home";
  const home = view === "home", listing = view === "calculators";
  const title = view === "reports" ? "התכנון שלי" : entryTitle(view);
  const folder = state.cases.find(c => c.id === state.caseId);
  const saved = state.saved.filter(s => s.caseId === state.caseId);
  const top = query.trim() && !home && !listing;
  const localKey = draftKey(state.caseId, view);
  const inputs = state.drafts[localKey];
  const renderKey = JSON.stringify([state.caseId,view,revision]);
  const active = state.favorites.includes(view);
  const pageTone = tool ? tone(tool.category) : area?.tone || "lilac";

  useEffect(() => { change(""); setEdit(null); }, [key]);
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => notify(""), 4000);
    return () => window.clearTimeout(id);
  }, [message]);
  useEffect(() => {
    if (!persistent) return;
    try {
      const raw = JSON.stringify(state);
      if (new TextEncoder().encode(raw).length > 4000000) throw Error();
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      allow(false); warn("השמירה בדפדפן נכשלה. השינויים זמניים. הורידו גיבוי לפני היציאה.");
    }
  }, [state,persistent]);
  useEffect(() => {
    function changed(e: StorageEvent) {
      if (e.key !== STORAGE_KEY) return;
      allow(false);
      warn("נתוני התכנון השתנו בלשונית אחרת. השמירה כאן נעצרה כדי לא לדרוס אותם.");
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  function persist(on: boolean) {
    if (!on) {
      if (!confirm("למחוק את השמירה בדפדפן? הנתונים יישארו פתוחים עד שתצאו מהעמוד.")) return;
      try { window.localStorage.removeItem(STORAGE_KEY); } catch { warn("לא ניתן למחוק מהדפדפן כרגע."); return; }
    } else if (error && !confirm("השמירה תחליף את הנתונים הקודמים בדפדפן הזה. להמשיך?")) return;
    warn(""); allow(on);
  }
  function clear() {
    if (!confirm("למחוק את כל התיקים, הטיוטות והתרחישים של המערכת בדפדפן הזה? לא ניתן לבטל מחיקה זו.")) return;
    try { window.localStorage.removeItem(STORAGE_KEY); }
    catch { warn("הנתונים השמורים בדפדפן לא נמחקו."); return; }
    allow(false); update(fresh()); warn(""); reload(n => n + 1); notify("הנתונים נוקו");
  }
  function open(id: string) { change(""); navigate(linkTo(id)); }
  function draft(data: Inputs) {
    update(s => ({...s, drafts: {...s.drafts, [localKey]: data}}));
  }
  function restore(s: Scenario) {
    if (s.caseId !== state.caseId || s.tool.startsWith("legacy-")) return;
    const k = draftKey(s.caseId, s.tool);
    if (state.drafts[k] && !confirm("פתיחת התרחיש תחליף את הטיוטה הנוכחית בכלי הזה. להמשיך?")) return;
    update(old => ({...old, drafts:{...old.drafts, [k]: s.inputs}}));
    reload(n => n + 1);
    open(s.tool);
  }
  function save(data: Inputs, metrics: Scenario["metrics"]) {
    if (state.saved.length >= 500) { notify("הגעתם למגבלת 500 תרחישים. גבו את הנתונים ופנו מקום בתכנון שלי."); return; }
    const index = saved.filter(s => s.tool === view).length + 1;
    setEdit({kind:"scenario",data:{id:crypto.randomUUID(),caseId:state.caseId,tool:view,
      date:new Date().toISOString(),title:title + " · " + index, inputs:data,metrics}});
  }
  function flip(id: string) {
    const remove = state.favorites.includes(id);
    update(s => ({...s,favorites:remove ? s.favorites.filter(k => k !== id) : [...s.favorites,id]}));
    notify(remove ? "הוסר מהמועדפים" : "נוסף למועדפים");
  }
  function commit() {
    if (!editing) return;
    if (editing.kind === "scenario") {
      const item = {...editing.data,title:editing.data.title.trim()};
      if (!item.title) return;
      update(s => ({...s,saved:[item,...s.saved]}));
      notify(persistent ? "התרחיש נשמר בדפדפן" : "נשמר בתכנון שלי עד היציאה מהעמוד. אפשר להפעיל שם שמירה בדפדפן.");
    } else {
      const item = {...editing.data, name:editing.data.name.trim(), id:editing.data.id || crypto.randomUUID()};
      if (!item.name) return;
      update(s => ({ ...s,caseId:item.id,cases: editing.data.id ? s.cases.map(c => c.id === item.id ? item : c) : [...s.cases,item]}));
      notify("תיק התכנון עודכן");
    }
    setEdit(null);
  }
  const editor = editing?.kind === "folder" ? editing.data : undefined;
  return <div className="sd sp-root" dir="rtl">
    <Header />
    <main id="main" className="sp sp-wrap" data-tone={pageTone}>
      <div className="sp-bar">
        {home ? <h1><Wordmark /></h1> : <Link to={linkTo("home")} aria-label="דף הבית של SeelD Plan"><Wordmark /></Link>}
        <div className="sp-search no-print">
          <Search aria-hidden="true" size={20}/>
          <input type="search" value={query} onChange={e => change(e.target.value)}
            onKeyDown={e => { if (e.key === "Escape") change(""); }} aria-label="חיפוש מחשבון או נושא" placeholder="חיפוש מחשבון או נושא" />
          {query && <button className="sp-icon" onClick={() => change("")} aria-label="סגירת החיפוש"><X size={18}/></button>}
        </div>
        <Link className="sp-my no-print" to={linkTo("reports")} aria-current={view === "reports" ? "page" : undefined}>
          <FolderOpen size={20}/><span>{folder?.name || "התכנון שלי"}</span>{!!saved.length && <b>{saved.length}</b>}
        </Link>
      </div>
      {error && <p className="sp-error sp-panel" role="alert">{error}</p>}
      {!home && <div className="sp-title">
        <div>
          <nav aria-label="ניווט בתכנון" className="no-print">
            <Link to="/seeld-tools"><ArrowRight size={16}/>מרכז הכלים</Link>
            <ChevronLeft size={15}/><Link to={linkTo("home")}>ראשי</Link>
            {tool && <><ChevronLeft size={15}/><Link to={linkTo("calculators")}>מחשבונים</Link><ChevronLeft size={15}/><span>{tool.category}</span></>}
          </nav>
          <h1>{title}</h1>
          {(tool || area && !listing) && <p>{tool?.question || area?.intro}</p>}
        </div>
        {tool && <button className="sp-plain no-print" aria-label="מועדף" aria-pressed={active} onClick={() => flip(view)}>
          <Star size={21} fill={active ? "currentColor" : "none"}/><span>{active ? "במועדפים" : "למועדפים"}</span>
        </button>}
        {area && <Art index={area.art} />}
      </div>}
      {top && <Directory home={false} query={query} reset={() => change("")} favorites={state.favorites} flip={flip} />}
      <div hidden={!!top}>
        {(home || listing) && <Directory key={view} home={home} query={query} reset={() => change("")} favorites={state.favorites} flip={flip} />}
        {tool && <Calculator key={renderKey} tool={tool} initial={inputs} onDraft={draft} onSave={save}/>}
        {area && area.id !== "calculators" && area.id !== "compare" &&
          <Planning key={renderKey} domain={area.id} initial={inputs} onDraft={draft} onSave={save} onOpen={open} />}
        {view === "reports" && <Reports key={renderKey} state={state} update={update} persistent={persistent} allow={persist} clear={clear}
          restore={restore} edit={data => setEdit({kind:"folder", data})} notify={notify} onOpen={open}/>}
      </div>
      {view !== "reports" && <div className="sp-bottom no-print">
        <Link className="sp-plain" to="/seeld-tools"><ArrowRight size={18}/>חזרה לכלים של שילד</Link>
        <Link className="sp-plain" to={linkTo("reports")}>{persistent ? "שמירה מקומית פעילה" : "תכנון זמני · אפשרויות שמירה"}<ChevronLeft size={17}/></Link>
      </div>}
      <p className="sp-legal">התוצאות הן הדמיות לפי הנתונים וההנחות שהוזנו. הן אינן מבטיחות תשואה, קצבה, אשראי או הטבת מס ואינן תחליף לבדיקה אישית עם בעל רישיון. <Link to="/contact">לשיחה עם הצוות</Link></p>
      <div role="status" className="sp-toast no-print">{message}</div>
    </main>
    <Footer />
    <Dialog.Root open={!!editing} onOpenChange={v => { if (!v) setEdit(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="sp-overlay"/>
        <Dialog.Content className="sp sp-modal" dir="rtl">
          <div className="sp-row">
            <Dialog.Title>{editor ? editor.id ? "עריכת תיק" : "תיק תכנון חדש" : "שמירת תרחיש"}</Dialog.Title>
            <Dialog.Close className="sp-icon" aria-label="סגירה"><X size={20}/></Dialog.Close>
          </div>
          <Dialog.Description>{editor ? "השתמשו בכינוי ללא שם מלא או פרטי זיהוי." : "התרחיש יופיע בתיק " + (folder?.name || "תכנון אישי") + ". שמרו חלופה נוספת באותו כלי כדי להשוות ביניהן."}</Dialog.Description>
          <form onSubmit={e => {e.preventDefault(); commit();}}>
            {editor ? <>
              <label>כינוי לתיק<input className="sp-control" required maxLength={100} pattern=".*\S.*" autoComplete="off" value={editor.name}
                onChange={e => setEdit({kind:"folder",data:{...editor,name:e.target.value}})}/></label>
              <label>מטרת התכנון<input className="sp-control" maxLength={200} value={editor.task || ""}
                onChange={e => setEdit({kind:"folder",data:{...editor,task:e.target.value}})}/></label>
              <label>מצב התיק<select className="sp-control" value={editor.status || ""} onChange={e => setEdit({kind:"folder",data:{...editor,status:e.target.value}})}>
                <option value="">ללא סטטוס</option>{["איסוף נתונים","בבדיקה","ממתין להשלמה","סוכם"].map(x => <option key={x}>{x}</option>)}
              </select></label>
              <label>הערות<textarea className="sp-control" maxLength={2000} value={editor.notes || ""}
                onChange={e => setEdit({kind:"folder",data:{...editor,notes:e.target.value}})}/></label>
            </> : editing?.kind === "scenario" && <label>שם התרחיש<input className="sp-control" required pattern=".*\S.*" value={editing.data.title}
              onFocus={e => e.target.select()} maxLength={200} onChange={e => setEdit({kind:"scenario", data:{...editing.data,title:e.target.value}})}/></label>}
            <small>{persistent ? "הנתונים נשמרים בדפדפן הזה בלבד." : "הנתונים זמניים עד היציאה או הרענון. אפשר להפעיל שמירה בדפדפן דרך ״התכנון שלי״."}</small>
            <button type="submit" className="sp-btn" disabled={editor ? !editor.name.trim() : editing?.kind !== "scenario" || !editing.data.title.trim()}>שמירה</button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>;
}
