const $ = id => document.getElementById(id);

const {tracks, companies: names, cost} = data;

const tool = "expenses";

const labels = [ "מסלול", "קרנות", "צבירה", "תוצאות" ];

const preset = () => ({
  rev: 3,
  basis: "financial",
  query: "",
  step: 0,
  year: 2025,
  track: 0,
  picks: [],
  amount: "",
  sort: 1,
  tab: 0
});

const restore = st => st?.rev === 3 ? st : preset();

let s = restore(history.state);

const fmt = n => Number(n).toLocaleString("en-US", {
  maximumFractionDigits: 2
});

const shown = n => n.toFixed(3).replace(/(\.\d\d)0$/, "$1");

const pct = (n, signed = false) => n == null ? "—" : (signed && n > 0 ? "+" : "") + shown(n) + "%";

const ltr = x => '<bdi dir="ltr">' + x + "</bdi>";

// 0.001 percentage point = 1/100,000. Round once, in agorot, for both screen and export.
const costInShekels = percent => Math.round(Math.round(percent * 1000) * s.amount / 1000) / 100;
const money = n => ltr(fmt(n) + " ₪");

const safeLink = (u, t) => '<a target="_blank" rel="noopener noreferrer" href="' + u + '">' + t + "</a>";

const picture = name => '<img alt="" class="art" src="/pension/' + name + '.webp">';

const btn = (action, label, cl = "", attr = "") => '<button type="button" data-do="' + action + '" class="' + cl + '" ' + attr + ">" + label + "</button>";

const pressed = on => 'aria-pressed="' + on + '"';

const icons = {
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  year: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  stats: '<path d="M3 20h18M6 16v-5m6 5V4m6 12V8"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  sheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18m-11 0v10M3 15h18"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM16 11h1"/>',
  coins: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0"/>',
  trend: '<path d="M3 4v16h18M6 15l4-5 4 2 6-7"/>',
  pie: '<path d="M10 3a9 9 0 1 0 11 11H10ZM14 3v7h7a9 9 0 0 0-7-7Z"/>',
  leaf: '<path d="M20 3C13 7 3 2 4 14c1 8 18 8 16-11ZM3 21l12-11"/>',
  circle: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9q-8 9 0 18 8-9 0-18"/>'
};

const ic = k => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + "</svg>";

const title = "הוצאות ניהול השקעות";

const bases = [ "financial", "direct", "product" ];

const basisName = (b = s.basis) => ({
  financial: "דוחות כספיים",
  direct: "נספח הוצאות",
  product: "דפי מסלול"
}[b]);

const yearRows = () => cost.filter(c => c.y === s.year && !c.excluded);

const expenseRows = (basis = s.basis) => yearRows().filter(c => c.basis === basis);

const byTrack = (t = s.track) => yearRows().filter(c => c.t === t);

const inColumn = (b, t = s.track) => byTrack(t).filter(c => c.basis === b);

const distinct = rs => new Set(rs.map(c => c.f)).size;

const norm = t => t.toLowerCase().replaceAll("אינפינטי", "אינפיניטי").replace(/[^0-9א-תa-z]/g, "");

function matches(r, q) {
  return !!norm(q) && (String(r.id).includes(q) || norm(names[r.f]).includes(norm(q)) || r.f === 1 && norm(q) === "מיטבדש");
}

function pickSource(t) {
  const choices = bases.filter(b => inColumn(b, t).length >= 2);
  const score = b => inColumn(b, t).length + (inColumn(b, t).some(r => String(r.id) === s.query) ? 200 : inColumn(b, t).some(r => matches(r, s.query)) ? 100 : 0);
  return choices.sort((a, b) => score(b) - score(a))[0];
}

function record(f, t = s.track) {
  return expenseRows().find(c => c.f === f && c.t === t);
}

const sourceLabel = r => r.source || (r.basis === "financial" ? r.f === 3 ? "הראל · ביאור 14" : names[r.f] + " · ביאור 13" : r.f === 1 ? "מיטב · הוצאות בשנה הקודמת, פרסום 2026" : "פרסום החברה · " + r.y);

function rate(f) {
  return record(f)?.p;
}

