const $ = id => document.getElementById(id);

const {rows: rows, annual: annual, partial: partial, refs: refs} = data;

const names = rows.map(r => r[0]);

const tool = "balance";

const title = "איזון אקטוארי";

const labels = [ "תקופה", "קרנות", "צבירה", "תוצאות" ];

const demo = "https://talyablon.co.il/actuarial-balance-pension/", short = "https://www.tashkif.co.il/pensia/izun-aktuari";

const preset = () => ({
    rev: 2,
    step: 0,
    type: "year",
    year: 2025,
    years: 3,
    picks: [],
    amount: "",
    sort: -1,
    tab: 0
});

const restore = st => st?.rev === 2 ? st : preset();

let s = restore(history.state);

const fmt = n => Number(n).toLocaleString("en-US", {
    maximumFractionDigits: 2
});

const shown = n => n.toFixed(2);

const pct = (n, signed = !0) => n == null ? "—" : (signed && n > 0 ? "+" : "") + shown(n) + "%";

const ltr = x => '<bdi dir="ltr">' + x + "</bdi>";

const money = n => ltr((1, n > 0 ? "+" : "") + fmt(s.type === "long" ? Math.sign(n) * Math.round(Math.abs(n)) : n) + " ₪");

const safeLink = (u, t) => '<a target="_blank" rel="noopener noreferrer" href="' + u + '">' + t + "</a>";

const picture = name => '<img alt="" class="art" src="/pension/' + name + ".webp" + '">';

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

function yearsList() {
    return Array.from({
        length: s.type === "year" ? 4 : s.years
    }, (_, i) => 2025 - i);
}

function rate(f) {
    0;
    if (s.type === "year") return annual[f][s.year - 2022];
    if (s.type === "recent") return partial[f];
    const ar = rows[f][1].slice(-s.years);
    return ar.includes(null) || f >= 7 && s.years >= 4 ? null : 100 * (ar.reduce((a, p) => a * (1 + p / 100), 1) - 1);
}

function src(f, y = s.year) {
    0;
    if (s.type === "year") return refs[f][y - 2022];
    return s.type === "recent" || f === 7 && y === 2025 ? short : demo;
}

function avail() {
    return names.map((_, i) => i).filter(i => rate(i) != null);
}

function sorted() {
    return s.picks.slice().sort((a, b) => s.sort * (rate(a) - rate(b)));
}

function period() {
    return s.type === "year" ? "איזון שנתי · " + s.year : s.type === "recent" ? "ינואר–ספטמבר 2026 · חלקי" : "אומדן מצטבר · " + String.fromCharCode(8294) + (2026 - s.years) + "–2025" + String.fromCharCode(8297);
}

const right = () => s.type === "year" ? "איזון אקטוארי" : s.type === "recent" ? "תשואה דמוגרפית חלקית" : "אומדן דמוגרפי מצטבר";

function persist() {
    history.replaceState(s, "", location.pathname);
}

function go(i) {
    persist();
    if (i !== s.step) {
        s.step = i;
        history.pushState(s, "", location.pathname);
    }
    render();
}

function select(all = !1) {
    let available = avail();
    s.picks = !all && s.key === period() && s.picks.length >= 2 ? s.picks : available;
    s.key = period();
    s.sort = -1;
    s.tab = 0;
    go(all ? 3 : 1);
}

window.onpopstate = e => {
    s = restore(e.state);
    render();
};

function trail() {
    return '<nav aria-label="שלבי ההשוואה">' + labels.map((l, i) => btn("go:" + i, "<span>" + (i < s.step ? ic("check") : i + 1) + "</span>" + l, i < s.step ? "past" : "", i === s.step ? 'aria-current="step"' : i > s.step ? "disabled" : "")).join("") + "</nav>";
}

function context() {
    return '<div class="context"><small>שלב ' + (s.step + 1) + " מתוך 4</small>" + (s.step ? btn("go:0", period()) : "") + (s.step > 1 ? btn("go:1", s.picks.length + " קרנות") : "") + (s.step > 2 ? btn("go:2", s.amount ? ltr(fmt(s.amount) + " ₪") : "הוספת צבירה") : "") + "</div>";
}

