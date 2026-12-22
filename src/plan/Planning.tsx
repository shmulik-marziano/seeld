import { useId, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ExternalLink, FileCheck2, Plus, Save, Trash2 } from "lucide-react";
import { netProgress, sheetMetrics, type Inputs } from "./storage";
import "./Planning.css";

type Metric = { label: string; value: number; unit: string };
type Props = {
  domain: "financial" | "self" | "retirement" | "recognized";
  initial?: Inputs;
  onDraft: (inputs: Inputs) => void;
  onSave: (inputs: Inputs, metrics: Metric[]) => void;
  onOpen: (id: string) => void;
};

type SheetProps = Omit<Props, "onSave"> & { onSave: (inputs: Inputs) => void };
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const currentYear = () => Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jerusalem" }).format());
const text = (x: unknown, length = 1000) => typeof x === "string" ? x.slice(0, length) : "";
const raw = (x: unknown) => typeof x === "number" && Number.isFinite(x) ? String(x) : text(x, 24);
const option = (x: unknown, options: string[]) => options.includes(text(x)) ? text(x) : options[0];
const amount = (s: string, min = 0, max = 1e12, integer = false) => {
  const pattern = integer ? /^\d+$/ : /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;
  if (!pattern.test(s)) return null;
  const n = Number(s.replace(/,/g, ""));
  return n >= min && n <= max ? n : null;
};

function useSheet<T extends Inputs>(initial: () => T, onDraft: Props["onDraft"]) {
  const [data, setData] = useState(initial);
  function patch(changes: Partial<T>) {
    const next = { ...data, ...changes };
    setData(next);
    onDraft(next);
  }
  return [data, patch] as const;
}

function NumberField({ label, value, change, hint, min = 0, max = 1e12, integer = false, unit = "₪", problem, required = true }: {
  label: string; value: string; change: (s: string) => void; hint?: string; min?: number; max?: number;
  integer?: boolean; unit?: string; problem?: string; required?: boolean;
}) {
  const [touched, touch] = useState(false);
  const [editing, edit] = useState(false);
  const id = useId();
  const n = amount(value, min, max, integer);
  const error = problem || (value !== "" && n === null
    ? integer ? `יש להזין מספר שלם בין ${min} ל־${max}.` : "יש להזין סכום מאפס ועד טריליון, עם עד שתי ספרות אחרי הנקודה."
    : value === "" && touched && required ? "יש למלא את השדה." : "");
  return <div className="sp-sheet-field">
    <label htmlFor={id}>{label}</label>
    <div className="sp-sheet-box">
      <input id={id} type="text" inputMode={integer ? "numeric" : "decimal"} dir="ltr" autoComplete="off"
        required={required} aria-invalid={!!error} aria-describedby={hint || error ? id + "-hint" : undefined}
        value={editing || n === null || integer ? value : format.format(n)}
        maxLength={24} onChange={e => {
          const next = e.target.value.trim();
          if (/^[0-9,.+-]{0,24}$/.test(next)) change(next);
        }}
        onFocus={() => edit(true)} onBlur={() => { touch(true); edit(false); }} />
      {unit && <span aria-hidden="true">{unit}</span>}
    </div>
    {(hint || error) && <small id={id + "-hint"} className={error ? "sp-sheet-error" : ""}>{error || hint}</small>}
  </div>;
}

function Select({ label, value, options, change }: { label: string; value: string; options: string[]; change: (v: string) => void }) {
  return <label className="sp-sheet-field">
    <span>{label}</span>
    <select value={value} onChange={e => change(e.target.value)}>
      {options.map(x => <option key={x}>{x}</option>)}
    </select>
  </label>;
}

function Notes({ value, change }: { value: string; change: (s: string) => void }) {
  const [isOpen, setOpen] = useState(!!value);
  return <details className="sp-sheet-notes" open={isOpen} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>הערות להמשך</summary>
    <label className="sp-sheet-field">
      <span>מה עדיין חסר? אין לכתוב פרטים מזהים.</span>
      <textarea rows={2} maxLength={1000} value={value} onChange={e => change(e.target.value)} />
    </label>
  </details>;
}

function SaveScenario({ action, ready, hint = "כדי לשמור תרחיש, השלימו את כל הסכומים. אפשר להזין גם אפס." }: {
  action: () => void; ready: boolean; hint?: string;
}) {
  const id = useId();
  return <div className="sp-sheet-save">
    <button type="button" className="sp-sheet-primary" disabled={!ready} onClick={action} aria-describedby={ready ? undefined : id}>
      <Save aria-hidden="true" size={18} />שמירת תרחיש
    </button>
    {!ready && <small id={id}>{hint}</small>}
  </div>;
}