function src(f) {
  return record(f).url;
}

function avail() {
  return names.map((_, i) => i).filter(i => rate(i) != null);
}

function sorted() {
  return s.picks.slice().sort((a, b) => s.sort * (rate(a) - rate(b)));
}

function period() {
  return tracks[s.track] + " · " + s.year;
}

const right = () => basisName();

const route = location.pathname;

function persist() {
  location.protocol !== "file:" && history.replaceState({...s, amount: ""}, "", route);
}

function remember() {
  location.protocol !== "file:" && history.pushState({...s, amount: ""}, "", route);
}

function go(i) {
  persist();
  if (i !== s.step) {
    s.step = i;
    remember();
  }
  render();
}

function select() {
  let available = avail();
  s.picks = s.key === period() + s.basis && s.picks.length >= 2 && (!s.query || s.picks.some(f => matches(record(f), s.query))) ? s.picks : available;
  s.key = period() + s.basis;
  s.sort = 1;
  s.tab = 0;
  go(1);
}

window.onpopstate = e => {
  s = {...restore(e.state),amount:s.amount};
  render();
};

function trail() {
  return '<nav aria-label="שלבי ההשוואה">' + labels.map((l, i) => btn("go:" + i, "<span>" + (i < s.step ? ic("check") : i + 1) + "</span>" + l, i < s.step ? "past" : "", i === s.step ? 'aria-current="step"' : i > s.step ? "disabled" : "")).join("") + "</nav>";
}

function context() {
  return '<div class="context"><small>שלב ' + (s.step + 1) + " מתוך 4</small>" + (s.step ? btn("go:0", period()) : "") + (s.step > 1 ? btn("go:1", s.picks.length + " קרנות") : "") + (s.step > 2 ? btn("go:2", s.amount ? ltr(fmt(s.amount) + " ₪") : "הוספת צבירה") : "") + "</div>";
}

function aside() {
  let [h, p, n] = [ [ "מה משלמים במסלול?", "הוצאות כמו עמלות קנייה ומכירה משולמות מנכסי המסלול. הן נפרדות מדמי הניהול האישיים שלכם.", "השוואת ההוצאות אינה כוללת תשלומי מעסיק לגורם מתפעל." ], [ "אותו סוג מסלול", "כל מקור מציג קבוצת קרנות שונה. כדי לראות את כולן, פתחו את הטבלה שמתחת למקורות ההשוואה.", "גם במסלולים בעלי שם דומה, הרכב ההשקעות עשוי להשתנות." ], [ "איזו יתרה להזין?", "היתרה הממוצעת לאורך השנה נותנת אומדן טוב יותר לעלות מאשר היתרה בסוף השנה.", "זו המחשה בלבד. הסכום לא נשלח לשרת." ], [ "קריאת הטבלה", "שיעור נמוך יותר משקף הוצאה נמוכה יותר באותה שנה.", "אין להפחית את ההוצאה שוב מתשואה שכבר משקפת אותה." ] ][s.step];
  return "<aside><div><h2>" + h + "</h2><p>" + p + "</p></div>" + picture(s.step === 3 ? "reveal" : s.step % 2 ? "compare" : "retain") + "<small>" + n + "</small></aside>";
}

function dock(main, extra = "") {
  return '<div class="dock">' + (s.step ? btn("go:" + (s.step - 1), "חזרה", "back") : "") + extra + main + "</div>";
}

function group(key, values, current, unit = "") {
  return '<div class="group">' + values.map(v => btn(key + ":" + v, v + unit, "", pressed(v === current))).join("") + "</div>";
}

function expenses() {
  return '<h1>באיזה מסלול <em>מושקע הכסף?</em></h1><div class="intro"><p>' + distinct(yearRows()) + " קרנות מקיפות · הוצאות בפועל</p>" + btn("compareInfo", "איך משווים?", "text") + '</div><div class="search">' + group("year", [ 2025, 2024 ], s.year) + "<label>" + ic("search") + '<input autocomplete="off" type="search" id="query" aria-label="שם חברה, מסלול או מספר מסלול" placeholder="חברה, מסלול או מספר מסלול"></label></div><div id="grid" class="tracks">' + trackGrid(s.query) + '</div><p class="meta">המספר בכל מסלול כולל את כל הקרנות עם נתון זמין. בשלב הבא בוחרים מקור דיווח משותף להשוואה.</p>';
}

