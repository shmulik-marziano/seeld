import { calculate, tools } from "./engine";

export const STORAGE_KEY = "seeld-plan-native-v3";
export type Inputs = Record<string, unknown>;
export type Scenario = {
  id: string; caseId: string; tool: string; title: string; date: string; inputs: Inputs;
  metrics: { label: string; value: number; unit: string }[]; summary?: string;
};
export type Folder = {
  id: string; name: string; task?: string; status?: string; notes?: string; age?: number;
};
export type Workspace = {
  version: 3; cases: Folder[]; caseId: string; saved: Scenario[];
  drafts: Record<string, Inputs>; favorites: string[];
};

// No storage, browser or network side effects. The UI is responsible for opt-in.
export function fresh(): Workspace {
  return { version: 3, cases: [], caseId: "", saved: [], drafts: {}, favorites: [] };
}

export const draftKey = (caseId: string, tool: string) => JSON.stringify([caseId, tool]);

const sheets = ["financial", "self", "retirement", "recognized"];
const oldActive = ["future", "goal", "deposit", "annuity", "mortgage", "present", "present-value", "effective"];
const oldInactive = [
  "old-age", "pension", "retire-goal", "life", "budget", "now-later", "exemption", "unemployment",
  "retire-age", "old-fund", "sick", "190", "spread", "loan", "implied", "purchase", "credits",
  "salary", "index", "capital-tax", "run-out", "bank", "fees", "nursing", "disability", "life-ins", "health",
];
const oldFields = ["capital", "monthly", "years", "rate", "target"];
const archive = "ארכיון מהגרסה הקודמת · לעיון בלבד";
const migrated = "יובא מהגרסה הקודמת · יש לחשב מחדש";
const lookup = (id: string) => tools.find(t => t.id === id);
const active = (id: string) => sheets.includes(id) || !!lookup(id);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const amount = (v: unknown): v is number => finite(v) && Math.abs(v) <= 1e15;
const editing = (v: unknown) => typeof v === "string" && /^[0-9,.+-]{0,32}$/.test(v);
const year = (v: unknown) => finite(v) && Number.isInteger(v) && v >= 1900 && v <= 2200;

function check(condition: unknown, message = "מבנה הגיבוי אינו תקין."): asserts condition {
  if (!condition) throw new Error(message);
}

function object(v: unknown, keys?: string[]): Inputs {
  check(v && typeof v === "object" && !Array.isArray(v));
  if (keys) check(Object.keys(v).every(k => keys.includes(k)), "נמצא שדה לא מוכר בגיבוי.");
  return v as Inputs;
}

function list(v: unknown, max: number): unknown[] {
  check(Array.isArray(v) && v.length <= max, "אחת הרשימות בגיבוי חסרה או ארוכה מדי.");
  return v;
}

function text(v: unknown, max: number, required = false): string {
  check(typeof v === "string" && v.length <= max && (!required || v.trim().length > 0));
  return v;
}

function id(v: unknown, max = 100) {
  const key = text(v, max, true);
  check(!["__proto__", "prototype", "constructor"].includes(key) && key === key.trim());
  return key;
}

function json(raw: string): unknown {
  try { return JSON.parse(raw); }
  catch { throw new Error("לא ניתן לקרוא את קובץ הגיבוי. יש לבחור קובץ JSON תקין."); }
}