function Amount({ n, unit = "₪" }: { n: number | null; unit?: string }) {
  if (n === null) return <span aria-label="טרם הוזן">—</span>;
  return <bdi dir="ltr">{format.format(n)}{unit && " " + unit}</bdi>;
}

function Summary({ title, n, unit, note, children, artwork }: {
  title: string; n: number | null; unit?: string; note: string; children: ReactNode; artwork: string;
}) {
  return <section className="sp-sheet-panel sp-sheet-summary">
    <div className="sp-sheet-hero">
      <img src={`/art/spot/${artwork}.webp`} alt="" width="90" height="90" />
      <h2>{title}</h2>
      <strong aria-live="polite" aria-atomic="true"><Amount n={n} unit={unit} /></strong>
    </div>
    {children}
    <p className="sp-sheet-caption">{note}</p>
  </section>;
}

function ComparisonBars({ entries }: { entries: [string, number | null][] }) {
  const peak = Math.max(...entries.map(([, n]) => n || 0));
  return <dl className="sp-sheet-bars">{entries.map(([label, n]) =>
    <div key={label}>
      <dt>{label}</dt>
      <dd><Amount n={n} />
        <span aria-hidden="true" className="sp-sheet-track"><span style={{ width: `${peak && n !== null ? n / peak * 100 : 0}%` }} /></span>
      </dd>
    </div>
  )}</dl>;
}

function Fact({ label, n, unit }: { label: string; n: number | null; unit?: string }) {
  return <div className="sp-sheet-fact"><span>{label}</span><strong><Amount n={n} unit={unit} /></strong></div>;
}

function NextTool({ children, action }: { children: ReactNode; action: () => void }) {
  return <button type="button" className="sp-sheet-link" onClick={action}>{children}<ArrowLeft aria-hidden="true" size={18} /></button>;
}

const goals = ["יצירת הכנסה עתידית", "רכישת נכס", "הגדלת חיסכון", "תכנון משפחתי"];
function Financial({ initial: v = {}, onDraft, onSave, onOpen }: SheetProps) {
  const [f, patch] = useSheet(() => ({
    assets: raw(v.assets), debt: raw(v.debt), liquid: raw(v.liquid), income: raw(v.income),
    expenses: raw(v.expenses), goal: option(v.goal, goals), notes: text(v.notes), netTarget: raw(v.netTarget),
  }), onDraft);
  const assets = amount(f.assets), debt = amount(f.debt), liquid = amount(f.liquid);
  const income = amount(f.income), expenses = amount(f.expenses);
  const net = assets !== null && debt !== null ? assets - debt : null;
  const flow = income !== null && expenses !== null ? income - expenses : null;
  const excess = liquid !== null && assets !== null && liquid > assets;
  const months = !excess && expenses && liquid !== null ? liquid / expenses : null;
  const target = amount(f.netTarget);
  const { gap, months: time } = target !== null && net !== null
    ? netProgress(target, net, flow) : { gap: null, months: null };
  const ready = net !== null && flow !== null && liquid !== null && !excess && (!f.netTarget || target !== null);
  const saving = f.goal !== goals[0];
  return <>
    <section className="sp-sheet-panel">
      <h2>נכסים והתחייבויות</h2>
      <div className="sp-sheet-grid">
        <NumberField label="סך הנכסים" value={f.assets} change={assets => patch({ assets })} />
        <NumberField label="מתוכם נכסים נזילים" value={f.liquid} change={liquid => patch({ liquid })}
          problem={excess ? "השווי הנזיל לא יכול לעלות על סך הנכסים." : ""} />
        <NumberField label="יתרת ההתחייבויות" value={f.debt} change={debt => patch({ debt })} />
        <Select label="מטרת התכנון" options={goals} value={f.goal} change={goal => patch({ goal })} />
      </div>
      <h3>בחודש ממוצע</h3>
      <div className="sp-sheet-grid">
        <NumberField label="הכנסה חודשית נטו" value={f.income} change={income => patch({ income })} />
        <NumberField label="הוצאה חודשית כוללת" value={f.expenses} change={expenses => patch({ expenses })} />
      </div>
      <NumberField label="יעד שווי נטו (רשות)" value={f.netTarget} change={netTarget => patch({ netTarget })} required={false}
        hint="הסכום הכולל שאליו רוצים להגיע אחרי ניכוי ההתחייבויות." />
      <Notes value={f.notes} change={notes => patch({ notes })} />
      <SaveScenario ready={ready} action={() => {
        const data: Inputs = { ...f, assets, debt, liquid, income, expenses, netTarget: target };
        if (target === null) delete data.netTarget;
        onSave(data);
      }} />
    </section>
    <Summary title="שווי נטו" n={net} artwork="scales"
      note="השווי הוא סך הנכסים בניכוי ההתחייבויות, לפני מיסוי ועלויות מימוש. חודשי המחיה מחושבים לפי הנכסים הנזילים וההוצאה החודשית בלבד.">
      <ComparisonBars entries={[["נכסים", assets], ["התחייבויות", debt]]} />
      <Fact label="יתרה חודשית" n={flow} />
      <ComparisonBars entries={[["הכנסות", income], ["הוצאות", expenses]]} />
      {flow !== null && flow < 0 && <small className="sp-sheet-error">ההוצאות עולות על ההכנסות בחודש ממוצע.</small>}
      <Fact label="חודשי מחיה מהכסף הנזיל" n={months} unit="" />
      {expenses === 0 && <small>אין הוצאה חודשית לחישוב משך המחיה.</small>}
      {gap !== null && <div className="sp-sheet-goal">
        <Fact label="פער ליעד" n={gap} />
        {gap === 0 ? <p>כבר הגעתם ליעד לפי הנתונים שהזנתם.</p> : time !== null
          ? <><Fact label="חודשים עד היעד" n={time} unit="" />
            <small>בהנחה שכל העודף החודשי נשמר וששווי שאר הנכסים והחובות קבוע, ללא תשואה, ריבית או הצמדה.</small></>
          : flow !== null ? <p>אין כרגע עודף חודשי שיצמצם את הפער ליעד.</p> : null}
      </div>}
      <NextTool action={() => onOpen(saving || target !== null ? "goal" : "annuity")}>{saving || target !== null ? "לחישוב חיסכון ליעד" : "לחישוב משיכה חודשית"}</NextTool>
    </Summary>
  </>;
}