function trackGrid(q) {
  let out = tracks.map((t, i) => {
    const a = byTrack(i);
    if (!pickSource(i)) return "";
    const hit = a.find(c => String(c.id) === q) || a.find(c => matches(c, q));
    if (!hit && !norm(t).includes(norm(q))) return "";
    return btn("track:" + i, '<span class="tone' + i % 4 + '">' + ic([ "trend", "leaf", "pie", "coins", "circle", "stats", "trend", "pie", "leaf", "stats" ][i]) + "</span><div><b>" + t + "</b><small>" + (hit ? names[hit.f] + " · " + hit.id + "<br>" : "") + distinct(a) + " קרנות</small></div>", "track");
  }).join("");
  const retirement = data.retirement.filter(r => r.y === s.year && (!q || matches(r, q) || norm(r.name).includes(norm(q))));
  retirement.length && (out += btn("targets", ic("time") + "מנורה מבטחים · מסלולי יעד לפרישה <small>לעיון בנפרד</small>", "recent targets"));
  if (out) return out;
  const alt = cost.find(r => r.y !== s.year && !r.excluded && (matches(r, q) || norm(tracks[r.t]).includes(norm(q))));
  const msg = q === "15685" || q === "15524" ? "המסלול נפתח במהלך 2025. אין שנת פעילות מלאה להשוואה." : "אין נתונים מתאימים בשנה זו.";
  return '<div class="empty">' + msg + (alt ? btn("year:" + alt.y, "מעבר לשנת " + alt.y, "back") : " נסו שם חברה או מסלול אחר.") + "</div>";
}

function targets() {
  const list = data.retirement.filter(r => r.y === s.year);
  return "<h2>מנורה מבטחים · " + s.year + "</h2><p>מסלולים לפי שנת פרישה משוערת. הם מוצגים בנפרד ממסלולי גיל, ללא דירוג משותף.</p><table><thead><tr><th>יעד לפרישה</th><th>מסלול</th><th>הוצאות</th></tr></thead><tbody>" + list.map(r => "<tr><td>" + r.name.split(" ").pop() + "</td><td>" + r.id + "</td><td>" + ltr(pct(r.p)) + "</td></tr>").join("") + "</tbody></table>" + safeLink(list[0].url, "מקור: " + list[0].source);
}

function sourceSwitch() {
  const cols = bases.filter(b => inColumn(b).length >= 2);
  return '<div class="basis"><div class="group">' + cols.map(b => btn("basis:" + b, basisName(b) + "<small>" + inColumn(b).length + " קרנות</small>", "", pressed(s.basis === b))).join("") + "</div></div>";
}

function overview() {
  const rs = byTrack();
  const count = distinct(rs);
  const body = names.map((name, f) => {
    const group = rs.filter(r => r.f === f);
    const cols = bases.map(b => {
      const r = group.find(row => row.basis === b);
      return "<td" + (b === s.basis ? ' class="chosen"' : "") + ">" + (r ? safeLink(r.url, ltr(pct(r.p))) : "—") + "</td>";
    }).join("");
    return '<tr><th scope="row">' + name + (group.length ? "<small>" + group[0].id + "</small>" : "") + "</th>" + cols + "</tr>";
  }).join("");
  const c = cost.find(r => r.y === s.year && r.t === s.track && r.f === 5 && r.basis === "financial" && r.excluded);
  let note = c ? "<p>כלל: " + safeLink(c.url, "הביאור ל־2024") + " מבוסס על נכסים בסוף השנה הקודמת. להשוואה בחרו בנספח ההוצאות.</p>" : "";
  [ 1, 2, 3 ].includes(s.track) && (note += "<p>במנורה החלוקה לפי שנת יעד לפרישה. " + btn("targets", "למסלולי היעד", "text") + "</p>" + (s.year === 2025 ? "<p>מור: בדפי הגיל הרכיב החיצוני גבוה מהסך שפורסם, ולכן נתוני הדפים הושמטו.</p>" : ""));
  s.track === 0 && s.year === 2025 && (note += "<p>מסלול מניות באינפיניטי נפתח במהלך השנה.</p>");
  s.track === 9 && s.year === 2025 && (note += "<p>מסלול מניות סחיר במגדל נפתח במהלך השנה.</p>");
  s.track === 6 && s.year === 2024 && (note += "<p>אינפיניטי דיווחה על שיעור נמוך מסף ההצגה, ללא ערך מספרי.</p>");
  return '<details class="overview"><summary>טבלת כל ' + names.length + ' הקרנות · ' + count + ' עם נתונים</summary><p>כל עמודה היא שיטת דיווח נפרדת. לחצו על אחוז לפתיחת המקור. מקף מציין שאין נתון בר־השוואה, לא אפס.</p><div class="source-table" tabindex="0" role="region" aria-label="דיווחי הקרנות"><table aria-label="כל הקרנות לפי מקור דיווח"><thead><tr><th>קרן</th>' + bases.map(b => '<th scope="col">' + basisName(b) + "</th>").join("") + "</tr></thead><tbody>" + body + "</tbody></table></div>" + note + "</details>";
}

