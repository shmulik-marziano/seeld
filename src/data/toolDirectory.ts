import {
  BriefcaseBusiness, CalendarCheck, Car, ChartColumnIncreasing, ChartPie,
  ChartNoAxesCombined, CircleDollarSign, CircleGauge, Columns2,
  FileSearch, FileSpreadsheet, HeartPulse, House, Landmark, ListChecks, MapPinned,
  PiggyBank, Plane, ReceiptText, Scale, Search, ShieldCheck, Stethoscope, Target,
  TrendingUp, Umbrella, Wallet, type LucideIcon,
} from "lucide-react";
import { areas, guides, iconFor, linkTo, matches, references } from "@/plan/catalog";
import { tools } from "@/plan/engine";
import { PRODUCTS } from "./boardProducts";
import { quickTools, type QuickToolId } from "./quickTools";

export const topics = [
  { id: "pension", title: "פנסיה ופרישה", short: "פנסיה", icon: Umbrella, tone: "lilac" },
  { id: "insurance", title: "ביטוח", short: "ביטוח", icon: ShieldCheck, tone: "rose" },
  { id: "markets", title: "קופות ותשואות", short: "קופות", icon: ChartColumnIncreasing, tone: "mint" },
  { id: "savings", title: "חיסכון ותכנון", short: "חיסכון", icon: PiggyBank, tone: "sky" },
  { id: "loans", title: "משכנתא והלוואות", short: "משכנתא", icon: House, tone: "peach" },
  { id: "tax", title: "מס ועצמאים", short: "מס", icon: ReceiptText, tone: "butter" },
] as const;

export type Topic = (typeof topics)[number]["id"];
export type Entry = {
  href: string;
  title: string;
  detail: string;
  tags: Topic[];
  icon: LucideIcon;
  keywords?: string;
  brand?: string;
  planId?: string;
};

type Collection = {
  title: string;
  tone: (typeof topics)[number]["tone"];
  art: number;
  entries: Entry[];
  home?: { label: string; href: string };
};

const quickMap: Record<QuickToolId, [Topic, LucideIcon, string]> = {
  mortgage: ["loans", House, "משכנתה שפיצר ריבית"],
  pension: ["pension", Umbrella, "קצבת זקנה פרישה"],
  goal: ["pension", Target, "חיסכון הפקדה פרישה"],
  savings: ["savings", PiggyBank, "ריבית דריבית צבירה"],
  compare: ["savings", TrendingUp, "מניות אגח תרחישים השוואה"],
  "income-tax": ["tax", ReceiptText, "מס הכנסה משכורת זיכוי"],
  "life-insurance": ["insurance", HeartPulse, "סכום ביטוח חיים ריסק"],
  "car-insurance": ["insurance", Car, "מקיף חובה רכב"],
};

const quick = quickTools.map<Entry>(t => {
  const [topic, icon, keywords] = quickMap[t.value];
  const tags: Topic[] = [topic];
  if (t.value === "goal") tags.push("savings");
  if (t.value === "compare") tags.push("markets");
  return { title: t.title, detail: t.lede, tags, icon, keywords: t.label + " " + keywords,
    href: "/calculators?tool=" + t.value, brand: "חישוב מהיר" };
});

const plans = tools.map<Entry>(tool => {
  const tags: Topic[] = [
    tool.category === "הלוואות" ? "loans" : tool.category === "מדד ומס" ? "tax"
      : tool.category === "פנסיה ופרישה" ? "pension" : "savings",
  ];
  if (tool.id === "fees") tags.push("markets");
  if (tool.id === "exemption") tags.push("tax");
  return { title: tool.title, detail: tool.question, href: linkTo(tool.id), planId: tool.id,
    icon: iconFor(tool.id), tags, brand: "SeelD Plan", keywords: "מחשבון " + tool.category };
});
const planning = areas.filter(a => a.id !== "calculators" && a.id !== "compare").map<Entry>(a => ({
  title: a.title, detail: a.intro, href: linkTo(a.id), planId: a.id,
  icon: { financial: Wallet, retirement: CalendarCheck, recognized: FileSpreadsheet, self: BriefcaseBusiness }[a.id],
  tags: a.id === "self" ? ["tax", "savings"] : a.id === "recognized" ? ["pension", "tax"]
    : a.id === "retirement" ? ["pension"] : ["savings"], brand: "SeelD Plan",
}));