const statuses = ["עצמאי", "שכיר עם שכר לא מבוטח", "שכיר ועצמאי"];
const depositTypes = ["כל ההפקדות האישיות", "הפקדות לקצבה", "קרן השתלמות לעצמאים"];
const taxBooklet2026 = "https://www.gov.il/BlobFolder/generalpage/income-tax-monthly-deductions-booklet/he/generalInformation_income-tax-monthly-deductions-booklet_monthly-deductions-booklet-2026.pdf#page=12";
const taxGuide2025 = "https://www.gov.il/BlobFolder/generalpage/income-tax-guide-knowyourright/he/Guides_IncomeTax_da-2025.pdf#page=60";

function Documents({ status, type, year }: { status: string; type: string; year: number | null }) {
  const checklist = [
    type === depositTypes[1] ? "אישורי הפקדות לקצבה" :
      type === depositTypes[2] ? "אישור הפקדות לקרן השתלמות" : "אישורים שנתיים מכל הקופות",
    ...(status !== statuses[1] ? ["סיכום הכנסות מהעסק"] : []),
    ...(status !== statuses[0] ? ["סיכום שכר והפקדות מהמעסיק"] : []),
  ];
  const [done, setDone] = useState<string[]>([]);
  return <div className="sp-sheet-docs">
    <h3>מסמכים לבדיקה {year && `ב־${year}`}</h3>
    <small>סומנו {done.length} מתוך {checklist.length}. הסימון זמני.</small>
    {checklist.map(item => <label key={item} className="sp-sheet-check">
      <input type="checkbox" checked={done.includes(item)}
        onChange={e => setDone(e.target.checked ? [...done, item] : done.filter(d => d !== item))} />
      {item}
    </label>)}
    {year === 2026 && <>
      {type === depositTypes[1] && <p className="sp-sheet-caption">
        לשנת 2026, הסכום השנתי לעניין ״עמית מוטב״ בלוח רשות המסים הוא <Amount n={26436} />. בדיקת המעמד מחייבת בחינה של כלל ההפקדות הרלוונטיות.
      </p>}
      {type === depositTypes[2] && <p className="sp-sheet-caption">
        לשנת 2026, תקרת ההכנסה הקובעת לקרן השתלמות לעצמאים היא <Amount n={293397} /> לשנה. זהו נתון על הכנסה, ולא סכום להפקדה.
      </p>}
      <a href={taxBooklet2026} target="_blank" rel="noreferrer">לוח רשות המסים לשנת 2026, עמ׳ 12<ExternalLink size={16} aria-hidden="true" /><span className="sr-only">קובץ בפורמט PDF, נפתח בלשונית חדשה</span></a>
    </>}
    {year === 2025 && <a href={taxGuide2025} target="_blank" rel="noreferrer">מדריך רשות המסים לשנת 2025<ExternalLink size={16} aria-hidden="true" /><span className="sr-only">קובץ בפורמט PDF, נפתח בלשונית חדשה</span></a>}
    {year && year !== 2026 && year !== 2025 && <small>יש לבדוק את האסמכתאות המתאימות לשנת {year}. אין כאן נתוני מס לשנה זו.</small>}
  </div>;
}