function funds() {
  let fs = avail(), all = fs.length === s.picks.length;
  return '<h1>אילו קרנות <em>להשוות?</em></h1><div class="intro"><p>מקור ההשוואה</p>' + btn("compareInfo", "מה ההבדל?", "text") + "</div>" + sourceSwitch() + overview() + '<div class="bulk"><p aria-live="polite">נבחרו ' + s.picks.length + " מתוך " + fs.length + " קרנות</p>" + btn("toggle", all ? "ניקוי הבחירה" : "בחירת הכול", "text") + '</div><div class="funds">' + fs.map(f => btn("fund:" + f, "<span>" + ic("check") + "</span><div><b>" + names[f] + "</b><small>מסלול " + record(f).id + "</small></div>", "fund", pressed(s.picks.includes(f)))).join("") + '</div><p class="meta">' + (s.picks.length < 2 ? "בחרו לפחות שתי קרנות להמשך." : "ההשוואה כוללת רק נתונים מאותו סוג דיווח. לחצו על קרן כדי להסיר או להוסיף אותה.") + "</p>" + dock(btn("go:2", "המשך", "primary", s.picks.length < 2 ? "disabled" : ""));
}

function amount() {
  return '<h1>כמה כסף <em>צברתם?</em></h1><p>הזינו את היתרה הממוצעת בשנה שנבחרה כדי לאמוד את ההוצאות בשקלים.</p><label class="field">סכום להמחשה בשקלים<div><input type="text" dir="ltr" id="amount" inputmode="numeric"  autocomplete="off" value="' + (s.amount ? fmt(s.amount) : "") + '" placeholder="0" aria-describedby="error"><span>₪</span></div></label><small id="error" role="alert"></small><div class="values">' + [ 1e5, 25e4, 5e5, 1e6 ].map(a => btn("sum:" + a, ltr(fmt(a)), "", pressed(s.amount === a))).join("") + "</div>" + btn("skip", "הצגה באחוזים בלבד", "text skip") + dock(btn("result", "הצגת ההשוואה", "primary"));
}

function coverage() {
  let count = avail().length;
  return '<p class="coverage">' + basisName() + " · " + s.picks.length + " מתוך " + count + " קרנות במקור זה · " + distinct(byTrack()) + " בכלל המקורות" + (s.basis === "product" && s.year === 2025 && [ 1, 2, 3 ].includes(s.track) ? ". מור הוחרגה עקב סתירה בדף המסלול. הדוח הכספי זמין בנפרד." : "") + "</p>";
}

function summary(fs, v, gap) {
  const high = Math.max(...v), low = Math.min(...v);
  const tied = n => fs.filter(f => rate(f) === n).map(f => names[f]).join(" ו");
  const diff = costInShekels(gap);
  const value = fmt(diff);
  const description = gap < 1e-9 ? "כל הקרנות שנבחרו דיווחו על אותו שיעור." : "ההוצאה הנמוכה ביותר: " + tied(low) + " · הגבוהה ביותר: " + tied(high);
  return '<div class="delta"><div><small>הפער בין הקרנות שנבחרו</small><b>' + ltr(shown(gap)) + " נקודות אחוז</b></div>" + (s.amount ? "<div><small>פער להמחשה</small><b>" + ltr(value + " ₪") + "</b></div>" : "") + '<div class="range">' + description + "</div></div>";
}

