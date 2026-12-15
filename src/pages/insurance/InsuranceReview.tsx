import { PortfolioReviewForm } from "@/components/PortfolioReviewForm";
import { SdBand, SdContact, SdIcon, SdPic } from "@/components/sd/primitives";
import { topicFor } from "@/components/sd/topics";
import { Arrow, PubHero, PubPage } from "@/components/sd/pubParts";
import { CONTACTS, waHref } from "@/lib/contacts";

/**
 * בדיקת תיק ביטוחים: one offer, one short form (name + phone), the insurance desk.
 * The landing page for campaigns and shared posts (2026-12-15). Leads go in as kind "insurance",
 * so the notification reaches the insurance desk; UTM parameters are saved with each lead.
 * Wording rules: no savings promises, no amounts, no "best in market".
 */

const WA_TEXT = "שלום, אשמח לבדיקת תיק הביטוחים שלי";

const CHECKS = [
  { title: "מה כל פוליסה מכסה", body: "עוברים על הביטוחים הקיימים: בריאות, חיים, מחלות קשות, תאונות אישיות, אובדן כושר עבודה וביטוח משכנתא.", icon: "checklist" },
  { title: "איפה יש חפיפה", body: "בודקים אם אותו כיסוי קיים אצלכם פעמיים, בשתי חברות או גם דרך מקום העבודה.", icon: "search" },
  { title: "מה אולי חסר", body: "בוחנים את הכיסוי מול המצב של המשפחה היום, ומסבירים את המשמעות לפני כל החלטה.", icon: "handshake" },
];

const STEPS = [
  { title: "משאירים שם וטלפון", body: "שתי שורות בטופס, או הודעה בוואטסאפ." },
  { title: "שיחת היכרות קצרה", body: "צוות הביטוח חוזר אליכם, שומע מה יש לכם ומה מטריד אתכם." },
  { title: "בדיקה והסבר", body: "שולפים את הנתונים ממקורות רשמיים כמו הר הביטוח, ומציגים לכם תמונה ברורה בשפה פשוטה." },
];

const FAQ = [
  { q: "זה מחייב אותי במשהו?", a: "לא. שיחת ההיכרות והבדיקה אינן מחייבות. אתם מחליטים אם ומה לשנות, ובקצב שלכם." },
  { q: "אין לי את הפוליסות בבית. זה בעיה?", a: "לא. אפשר לשלוף את רשימת הביטוחים מהר הביטוח, ונסביר לכם איך עושים את זה יחד." },
  { q: "עם אילו חברות אתם עובדים?", a: "אנחנו סוכנות עצמאית ועובדים מול כמה חברות ביטוח, ביניהן הראל, כלל, מגדל והפניקס, כך שהבדיקה אינה תלויה בחברה אחת." },
];

const InsuranceReview = () => {
  const topic = topicFor("/insurances");
  const [p1, p2] = topic.palette;
  const wa = `${waHref(CONTACTS.insurance)}?text=${encodeURIComponent(WA_TEXT)}`;

  return (
    <PubPage tint={p1}>
      <PubHero
        crumbs={[{ label: "דף הבית", to: "/" }, { label: "ביטוחים", to: "/insurances" }, { label: "בדיקת תיק ביטוחים" }]}
        eyebrow="בדיקת תיק ביטוחים"
        title="על מה אתם משלמים בכל חודש?"
        lead="נעבור יחד על הביטוחים שלכם: מה כל פוליסה מכסה, איפה יש חפיפה ומה אולי חסר. נסביר את המשמעות לפני שמחליטים אם לשנות משהו. שיחת היכרות בלי התחייבות."
        art={topic.art}
        actions={
          <>
            <a href="#review-form" className="sd-btn">לבדיקת התיק<Arrow /></a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="sd-link">או בוואטסאפ<Arrow /></a>
          </>
        }
      />

      <SdBand tone="cream" id="checks">
        <div className="sd-wrap">
          <div className="sd-band-head">
            <span className="sd-eyebrow">הבדיקה</span>
            <h2 className="sd-h2">מה בודקים בתיק?</h2>
          </div>
          <ol className="sd-pub-steps3">
            {CHECKS.map((item, i) => (
              <li key={item.title} className="sd-point sd-reveal">
                <em>{String(i + 1).padStart(2, "0")}</em>
                <SdIcon name={item.icon} size={52} />
                <h3 className="sd-h3 mt-4">{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </SdBand>

      <SdBand tone={p2} id="steps">
        <div className="sd-wrap sd-pub-split is-wide-copy">
          <div>
            <span className="sd-eyebrow">איך זה עובד</span>
            <h2 className="sd-h2 mt-4">שלושה צעדים</h2>
            <div className="sd-pub-prep mt-8">
              <ul>
                {STEPS.map((s) => (
                  <li key={s.title}>
                    <div>
                      <b>{s.title}</b>
                      <span>{s.body}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="sd-pub-art" aria-hidden="true">
            <SdPic name={topic.art2} sizes="(min-width:1024px) 440px, 90vw" />
          </div>
        </div>
      </SdBand>

      <SdBand tone="white" id="questions">
        <div className="sd-wrap-narrow">
          <div className="sd-band-head"><h2 className="sd-h2">שאלות שעולות לפני הבדיקה</h2></div>
          <div className="sd-faq">
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <div>{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </SdBand>

      <SdContact
        id="review-form"
        title="נבדוק את התיק שלכם?"
        text="השאירו שם וטלפון, וצוות הביטוח יחזור אליכם לתיאום שיחה. אפשר גם לכתוב לנו בוואטסאפ."
        art="02-family-protection"
      >
        <PortfolioReviewForm
          idPrefix="ins-review"
          source="עמוד בדיקת תיק ביטוחים"
          kind="insurance"
          fixedTopic="בדיקת תיק ביטוחים"
          desk="insurance"
          submitLabel="שלחו ונבדוק את התיק"
          successNext="צוות הביטוח יחזור אליכם ביום העסקים הבא לתיאום השיחה."
        />
      </SdContact>
    </PubPage>
  );
};

export default InsuranceReview;