function SelfEmployed({ initial: v = {}, onDraft, onSave, onOpen }: SheetProps) {
  const [f, patch] = useSheet(() => ({
    status: option(v.status, statuses), year: raw(v.year ?? currentYear()), income: raw(v.income),
    deposit: raw(v.deposit), months: raw(v.months ?? 12), notes: text(v.notes),
    depositType: option(v.depositType, depositTypes), topUp: raw(v.topUp ?? 0),
  }), onDraft);
  const year = amount(f.year, 1900, 2200, true), months = amount(f.months, 1, 12, true);
  const income = amount(f.income), deposit = amount(f.deposit), topUp = amount(f.topUp);
  const totalIncome = months && income !== null ? income * months : null;
  const totalDeposit = months && deposit !== null && topUp !== null ? deposit * months + topUp : null;
  const ready = year !== null && totalIncome !== null && totalDeposit !== null;
  const ratio = totalIncome && totalDeposit !== null ? totalDeposit / totalIncome * 100 : null;
  return <>
    <section className="sp-sheet-panel">
      <h2>הכנסה והפקדות</h2>
      <div className="sp-sheet-grid">
        <Select label="מצב תעסוקתי" value={f.status} options={statuses} change={status => patch({ status })} />
        <NumberField label="שנת התכנון" value={f.year} change={year => patch({ year })} unit="" min={1900} max={2200} integer />
        <NumberField label="חודשי פעילות בשנה" value={f.months} change={months => patch({ months })} unit="" min={1} max={12} integer />
        <NumberField label="הכנסה חודשית ממוצעת" value={f.income} change={income => patch({ income })} />
      </div>
      <Select label="סוג ההפקדה" value={f.depositType} options={depositTypes} change={depositType => patch({ depositType })} />
      <div className="sp-sheet-grid">
        <NumberField label="הפקדה חודשית ממוצעת" value={f.deposit} change={deposit => patch({ deposit })} />
        <NumberField label="הפקדה חד־פעמית נוספת" value={f.topUp} change={topUp => patch({ topUp })} />
      </div>
      <p className="sp-sheet-caption">הזינו ממוצעים לאותה תקופה. אל תכללו בממוצע החודשי הפקדה חד־פעמית שנרשמה בנפרד.</p>
      <Notes value={f.notes} change={notes => patch({ notes })} />
      <SaveScenario ready={ready} hint="השלימו את השנה, התקופה והסכומים. אם אין הפקדה נוספת, הזינו אפס."
        action={() => onSave({ ...f, year, months, income, deposit, topUp })} />
    </section>
    <Summary title={year ? `סך ההפקדות ב־${year}` : "סך ההפקדות בתקופה"} n={totalDeposit} artwork="coins-stacks"
      note="הסכומים מבוססים על ממוצע חודשי כפול חודשי הפעילות, בתוספת הפקדה חד־פעמית אם הוזנה. הסיכום נועד להכנה בלבד, ללא חישוב חבות או הטבות מס.">
      <ComparisonBars entries={[["הכנסה בתקופה", totalIncome], ["הפקדות בתקופה", totalDeposit]]} />
      <Fact label="שיעור ההפקדה מתוך ההכנסה" n={ratio} unit="%" />
      {income === 0 && <small>אי אפשר לחשב שיעור הפקדה כשההכנסה היא אפס.</small>}
      <Documents key={`${year}-${f.status}-${f.depositType}`} year={year} status={f.status} type={f.depositType} />
      <NextTool action={() => onOpen("future")}>לחישוב החיסכון העתידי</NextTool>
    </Summary>
  </>;
}