// In drafts a partial number is text. A completed scenario must never coerce
// missing values, an empty string or a boolean to a numeric zero.
function planning(tool: string, input: Inputs, draft: boolean, old: boolean): Inputs {
  const numeric = (v: unknown) => amount(v) || (draft && !old && editing(v));
  const numbers = tool === "financial" ? ["assets", "debt", "income", "expenses", "liquid"]
    : tool === "self" ? ["income", "deposit", "year", "months", "topUp"]
    : tool === "retirement" ? ["age", "retireAge", "salary", "years", "capital", "grant", "income"] : [];
  const strings = tool === "financial" ? ["goal", "notes"]
    : tool === "self" ? ["status", "depositType", "notes"]
    : tool === "retirement" ? ["work", "partner", "scenario", "notes"] : ["fund", "notes"];
  const extras = tool === "recognized" ? ["rows"] : tool === "retirement" ? (old ? ["step", "employer"] : ["step"]) : [];
  if (!old && tool === "financial") extras.push("netTarget");
  if (!old && tool === "recognized") extras.push("certifiedBalance", "factor", "certified");
  object(input, [...numbers, ...strings, ...extras]);
  if (tool === "self" && input.topUp === undefined) input.topUp = 0;
  for (const key of numbers) {
    const v = input[key];
    if (v === undefined && draft) continue;
    check(numeric(v), "אחד הסכומים בגיבוי אינו מספר תקין.");
    if (!draft) check(finite(v) && v >= 0 && v <= 1e12);
  }
  for (const key of strings) if (input[key] !== undefined) text(input[key], key === "notes" ? 2000 : 200);
  if (tool === "self") {
    if (old) input.months = 12;
    if (!draft) check(year(input.year) && finite(input.months) && Number.isInteger(input.months) && input.months >= 1 && input.months <= 12);
  }
  if (tool === "financial") {
    if (input.netTarget !== undefined) {
      check(draft ? numeric(input.netTarget) : finite(input.netTarget) && input.netTarget >= 0 && input.netTarget <= 1e12);
    }
    if (!draft) check(Number(input.liquid) <= Number(input.assets));
  }
  if (tool === "retirement") {
    if (old) {
      if (input.employer !== undefined) text(input.employer, 2000);
      delete input.employer; // No employer identifiers in the public worksheet.
    }
    if (input.step !== undefined) check(finite(input.step) && Number.isInteger(input.step) && input.step >= 0 && input.step <= 4);
    if (!draft) {
      check(Number.isInteger(input.age) && Number.isInteger(input.retireAge) && Number(input.age) >= 18 &&
        Number(input.retireAge) >= Number(input.age) && Number(input.retireAge) <= 100 && Number(input.years) <= Number(input.age) - 15);
    }
  }
  if (tool === "recognized") {
    if (old && input.fund === "קופה לדוגמה") input.fund = "";
    const { certifiedBalance, factor, certified } = input;
    if (certifiedBalance !== undefined || factor !== undefined || certified !== undefined) {
      if (draft) {
        check(certified === undefined || typeof certified === "boolean");
        check(certifiedBalance === undefined || numeric(certifiedBalance));
        check(factor === undefined || numeric(factor));
      } else {
        check(certified === true && finite(certifiedBalance) && certifiedBalance >= 0 && certifiedBalance <= 1e12
          && finite(factor) && factor >= 1 && factor <= 5000, "חסרים יתרה מסווגת, מקדם המרה או אישור על בדיקתם.");
      }
    }
    const years = new Set<unknown>();
    const rows = list(input.rows, 100);
    check(rows.length > 0);
    let entered = false;
    for (const entry of rows) {
      const fields = ["employee", "employer", "severance"];
      const row = object(entry, ["year", ...fields, "confirmed", "source"]);
      check(year(row.year) && !years.has(row.year), "שנת הדיווח אינה תקינה או מופיעה פעמיים.");
      years.add(row.year);
      if (row.source !== undefined) text(row.source, 200);
      check(row.confirmed === undefined || typeof row.confirmed === "boolean");
      for (const field of fields) {
        const v = row[field];
        check(v === null || (draft ? numeric(v) : amount(v) && v >= 0 && v <= 1e12));
        if (finite(v)) entered = true;
      }
      if (!draft && row.confirmed) check(fields.every(k => finite(row[k])) && String(row.source ?? "").trim());
    }
    if (!draft) check((entered || certified === true) && text(input.fund, 200, true));
  }
  return input;
}