function results() {
  const fs = sorted(), v = fs.map(rate), max = Math.max(.001, ...v.map(Math.abs)), gap = Math.max(...v) - Math.min(...v);
  let h = '<h1>הוצאות לפי מסלול</h1><p class="printline">' + period() + (s.amount ? " · " + fmt(s.amount) + " ₪" : "") + "</p>";
  s.tab !== 2 && (h += coverage() + summary(fs, v, gap));
  h += '<div class="tabs">' + [ "טבלה", "גרף", "עוד מסלולים" ].map((t, i) => btn("tab:" + i, t, "", pressed(i === s.tab))).join("") + "</div>";
  if (s.tab === 0) h += "<table><thead><tr><th>קרן</th><th>" + btn("sort", "הוצאות " + (s.sort === 1 ? "▴" : "▾"), "sort", 'aria-label="היפוך סדר המיון"') + "</th><th>" + (s.amount ? "עלות" : "דיווח") + "</th></tr></thead><tbody>" + fs.map(f => "<tr><td>" + btn("detail:" + f, names[f] + "<small>מס׳ " + record(f).id + "</small>", "detail") + '</td><td class="">' + ltr(pct(rate(f))) + "</td><td>" + (s.amount ? money(costInShekels(rate(f))) : btn("detail:" + f, "פרטים", "text")) + "</td></tr>").join("") + "</tbody></table><small>לחצו על שם קרן לפירוט ולמקור הנתון.</small>"; else if (s.tab === 1) h += '<div class="bars">' + fs.map(f => {
    let n = rate(f), w = Math.abs(n) / max * 100;
    return "<div>" + btn("detail:" + f, names[f], "detail") + "<b>" + ltr(pct(n)) + '</b><div class="bar fee"><i style="width:' + w + '%;left:0%;background:#837ab6"></i></div></div>';
  }).join("") + "</div><small>פס ארוך יותר מציין הוצאה גבוהה יותר.</small>"; else {
    h += '<p class="meta">' + basisName() + " · מסלולים נוספים באותה שנה. מקף מציין נתון חסר.</p>" + (fs.length > 2 ? '<small class="swipe">גללו לצדדים כדי לראות את כל הקרנות</small>' : "") + '<div class="matrix" tabindex="0"><table><thead><tr><th>מסלול</th>' + fs.map(f => "<th>" + names[f] + "</th>").join("") + "</tr></thead><tbody>";
    const keys = tracks.map((_, i) => i);
    for (const k of keys) {
      let vals = fs.map(f => record(f, k)?.p);
      if (vals.filter(n => n != null).length < 2) continue;
      h += '<tr class="' + (k === s.track ? "highlight" : "") + '"><td>' + tracks[k] + "</td>" + vals.map((n, i) => "<td>" + (n == null ? "—" : safeLink(record(fs[i], k).url, ltr(pct(n)))) + "</td>").join("") + "</tr>";
    }
    h += "</tbody></table></div>";
  }
  s.tab !== 2 && (h += '<p class="meta">הוצאה נמוכה יותר אינה מעידה על תשואה גבוהה יותר. הכיסוי חלקי.</p>');
  return h + '<div class="actions">' + btn("csv", ic("sheet") + "CSV") + btn("print", ic("print") + "הדפסה / PDF") + btn("sources", "מקורות וחישוב") + "</div>" + dock(btn("reset", "השוואה חדשה", "primary"));
}

