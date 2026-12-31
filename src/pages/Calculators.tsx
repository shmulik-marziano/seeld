import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MortgageCalculator from "@/components/MortgageCalculator";
import PensionCalculator from "@/components/PensionCalculator";
import SavingsCalculator from "@/components/SavingsCalculator";
import GoalCalculator from "@/components/GoalCalculator";
import CompareCalculator from "@/components/CompareCalculator";
import IncomeTaxCalculator from "@/components/IncomeTaxCalculator";
import LifeInsuranceCalculator from "@/components/LifeInsuranceCalculator";
import CarInsuranceEstimator from "@/components/CarInsuranceEstimator";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpLeft, Check, FolderOpen, Link2, RotateCcw, Search, X } from "lucide-react";
import Wordmark from "@/plan/Wordmark";
import { linkTo, matches } from "@/plan/catalog";
import { tools } from "@/plan/engine";
import { stories } from "@/data/stories";
import "@/components/sd/sd.css";
import "@/plan/plan.css";
import "./calculators.css";

const tabs = [
  { id: "mortgage", label: "משכנתא", tone: "sky", title: "מחשבון משכנתא", question: "מה יהיה ההחזר החודשי וכמה ריבית תשלמו לאורך התקופה?", Tool: MortgageCalculator },
  { id: "pension", label: "פנסיה", tone: "peach", title: "מחשבון פנסיה", question: "מה הקצבה החודשית הצפויה לפי השכר וההפקדות שלכם?", Tool: PensionCalculator },
  { id: "savings", label: "חיסכון", tone: "mint", title: "מחשבון חיסכון", question: "כמה כסף עשוי להצטבר אם תפקידו סכום קבוע מדי חודש?", Tool: SavingsCalculator },
  { id: "goal", label: "יעד לפנסיה", tone: "lilac", title: "יעד לפנסיה", question: "כמה צריך להפקיד מדי חודש כדי להגיע לקצבה הרצויה?", Tool: GoalCalculator },
  { id: "compare", label: "השוואה", tone: "rose", title: "השוואת מסלולי השקעה", question: "איך תשואות שונות משפיעות על אותו סכום התחלתי?", Tool: CompareCalculator },
  { id: "income-tax", label: "מס הכנסה", tone: "butter", title: "מחשבון מס הכנסה", question: "כמה מס הכנסה צפוי לרדת מהשכר לפי מדרגות המס לשנת 2026?", Tool: IncomeTaxCalculator },
  { id: "life-insurance", label: "ביטוח חיים", tone: "lilac", title: "מחשבון ביטוח חיים", question: "איזה סכום יוכל לסייע למשפחה לעמוד בהוצאות ובהתחייבויות?", Tool: LifeInsuranceCalculator },
  { id: "car-insurance", label: "ביטוח רכב", tone: "mint", title: "מחשבון ביטוח רכב", question: "מה טווח המחירים המשוער לפי פרטי הנהג, הרכב וסוג הכיסוי?", Tool: CarInsuranceEstimator },
];

const more = [
  { label: "השוואת קופות ודמי ניהול", to: "/calculator", note: "חיפוש לפי מספר מסלול בדוח", tone: "rose" },
  { label: "השוואת מחירי ביטוח", to: "/insprice", note: "חיים, משכנתה, מחלות קשות ובריאות", tone: "mint" },
  { label: "מחשבוני התכנון", to: linkTo("calculators"), note: "חיסכון, הלוואות, פרישה ומס", tone: "lilac" },
];

const directory = [
  ...tabs.map(t => ({ label: t.title, search: t.question, to: "?tool=" + t.id, id: t.id, group: "חישוב מהיר" })),
  ...tools.map(t => ({ label: t.title, search: t.category + " " + t.question, to: linkTo(t.id), id: t.id, group: "SeelD Plan" })),
  ...[
    ["השוואת קופות ודמי ניהול", "/calculator", "פנסיה תשואות גמל השתלמות חברות"],
    ["השוואת איזון אקטוארי", "https://seeld-pension.smshmil.chatgpt.site/balance/", "עודף גירעון פנסיה"],
    ["השוואת הוצאות ניהול השקעות", "https://seeld-pension.smshmil.chatgpt.site/expenses/", "הוצאות ישירות תפעוליות מסלול פנסיה כיסוי חלקי"],
    ["חישוב עלויות בקופות", "/fund-finder", "דמי ניהול"],
    ["ביטוח חיים", "/insprice/index.html", "ריסק"],
    ["ביטוח חיים למשכנתה", "/insprice/mortgage.html", "משכנתא"],
    ["ביטוח בריאות", "/insprice/health.html", "משפחה"],
    ["ביטוח מחלות קשות", "/insprice/critical.html", "פיצוי"],
  ].map(([label, to, search]) => ({label, to, id: "", search, group: to.startsWith("/insprice") ? "Insprice" : "השוואת קופות"})),
];

function DirectorySearch() {
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const results = query.trim() ? directory.filter(d => matches(d.id, [d.label, d.search, d.group].join(" "), query)) : [];
  const close = () => { setQuery(""); field.current?.focus(); };
  return <div className="qc-search no-print" onKeyDown={e => { if (e.key === "Escape") close(); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setQuery(""); }}>
    <div className="sp-search">
      <Search size={20} aria-hidden="true"/>
      <input ref={field} type="search" value={query} aria-label="חיפוש בכל המחשבונים" placeholder="חיפוש בכל המחשבונים"
        onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === "Enter" && results.length) e.currentTarget.closest(".qc-search")?.querySelector("a")?.click();
        }} />
      {query && <button type="button" className="sp-icon" onClick={close} aria-label="ניקוי החיפוש"><X size={17}/></button>}
    </div>
    {query.trim() && <div className="qc-matches">
      <p role="status">{results.length ? results.length + " תוצאות" : "לא נמצא מחשבון מתאים. נסו מילה אחרת."}</p>
      {results.map(r => {
        const text = <><span>{r.label}</span><small dir="auto">{r.group}</small><ArrowLeft size={16}/></>;
        return r.id ? <Link key={r.to} to={r.to} onClick={close}>{text}</Link> :
          <a key={r.to} href={r.to} referrerPolicy="no-referrer">{text}</a>;
      })}
    </div>}
  </div>;
}