const workTypes = ["שכיר", "עצמאי", "בעל שליטה", "פנסיונר"];
const partners = ["לא", "כן"];
const preferences = ["קצבה חודשית", "גמישות ומשיכה", "בחינת כמה חלופות"];
const stages = ["מועד הפרישה", "תעסוקה", "צבירה ומענקים", "יעד הכנסה", "סיכום"];

function Retirement({ initial: v = {}, onDraft, onSave, onOpen }: SheetProps) {
  const [f, apply] = useSheet(() => ({
    age: raw(v.age), retireAge: raw(v.retireAge), salary: raw(v.salary), years: raw(v.years),
    capital: raw(v.capital), grant: raw(v.grant), income: raw(v.income), work: option(v.work, workTypes),
    partner: option(v.partner, partners), scenario: option(v.scenario, preferences), notes: text(v.notes),
    step: typeof v.step === "number" && Number.isInteger(v.step) && v.step > 0 && v.step <= 4 ? v.step : 0,
  }), onDraft);
  const age = amount(f.age, 18, 100, true), retireAge = amount(f.retireAge, 18, 100, true);
  const years = amount(f.years, 0, 100), salary = amount(f.salary);
  const capital = amount(f.capital), grant = amount(f.grant), income = amount(f.income);
  const tooEarly = age !== null && retireAge !== null && retireAge < age;
  const tooLong = age !== null && years !== null && years > age - 15;
  const wait = age !== null && retireAge !== null && !tooEarly ? retireAge - age : null;
  const complete = [
    wait !== null, years !== null && salary !== null && !tooLong, capital !== null && grant !== null, income !== null,
  ];
  // Imported drafts may claim a later step than their validated fields support.
  const firstProblem = complete.indexOf(false);
  const step = Math.min(f.step, firstProblem === -1 ? 4 : firstProblem);
  // Correcting a field in a restored draft must not jump to its stale step.
  const patch = (changes: Partial<typeof f>) => apply({ step, ...changes });
  const stepTitle = useId();
  function move(next: number) {
    patch({ step: next });
    document.getElementById(stepTitle)?.focus();
  }
  return <>
    <section className="sp-sheet-panel">
      <h2 id={stepTitle} tabIndex={-1}>{stages[step]}</h2>
      <small>שלב {step + 1} מתוך {stages.length}</small>
      {step === 0 && <>
        <div className="sp-sheet-grid">
          <NumberField label="גיל נוכחי" value={f.age} change={age => patch({ age })} min={18} max={100} integer unit="" />
          <NumberField label="גיל יעד לפרישה" value={f.retireAge} change={retireAge => patch({ retireAge })} min={18} max={100} integer unit=""
            problem={tooEarly ? "גיל היעד חייב להיות לפחות הגיל הנוכחי." : ""} />
          <Select label="מצב תעסוקתי" options={workTypes} value={f.work} change={work => patch({ work })} />
          <Select label="תכנון עם בן או בת זוג" options={partners} value={f.partner} change={partner => patch({ partner })} />
        </div>
        <p className="sp-sheet-caption">גיל היעד הוא בחירה אישית לצורך התכנון. אין כאן בדיקה של גיל הזכאות לקצבה.</p>
      </>}
      {step === 1 && <>
        <div className="sp-sheet-grid">
          <NumberField label="הכנסה חודשית ברוטו" value={f.salary} change={salary => patch({ salary })} />
          <NumberField label="ותק בשנים" value={f.years} change={years => patch({ years })} max={100} unit=""
            problem={tooLong || (f.years && years === null) ? "בדקו את הוותק ביחס לגיל שהוזן." : ""} />
        </div>
        <p className="sp-sheet-caption">{f.work === "עצמאי" ? "הזינו הכנסה חודשית ממוצעת ותקופת פעילות בעסק." :
          "הזינו ותק במקום העבודה העיקרי. אם אין הכנסה מעבודה או ותק רלוונטי אפשר להזין אפס."}</p>
      </>}
      {step === 2 && <>
        <div className="sp-sheet-grid">
          <NumberField label="סך הצבירה בקופות" value={f.capital} change={capital => patch({ capital })} />
          <NumberField label="מענק פרישה צפוי" value={f.grant} change={grant => patch({ grant })} />
        </div>
        <p className="sp-sheet-caption">השתמשו ביתרות מהדוחות האחרונים. המענק מוצג בנפרד כדי שלא לספור פעמיים כספים שכבר כלולים בקופות.</p>
      </>}
      {step === 3 && <>
        <div className="sp-sheet-grid">
          <Select label="מטרת התכנון" value={f.scenario} options={preferences} change={scenario => patch({ scenario })} />
          <NumberField label="הכנסה חודשית רצויה" value={f.income} change={income => patch({ income })} />
        </div>
        <p className="sp-sheet-caption">{f.partner === "כן" ? "חשבו על היעד המשותף של משק הבית." : "חשבו על הסכום שיכסה את ההוצאות הצפויות."}</p>
        <Notes value={f.notes} change={notes => patch({ notes })} />
      </>}
      {step === 4 && <>
        <dl className="sp-sheet-review">
          {[
            ["גיל נוכחי", age], ["גיל יעד לפרישה", retireAge], ["מצב תעסוקתי", f.work],
            ["תכנון זוגי", f.partner], ["הכנסה חודשית ברוטו", <Amount n={salary} />], ["ותק בשנים", years],
            ["צבירה בקופות", <Amount n={capital} />], ["מענק צפוי", <Amount n={grant} />],
            ["מטרת התכנון", f.scenario], ["הכנסה חודשית רצויה", <Amount n={income} />],
          ].map(([k, value]) => <div key={String(k)}><dt>{k}</dt><dd>{value}</dd></div>)}
        </dl>
        {f.notes && <p className="sp-sheet-caption">{f.notes}</p>}
        <SaveScenario ready action={() => onSave({ ...f, step, age, retireAge, salary, years, capital, grant, income })} />
      </>}
      <div className="sp-sheet-actions">
        {step > 0 && <button type="button" className="sp-sheet-link" onClick={() => move(step - 1)}>
          <ArrowRight aria-hidden="true" size={18} />הקודם
        </button>}
        {step < 4 ? <button type="button" disabled={!complete[step]} className="sp-sheet-primary" onClick={() => move(step + 1)}>
          {step === 3 ? "לסיכום" : "השלב הבא"}<ArrowLeft aria-hidden="true" size={18} />
        </button> : <NextTool action={() => onOpen("annuity")}>לחישוב משיכה חודשית</NextTool>}
      </div>
    </section>
    <Summary title="שנים עד גיל היעד" n={wait} unit="" artwork="tea-hourglass"
      note="הסיכום מרכז את הנתונים שהזנתם. הוא אינו תחזית קצבה או חישוב מס.">
      <ol className="sp-sheet-steps" aria-label="שלבי תכנון הפרישה">
        {stages.map((name, i) => <li key={name}>
          <button type="button" aria-current={i === step ? "step" : undefined} disabled={i > step} onClick={() => move(i)}>
            <span>{i < step ? <Check size={18} aria-hidden="true" /> : i + 1}</span>{name}
          </button>
        </li>)}
      </ol>
      {step === 4 && <p>לקראת הבדיקה אספו דוחות עדכניים מהקופות{f.partner === "כן" ? " של שני בני הזוג" : ""} ואישורים על מענקי פרישה.</p>}
    </Summary>
  </>;
}