function aside() {
    let [h, p, n] = [ [ "מהו איזון אקטוארי?", "חברי הקרן חולקים את הסיכון הביטוחי. כשנוצר עודף הוא מתווסף לחיסכון, וגירעון מפחית ממנו.", "האיזון נקבע ברמת הקרן, בלי קשר למסלול ההשקעה." ], [ "השוואה לתקופה זהה", "אפשר להשוות את כל הקרנות או לסמן רק את אלה שמעניינות אתכם.", "קרנות בלי נתון לתקופה המלאה אינן נכללות בהשוואה." ], [ "מה נראה בתוצאות?", "נחשב כמה היה מוסיף או גורע כל שיעור מהסכום שהזנתם, בלי הפקדות או תשואות השקעה.", "זו המחשה בלבד. הסכום לא נשלח לשרת." ], [ "איך לקרוא את הסימנים?", "פלוס מסמן עודף ומינוס מסמן גירעון. אפס מציין שלא היה שינוי ברמת הדיוק שפורסמה.", "האיזון משתנה משנה לשנה. הנתונים אינם תחזית." ] ][s.step];
    return "<aside><div><h2>" + h + "</h2><p>" + p + "</p></div>" + picture(s.step === 3 ? "reveal" : s.step % 2 ? "retain" : "compare") + "<small>" + n + "</small></aside>";
}

function dock(main, extra = "") {
    return '<div class="dock">' + (s.step ? btn("go:" + (s.step - 1), "חזרה", "back") : "") + extra + main + "</div>";
}

function group(key, values, current, unit = "") {
    return '<div class="group">' + values.map(v => btn(key + ":" + v, v + unit, "", pressed(v === current))).join("") + "</div>";
}

function balance() {
    return '<h1>איזו תקופה <em>תרצו לבדוק?</em></h1><p>השוו את האיזון בדוחות השנתיים של קרנות הפנסיה המקיפות.</p><div class="years">' + [ 2025, 2024, 2023, 2022 ].map((y, i) => btn("annual:" + y, ic("year") + "<b>" + y + "</b><small>" + (i === 3 ? 7 : 9) + " קרנות</small>", "year tone" + i)).join("") + '</div><h3>מגמה לאורך זמן <small>אומדן מצטבר של התשואה הדמוגרפית</small></h3><div class="long">' + [ 3, 5, 10, 15 ].map(y => btn("history:" + y, "<b>" + y + " שנים</b><small>" + ltr(2026 - y + "–2025") + "</small>")).join("") + "</div>" + btn("recent", ic("time") + "ינואר–ספטמבר 2026 <small>תקופה חלקית</small>", "recent") + dock(btn("quick", ic("sheet") + "טבלת כל הקרנות · 2025", "primary"));
}

function funds() {
    let fs = avail(), all = fs.length === s.picks.length;
    return '<h1>אילו קרנות <em>להשוות?</em></h1><div class="bulk"><p aria-live="polite">נבחרו ' + s.picks.length + " מתוך " + fs.length + " קרנות</p>" + btn("toggle", all ? "ניקוי הבחירה" : "בחירת הכול", "text") + '</div><div class="funds">' + fs.map(f => btn("fund:" + f, "<span>" + ic("check") + "</span><div><b>" + names[f] + "</b></div>", "fund", pressed(s.picks.includes(f)))).join("") + '</div><p class="meta">' + (s.picks.length < 2 ? "בחרו לפחות שתי קרנות להמשך." : fs.length !== 9 ? "למור ולאינפיניטי אין נתונים לכל התקופה שנבחרה." : "קרנות מקיפות לעמיתים חוסכים.") + "</p>" + dock(btn("go:2", "המשך", "primary", s.picks.length < 2 ? "disabled" : ""));
}

function amount() {
    return '<h1>כמה כסף <em>צברתם?</em></h1><p>הזינו את היתרה בתחילת התקופה כדי לראות את ההשפעה בשקלים.</p><label class="field">סכום להמחשה בשקלים<div><input type="text" dir="ltr" id="amount" inputmode="numeric" maxlength="13" autocomplete="off" value="' + (s.amount ? fmt(s.amount) : "") + '" placeholder="0" aria-describedby="error"><span>₪</span></div></label><small id="error" role="alert"></small><div class="values">' + [ 1e5, 25e4, 5e5, 1e6 ].map(a => btn("sum:" + a, ltr(fmt(a)), "", pressed(s.amount === a))).join("") + "</div>" + btn("skip", "הצגה באחוזים בלבד", "text skip") + dock(btn("result", "הצגת ההשוואה", "primary"));
}