function basisInfo() {
  return "<h2>איך משווים בין הקרנות?</h2><p>בוחרים שנה ומסלול. הכלי מציע את המקור עם הכי הרבה קרנות מתאימות, ונותן עדיפות לחברה שחיפשתם. אפשר לעבור בין המקורות בשלב בחירת הקרנות.</p><p><b>דוחות כספיים</b> · סך ההוצאות הישירות ביחס לנכסים הממוצעים בביאור הכספי. במגדל ובמור הסכום אינו כולל את האפיק מבטיח התשואה.</p><p><b>נספח הוצאות</b> · שיעור ההוצאות הישירות בפועל מתוך יתרת הנכסים הממוצעת, בנספח 1 סעיף 17. מוצג ומחושב בעיגול לאלפית נקודת אחוז. המקור הוא קובץ אקסל.</p><p><b>דפי מסלול</b> · שיעור הוצאות ניהול ההשקעות שפרסמה החברה בדף המסלול או בטבלת המסלולים.</p><p>הרכיבים והעיגול עשויים להשתנות בין הפרסומים. הפער מחושב רק באותה שנה, באותה קטגוריית השקעה ובאותו סוג דיווח. גם אז הרכב הנכסים עשוי להיות שונה.</p>";
}

function explain() {
  return "<h2>" + title + "</h2><p>משווים הוצאות בפועל מאותה שנת דיווח, כאחוז מהנכסים. אלו הוצאות ישירות לניהול השקעות, לא דמי ניהול אישיים, תקרה או תשלום למתפעל. אין להפחית אותן שוב מתשואה שכבר משקפת אותן.</p><p>המחשה בשקלים: היתרה השנתית הממוצעת כפול שיעור ההוצאה. הדיווחים מתייחסים לשנים 2024 ו־2025 בלבד. קיבצנו מסלולים דומים בשמם, אך הרכב הנכסים עשוי להיות שונה.</p><p>הפער הוא ההפרש בין הקצוות בקבוצת הקרנות שבחרתם, לפני עיגול הסכומים בשקלים. הנתונים אינם מתעדכנים בזמן אמת.</p>";
}

function details(f) {
  let out = "<h3>" + names[f] + " · " + ltr(pct(rate(f))) + "</h3>";
  {
    let r = record(f);
    out += "<p>" + tracks[r.t] + " · מס׳ " + r.id + " · " + r.y + "<br>" + basisName() + " · " + safeLink(r.url, sourceLabel(r)) + "</p>";
    r.basis === "financial" && [ 4, 7 ].includes(f) && (out += "<p>בדוח זה ההוצאות אינן כוללות את חלקו של המסלול באפיק מבטיח תשואה.</p>");
    r.basis === "direct" && (out += "<p>סך ההוצאות הישירות בפועל מתוך הנכסים הממוצעים. השיעור מעוגל לאלפית נקודת אחוז.</p>");
    r.basis === "direct" && f === 1 && r.t === 9 && (out += "<p>זיהוי לפי שם המסלול וקוד 15360 בדף החברה. בגיליון ההוצאות מופיע הקוד 1560.</p>");
    r.basis === "financial" && f === 6 && r.t === 4 && (out += "<p>המספר 13887 הוא קוד המסלול ב" + safeLink("https://www.menoramivt.co.il/funds/Insurers-pension-SP500", "דף מנורה") + ". ברשימת המסלולים בדוח מופיע 13387.</p>");
  }
  return out;
}

function modal(html) {
  $("info").innerHTML = html;
  $("dialog").showModal();
  $("dialog").scrollTop = 0;
}

$("help").onclick = () => modal(explain());

function download() {
  const fs = sorted();
  let arr = [ [ "קרן", "מדד", "תקופה", "מספר מסלול", "שיעור באחוזים", "יתרה", "סכום להמחשה", "מקור" ] ];
  for (const f of fs) {
    let push = (name, p, n, r, url) => arr.push([ names[f], name, p, r, n == null ? "" : Number(shown(n)), s.tab === 2 ? "" : s.amount || "", n != null && s.amount && s.tab !== 2 ? costInShekels(n).toFixed(2) : "", url ]);
    if (s.tab === 2) {
      expenseRows().filter(r => r.f === f && fs.filter(i => record(i, r.t)).length >= 2).forEach(r => push(basisName() + " · " + tracks[r.t], r.y, r.p, r.id, r.url));
    } else push(right(), period(), rate(f), record(f).id, src(f));
  }
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ "\ufeff" + arr.map(r => r.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(",")).join("\r\n") ], {
    type: "text/csv;charset=utf-8"
  }));
  a.download = "SeelD-" + tool + ".csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}

