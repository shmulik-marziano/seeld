import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowUpLeft, BookOpen, FileBarChart, FolderOpen, LayoutGrid, LockKeyhole, Search, X,
} from "lucide-react";
import ToolsWordmark from "@/components/ToolsWordmark";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { collections, featured, matchEntry, matchTitle, official, topics, type Entry, type Topic } from "@/data/toolDirectory";
import "@/components/sd/sd.css";
import "@/plan/plan.css";
import "./SeeldTools.css";

const isPartner = (url: string) => url.startsWith("https://") && !url.startsWith("https://seeld.co.il/");
function Destination({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (href.startsWith("/")) return <Link to={href} className={className}>{children}</Link>;
  const outside = isPartner(href);
  return <a href={href} className={className} referrerPolicy="no-referrer"
    target={outside ? "_blank" : undefined} rel={outside ? "noopener noreferrer" : undefined}>
    {children}{outside && <span className="sr-only"> (נפתח באתר חיצוני בלשונית חדשה)</span>}
  </a>;
}

function Art({ index }: { index: number }) {
  const plan = index >= 8;
  const cell = plan ? index - 8 : index;
  const cols = plan ? 3 : 4;
  return <span className={plan ? "st-drawing st-plan" : "st-drawing"} aria-hidden="true"
    style={{ backgroundPosition: (cell % cols) * 100 / (cols - 1) + "% " + (cell >= cols ? 100 : 0) + "%" }} />;
}

function Row({ item, detail = false }: { item: Entry; detail?: boolean }) {
  const Icon = item.icon;
  const Arrow = isPartner(item.href) ? ArrowUpLeft : ArrowLeft;
  return <li>
    <Destination href={item.href} className="st-item">
      <Icon size={21} aria-hidden="true" />
      <span>
        <strong>{item.title}</strong>
        {(detail || isPartner(item.href)) && <small>
          {item.brand && <><bdi>{item.brand}</bdi> · </>}{item.detail}
        </small>}
      </span>
      <Arrow className="st-arrow" size={18} aria-hidden="true" />
    </Destination>
  </li>;
}

function Group({ group }: { group: (typeof collections)[number] }) {
  return <section className="st-collection" data-tone={group.tone}>
    <div className="st-collection-head">
      <div>
        <h2>{group.title}</h2>
        {group.entries[0]?.brand === "Insprice" && <p className="st-byline" lang="en"><bdi>Insprice</bdi></p>}
        {group.home && <Link to={group.home.href}><bdi>{group.home.label}</bdi><ArrowLeft size={16} aria-hidden /></Link>}
      </div>
      <Art index={group.art} />
    </div>
    <ul>{group.entries.map(item => <Row item={item} key={item.href} />)}</ul>
  </section>;
}

export default function SeeldTools() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | "all">("all");
  const field = useRef<HTMLInputElement>(null);
  const search = query.trim();
  const choice = topics.find(t => t.id === topic);
  const filtering = !!search || !!choice;
  const include = (item: Entry, title = "") => (topic === "all" || item.tags.includes(topic))
    && matchEntry(item, search, title);
  const results = filtering ? [
    ...featured.filter(item => include(item)),
    ...collections.flatMap(g => g.entries.filter(item => include(item, g.title))),
  ] : [];
  if (search) {
    results.sort((a, b) => Number(matchTitle(b, search)) - Number(matchTitle(a, search)));
  }
  const resources = official.entries.filter(item => include(item, official.title));
  const showInscomp = (topic === "all" || topic === "insurance") &&
    (!search || /^(inscomp|אינסקומפ|אינס קומפ|השוואת ביטוחים)$/i.test(search));
  const showNews = topic === "all" && (!search || /^(seeld info|חדשות|עדכונים|סילד אינפו)$/i.test(search));
  const reset = () => { setTopic("all"); setQuery(""); field.current?.focus(); };

  return <div className="st-site min-h-screen" dir="rtl">
    <Header />
    <main id="main" className="sp sp-wrap st-hub">
      <div className="st-toolbar">
        <ToolsWordmark />
        <div className="st-search">
          <Search size={21} aria-hidden />
          <input type="search" autoComplete="off" ref={field} aria-label="חיפוש כלי או מחשבון"
            placeholder="מה תרצו לחשב או להשוות?" value={query}
            onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Escape") setQuery(""); }} />
          {query && <button type="button" aria-label="ניקוי החיפוש" onClick={() => { setQuery(""); field.current?.focus(); }}>
            <X size={20} aria-hidden />
          </button>}
        </div>
        <Link to="/seeld-plan?tool=reports" className="st-folder"><FolderOpen size={20} aria-hidden />התכנון שלי</Link>
      </div>

      <div className="st-topics" role="group" aria-label="סינון לפי נושא">
        <button type="button" aria-pressed={topic === "all"} onClick={() => setTopic("all")}>
          <LayoutGrid size={18} aria-hidden />הכול
        </button>
        {topics.map(({ id, title, short, icon: Icon, tone }) =>
          <button type="button" key={id} aria-label={title} aria-pressed={topic === id} data-tone={tone}
            onClick={() => setTopic(topic === id ? "all" : id)}>
            <Icon size={19} aria-hidden /><span>{title}</span><span className="st-short">{short}</span>
          </button>)}
      </div>

      <div role="status" className="sr-only">
        {filtering && `נמצאו ${results.length} כלים של שילד והקבוצה ו־${resources.length} קישורים לאתרים רשמיים`}
      </div>

      {filtering ? <>
        <div className="st-results-title">
          <h2>{choice?.title || "תוצאות החיפוש"}{results.length > 0 && <span> ({results.length})</span>}</h2>
          <button type="button" onClick={reset}>ניקוי הכול<X size={17} aria-hidden /></button>
        </div>
        {!!results.length && <ul className="st-results" data-tone={choice?.tone || "mint"}>
          {results.map(item => <Row key={item.href} item={item} detail />)}
        </ul>}
        {!results.length && !resources.length && !showInscomp && !showNews && <div className="st-empty">
          <h3>לא נמצא כלי מתאים</h3>
          <p>{choice && search ? "נסו לחפש בכל הנושאים." : "נסו מילה אחרת, למשל קצבה, משכנתא או ריבית."}</p>
          <button className="sp-btn" type="button" onClick={choice && search ? () => setTopic("all") : reset}>
            {choice && search ? "חיפוש בכל הנושאים" : "חזרה לכל הכלים"}
          </button>
        </div>}
      </> : <>
        <section className="st-featured" aria-label="השוואות בקרנות פנסיה">
          {featured.map((item, i) => <div data-tone={i ? "lilac" : "mint"} key={item.href}>
            <Destination href={item.href} className="st-highlight">
              <div>
                <h2>{item.title}</h2>
                <p>{item.detail}</p>
                <strong>{i ? "להשוואת ההוצאות" : "להשוואת הקרנות"}<ArrowLeft size={18} aria-hidden /></strong>
              </div>
              <Art index={i+1} />
            </Destination>
          </div>)}
        </section>
        <div className="st-groups">{collections.map(group => <Group group={group} key={group.title} />)}</div>
      </>}

      {!!resources.length && <details className="st-official" data-tone="mint" key={String(filtering)} open={filtering}>
        <summary>מחשבונים באתרים רשמיים ({resources.length})</summary>
        <ul className="st-results">{resources.map(item => <Row key={item.href} item={item} detail />)}</ul>
      </details>}
      {(showInscomp || showNews) && <aside className="st-other">
        {showNews && <Destination href="https://seeld.info/" className="st-news"><Art index={6} />
          <span><bdi>SeelD Info</bdi> · חדשות ועדכונים</span><ArrowUpLeft size={18} aria-hidden />
        </Destination>}
        {!filtering && <>
          <Link to="/learn/guides" className="st-news"><BookOpen size={20} aria-hidden />מדריכים</Link>
          <a href="https://seeld.co.il/review" className="st-news"><FileBarChart size={20} aria-hidden />סקירת השווקים</a>
        </>}
        {showInscomp && <div className="st-private"><LockKeyhole size={18} aria-hidden />
          <span><bdi>Inscomp</bdi> · השוואת כיסויים בביטוח, בגישה פרטית</span>
        </div>}
      </aside>}
      <p className="st-note">החישובים וההשוואות להמחשה בלבד. לכל כלי מקורות, תקופת דיווח והנחות משלו.</p>
    </main>
    <Footer />
  </div>;
}
