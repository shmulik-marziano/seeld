import { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpLeft, ChevronDown, FolderOpen, Link2, RotateCcw, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MortgageCalculator from "@/components/MortgageCalculator";
import PensionCalculator from "@/components/PensionCalculator";
import SavingsCalculator from "@/components/SavingsCalculator";
import GoalCalculator from "@/components/GoalCalculator";
import CompareCalculator from "@/components/CompareCalculator";
import IncomeTaxCalculator from "@/components/IncomeTaxCalculator";
import LifeInsuranceCalculator from "@/components/LifeInsuranceCalculator";
import CarInsuranceEstimator from "@/components/CarInsuranceEstimator";
import SdSpot from "@/components/sd/SdSpot";
import { SdBand, SdStory, tintStyle } from "@/components/sd/primitives";
import { PUB_TOPICS, PubClose } from "@/components/sd/pub";
import { stories } from "@/data/stories";
import { quickTools, type QuickToolId } from "@/data/quickTools";
import "@/components/sd/sd.css";
import "@/plan/plan.css";
import "./Calculators.css";

const calculators = {
  mortgage: { Component: MortgageCalculator, art: "stone-house", tone: "sky" },
  pension: { Component: PensionCalculator, art: "tea-hourglass", tone: "lilac" },
  savings: { Component: SavingsCalculator, art: "coins-stacks", tone: "mint" },
  goal: { Component: GoalCalculator, art: "compass", tone: "butter" },
  compare: { Component: CompareCalculator, art: "scales", tone: "peach" },
  "income-tax": { Component: IncomeTaxCalculator, art: "briefcase", tone: "sky" },
  "life-insurance": { Component: LifeInsuranceCalculator, art: "family-figures", tone: "rose" },
  "car-insurance": { Component: CarInsuranceEstimator, art: "car-key", tone: "mint" },
} as const;

const route = (id: QuickToolId) => "/calculators?tool=" + id;

// Keep only the calculators actually opened, and only for this page visit.
function QuickPanel({ tool, active }: { tool: typeof quickTools[number]; active: boolean }) {
  const [visited, setVisited] = useState(active);
  const [revision, reset] = useState(0);
  const [shared, setShared] = useState("");
  const panel = useRef<HTMLElement>(null);
  if (active && !visited) setVisited(true);
  if (!active && !visited) return null;
  const { Component } = calculators[tool.value];

  function reveal(target: HTMLElement | null | undefined) {
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "start" });
  }

  async function share() {
    // Whitelist only the public calculator ID; keep all form values in memory.
    const url = window.location.origin + route(tool.value);
    try {
      await navigator.clipboard.writeText(url);
      setShared("הקישור הועתק ללא הנתונים שהזנתם");
    } catch {
      setShared(url);
    }
  }

  return <section className="sp-panel qc-calc" hidden={!active} tabIndex={-1} ref={panel} aria-label={tool.title}>
    <div className="qc-actions no-print">
      <button type="button" onClick={() => reveal(panel.current?.querySelector<HTMLElement>(".qc-results"))}>
        <ArrowDown aria-hidden />לתוצאות
      </button>
      <button type="button" onClick={share}><Link2 aria-hidden />העתקת קישור</button>
      <button type="button" onClick={() => {
        reset(n => n + 1);
        setShared("");
        reveal(panel.current);
      }}><RotateCcw aria-hidden />איפוס</button>
    </div>
    {shared && <div className="qc-message no-print" role="status">
      <bdi>{shared}</bdi>
      <button type="button" onClick={() => setShared("")} aria-label="סגירה"><X size={17} aria-hidden /></button>
    </div>}
    <Component key={revision} />
    <button type="button" className="sp-plain qc-to-inputs no-print" onClick={() => reveal(panel.current)}>
      <ArrowUp size={16} aria-hidden />חזרה לנתונים
    </button>
  </section>;
}

export default function Calculators() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const active = quickTools.find(tool => tool.value === params.get("tool")) ?? quickTools[0];
  const { art, tone } = calculators[active.value];
  const topic = PUB_TOPICS.calculators;
  const [p1, p2] = topic.palette;
  const story = stories["/calculators"];

  return (
    <div className="sd min-h-screen qc-page" dir="rtl" style={tintStyle(p1)}>
      <Header />
      <main id="main">
        <div className="sp sp-wrap qc" id="tools" data-tone={tone}>
          <div className="qc-bar no-print">
            <Link className="qc-back" to="/seeld-tools">
              <ArrowRight size={19} aria-hidden="true" />למרכז הכלים
            </Link>
            <nav className="qc-nav" aria-label="מחשבונים מהירים">
              {quickTools.map(tool => <Link key={tool.value} to={route(tool.value)}
                aria-current={tool.value === active.value ? "page" : undefined}>
                {tool.label}
              </Link>)}
            </nav>
            <label className="qc-picker">
              <span className="sr-only">בחירת מחשבון</span>
              <select value={active.value} onChange={event => {
                const next = quickTools.find(tool => tool.value === event.target.value);
                if (next) navigate(route(next.value));
              }}>
                {quickTools.map(tool => <option key={tool.value} value={tool.value}>{tool.label}</option>)}
              </select>
              <ChevronDown size={19} aria-hidden="true" />
            </label>
          </div>

          <div className="qc-title">
            <div aria-live="polite" aria-atomic="true">
              <h1>{active.title}</h1>
              <p>{active.lede}</p>
            </div>
            <SdSpot name={art} size={140} />
          </div>

          {quickTools.map(tool => <QuickPanel key={tool.value} tool={tool} active={tool === active} />)}
          <p className="qc-note">התוצאות הן הערכה לפי ההנחות שבכל מחשבון, לא תחליף לבדיקה של התיק.</p>

          <nav className="qc-related no-print" aria-label="כלי השוואה נוספים">
            <a href="https://seeld.co.il/calculator" target="_blank" rel="noopener noreferrer" data-tone="lilac">
              <span><strong>השוואת קרנות פנסיה, קופות ודמי ניהול</strong>
                חפשו מסלול לפי המספר בדוח או השוו בין שני מוצרים.
                <span className="sr-only"> (נפתח בחלון חדש)</span>
              </span>
              <ArrowUpLeft aria-hidden="true" />
            </a>
            <a href="https://seeld.co.il/insprice" data-tone="mint">
              <span><strong>השוואת מחירי ביטוח חיים</strong>
                בדקו מחירים גם לביטוח משכנתא, מחלות קשות ובריאות.
              </span>
              <ArrowLeft aria-hidden="true" />
            </a>
            <Link to="/seeld-plan?tool=calculators" data-tone="peach">
              <span><strong>מחשבוני התכנון</strong>חיסכון, הלוואות, פרישה ומס.</span>
              <ArrowLeft aria-hidden />
            </Link>
          </nav>
          <Link className="sp-plain qc-plans" to="/seeld-plan?tool=reports">
            <FolderOpen size={18} aria-hidden />התכנון שלי ב־SeelD Plan
          </Link>
        </div>

        {story && (
          <SdBand tone={p2} id="moment">
            <SdStory story={story} art={topic.art2} spots={["coins-stacks", "olive-sapling"]} flip />
          </SdBand>
        )}
        <PubClose
          title="המחשבון נותן הערכה. התיק נותן תשובה."
          text="רוצים לראות את המספרים האמיתיים שלכם? אפיון צרכים מסדר את הביטוחים, הפנסיה והחיסכון בתמונה אחת."
          art="11-claims-service"
        />
      </main>
      <Footer />
    </div>
  );
}