function render(stay = false) {
  $("label").textContent = title;
  let body = s.step === 0 ? expenses() : s.step === 1 ? funds() : s.step === 2 ? amount() : results();
  $("app").innerHTML = trail() + '<div class="layout stage' + s.step + '"><section class="' + (stay ? "" : "enter") + '">' + context() + body + "</section>" + aside() + '</div><div class="other"><a href="/seeld-tools">למרכז הכלים של שילד</a></div>';
  $("query") && ($("query").value = s.query);
  if (!stay) {
    let h = document.querySelector("h1");
    h.tabIndex = -1;
    h.focus({
      preventScroll: true
    });
    window.scrollTo(0, 0);
  }
  persist();
}

function readAmount(editingDigits = false) {
  const raw = $("amount").value.trim().replace(/^₪\s*|\s*₪$/g, "");
  const v = raw.replaceAll(",", "");
  const grouped = /^\d{1,3}(,\d{3})+$/.test(raw);
  const ok = (!raw.includes(",") || grouped || editingDigits) && /^\d{0,9}$/.test(v) && (!v || Number(v) > 0);
  $("error").textContent = ok ? "" : "הזינו סכום בשקלים שלמים, למשל 45,500 או 45500, עד 999,999,999 ₪.";
  if (ok) {
    let el = $("amount"), after = el.value.slice(el.selectionStart).replace(/[^0-9]/g, "").length;
    s.amount = Number(v) || "";
    el.value = v ? fmt(v) : "";
    let pos = el.value.length;
    while (after && pos > 0) /\d/.test(el.value[--pos]) && after--;
    el.setSelectionRange(pos, pos);
    persist();
  } else {
    s.amount = "";
    persist();
  }
  document.querySelectorAll(".values button").forEach(b => b.setAttribute("aria-pressed", ok && +b.dataset.do.split(":")[1] === s.amount));
  return ok;
}

$("app").oninput = e => {
  if (e.target.id === "query") {
    s.query = e.target.value.trim();
    $("grid").innerHTML = trackGrid(s.query);
    persist();
  }
  if (e.target.id === "amount") {
    const changingDigits = e.inputType?.startsWith("delete") || (e.inputType === "insertText" && /^\d$/.test(e.data));
    readAmount(changingDigits && !$("error").textContent);
  }
};

$("app").onkeydown = e => {
  e.key === "Enter" && e.target.id === "amount" && readAmount() && go(3);
};

$("app").onclick = e => {
  const b = e.target.closest("[data-do]");
  if (!b || b.disabled) return;
  let [op, id] = b.dataset.do.split(":"), n = Number(id);
  switch (op) {
   case "go":
    go(n);
    return;

   case "year":
    s.year = n;
    break;

   case "compareInfo":
    modal(basisInfo());
    return;

   case "basis":
    s.basis = id;
    select();
    document.querySelector('[data-do="basis:' + id + '"]')?.focus({
      preventScroll: true
    });
    return;

   case "targets":
    modal(targets());
    return;

   case "track":
    s.track = n;
    s.basis = pickSource(n);
    select();
    return;

   case "fund":
    s.picks = s.picks.includes(n) ? s.picks.filter(f => f !== n) : [ ...s.picks, n ];
    break;

   case "toggle":
    s.picks = s.picks.length === avail().length ? [] : avail();
    break;

   case "sum":
    s.amount = n;
    break;

   case "result":
    readAmount() && go(3);
    return;

   case "skip":
    s.amount = "";
    go(3);
    return;

   case "detail":
    modal(details(n));
    return;

   case "tab":
    s.tab = n;
    break;

   case "sort":
    s.sort *= -1;
    break;

   case "csv":
    download();
    return;

   case "sources":
    modal(explain() + basisInfo() + sorted().map(details).join(""));
    return;

   case "print":
    window.print();
    return;

   case "reset":
    s = preset();
    remember();
    render();
    return;
  }
  render(true);
  document.querySelector('[data-do="' + b.dataset.do + '"]')?.focus({
    preventScroll: true
  });
};

render();