export const featured: Entry[] = [
  {
    title: "השוואת איזון אקטוארי",
    detail: "איך השפיעו עודפים וגירעונות על החיסכון בכל קרן פנסיה?",
    href: "https://seeld.co.il/pension/balance",
    tags: ["pension"], icon: Scale, keywords: "איזונים אקטואריים היסטוריה דמוגרפית",
  },
  {
    title: "הוצאות ניהול השקעות",
    detail: "כמה עלה לנהל את ההשקעות במסלול שלכם, באחוזים ובשקלים?",
    href: "https://seeld.co.il/pension/expenses",
    tags: ["pension", "markets"], icon: ChartPie, keywords: "עלויות ישירות קרנות פנסיה דמי תפעול הוצאות ישירות הוצאות השקעה",
  },
];

export const collections: Collection[] = [
  { title: "השוואת מחירי ביטוח", tone: "rose", art: 5, entries: [
    { title: "ביטוח חיים", detail: "השוואת מחירי פתיחה לפי סכום ותקופה", brand: "Insprice", icon: HeartPulse,
      href: "https://seeld.co.il/insprice", tags: ["insurance"], keywords: "ריסק מחיר פרמיה" },
    { title: "ביטוח חיים למשכנתא", detail: "לפי סכום ההלוואה ותקופת ההחזר", brand: "Insprice", icon: House,
      href: "https://seeld.co.il/insprice/mortgage.html", tags: ["insurance","loans"], keywords: "משכנתה פרמיה" },
    { title: "ביטוח בריאות", detail: "השוואת מחירים לפי הכיסוי המבוקש", brand: "Insprice", icon: Stethoscope,
      href: "https://seeld.co.il/insprice/health.html", tags: ["insurance"] },
    { title: "ביטוח מחלות קשות", detail: "מחירי ביטוח לפיצוי במקרה של מחלה", brand: "Insprice", icon: ShieldCheck,
      href: "https://seeld.co.il/insprice/critical.html", tags: ["insurance"] },
    { title: "ביטוח נסיעות לחו״ל", detail: "השוואת מחירים, כיסויים והרחבות", brand: "QUWEB", icon: Plane,
      href: "https://quweb.co.il/quote", tags: ["insurance"], keywords: "נסיעה טיסה קיווב" },
    { title: "נסיעות עד גיל 60", detail: "השוואת מחיר בסיסי ללא הרחבות, באנגלית", brand: "Catch", icon: MapPinned,
      href: "https://catch.seeld-ins.com/", tags: ["insurance"], keywords: "ביטוח נסיעות חול קאצ" },
  ] },
  { title: "קופות ומסלולי השקעה", tone: "mint", art: 3, entries: [
    { title: "השוואת קופות", detail: "בין חברות לפי מסלול, תשואה ודמי ניהול", brand: "SeelD Comp", icon: Scale,
      href: "https://seeld.co.il/calculator", tags: ["markets","pension","savings"], keywords: "מספר מסלול דוח פנסיה גמל השתלמות נקודת איזון" },
    { title: "השוואה בין מוצרים", detail: "שני מוצרי חיסכון עם הפקדות ודמי ניהול", brand: "SeelD Comp", icon: Columns2,
      href: "https://seeld.co.il/calculator?tool=pair", tags: ["markets","pension","savings"], keywords: "פנסיה גמל השתלמות מספר מסלול" },
    { title: "איתור קופות וקרנות", detail: "חיפוש לפי חברה, שם קופה או מספר", icon: Search,
      href: "/fund-finder", tags: ["markets","pension"], keywords: "מסלול דוח מספר קופה חיפוש" },
    { title: "עלות דמי הניהול שלי", detail: "חישוב העלות לפי יתרות והפקדות בקופות", icon: CircleDollarSign,
      href: "/fund-finder?tool=cost", tags: ["markets","pension","savings"], keywords: "מחשבון עלויות דמי ניהול שקל" },
    { title: "מה יש במסלול שלי?", detail: "חלוקת הנכסים והחשיפות במסלול", icon: FileSearch,
      href: "/investment-tracks#checker", tags: ["markets","savings"], keywords: "פיזור בדיקת מסלול מניות חשיפה" },
    { title: "כל מסלולי ההשקעה", detail: "סינון לפי סוג מוצר, חברה והתמחות", icon: ListChecks,
      href: "/investment-tracks#all-tracks", tags: ["markets","savings"], keywords: "השוואת מסלולים מדדים מניות" },
    { title: "שאלון רמת סיכון", detail: "ארבע שאלות על היחס לתנודות בהשקעה", icon: CircleGauge,
      href: "/savings/risk-profile#quiz", tags: ["markets","savings"], keywords: "שאלון אפיון סיכון" },
  ] },
  { title: "חישוב מהיר", tone: "sky", art: 4, entries: quick, home: { label: "למחשבונים", href: "/calculators" } },
  { title: "לוח התשואות", tone: "butter", art: 9, entries: [
    { title: "מפת השוק", detail: "נכסים מנוהלים וגיוסים לפי חברה", icon: Landmark, tags: ["markets"], href: "/return-tables" },
    ...PRODUCTS.map<Entry>(p => ({ title: p.label, detail: "תשואות ודמי ניהול לפי מסלול", icon: ChartNoAxesCombined,
      href: "/return-tables/" + p.slug, tags: p.key === "pensia" ? ["markets","pension"] : ["markets","savings"],
      keywords: p.short + " תשואה השוואה" })),
  ] },
  { title: "חיסכון והשקעות", tone: "lilac", art: 13, entries: plans.filter(t => t.tags[0] === "savings") },
  { title: "קצבה ופרישה", tone: "mint", art: 10, entries: plans.filter(t => t.tags[0] === "pension" && t.planId !== "exemption") },
  { title: "תכנון אישי", tone: "peach", art: 0, entries: planning, home: { label: "SeelD Plan", href: "/seeld-plan" } },
  { title: "הלוואות וריבית", tone: "sky", art: 8, entries: plans.filter(t => t.tags[0] === "loans") },
  { title: "מדד ומס", tone: "rose", art: 11, entries: plans.filter(t => t.tags.includes("tax")) },
];

