import { useState } from "react";
import { ArrowLeft, ArrowUpLeft, Check, ExternalLink, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { areas, guides, iconFor, linkTo, matches, quick, references, tone, toolById } from "./catalog";
import { tools } from "./engine";

export function Art({ index }: {index: number}) {
  return <span aria-hidden="true" className="sp-art" style={{backgroundPosition: (index % 3) * 50 + "% " + (index > 2 ? 100 : 0) + "%"}} />;
}
type Props = { home: boolean; query: string; favorites: string[]; flip: (id:string) => void; reset: () => void };
const categories = ["הכול", ...new Set(tools.map(t => t.category)), "מועדפים"];
export function Directory({ home, query, favorites, flip, reset }: Props) {
  const [category, setCategory] = useState("הכול");
  const search = query.trim();
  const filter = search ? "הכול" : category;
  const results = tools.filter(t => (filter === "הכול" || filter === t.category || filter === "מועדפים" && favorites.includes(t.id))
    && matches(t.id, [t.title, t.question, t.category].join(" "), search));
  const areasFound = areas.filter(a => (!search || a.id !== "calculators") && matches(a.id,a.title + " " + a.intro,search));
  const links = filter === "הכול" ? references.filter(([label,src]) => matches("",label + " " + src,search)) : [];
  const reading = filter === "הכול" ? guides.filter(([label,src]) => matches("",label + " " + src,search)) : [];
  const total = reading.length + results.length + (search ? areasFound.length : 0) + links.length;
  const destinations = (items: string[][]) => <div className="sp-links">{items.map(([label, source, url]) =>
    <a key={url} href={url} target="_blank" rel="noreferrer">
      <div>{label}<small>{source}</small></div><ExternalLink size={18}/><span className="sr-only">נפתח בחלון חדש</span>
    </a>)}</div>;
  const cards = <div className="sp-areas">{areasFound.map(a => {
    const inner = <>
      <Art index={a.art} />
      <div><h2>{a.title}</h2><p>{a.intro}</p></div>
      <span className="sp-tile-cta">{a.cta} {a.id === "compare" ? <ArrowUpLeft size={18}/> : <ArrowLeft size={18}/>}</span>
    </>;
    return a.id === "compare" ?
      <a key={a.id} data-tone={a.tone} href={linkTo(a.id)} target="_blank" rel="noreferrer" className="sp-area">{inner}<span className="sr-only">נפתח בחלון חדש</span></a> :
      <Link key={a.id} data-tone={a.tone} to={linkTo(a.id)} className="sp-area">{inner}</Link>;
  })}</div>;
  if (home && !search) return <>
    {cards}
    <div className="sp-row sp-shortcuts"><h2>{favorites.length ? "המועדפים שלי" : "גישה מהירה"}</h2>
      <Link className="sp-plain" to={linkTo("calculators")}>לכל {tools.length} המחשבונים <ArrowLeft size={18}/></Link>
    </div>
    <div className="sp-quick">
      {(favorites.length ? favorites : quick).filter(id => toolById(id)).map(id => {
        const Icon = iconFor(id);
        return <Link key={id} to={linkTo(id)} data-tone={tone(toolById(id)!.category)}>
          <span><Icon size={20}/></span>{toolById(id)!.title}<ArrowLeft size={17}/>
        </Link>;
      })}
    </div>
  </>;
  return <>
    {search ? <div className="sp-row sp-list-title"><h2>תוצאות חיפוש ({total})</h2><button className="sp-plain" onClick={reset}>ניקוי החיפוש</button></div> :
      <div className="sp-categories" role="group" aria-label="סינון לפי נושא">
        {categories.map(c => <button key={c} aria-pressed={filter === c} onClick={() => setCategory(c)}>
          {c === "מועדפים" && <Star size={16}/>}{c}{filter === c && <Check size={16}/>}
        </button>)}
      </div>}
    {!total && <section className="sp-empty sp-panel"><h2>{search ? "לא נמצא כלי מתאים" : "עדיין אין מועדפים"}</h2>
      <p>{search ? "נסו לחפש לפי נושא כמו ריבית, חיסכון או קצבה." : "לחצו על הכוכב ליד מחשבון כדי לשמור אותו בגישה מהירה."}</p>
      <button className="sp-btn" onClick={() => { reset(); setCategory("הכול"); }}>לכל המחשבונים</button>
    </section>}
    {!!results.length && <div className="sp-library">
      {results.map(t => {
        const picked = favorites.includes(t.id);
        const Icon = iconFor(t.id);
        return <article key={t.id} data-tone={tone(t.category)}>
          <Link to={linkTo(t.id)}>
            <span className="sp-topic"><Icon size={20} />{t.category}</span>
            <h2>{t.title}</h2><p>{t.question}</p>
            <ArrowLeft className="sp-more" size={20} />
          </Link>
          <button className="sp-icon" aria-pressed={picked} aria-label={"מועדף · " + t.title}
            onClick={() => flip(t.id)}><Star size={20} fill={picked ? "currentColor" : "none"} /></button>
        </article>;
      })}
    </div>}
    {!!search && !!areasFound.length && <><h2 className="sp-subtitle">כלי תכנון</h2>{cards}</>}
    {!!links.length && <section><h2 className="sp-subtitle">בדיקות נוספות במקור</h2>
      {destinations(links)}
    </section>}
    {!!reading.length && <details className="sp-guides" key={search ? "search" : "browse"} open={!!search}>
      <summary>מדריכים ושירותים לפרישה</summary>
      {destinations(reading)}
    </details>}
  </>;
}