function QuickTool({ tab }: { tab: typeof tabs[number] }) {
  const [revision, reset] = useState(0);
  const [shared, setShared] = useState("");
  const widget = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const { Tool } = tab;
  function reveal(target: HTMLElement | null | undefined) {
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({block:"start"});
  }
  async function copy() {
    // Share only the calculator's public route, never input values or the current query string.
    const link = location.origin + "/calculators?tool=" + tab.id;
    try {
      await navigator.clipboard.writeText(link);
      setShared("הקישור הועתק ללא הנתונים שהזנתם");
    } catch {
      setShared(link);
    }
  }
  return (
    <section className="qc-sheet" ref={widget}>
      <div className="qc-heading">
        <div><h2 ref={title} tabIndex={-1}>{tab.title}</h2><p>{tab.question}</p></div>
        <div className="qc-actions no-print">
          <button onClick={() => reveal(widget.current?.querySelector<HTMLElement>(".qc-results"))}><ArrowDown/>לתוצאות</button>
          <button onClick={copy}><Link2/>העתקת קישור</button>
          <button onClick={() => { reset(n => n + 1); setShared(""); reveal(title.current); }}><RotateCcw/>איפוס</button>
        </div>
      </div>
      {shared && <div className="qc-message no-print" role="status"><bdi>{shared}</bdi>
        <button onClick={() => setShared("")} aria-label="סגירה"><X size={17}/></button></div>}
      <Tool key={revision}/>
      <button className="sp-plain qc-back no-print" onClick={() => reveal(title.current)}><ArrowUp size={16}/>חזרה לנתונים</button>
    </section>
  );
}

// Keep visited tools mounted only while this page is open. Inactive panels must not be
// displayed, focused or printed, including when a visitor navigates back or forward.
function Panel({ tab, active }: { tab: typeof tabs[number]; active: boolean }) {
  const [visited, visit] = useState(active);
  if (active && !visited) visit(true);
  return <TabsContent forceMount value={tab.id} data-tone={tab.tone} className="qc-panel">
    {visited && <QuickTool tab={tab}/>}
  </TabsContent>;
}

export default function Calculators() {
  const [params, change] = useSearchParams();
  const active = tabs.find(t => t.id === params.get("tool")) ?? tabs[0];
  const story = stories["/calculators"];
  return <div className="sd sp-root" dir="rtl">
    <Header/>
    <main id="main" className="sp sp-wrap qc">
      <div className="sp-bar qc-bar">
        <Link to="/seeld-plan" aria-label="לעמוד הראשי של SeelD Plan"><Wordmark/></Link>
        <DirectorySearch/>
        <Link className="sp-my no-print" to={linkTo("reports")}><FolderOpen size={19}/>התכנון שלי</Link>
      </div>
      <Tabs id="tools" value={active.id} onValueChange={id => change(prev => { prev.set("tool", id); return prev; })} dir="rtl">
        <h1 className="sr-only">מחשבונים פיננסיים</h1>
        <TabsList aria-label="בחירת מחשבון" className="qc-tabs no-print">
          {tabs.map((tab, i) =>
            <TabsTrigger key={tab.id} className="qc-tab" data-tone={tab.tone} value={tab.id}>
              <span className="qc-art" aria-hidden="true" style={{backgroundPosition: (i % 4) * 100 / 3 + "% " + (i >= 4 ? "100%" : "0")}}/>
              <span>{tab.label}</span>
              {active === tab && <Check className="qc-check" size={18} strokeWidth={3} aria-hidden="true"/>}
            </TabsTrigger>)}
        </TabsList>
        {tabs.map(tab => <Panel key={tab.id} tab={tab} active={active === tab}/>)}
      </Tabs>
      <p className="qc-disclaimer">התוצאות הן הערכה לפי הנתונים וההנחות בכל מחשבון ואינן תחליף לבדיקה אישית של התיק.</p>
      <section className="qc-more no-print">
        <div className="sp-row"><h2>כלים נוספים</h2><Link className="sp-plain" to="/seeld-tools">למרכז הכלים <ArrowLeft size={17}/></Link></div>
        <div>{more.map(m => <a href={m.to} key={m.to} data-tone={m.tone}
          target={m.to === "/calculator" ? "_blank" : undefined} rel="noopener noreferrer">
          <span><strong>{m.label}</strong><span>{m.note}</span></span>
          {m.to === "/calculator" ? <><ArrowUpLeft/><span className="sr-only">נפתח בחלון חדש</span></> : <ArrowLeft/>}
        </a>)}</div>
      </section>
      <section className="qc-help no-print" id="moment">
        {story && <details><summary>{story.kicker}</summary><p>{story.body}</p>
          <ul>{story.moments.map(m => <li key={m}>{m}</li>)}</ul></details>}
        <Link to="/#portfolio-review">אפיון צרכים <ArrowLeft size={17}/></Link>
        <Link to="/contact">תיאום פגישה <ArrowLeft size={17}/></Link>
      </section>
    </main>
    <Footer/>
  </div>;
}