// An old inactive card could still autosave default amounts. Never load those
// amounts into a new tool, even if its identifier is now in the active catalog.
function legacyInputs(tool: string, input: Inputs): { tool: string; inputs: Inputs } {
  if (sheets.includes(tool)) return { tool, inputs: planning(tool, input, true, true) };
  if (tool === "compare") {
    object(input, ["selected", "query", "filter", "decision", "notes"]);
    if (input.selected !== undefined) check(list(input.selected, 3).every(x => typeof x === "string" && /^[a-e]$/.test(x)));
    for (const k of ["query", "filter", "decision", "notes"]) if (input[k] !== undefined) text(input[k], 2000);
    return { tool: "legacy-compare", inputs: { notes: input.notes ?? "", decision: input.decision ?? "" } };
  }
  check(tool.startsWith("calc/"));
  const bare = tool.slice(5);
  object(input, oldFields);
  check(Object.values(input).every(amount));
  if (oldInactive.includes(bare)) return { tool: "legacy-" + bare, inputs: input };
  const calc = lookup(bare);
  check(oldActive.includes(bare) && calc, "מחשבון מהגרסה הקודמת אינו מוכר.");
  const inputs: Inputs = {};
  for (const field of calc.fields) {
    if (input[field.key] !== undefined) inputs[field.key] = input[field.key];
    else if (!oldFields.includes(field.key)) inputs[field.key] = field.initial;
  }
  return { tool: bare, inputs };
}

function nativeInputs(tool: string, input: Inputs, draft: boolean): Inputs {
  if (sheets.includes(tool)) return planning(tool, input, draft, false);
  const calc = lookup(tool);
  check(calc, "מחשבון בגיבוי אינו מוכר.");
  object(input, calc.fields.map(f => f.key));
  check(Object.values(input).every(v => amount(v) || (draft && editing(v))), "ערך במחשבון אינו תקין.");
  if (!draft) check(calc.fields.every(f => amount(input[f.key])));
  return input;
}

// Count whole agorot before taking the ceiling so decimal rounding cannot add an extra month.
export function netProgress(target: number, net: number, flow: number | null) {
  const gap = Math.max(0, Math.round(target * 100) - Math.round(net * 100));
  const spare = flow === null ? 0 : Math.round(flow * 100);
  return { gap: gap / 100, months: gap === 0 ? 0 : spare > 0 ? Math.ceil(gap / spare) : null };
}

// The worksheet and backup reader use the same totals. Only complete, validated
// scenarios reach this function. An unknown amount remains null on its source row.
export function sheetMetrics(tool: string, inputs: Inputs): Scenario["metrics"] {
  const ils = (label: string, value: number) => ({ label, value: Math.round(value * 100) / 100, unit: "₪" });
  const n = (key: string) => {
    const value = inputs[key];
    check(amount(value));
    return value;
  };
  switch (tool) {
    case "financial": {
      const net = n("assets") - n("debt"), flow = n("income") - n("expenses");
      const result = [ils("שווי נטו", net), ils("יתרה חודשית", flow), ils("נכסים נזילים", n("liquid"))];
      if (inputs.netTarget !== undefined) {
        const { gap, months } = netProgress(n("netTarget"), net, flow);
        result.push(ils("פער ליעד", gap));
        if (months !== null) result.push({ label: "חודשים עד היעד", value: months, unit: "חודשים" });
      }
      return result;
    }
    case "retirement":
      return [ils("הכנסה חודשית רצויה", n("income")), ils("צבירה בקופות", n("capital")), ils("מענק צפוי", n("grant")),
        { label: "גיל יעד", value: n("retireAge"), unit: "שנים" }];
    case "self":
      return [ils("הפקדות בתקופה", n("deposit") * n("months") + (inputs.topUp === undefined ? 0 : n("topUp"))),
        ils("הכנסה בתקופה", n("income") * n("months")),
        { label: "חודשי פעילות", value: n("months"), unit: "חודשים" }];
    case "recognized": {
      let total = 0, confirmed = 0, count = 0, entered = false;
      for (const item of list(inputs.rows, 100)) {
        const row = object(item);
        const values = [row.employee, row.employer, row.severance];
        check(values.every(x => x === null || amount(x)));
        if (values.some(amount)) entered = true;
        const subtotal = values.reduce<number>((sum, x) => sum + (amount(x) ? x : 0), 0);
        total += subtotal;
        if (row.confirmed === true && values.every(amount) && typeof row.source === "string" && row.source.trim()) {
          count++;
          confirmed += subtotal;
        }
      }
      const result = entered ? [ils("סך ההפקדות שהוזנו", total), ils("הפקדות בשנים שנבדקו", confirmed),
        { label: "שנים שנבדקו", value: count, unit: "שנים" }] : [];
      if (inputs.certified === true) {
        const balance = n("certifiedBalance"), factor = n("factor");
        check(balance >= 0 && balance <= 1e12 && factor >= 1 && factor <= 5000);
        result.push(ils("קצבה חודשית משוערת", balance / factor));
      }
      return result;
    }
    default: throw new Error("גיליון העבודה אינו מוכר.");
  }
}

