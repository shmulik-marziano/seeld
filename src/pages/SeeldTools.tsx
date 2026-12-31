import { ArrowLeft, ArrowUpLeft, LockKeyhole } from "lucide-react";
import ToolsWordmark from "@/components/ToolsWordmark";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "@/components/sd/sd.css";
import "@/plan/plan.css";
import "./SeeldTools.css";

type Tool = {
  brand?: string;
  caption?: string;
  title: string;
  description: string;
  art: number;
  tone: "mint" | "lilac" | "sky" | "peach" | "butter" | "rose";
} & ({ href: string; action: string } | { status: string });

// Only link verified public destinations. Inscomp's staff edition is private.
const tools: Tool[] = [
  {
    title: "השוואת איזון אקטוארי",
    description: "איך השפיעו עודפים וגירעונות על החיסכון בקרנות הפנסיה השונות?",
    action: "להשוואת הקרנות",
    art: 1,
    tone: "mint",
    href: "https://seeld-pension.smshmil.chatgpt.site/balance/",
  },
  {
    title: "השוואת הוצאות ניהול השקעות",
    description: "ההוצאות בפועל לפי מסלולי הפנסיה, בנפרד מדמי הניהול. הנתונים זמינים לחלק מהמסלולים.",
    action: "להשוואת ההוצאות",
    art: 2,
    tone: "lilac",
    href: "https://seeld-pension.smshmil.chatgpt.site/expenses/",
  },
  {
    brand: "SeelD Plan",
    title: "מחשבונים פיננסיים",
    description: "20 מחשבונים לתכנון ולהשוואת תרחישים, להמחשה בלבד.",
    action: "לתכנון",
    art: 0,
    tone: "peach",
    href: "https://seeld.co.il/seeld-plan",
  },
  {
    caption: "8 מחשבונים",
    title: "חישוב מהיר",
    description: "אומדנים למשכנתא, פנסיה, חיסכון, מס וביטוח.",
    action: "למחשבונים",
    art: 4,
    tone: "sky",
    href: "https://seeld.co.il/calculators",
  },
  {
    brand: "SeelD Comp",
    title: "השוואת קופות",
    description: "תשואות ודמי ניהול בפנסיה, בגמל ובקרנות השתלמות.",
    action: "להשוואת קופות",
    art: 3,
    tone: "butter",
    href: "https://seeld.co.il/calculator",
  },
  {
    brand: "Insprice",
    title: "סימולטור מחירי ביטוח",
    description: "ביטוח חיים, משכנתה, בריאות ומחלות קשות.",
    action: "להשוואת מחירים",
    art: 5,
    tone: "rose",
    href: "https://seeld.co.il/insprice",
  },
  {
    brand: "SeelD Info",
    title: "חדשות ועדכונים",
    description: "מה חדש בפיננסים, בביטוח ובבינה מלאכותית?",
    action: "לכתבות",
    art: 6,
    tone: "mint",
    href: "https://seeld.info/",
  },
  {
    brand: "Inscomp",
    title: "השוואת ביטוחים",
    description: "השוואת כיסויים ותנאי פוליסה בין חברות ביטוח.",
    art: 7,
    tone: "lilac",
    status: "עדיין לא פתוח לציבור",
  },
];

function ToolTile({ tool }: { tool: Tool }) {
  const backgroundPosition = (tool.art % 4) * 100 / 3 + "% " + (tool.art >= 4 ? 100 : 0) + "%";
  const content = <>
    <span className="sp-art" aria-hidden="true" style={{ backgroundPosition }} />
    <div>
      {tool.brand && <span className="st-brand" dir="ltr" lang="en">{tool.brand}</span>}
      {tool.caption && <span className="st-brand">{tool.caption}</span>}
      <h2>{tool.title}</h2>
      <p>{tool.description}</p>
    </div>
  </>;
  if (!("href" in tool)) return <div className="sp-area st-locked" data-tone={tool.tone}>
    {content}
    <span className="sp-tile-cta"><LockKeyhole size={16} aria-hidden="true" />{tool.status}</span>
  </div>;
  const Icon = tool.href.startsWith("https://seeld.co.il/") ? ArrowLeft : ArrowUpLeft;
  return <a className="sp-area" data-tone={tool.tone} href={tool.href} referrerPolicy="no-referrer">
    {content}
    <span className="sp-tile-cta">{tool.action}<Icon aria-hidden="true" size={18}/></span>
  </a>;
}

export default function SeeldTools() {
  return (
    <div className="sp-root min-h-screen" dir="rtl">
      <Header />
      <main id="main" className="sp sp-wrap st-portal">
        <ToolsWordmark />
        <ul className="sp-areas st-grid" aria-label="כלי ביטוח, חיסכון וחדשות">
          {tools.map(tool => <li key={tool.title}><ToolTile tool={tool} /></li>)}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