const categories = [
  ["employee", "תגמולי עובד"], ["employer", "תגמולי מעסיק שחויבו במס"], ["severance", "פיצויים שחויבו במס"],
] as const;
type Row = { year: number; employee: string; employer: string; severance: string; source: string; confirmed: boolean };
const completeRow = (row: Row) => !!row.source.trim() && categories.every(([key]) => amount(row[key]) !== null);

function newRow(year: number, source: Inputs = {}): Row {
  const row = {
    year, employee: raw(source.employee), employer: raw(source.employer), severance: raw(source.severance),
    source: text(source.source, 200), confirmed: false,
  };
  row.confirmed = source.confirmed === true && completeRow(row);
  return row;
}

function readRows(input: unknown, year: number) {
  const rows: Row[] = [];
  if (Array.isArray(input)) for (const r of input.slice(0, 100)) {
    if (r && Number.isInteger(r.year) && r.year >= 1900 && r.year <= 2200 && !rows.some(x => x.year === r.year)) {
      rows.push(newRow(r.year, r));
    }
  }
  return rows.length ? rows : [newRow(year)];
}

function Recognized({ initial: v = {}, onDraft, onSave }: SheetProps) {
  const year = currentYear();
  const [f, patch] = useSheet(() => ({
    fund: text(v.fund, 200), notes: text(v.notes), rows: readRows(v.rows, year),
    certifiedBalance: raw(v.certifiedBalance), factor: raw(v.factor), certified: v.certified === true,
  }), onDraft);
  // Never derive a certified balance, vesting or eligibility from historical deposits.
  const balance = amount(f.certifiedBalance), factor = amount(f.factor, 1, 5000);
  const converting = f.certifiedBalance !== "" || f.factor !== "";
  const canConfirm = !!f.fund.trim() && balance !== null && factor !== null;
  const monthly = f.certified && canConfirm ? balance / factor : null;
  const [remove, setRemove] = useState<number | null>(null);
  const [add, setAdd] = useState<number | null>(null);
  const [folded, setFolded] = useState<number[]>(() => f.rows.slice(0, -1).filter(r => r.confirmed).map(r => r.year));
  const available = Array.from({ length: year - 1899 }, (_, i) => year - i).filter(y => !f.rows.some(r => r.year === y));
  const previous = Math.min(...f.rows.map(r => r.year)) - 1;
  const next = add !== null && available.includes(add) ? add : available.includes(previous) ? previous : available[0];
  const count = f.rows.filter(r => r.confirmed).length;
  const invalid = f.rows.some(r => categories.some(([k]) => r[k] !== "" && amount(r[k]) === null));
  const entered = f.rows.some(r => categories.some(([k]) => amount(r[k]) !== null));
  const rows = f.rows.map(r => ({ ...r, employee: amount(r.employee), employer: amount(r.employer), severance: amount(r.severance) }));
  const total = rows.reduce((sum, r) => sum + (r.employee ?? 0) + (r.employer ?? 0) + (r.severance ?? 0), 0);
  const checked = rows.reduce((sum, r) => sum + (r.confirmed ? r.employee + r.employer + r.severance : 0), 0);
  function update(row: Row, changes: Partial<Row>) {
    patch({ rows: f.rows.map(r => r === row ? { ...r, confirmed: false, ...changes } : r) });
  }
  return <>
    <section className="sp-sheet-panel">
      <h2>ריכוז הפקדות לקופה</h2>
      <label className="sp-sheet-field">
        <span>כינוי לקופה, ללא פרטים מזהים</span>
        <input type="text" value={f.fund} autoComplete="off" maxLength={200} required onChange={e => patch({ fund: e.target.value, certified: false })} />
      </label>
      <p className="sp-sheet-caption">השאירו שדה ריק כשחסר נתון. אם בדקתם שלא הופקד סכום, הזינו אפס.</p>
      {f.rows.map((r, i) => <fieldset className="sp-sheet-row" key={r.year}>
        <legend>שנת {r.year}</legend>
        {f.rows.length > 1 && <div className="sp-sheet-actions">
          <span>{r.confirmed ? "נבדקה" : completeRow(r) ? "ממתינה לאישור" : "ממתינה להשלמה"}</span>
          <button type="button" className="sp-sheet-link" aria-expanded={!folded.includes(r.year)} onClick={() => {
            setFolded(folded.includes(r.year) ? folded.filter(y => y !== r.year) : [...folded, r.year]); setRemove(null);
          }}>{folded.includes(r.year) ? "פתיחה" : "צמצום"}<span className="sr-only"> שנת {r.year}</span></button>
        </div>}
        {(f.rows.length === 1 || !folded.includes(r.year)) && <>
        {f.rows.length === 1 && <label className="sp-sheet-field">
          <span>שנת הדיווח</span>
          <select value={r.year} onChange={e => {
            update(r, { year: Number(e.target.value) }); setFolded([]); setRemove(null);
          }}>
            {[...available, r.year].sort((a, b) => b - a).map(y => <option key={y}>{y}</option>)}
          </select>
        </label>}
        <div className="sp-sheet-grid">
          {categories.map(([key, label]) => <NumberField key={key} label={label} value={r[key]} required={false}
            change={value => update(r, { [key]: value })} />)}
          <label className="sp-sheet-field">
            <span>אסמכתה</span>
            <input type="text" value={r.source} autoComplete="off" maxLength={200} onChange={e => update(r, { source: e.target.value })} />
          </label>
        </div>
        <div className="sp-sheet-actions">
          <label className="sp-sheet-check">
            <input type="checkbox" disabled={!completeRow(r)} checked={r.confirmed}
              onChange={e => update(r, { confirmed: e.target.checked })} />בדקתי מול האסמכתה
          </label>
          {f.rows.length > 1 && <button type="button" aria-label={`הסרת שנת ${r.year}`} className="sp-sheet-delete"
            onClick={() => setRemove(r.year)}><Trash2 aria-hidden="true" size={18} /></button>}
        </div>
        {remove === r.year && <div className="sp-sheet-actions">
          <span>להסיר את שנת {r.year}?</span>
          <button type="button" className="sp-sheet-link" onClick={() => setRemove(null)}>ביטול</button>
          <button type="button" className="sp-sheet-link" onClick={() => {
            patch({ rows: f.rows.filter((_, j) => j !== i) }); setRemove(null);
            setFolded(f.rows.length === 2 ? [] : folded.filter(y => y !== r.year));
          }}>אישור הסרה</button>
        </div>}
        </>}
      </fieldset>)}
      {f.rows.length < 100 && available.length > 0 && <div className="sp-sheet-add">
        <label className="sp-sheet-field">
          <span>שנה נוספת</span>
          <select value={next} onChange={e => setAdd(Number(e.target.value))}>
            {available.map(y => <option key={y}>{y}</option>)}
          </select>
        </label>
        <button type="button" className="sp-sheet-link" onClick={() => {
          patch({ rows: [...f.rows, newRow(next)] }); setAdd(null);
          setFolded([...new Set([...folded, ...f.rows.filter(r => r.confirmed).map(r => r.year)])]);
        }}><Plus size={18} aria-hidden="true" />הוספת שנה</button>
      </div>}
      <div className="sp-sheet-goal">
        <h3>המחשת קצבה לפי אישור הקופה</h3>
        <p className="sp-sheet-caption">שלב רשות. השתמשו רק ביתרה שהגוף המנהל סיווג לקצבה מוכרת ובמקדם לאותו מסלול ומועד. אל תעתיקו לכאן את סך ההפקדות.</p>
        <div className="sp-sheet-grid">
          <NumberField label="יתרה לקצבה מוכרת" value={f.certifiedBalance} required={converting}
            change={certifiedBalance => patch({ certifiedBalance, certified: false })} />
          <NumberField label="מקדם המרה לקצבה" value={f.factor} min={1} max={5000} unit="" required={converting}
            problem={f.factor && !factor ? "הזינו מקדם בין 1 ל־5,000, עד שתי ספרות אחרי הנקודה." : ""}
            change={factor => patch({ factor, certified: false })} />
        </div>
        <label className="sp-sheet-check">
          <input type="checkbox" disabled={!canConfirm} checked={f.certified && canConfirm}
            onChange={e => patch({ certified: e.target.checked })} />
          בדקתי את היתרה והמקדם מול הגוף המנהל
        </label>
        {monthly !== null && <>
          <Fact label="קצבה חודשית משוערת" n={monthly} />
          <small>היתרה המאושרת חלקי מקדם ההמרה. הסכום להמחשה בלבד, ללא קביעת סיווג או זכאות לפטור.</small>
        </>}
      </div>
      <Notes value={f.notes} change={notes => patch({ notes })} />
      <SaveScenario ready={!!f.fund.trim() && !invalid && (converting ? monthly !== null : entered)}
        hint={converting && monthly === null ? "השלימו את כינוי הקופה, היתרה והמקדם ואשרו שנבדקו, או נקו את שני שדות ההמחשה."
          : "יש לציין כינוי לקופה ולהזין סכום הפקדה תקין או יתרה ומקדם שנבדקו."}
        action={() => onSave({ fund: f.fund, notes: f.notes, rows, ...(monthly === null ? {} : {
          certifiedBalance: balance, factor, certified: true,
        }) })} />
    </section>
    <Summary title="סך ההפקדות שהוזנו" n={entered && !invalid ? total : null} artwork="seal-check"
      note="הסכום כולל נתונים חלקיים ושנים שטרם נבדקו, ללא שערוך. אין כאן קביעה של זכאות לקצבה מוכרת או לפטור ממס.">
      <div className="sp-sheet-verification">
        {count === f.rows.length ? <CheckCircle2 aria-hidden="true" /> : <FileCheck2 aria-hidden="true" />}
        <span>{count} מתוך {f.rows.length} שנים נבדקו</span>
      </div>
      <progress max={f.rows.length} value={count} aria-label="שנים שנבדקו" />
      <Fact label="סכום בשנים שנבדקו" n={count ? checked : null} />
      <p>לאישור שנה יש למלא את שלושת הסכומים ולציין את מקור הנתונים. כל שינוי בשורה מחייב לסמן אותה מחדש.</p>
    </Summary>
  </>;
}

const sheets = { financial: Financial, self: SelfEmployed, retirement: Retirement, recognized: Recognized };

export default function Planning(props: Props) {
  const Sheet = sheets[props.domain];
  return <div className="sp-sheet" dir="rtl">
    <Sheet {...props} onSave={inputs => props.onSave(inputs, sheetMetrics(props.domain, inputs))} />
  </div>;
}
