import { evaluate } from "./math";

export interface Field {
  key: string;
  label: string;
  unit: string;
  initial: number;
  min: number;
  max: number;
  step?: number;
  hint?: string;
  options?: { value: number; label: string }[];
  /** Start with a blank field. An explicit zero is different from missing input. */
  manual?: boolean;
}

export interface Tool {
  id: string;
  title: string;
  question: string;
  category: string;
  fields: Field[];
  note: string;
  source?: { url: string; label: string };
}

export type Metric = { label: string; value: number; unit: string };
export type Point = { x: number; y: number; alt?: number };
export type Result = {
  metrics: Metric[];
  series: Point[];
  line: string;
  altLine?: string;
  xLabel: string;
  unit: string;
  explanation?: string;
  schedule?: { columns: string[]; rows: number[][] };
};

function amount(key: string, label: string, initial: number, min = 0): Field {
  return { key, label, initial, unit: "₪", min, max: 1_000_000_000, step: 0.01 };
}
function years(initial = 20, label = "תקופת החישוב", key = "years"): Field {
  return { key, label, initial, min: 1 / 12, max: 100, unit: "שנים", step: 0.01 };
}
function percent(key: string, label: string, initial: number, min = 0, max = 30): Field {
  return { key, label, initial, min, max, unit: "%", step: 0.01 };
}
function choice(key: string, label: string, first: string, second: string): Field {
  return { key, label, initial: 0, min: 0, max: 1, unit: "",
    options: [{ value: 0, label: first }, { value: 1, label: second }] };
}

const capital = amount("capital", "הון התחלתי", 100000);
const target = amount("target", "סכום היעד", 1000000);
const monthly = amount("monthly", "הפקדה חודשית", 2000);
const income = amount("monthly", "משיכה חודשית", 2000);
const rate = percent("rate", "ריבית שנתית", 4, -30);
const basis: Field = {
  ...choice("basis", "סוג הריבית השנתית", "נומינלית", "אפקטיבית"),
  hint: "הריבית הנומינלית מחולקת ב־12. הריבית האפקטיבית כבר כוללת ריבית דריבית.",
};
const timing = (label: string) => choice("due", label, "סוף החודש", "תחילת החודש");
const depositTime = timing("מועד ההפקדה");
const drawTime = timing("מועד המשיכה");
const loanRate = percent("rate", "ריבית שנתית נומינלית", 4);
const factor: Field = {
  key: "factor", label: "מקדם המרה לקצבה", unit: "", initial: 200, min: 1, max: 5000, step: 0.01,
  hint: "המקדם שמופיע כאן הוא דוגמה. לחישוב אישי הזינו את המקדם מהגוף המנהל.",
};
const delay = (key: string, name: string, initial: number): Field => ({
  key, label: "דחיית הקצבה בחלופה " + name, unit: "חודשים", initial, min: 0, max: 1200, step: 1,
});
const index = (key: string, label: string, initial: number): Field => ({
  key, label, unit: "נקודות", initial, min: 0.001, max: 1_000_000, step: 0.001,
});

const saving = "חיסכון";
const lending = "הלוואות";
const retirement = "פנסיה ופרישה";
const tax = "מדד ומס";
const compoundNote = "החישוב מניח ריבית קבועה וצבירה חודשית, ללא מס, דמי ניהול או הצמדה.";
const drawNote = "המשיכות קבועות והיתרה צוברת ריבית חודשית. החישוב אינו כולל מס, עמלות או הצמדה.";
const factorNote = "החישוב מבוסס על המקדם שהזנתם, ללא חישוב זכויות, תשואה עתידית או מס.";