const officialTags: Record<string, Topic[]> = {
  "דמי אבטלה": ["insurance"], "קצבת נכות כללית": ["insurance"], "זכאות לגמלת סיעוד": ["insurance","pension"],
  "רשות המסים": ["tax"], "בנק ישראל": ["savings"],
};
export const official: Collection = {
  title: "מחשבונים באתרים רשמיים", tone: "mint", art: 7,
  entries: [...references.filter(([, , url]) => url.startsWith("https://")), guides[0]].map(([title, source, href]) =>
    ({ title, detail: source, href, icon: Landmark, tags: officialTags[title] || officialTags[source] || ["pension"], keywords: "מחשבון" })),
};

const plain = (s: string) => s.replace(/משכנתה/g, "משכנתא").replace(/פנסיוני[תם]?/g, "פנסיה")
  .replace(/דמי הניהול/g, "דמי ניהול").replace(/השוואת/g, "השוואה").replace(/אקטואריה/g, "אקטוארי")
  .replace(/[-־]/g, " ");
export const matchTitle = (item: Entry, query: string) => matches("", plain(item.title), plain(query));

export function matchEntry(item: Entry, query: string, group = "") {
  // Compare adjacent terms as a phrase: "דמי תפעול" and "ניהול השקעות" are not management fees.
  if (plain(query).includes("דמי ניהול") && !plain(item.title + " " + item.detail + " " + (item.keywords || "")).includes("דמי ניהול")) return false;
  return matches(item.planId || "", plain([item.title, item.detail, item.keywords, item.brand, group].join(" ")), plain(query));
}