function summary(fs, v, gap) {
    const high = Math.max(...v), low = Math.min(...v);
    const tied = n => fs.filter(f => rate(f) === n).map(f => names[f]).join(" ו");
    const diff = gap * s.amount / 100;
    const value = fmt(s.type === "long" ? Math.round(diff) : diff);
    const description = gap < 1e-9 ? "כל הקרנות שנבחרו דיווחו על אותו שיעור." : "השיעור הגבוה ביותר: " + tied(high) + " · הנמוך ביותר: " + tied(low);
    return '<div class="delta"><div><small>הפער בין הקרנות שנבחרו</small><b>' + ltr(shown(gap)) + " נקודות אחוז</b></div>" + (s.amount ? "<div><small>פער להמחשה</small><b>" + ltr(value + " ₪") + "</b></div>" : "") + '<div class="range">' + description + "</div></div>";
}

function results() {
    const fs = sorted(), v = fs.map(rate), max = Math.max(.001, ...v.map(Math.abs)), gap = Math.max(...v) - Math.min(...v);
    let h = "<h1>" + (s.type === "year" ? "איזון אקטוארי בקרנות" : s.type === "long" ? "תשואה דמוגרפית מצטברת" : "תשואה דמוגרפית חלקית") + '</h1><p class="printline">' + period() + (s.amount ? " · " + fmt(s.amount) + " ₪" : "") + "</p>";
    s.tab !== 2 && (h += summary(fs, v, gap));
    h += '<div class="tabs">' + [ "טבלה", "גרף", "לפי שנה" ].map((t, i) => (1, s.type === "recent") && i === 2 ? "" : btn("tab:" + i, t, "", pressed(i === s.tab))).join("") + "</div>";
    if (s.tab === 0) h += "<table><thead><tr><th>קרן</th><th>" + btn("sort", (s.type === "long" ? "מצטבר" : "שיעור") + " " + (s.sort === 1 ? "▴" : "▾"), "sort", 'aria-label="היפוך סדר המיון"') + "</th><th>" + (s.amount ? "שינוי" : "דיווח") + "</th></tr></thead><tbody>" + fs.map(f => "<tr><td>" + btn("detail:" + f, names[f] + "", "detail") + '</td><td class="' + (rate(f) > 0 ? "pos" : rate(f) < 0 ? "neg" : "") + '">' + ltr(pct(rate(f))) + "</td><td>" + (s.amount ? money(rate(f) * s.amount / 100) : btn("detail:" + f, "פרטים", "text")) + "</td></tr>").join("") + "</tbody></table><small>לחצו על שם קרן לפירוט ולמקור הנתון.</small>"; else if (s.tab === 1) h += '<div class="bars">' + fs.map(f => {
        let n = rate(f), w = Math.abs(n) / max * 50;
        return "<div>" + btn("detail:" + f, names[f], "detail") + "<b>" + ltr(pct(n)) + '</b><div class="bar "><i style="width:' + w + "%;left:" + (n < 0 ? 50 - w : 50) + "%;background:" + (n < 0 ? "#ce706b" : "#339377") + '"></i></div></div>';
    }).join("") + "</div><small>האפס במרכז. עודף מימין וגירעון משמאל.</small>"; else {
        h += '<p class="meta">' + (s.type === "long" ? "פירוט שנתי לתקופה שבחרתם." : "איזון מדווח בכל שנה זמינה בין 2022 ל־2025.") + " מקף מציין נתון חסר.</p>" + (fs.length > 2 ? '<small class="swipe">גללו לצדדים כדי לראות את כל הקרנות</small>' : "") + '<div class="matrix" tabindex="0"><table><thead><tr><th>שנה</th>' + fs.map(f => "<th>" + names[f] + "</th>").join("") + "</tr></thead><tbody>";
        const keys = yearsList();
        for (const k of keys) {
            let vals = fs.map(f => s.type === "year" ? annual[f][k - 2022] : rows[f][1][k - 2011]);
            if (vals.every(n => n == null)) continue;
            h += '<tr class="' + (s.type === "year" && k === s.year ? "highlight" : "") + '"><td>' + k + "</td>" + vals.map((n, i) => "<td>" + (n == null ? "—" : safeLink(src(fs[i], k), ltr(pct(n)))) + "</td>").join("") + "</tr>";
        }
        h += "</tbody></table></div>";
    }
    s.tab !== 2 && (h += '<p class="meta">' + (s.type === "long" ? "האומדן מחושב בריבית דריבית מהשיעורים השנתיים, ללא תשואת השקעות. הסכומים מעוגלים לשקל." : s.type === "recent" ? "תשעה חודשים בלבד. אין כאן חישוב לשנה מלאה." : "השינוי מתייחס לאיזון בקרן בלבד, ללא תשואת השקעות.") + "</p>");
    return h + '<div class="actions">' + btn("csv", ic("sheet") + "CSV") + btn("print", ic("print") + "הדפסה / PDF") + btn("sources", "מקורות וחישוב") + "</div>" + dock(btn("reset", "השוואה חדשה", "primary"));
}