export const tools: Tool[] = [
  {
    id: "future", category: saving, title: "צמיחת החיסכון",
    question: "כמה יצטבר מהסכום שיש לי היום ומההפקדות החודשיות?",
    fields: [capital, monthly, years(), rate, basis, depositTime],
    note: compoundNote,
  },
  {
    id: "goal", category: saving, title: "הפקדה חודשית ליעד",
    question: "כמה צריך להפקיד בכל חודש כדי להגיע לסכום שקבעתי?",
    fields: [target, capital, years(), rate, basis, depositTime],
    note: compoundNote,
  },
  {
    id: "deposit", category: saving, title: "הפקדה חד־פעמית",
    question: "כמה צריך להפקיד היום כדי להגיע ליעד בלי הפקדות נוספות?",
    fields: [target, years(), rate, basis],
    note: compoundNote,
  },
  {
    id: "present-value", category: saving, title: "ערך נוכחי של תשלומים",
    question: "מה השווי היום של סדרת תשלומים שאקבל בעתיד?",
    fields: [amount("monthly", "תשלום חודשי", 2000), years(), { ...rate, label: "ריבית היוון שנתית" }, basis, timing("מועד התשלום")],
    note: "כל תשלום עתידי מומר לערך שלו היום לפי ריבית ההיוון שנבחרה, ללא הצמדה או מס.",
  },
  {
    id: "implied", category: saving, title: "תשואה שנתית ממוצעת",
    question: "איזו תשואה שנתית קבועה מחברת בין שתי יתרות?",
    fields: [{ ...capital, min: 0.01 }, amount("target", "יתרה בסיום", 150000, 0.01), years(7)],
    note: "החישוב מתאים לתקופה בלי הפקדות או משיכות. הגרף ממחיש קצב קבוע ואינו מתאר ביצועים בפועל.",
  },
  {
    id: "fees", category: saving, title: "השוואת דמי ניהול",
    question: "איך דמי הניהול משנים את היתרה בשני מסלולים עם אותה תשואה?",
    fields: [
      capital, monthly, years(), { ...rate, label: "תשואה שנתית ברוטו" }, basis,
      percent("a", "מסלול א׳ · דמי ניהול שנתיים מצבירה", 0.5, 0, 20),
      percent("b", "מסלול ב׳ · דמי ניהול שנתיים מצבירה", 0.9, 0, 20),
      percent("da", "מסלול א׳ · דמי ניהול מהפקדה", 1, 0, 20),
      percent("db", "מסלול ב׳ · דמי ניהול מהפקדה", 2, 0, 20), depositTime,
    ],
    note: "דמי ההפקדה יורדים מכל הפקדה חדשה. עלות הניהול השנתית מהצבירה מומרת לשיעור חודשי שקול. החישוב אינו כולל מס.",
  },
  {
    id: "mortgage", category: lending, title: "החזר הלוואה",
    question: "כמה אשלם בכל חודש וכמה מהתשלום יוקדש לריבית?",
    fields: [amount("capital", "סכום ההלוואה", 100000), years(20, "תקופת ההלוואה"), loanRate],
    note: "לוח שפיצר בתשלום קבוע בסוף כל חודש. הריבית קבועה ומחולקת ב־12, ללא הצמדה, ביטוחים או עמלות.",
  },
  {
    id: "loan", category: lending, title: "הלוואה לפי החזר חודשי",
    question: "איזה סכום הלוואה מתאים להחזר שאני מתכנן?",
    fields: [amount("monthly", "החזר חודשי רצוי", 3500), years(15, "תקופת ההלוואה"), loanRate],
    note: "אומדן מתמטי בלבד. התשלומים בסוף החודש, בריבית שנתית קבועה מחולקת ב־12, ללא הצמדה, ביטוחים או עמלות. אישור האשראי תלוי במלווה.",
  },
  {
    id: "effective", category: lending, title: "המרת ריביות",
    question: "מה ההבדל בין ריבית שנתית נומינלית לריבית אפקטיבית?",
    fields: [
      choice("basis", "הריבית הידועה", "נומינלית", "אפקטיבית"),
      percent("rate", "ריבית שנתית", 4, -99, 100),
      { key: "periods", label: "מספר צבירות בשנה", unit: "", initial: 12, min: 1, max: 366, step: 1, hint: "לצבירה חודשית הזינו 12, לרבעונית הזינו 4." },
    ],
    note: "הריבית האפקטיבית כוללת את הצבירה של ריבית על ריבית לאורך שנה אחת. החישוב אינו כולל עלויות נוספות.",
  },
  {
    id: "annuity", category: retirement, title: "משיכה חודשית מהחיסכון",
    question: "כמה אוכל למשוך בכל חודש עד שהיתרה תיגמר בסוף התקופה?",
    fields: [capital, years(20, "תקופת המשיכות"), rate, basis, drawTime],
    note: drawNote,
  },
  {
    id: "present", category: retirement, title: "הון למשיכה חודשית",
    question: "כמה כסף צריך בתחילת התקופה כדי לממן משיכה קבועה?",
    fields: [income, years(20, "תקופת המשיכות"), rate, basis, drawTime],
    note: drawNote,
  },
  {
    id: "run-out", category: retirement, title: "משך החיסכון",
    question: "לכמה משיכות חודשיות מלאות יספיק הכסף?",
    fields: [amount("capital", "יתרה בתחילת התקופה", 500000), amount("monthly", "משיכה חודשית", 4000, 0.01), rate, basis, drawTime],
    note: "הבדיקה מוגבלת ל־100 שנים. היא מניחה ריבית ומשיכות קבועות, ללא מס, עמלות או הצמדה.",
  },
  {
    id: "withdrawals", category: retirement, title: "לוח משיכות",
    question: "מה תהיה היתרה אחרי כל משיכה ובאיזה חודש עלול להיווצר חוסר?",
    fields: [amount("capital", "יתרה בתחילת התקופה", 180000), amount("monthly", "משיכה חודשית", 2200), years(10), rate, basis, drawTime],
    note: drawNote + " אם אין מספיק כסף, נמשכת רק היתרה הזמינה.",
  },
  {
    id: "retire-goal", category: retirement, title: "חיסכון עד הפרישה",
    question: "כמה להפקיד בכל חודש עד הפרישה כדי לממן משיכות אחרי הפרישה?",
    fields: [
      amount("capital", "חיסכון קיים", 150000), amount("monthly", "משיכה חודשית בפרישה", 7000),
      years(18, "זמן עד הפרישה"), years(25, "תקופת המשיכות", "withdrawYears"), rate, basis,
    ],
    note: "ההפקדות והמשיכות מתבצעות בסוף החודש. המשיכה הראשונה חודש אחרי ההפקדה האחרונה. הריבית זהה בשתי התקופות, ללא מס והצמדה.",
  },
  {
    id: "pension", category: retirement, title: "קצבה לפי מקדם",
    question: "איזו קצבה חודשית מתקבלת מהצבירה ומהמקדם שלי?",
    fields: [amount("capital", "צבירה במועד הפרישה", 1000000), factor],
    note: factorNote,
  },
  {
    id: "lump", category: retirement, title: "הון לקצבת יעד",
    question: "מה הצבירה הנדרשת כדי לקבל קצבה בגובה שבחרתי?",
    fields: [amount("monthly", "קצבת יעד חודשית", 7000), factor],
    note: factorNote,
  },
  {
    id: "now-later", category: retirement, title: "השוואת מועדי קצבה",
    question: "מה השווי היום של שתי חלופות עם מועד התחלה וסכום מיידי שונים?",
    fields: [
      amount("a", "חלופה א׳ · קצבה חודשית נטו", 6000), amount("b", "חלופה ב׳ · קצבה חודשית נטו", 6300),
      amount("a0", "חלופה א׳ · סכום מיידי נטו", 50000), amount("b0", "חלופה ב׳ · סכום מיידי נטו", 0),
      delay("ad", "א׳", 0), delay("bd", "ב׳", 12), years(25, "תקופה מהיום"), { ...rate, label: "ריבית היוון שנתית" }, basis,
    ],
    note: "שתי החלופות מסתיימות באותו מועד. הסכומים המיידיים משולמים היום. הקצבה משולמת בסוף כל חודש לאחר הדחייה. אין חישוב תוחלת חיים, מס או הצמדה.",
  },
  {
    id: "exemption", category: retirement, title: "פטור על קצבה מזכה ב־2026",
    question: "מהו החלק הפטור של הקצבה אחרי קיזוז מענקים והיוון לפי נתונים שנבדקו?",
    fields: [
      { key: "year", label: "שנת ההגעה לגיל הזכאות", unit: "", initial: 2026, min: 1900, max: 2200, step: 1, manual: true,
        hint: "נתמך רק מועד זכאות ב־2026. זהו המאוחר מבין גיל הפרישה ותחילת קבלת הקצבה המזכה." },
      { ...amount("pension", "קצבה מזכה חודשית ברוטו", 0, 0.01), manual: true,
        hint: "סכום מאומת מכל המשלמים, ללא קצבה מוכרת או קצבת שאירים." },
      { ...amount("grants", "מענקים פטורים שנכללים בקיזוז", 0), manual: true,
        hint: "סכום אחרי סינון ל־32 שנות העבודה הרלוונטיות ושערוך לתחילת 2026, לפני הכפלה ב־1.35. אם אין, הזינו 0." },
      { ...amount("commutation", "היוון פטור שנבדק לקיזוז", 0), manual: true,
        hint: "הסכום הפטור שנזקף לסל לאחר בדיקה מקצועית. אם אין, הזינו 0." },
      { ...choice("eligible", "תנאי ההדמיה", "לא אומתו", "אומתו"),
        hint: "הזכאות ב־2026 אומתה לפרישה רגילה בלבד, ללא קיבוע קודם, נוסחת שילוב קודמת, פרישה ביטחונית או מסלול נכות." },
      { ...choice("verified", "אימות הסכומים", "לא נבדקו", "נבדקו"),
        hint: "סיווג הקצבה, המענקים וההיוון נבדק מול מסמכי המשלמים ובבדיקה מקצועית, כולל תקופות העבודה והחריגים." },
    ],
    note: "המחשה לשנת המס 2026 לפי נתוני קיבוע זכויות בלבד. החישוב אינו בודק זכאות או אפשרות היוון, אינו מחשב מס לתשלום ואינו מגיש בקשה או קובע בחירה.",
    source: {
      label: "רשות המסים · מדריך לקיבוע זכויות 161ד לשנת 2026",
      url: "https://www.gov.il/BlobFolder/guide/2026-filling-out-form-161d/he/Guides_IncomeTax_filling-out-form-161d-2026.pdf",
    },
  },
  {
    id: "index", category: tax, title: "הצמדה וריבית",
    question: "איך שינוי המדד והריבית הריאלית משפיעים על הסכום?",
    fields: [
      capital, index("base", "מדד בסיס", 100), index("end", "מדד בסיום", 114),
      years(3), percent("rate", "ריבית ריאלית שנתית אפקטיבית", 2, -30),
    ],
    note: "המדדים המוצגים הם דוגמה. הזינו שני ערכים מאותה סדרה ובאותו בסיס. החישוב מכפיל את הסכום ביחס המדדים וצובר ריבית ריאלית שנתית.",
  },
  {
    id: "capital-tax", category: tax, title: "הדמיית מס רווח הון",
    question: "כמה יישאר מהמכירה לפי שיעור מס שאזין?",
    fields: [
      amount("capital", "עלות הרכישה", 100000), amount("target", "תמורת המכירה", 130000),
      { ...percent("rate", "שיעור מס להדמיה", 0, 0, 100), manual: true, hint: "יש להזין שיעור מס לפי המקרה שבודקים." },
      choice("mode", "בסיס העלות", "נומינלי", "צמוד למדד"),
      { key: "index", label: "מכפיל הצמדה", unit: "", initial: 1, min: 0.001, max: 1000, step: 0.001,
        hint: "רלוונטי רק בבסיס צמוד. לדוגמה, עלייה של 5% תוזן כ־1.05." },
    ],
    note: "המס מחושב רק על הפרש חיובי מעל העלות שנבחרה. ההדמיה אינה קובעת את שיעור המס או את שיטת החישוב החלים בפועל ואינה כוללת קיזוז הפסדים.",
  },
];

