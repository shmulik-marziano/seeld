import { ArrowLeft, LockKeyhole } from "lucide-react";
import ToolsWordmark from "@/components/ToolsWordmark";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { tintStyle, useSdFont } from "@/components/sd/primitives";
import type { Pastel } from "@/components/sd/topics";
import "./SeeldTools.css";

type Tool = {
  brand: string;
  title: string;
  description: string;
  art: "funds" | "plan" | "info" | "inscomp" | "insprice";
  tone: Pastel;
} & ({ href: string; action: string } | { status: string });

// Only publish a link after a signed-out visit confirms the customer destination.
// The staff editions of Inscomp and Insprice do not belong in this directory.
const tools: Tool[] = [
  {
    brand: "SeelD Comp",
    title: "השוואת קופות",
    description: "השוו תשואות ודמי ניהול בין קרנות פנסיה, קרנות השתלמות וקופות גמל.",
    action: "להשוואת קופות",
    art: "funds",
    tone: "sage",
    href: "https://seeld.co.il/calculator",
  },
  {
    brand: "SeelD Plan",
    title: "מחשבונים פיננסיים",
    description: "חשבו חיסכון עתידי או החזר הלוואה. המחשבונים מיועדים לתרגול בלבד.",
    action: "לספריית המחשבונים",
    art: "plan",
    tone: "lavender",
    href: "https://seeld-plan.higgsfield.app/#calculators",
  },
  {
    brand: "SeelD Info",
    title: "חדשות ועדכונים",
    description: "קראו מה חדש בבינה מלאכותית, בפיננסים ובביטוח ואיך זה נוגע לכם.",
    action: "לכתבות האחרונות",
    art: "info",
    tone: "rose",
    href: "https://seeld.info/",
  },
  {
    brand: "Inscomp",
    title: "השוואת ביטוחים",
    description: "מה מכסה כל פוליסה? השוואת תנאים וכיסויים בין חברות ביטוח.",
    art: "inscomp",
    tone: "sky",
    status: "עדיין לא פתוח לציבור",
  },
  {
    brand: "Insprice",
    title: "סימולטור מחירי ביטוח",
    description: "השוו מחירי ביטוח חיים, ביטוח למשכנתה, מחלות קשות ובריאות לפי פרטי המבוטחים.",
    art: "insprice",
    tone: "butter",
    action: "להשוואת מחירי ביטוח",
    href: "https://seeld.co.il/insprice",
  },
];

export default function SeeldTools() {
  useSdFont();
  return (
    <div className="sd min-h-screen" dir="rtl">
      <Header />
      <main id="main" className="sd-wrap st-portal">
        <div className="st-heading">
          <ToolsWordmark />
          <h1 className="sd-h1">מה תרצו לבדוק היום?</h1>
        </div>
        <ul className="st-grid" aria-label="כלי ביטוח, חיסכון וחדשות">
          {tools.map((tool) => (
            <li key={tool.brand} className="st-tile" style={tintStyle(tool.tone)}>
              <div className="st-art" data-sketch={tool.art}>
                <img src={`/art/tools/${tool.art}.webp`} alt="" decoding="async" />
              </div>
              <div className="st-copy">
                <span className="st-brand" dir="ltr">{tool.brand}</span>
                <h2>{tool.title}</h2>
                <p>{tool.description}</p>
                {"href" in tool ? (
                  // /calculator is a standalone document outside the React router.
                  <a className="st-action" href={tool.href} referrerPolicy="no-referrer">
                    {tool.action}<ArrowLeft aria-hidden="true" size={19} strokeWidth={1.8} />
                  </a>
                ) : (
                  <span className="st-status"><LockKeyhole size={16} aria-hidden="true" />{tool.status}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
