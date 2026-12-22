import { INSCOMP_PATH } from "@/lib/inscomp";
import { Link } from "react-router-dom";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { SdPic, SdIcon, useSdFont } from "@/components/sd/primitives";
import "@/components/sd/sd.css";
import "@/components/sd/home.css";
import "@/components/sd/home-entry.css";
import { CLIENT_AREA_ENABLED, CLIENT_ENTRY_ROUTE } from "@/lib/client-area/config";

/**
 * Home hero in the kit design: serif headline, one warm sentence and three clear entrances
 * (insurance portfolio check, financial planning, insurance comparison), a calm always-visible
 * entrance for existing clients, and a composition of kit illustrations. Followed by the trust strip.
 * Only used by pages/Index.tsx.
 */

const doors = [
  { icon: "shield", t: "בדיקת התיק הביטוחי", s: "מיפוי הביטוחים שיש לכם היום, ושיחה על מה שחסר או כפול.", to: "/portfolio-review", tone: "sky" },
  { icon: "compass", t: "תכנון פיננסי", s: "פנסיה, חיסכון ומטרות לעתיד, בתמונה אחת ובקצב שלכם.", to: "/savings/financial-planning", tone: "butter" },
  { icon: "search", t: "השוואת ביטוחים", s: "בדקו את מחיר ביטוח החיים והשוו כיסויי בריאות ומחלות קשות, בלי הרשמה.", to: INSCOMP_PATH, tone: "ink", badge: "Inscomp" },
];

const trust = [
  { icon: "search", t: "השוואה בין החברות", s: "בכל חברות הביטוח בשוק" },
  { icon: "handshake", t: "שיחת היכרות", s: "בלי התחייבות מצידכם" },
  { icon: "shield", t: "צוות סוכנים מקצועי", s: "ליווי מההצעה ועד התביעה" },
  { icon: "phone", t: "מענה אישי", s: "רעננה וירושלים" },
];

const HeroSection = () => {
  useSdFont();
  const arrow = <BrandIcon name="arrow-left" size={18} />;
  return (
    <>
      <section className="sd-hero sd-home-hero">
        <div className="sd-wrap sd-hero-grid">
          <div className="sd-hero-copy">
            <span className="sd-eyebrow">סוכנות ביטוח ופיננסים עצמאית</span>
            <h1 className="sd-h1 mt-5">הכסף, הנכסים והביטוח שלכם, בתמונה ברורה.</h1>
            <p className="sd-lead mt-5">
              שלוש דרכים להתחיל, ואתם בוחרים את הקצב. אנחנו מסדרים את המידע ומסבירים אותו בשקט ובלי לחץ.
            </p>

            <nav className="sd-home-doors" aria-label="שלוש דרכים להתחיל">
              {doors.map((d) => (
                <Link key={d.to} to={d.to} reloadDocument={d.to === INSCOMP_PATH} className={`sd-home-door is-${d.tone}`}>
                  <span className="sd-home-door-ic" aria-hidden="true"><SdIcon name={d.icon} size={40} /></span>
                  <span className="sd-home-door-tx">
                    <b>{d.t}{d.badge && <i className="sd-home-soon">{d.badge}</i>}</b>
                    <small>{d.s}</small>
                  </span>
                  <span className="sd-home-door-go" aria-hidden="true">{arrow}</span>
                </Link>
              ))}
            </nav>

            <div className="sd-home-client" role="group" aria-label="כניסה ללקוחות">
              <span className="sd-home-client-ic" aria-hidden="true"><SdIcon name="lock" size={30} /></span>
              <span className="sd-home-client-tx">
                <b>כבר לקוחות שלנו?</b>
                <small>{CLIENT_AREA_ENABLED
                  ? "באזור האישי: הביטוחים, החיסכון והמסמכים שלכם. נכנסים עם תעודת זהות וקוד חד־פעמי לנייד."
                  : "באזור האישי: הביטוחים, החיסכון והמסמכים שלכם."}</small>
              </span>
              <Link to={CLIENT_ENTRY_ROUTE} className="sd-home-client-btn">כניסה לאזור האישי{arrow}</Link>
            </div>
          </div>

          <div className="sd-home-stage" aria-hidden="true">
            <div className="sd-home-stage-main">
              <SdPic name="01-hero" sizes="(min-width:1024px) 560px, 90vw" priority />
            </div>
            <div className="sd-home-mini sd-home-mini-a">
              <SdPic name="02-family-protection" sizes="200px" />
              <span>המשפחה</span>
            </div>
            <div className="sd-home-mini sd-home-mini-b">
              <SdPic name="04-investments-growth" sizes="170px" />
              <span>העתיד</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sd-trust" aria-label="למה לבחור בנו">
        <div className="sd-wrap">
          <ul>
            {trust.map((x) => (
              <li key={x.t}>
                <SdIcon name={x.icon} />
                <div><b>{x.t}</b><span>{x.s}</span></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
};

export default HeroSection;