function metricsFor(tool: string, inputs: Inputs, values: unknown): Scenario["metrics"] {
  const metrics = list(values, 32);
  check(metrics.length > 0, "בתרחיש השמור חסרות תוצאות.");
  for (const v of metrics) {
    const m = object(v, ["label", "value", "unit"]);
    check(finite(m.value));
    text(m.label, 150, true);
    text(m.unit, 40);
  }
  // Only the assumptions come from the file. Regenerate comparisons locally.
  return lookup(tool) ? calculate(tool, inputs as Record<string, number>).metrics : sheetMetrics(tool, inputs);
}

export function parseWorkspace(raw: string): Workspace {
  check(typeof raw === "string" && raw.length <= 4_000_000 && new TextEncoder().encode(raw).length <= 4_000_000,
    "קובץ הגיבוי גדול מדי. המגבלה היא 4 מגה־בייט.");
  const source = object(json(raw.replace(/^\uFEFF/, "")));
  check(source.version === undefined || typeof source.version === "number" && [1, 2, 3].includes(source.version),
    "גרסת הגיבוי אינה נתמכת.");
  const old = source.version !== 3;
  const result = fresh();
  object(source, [...Object.keys(result), ...(old ? ["compact"] : [])]);
  if (old && source.compact !== undefined) check(typeof source.compact === "boolean");
  const folders = new Set<string>();
  const examples = new Set<string>();
  result.cases = list(source.cases, 200).map(rawCase => {
    const c = object(rawCase, ["id", "name", "task", "age", "notes", "status", ...(old ? ["domain", "updatedAt"] : [])]);
    const folder: Folder = { id: id(c.id), name: text(c.name, 100, true) };
    check(!folders.has(folder.id), "נמצאו מזהי תיקים כפולים.");
    folders.add(folder.id);
    if (c.notes !== undefined) folder.notes = text(c.notes, 2000);
    if (c.task !== undefined) folder.task = text(c.task, 200);
    if (c.status !== undefined) folder.status = text(c.status, 100);
    if (c.domain !== undefined) text(c.domain, 100);
    if (c.updatedAt !== undefined) text(c.updatedAt, 100);
    if (c.age !== undefined) {
      check(finite(c.age) && c.age >= 0 && c.age <= 120);
      folder.age = c.age;
    }
    if (old && /^case-[123]$/.test(folder.id) && folder.name === "תיק תרגול 0" + folder.id.slice(-1)) {
      examples.add(folder.id);
      folder.name = "תיק מיובא " + folder.id.slice(-1);
      if (!folder.notes && !c.updatedAt) return { id: folder.id, name: folder.name };
    }
    return folder;
  });
  function scope(value: unknown): string {
    check(typeof value === "string" && (value === "" || folders.has(value)), "הגיבוי מפנה לתיק שאינו קיים.");
    return value;
  }
  result.caseId = scope(old && source.caseId === undefined ? "" : source.caseId);
  const used = new Set<string>();
  function readEntry(value: unknown) {
    const s = object(value, ["id", "title", "tool", "caseId", "date", "inputs", "summary", old ? "value" : "metrics"]);
    const tool = id(s.tool), caseId = scope(s.caseId);
    const date = text(s.date, 100, true);
    check(/^\d{4}-\d{2}-\d{2}(T|$)/.test(date) && Number.isFinite(Date.parse(date)), "תאריך התרחיש אינו תקין.");
    const title = text(s.title, 200, true);
    const input = object(s.inputs);
    const common = { id: id(s.id, 200), title, caseId, date };
    if (old && s.summary !== undefined) text(s.summary, 2000);
    if (old) {
      check(s.value === undefined || finite(s.value));
      const mapped = legacyInputs(tool, input);
      const prefix = mapped.tool.startsWith("legacy-") ? archive : migrated;
      const summary = tool !== "compare" && s.summary ? prefix + " · " + s.summary : prefix;
      if (tool === "recognized" && common.title === "קצבה מוכרת · קופה לדוגמה") common.title = "קצבה מוכרת";
      return { ...common, ...mapped, summary, metrics: [] };
    }
    const summary = s.summary === undefined ? undefined : text(s.summary, 2300);
    if (tool.startsWith("legacy-")) {
      const bare = tool.slice(7);
      check((oldInactive.includes(bare) || bare === "compare") && summary?.startsWith(archive));
      list(s.metrics, 0);
      return { ...common, ...legacyInputs(bare === "compare" ? bare : "calc/" + bare, input), summary, metrics: [] };
    }
    const restored = !!summary?.startsWith(migrated) && list(s.metrics, 32).length === 0;
    const inputs = nativeInputs(tool, input, restored);
    return { ...common, tool, inputs, metrics: restored ? [] : metricsFor(tool, inputs, s.metrics), ...(summary === undefined ? {} : { summary }) };
  }
  result.saved = list(source.saved, 500).map(readEntry);
  for (const entry of result.saved) used.add(entry.caseId);
  const savedIds = new Set(result.saved.map(s => s.id));
  check(savedIds.size === result.saved.length, "נמצאו מזהי תרחישים כפולים.");
  const draftEntries = Object.entries(object(old && source.drafts === undefined ? {} : source.drafts));
  check(draftEntries.length <= 1000, "הגיבוי כולל יותר מדי טיוטות.");
  for (const [key, value] of draftEntries) {
    const pair = list(json(text(key, 500)), 2);
    const caseId = scope(pair[0]), tool = id(pair[1]);
    check(key === draftKey(caseId, tool), "מפתח הטיוטה אינו תקין.");
    if (old) {
      const entry = object(value);
      check(caseId === entry.caseId && tool === entry.tool, "שיוך הטיוטה לתיק או לכלי אינו תקין.");
      const record = readEntry(entry);
      if (record.tool.startsWith("legacy-")) {
        // Inactive cards autosaved examples. Keep notes, never demo selections.
        if (tool === "compare" && record.inputs.notes) {
          check(!savedIds.has(record.id) && result.saved.length < 500);
          result.saved.push(record);
          savedIds.add(record.id);
          used.add(caseId);
        }
      } else {
        result.drafts[draftKey(caseId, record.tool)] = record.inputs;
        used.add(caseId);
      }
    } else {
      used.add(caseId);
      result.drafts[key] = nativeInputs(tool, object(value), true);
    }
  }
  result.cases = result.cases.filter(c => !examples.has(c.id) || used.has(c.id) || c.notes || c.task);
  if (examples.has(result.caseId) && !result.cases.some(c => c.id === result.caseId)) result.caseId = "";
  const favorites = list(old && source.favorites === undefined ? [] : source.favorites, 100).map(v => id(v));
  check(favorites.every(t => active(t) || old && oldInactive.includes(t)), "נמצא כלי מועדף שאינו מוכר.");
  result.favorites = [...new Set(favorites.filter(active))];
  return result;
}
