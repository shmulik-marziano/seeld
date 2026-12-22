import {
  ArrowDownToLine, ArrowLeftRight, Banknote, CalendarClock, CalendarRange, ChartCandlestick, ChartNoAxesCombined,
  CircleDollarSign, CirclePercent, Coins, FileCheck2, Hourglass, Landmark, LineChart, PiggyBank, ReceiptText,
  Scale, TableProperties, Target, TrendingUp, Wallet, type LucideIcon,
} from "lucide-react";
import { tools } from "./engine";

export const areas = [
  { id: "calculators", title: "מחשבונים", tone: "lilac", art: 0, intro: "חיסכון, הלוואות, פנסיה ומס", cta: "לכל המחשבונים" },
  { id: "financial", title: "תכנון פיננסי", tone: "mint", art: 1, intro: "מה יש לי וכמה נשאר בכל חודש?", cta: "לתמונת המצב" },
  { id: "retirement", title: "תכנון פרישה", tone: "peach", art: 2, intro: "מה צפוי לי ביום שאפסיק לעבוד?", cta: "לתכנון הפרישה" },
  { id: "recognized", title: "קצבה מוכרת", tone: "sky", art: 3, intro: "מעקב אחרי הפקדות ואישורים לפי שנה", cta: "לבדיקת ההפקדות" },
  { id: "self", title: "תכנון לעצמאים", tone: "butter", art: 4, intro: "הכנסות והפקדות לקראת בדיקת מס", cta: "לריכוז הנתונים" },
  { id: "compare", title: "השוואת קופות", tone: "rose", art: 5, intro: "תשואות, מסלולים ודמי ניהול בין חברות", cta: "להשוואה" },
] as const;

export const icons: Record<string, LucideIcon> = {
  future: TrendingUp, goal: Target, deposit: PiggyBank, "present-value": Banknote, implied: LineChart,
  fees: Scale, mortgage: Landmark, loan: Wallet, effective: CirclePercent, annuity: Coins, present: CircleDollarSign,
  "run-out": Hourglass, withdrawals: TableProperties, "retire-goal": CalendarRange, pension: ArrowDownToLine,
  lump: ChartNoAxesCombined, "now-later": CalendarClock, index: ChartCandlestick, "capital-tax": ReceiptText,
  exemption: FileCheck2,
};
export const tone = (category: string) => ({
  "חיסכון": "mint", "פנסיה ופרישה": "lilac", "הלוואות": "sky", "מדד ומס": "butter",
})[category] || "lilac";
export const toolById = (id: string) => tools.find(t => t.id === id);
export const entryTitle = (id: string) => toolById(id)?.title ?? areas.find(a => a.id === id)?.title ?? "ארכיון";
export const iconFor = (id: string) => icons[id] || ArrowLeftRight;
export const linkTo = (id: string) => id === "compare" ? "/calculator" : "/seeld-plan" + (id === "home" ? "" : "?tool=" + encodeURIComponent(id));
export const quick = ["future", "mortgage", "fees", "annuity"];
const extra: Record<string,string> = {
  future: "ריבית דריבית צבירה הפקדה חיסכון חסכון", mortgage: "שפיצר משכנתא משכנתה לוח סילוקין",
  "run-out": "אזל עד מתי יספיק הכסף משיכות", "present-value": "היוון הפקדות",
  "capital-tax": "מכירה תיק השקעות מס רווחי הון", self: "קרן השתלמות פנסיה עצמאי",
  retirement: "מענק פיצויים", exemption: "קיבוע זכויות פטורים מס טופס 161ד", pension: "פנסיית זקנה",
  recognized: "מוכרת מזכה נספח אישורי מס הפקדות 106", implied:"ריבית מגולמת", index:"מדד מחירים לצרכן",
  annuity:"לחיות מההון הכנסה פסיבית", compare:"גמל פרו חברות קרנות השתלמות פנסיה תשואות",
};
export function matches(id: string, words: string, query: string) {
  const norm = (s:string) => s.normalize("NFKD").replace(/[\u0591-\u05C7״׳"']/g, "").replace(/חסכון/g, "חיסכון").toLowerCase();
  const all = norm([words, extra[id], id].join(" "));
  return norm(query.trim()).split(/\s+/).every(word => all.includes(word));
}

// Eligibility, tax and benefit rules remain at the administering authority.
const btl = "https://www.btl.gov.il";
const tax = "https://www.gov.il/he/service/";
export const references = [
  ["גיל פרישה וגיל זכאות", "ביטוח לאומי", btl + "/benefits/old_age/Pages/RetirementCalculation.aspx"],
  ["קצבת אזרח ותיק", "ביטוח לאומי", btl + "/benefits/old_age/pages/bdikatzacautzikna.aspx"],
  ["דמי אבטלה", "ביטוח לאומי", btl + "/Simulators/Pages/AvtalaCalcNew.aspx"],
  ["זכאות לגמלת סיעוד", "ביטוח לאומי", btl + "/SIMULATORS/SIUDCALCULATORS/Pages/ZcautSiudCalc.aspx"],
  ["קצבת נכות כללית", "ביטוח לאומי", btl + "/Simulators/NehutIndex/Pages/Calculator.aspx"],
  ["מס רכישה", "רשות המסים", tax + "real_eatate_taxsimulator"],
  ["נקודות זיכוי לפי מצב משפחתי", "רשות המסים", tax + "tax-credit/"],
  ["ניכוי מס מהשכר", "רשות המסים", tax + "income-tax-calculator"],
  ["מסלולי עמלות בבנקים", "בנק ישראל", "https://www.boi.org.il/information/מחשבונים-וכלים/עמלות/"],
  ["מחירי ביטוח חיים, משכנתה ובריאות", "שילד", "/insprice"],
];


// These are reference materials or specialized services, never local estimates.
export const guides = [
  ["פנסיה תקציבית ופדיון ימי מחלה", "סימולטור לעובדי מדינה בפנסיה תקציבית", tax + "retirement-simulator"],
  ["פריסת מענק פרישה", "רשות המסים · טופס 116ג", tax + "itc-request-spread-income-over-number-years"],
  ["היוון פנסיה בקרן ותיקה", "עמיתים · שאלות ותשובות לקרנות שבהסדר", "https://amitim.com/info-center/amitim/questions_and_answers/?default-category=128"],
  ["קופת גמל לפי תיקון 190", "נציבות שירות המדינה · מדריך 2026 (PDF)", "https://www.gov.il/BlobFolder/reports/pension-insurance-2026-csc/he/pension-insurance-csc-2026.pdf#page=38"],
  ["תוחלת חיים לפי גיל", "הלמ״ס · לוחות תמותה 2020–2024 (PDF)", "https://www.cbs.gov.il/he/publications/DocLib/2026/1999/h_print.pdf#page=18"],
];