export function calculate(id: string, values: Record<string, number>): Result {
  const tool = tools.find(t => t.id === id);
  if (!tool) throw new Error("המחשבון המבוקש אינו קיים.");
  const inputs: Record<string, number> = {};
  for (const field of tool.fields) {
    const v = values?.[field.key];
    if (!Number.isFinite(v)) throw new Error("חסר ערך מספרי בשדה " + field.label + ".");
    if (field.options && !field.options.some(option => option.value === v)) throw new Error("בחירה לא תקינה בשדה " + field.label + ".");
    if (v < field.min || v > field.max) {
      const minimum = field.min === 1 / 12 ? "חודש אחד" : field.min.toLocaleString("he-IL");
      throw new Error("בשדה " + field.label + " יש להזין ערך בין " + minimum + " ל־" + field.max.toLocaleString("he-IL") + " " + field.unit + ".");
    }
    if (field.step === 1 && !Number.isInteger(v)) throw new Error("בשדה " + field.label + " יש להזין מספר שלם.");
    inputs[field.key] = v;
  }
  const result = evaluate(id, inputs);
  if (inputs.years && id !== "index") {
    const rounded = (n: number) => Math.abs(n * 12 - Math.round(n * 12)) > 1e-7;
    if (rounded(inputs.years) || (inputs.withdrawYears && rounded(inputs.withdrawYears))) {
      const period = inputs.withdrawYears
        ? Math.round(inputs.years * 12) + " חודשי חיסכון ו־" + Math.round(inputs.withdrawYears * 12) + " חודשי משיכה."
        : Math.round(inputs.years * 12) + " חודשים.";
      result.explanation = "התקופה עוגלה לחודשים שלמים. החישוב מבוסס על " + period + " " + (result.explanation ?? "");
    }
  }
  return result;
}