function explain() {
    return "<h2>" + title + "</h2><p>השיעור השנתי מתייחס לעמיתים חוסכים בקרן מקיפה. הוא משקף עודף או גירעון ביטוחי. לפי " + safeLink("https://pensyanet.cma.gov.il/Home/Concepts", "פנסיה־נט") + ", התשואה הדמוגרפית היא קירוב ולכן מוצגת בנפרד.</p><p>בהמחשה מכפילים יתרה התחלתית בשיעור השינוי, ללא תנועות בחשבון. בסדרה ההיסטורית כופלים את מקדמי השינוי השנתיים ומחסרים 1. לא מצרפים תקופה חלקית לשנים מלאות.</p><p>הפער הוא ההפרש בין הקצוות בקבוצת הקרנות שבחרתם. החישוב נעשה לפני עיגול. הנתונים אינם מתעדכנים בזמן אמת.</p>";
}

function details(f) {
    let out = "<h3>" + names[f] + " · " + ltr(pct(rate(f))) + "</h3>";
    0;
    s.type === "year" ? out += "<p>" + safeLink(src(f), s.year + " · " + (f >= 2 && f <= 6 ? "טבלת ההשוואה של הפניקס" : "דוח הקרן")) + "</p>" : s.type === "recent" ? out += "<p>" + safeLink(short, "תשקיף · ינואר עד ספטמבר 2026") + "</p>" : out += "<p>" + safeLink(demo, "סדרת התשואה הדמוגרפית") + (f === 7 ? " · לשנת 2025 השתמשנו בנתון " + ltr("−0.06%") + " לפי " + safeLink(short, "תשקיף") + " ו" + safeLink(refs[7][3], "דוח מור") + "." : "") + "</p>";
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
        let push = (name, p, n, r, url) => arr.push([ names[f], name, p, r, n == null ? "" : Number(shown(n)), s.tab === 2 ? "" : s.amount || "", n != null && s.amount && s.tab !== 2 ? (n * s.amount / 100).toFixed(s.type === "long" ? 0 : 2) : "", url ]);
        if (s.tab === 2) {
            0;
            (s.type === "year" ? annual[f] : rows[f][1]).forEach((n, i) => {
                let y = i + (s.type === "year" ? 2022 : 2011);
                n != null && yearsList().includes(y) && push(s.type === "year" ? "איזון אקטוארי" : "תשואה דמוגרפית", y === 2022 && f >= 7 ? "2022 חלקית" : y, n, "", src(f, y));
            });
        } else push(right(), period(), rate(f), "", s.type === "long" && f === 7 ? demo + " ; " + short : src(f));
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

function render(stay = !1) {
    $("label").textContent = title;
    let body = s.step === 0 ? balance() : s.step === 1 ? funds() : s.step === 2 ? amount() : results();
    $("app").innerHTML = trail() + '<div class="layout stage' + s.step + '"><section class="' + (stay ? "" : "enter") + '">' + context() + body + "</section>" + aside() + '</div><div class="other"><a href="/seeld-tools">למרכז הכלים של שילד</a></div>';
    if (!stay) {
        let h = document.querySelector("h1");
        h.tabIndex = -1;
        h.focus({
            preventScroll: !0
        });
        window.scrollTo(0, 0);
    }
    persist();
}

function readAmount() {
    let v = $("amount").value.replace(/[, ₪]/g, "");
    let ok = /^\d{0,9}$/.test(v) && (!v || Number(v) > 0);
    $("error").textContent = ok ? "" : "הזינו סכום שלם בין 1 ל־999,999,999 ₪ או השאירו את השדה ריק.";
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
    e.target.id === "amount" && readAmount();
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

      case "annual":
      case "quick":
        s.type = "year";
        s.year = n || 2025;
        select(op === "quick");
        return;

      case "recent":
        s.type = "recent";
        select();
        return;

      case "history":
        s.years = n;
        s.type = "long";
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
        modal(explain() + "" + sorted().map(details).join(""));
        return;

      case "print":
        window.print();
        return;

      case "reset":
        s = preset();
        history.pushState(s, "", location.pathname);
        render();
        return;
    }
    render(!0);
    document.querySelector('[data-do="' + b.dataset.do + '"]')?.focus({
        preventScroll: !0
    });
};

render();
