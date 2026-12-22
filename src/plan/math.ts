import type { Metric, Point, Result } from "./engine";

type Values = Record<string, number>;
const currency = "₪";
const months = "חודשים";
const metric = (label: string, value: number, unit = currency): Metric => ({ label, value, unit });
const percent = (label: string, value: number) => metric(label, value * 100, "%");

// Rates in the public form are annual percentages, internal rates are periodic decimals.
// log1p/expm1 avoid loss of precision for very small nonzero rates.
function monthlyRate(rate: number, basis: number) {
  return basis === 1 ? Math.expm1(Math.log1p(rate / 100) / 12) : rate / 1200;
}
const growth = (r: number, n: number) => Math.exp(n * Math.log1p(r));
const accumulated = (r: number, n: number, due = 0) =>
  r === 0 ? n : Math.expm1(n * Math.log1p(r)) / r * (1 + due * r);
const discounted = (r: number, n: number, due = 0) =>
  r === 0 ? n : -Math.expm1(-n * Math.log1p(r)) / r * (1 + due * r);
const future = (capital: number, monthly: number, r: number, n: number, due = 0) =>
  capital * growth(r, n) + monthly * accumulated(r, n, due);
const paymentFor = (capital: number, target: number, r: number, n: number, due = 0) =>
  Math.max(0, (target - capital * growth(r, n)) / accumulated(r, n, due));

// Plot whole, evenly sampled periods and retain the exact endpoints.
// Full monthly tables are computed separately and are never downsampled.
function timeline(n: number, y: (m: number) => number, alt?: (m: number) => number): Point[] {
  const stepCount = Math.min(n, 60);
  return Array.from({ length: stepCount + 1 }, (_, i) => {
    const x = stepCount ? Math.round(n * i / stepCount) : 0;
    return alt ? { x, y: y(x), alt: alt(x) } : { x, y: y(x) };
  });
}

function projection(id: string, v: Values, r: number, n: number): Result {
  const { due, target } = v;
  const capital = id === "deposit" ? target / growth(r, n) : v.capital;
  const monthly = id === "deposit" ? 0 : id === "goal" ? paymentFor(capital, target, r, n, due) : v.monthly;
  const balance = (m: number) => future(capital, monthly, r, m, due);
  const paid = (m: number) => capital + monthly * m;
  const final = balance(n);
  const primary = id === "deposit" ? metric("הפקדה נדרשת היום", capital)
    : id === "goal" ? metric("הפקדה חודשית נדרשת", monthly)
    : metric("יתרה בסוף התקופה", final);
  return {
    metrics: [
      primary,
      id === "future" ? metric("סך ההפקדות וההון ההתחלתי", paid(n)) : metric("יתרה בסיום", final),
      metric("רווח או הפסד מצטבר", final - paid(n)),
    ],
    series: timeline(n, balance, paid), line: "יתרת החיסכון", altLine: "סך ההפקדות", xLabel: months, unit: currency,
    explanation: id === "goal" && monthly === 0 ? "בהנחות שבחרתם, ההון ההתחלתי מספיק כדי להגיע ליעד." : undefined,
  };
}

function fees(v: Values, r: number, n: number): Result {
  // Applying the monthly factor twelve times deducts exactly the stated annual cost
  // from the annual pre-fee growth factor. Deposit fees never apply to opening capital.
  const scenario = (cost: number, depositFee: number) => {
    const netRate = Math.expm1(Math.log1p(r) + Math.log1p(-cost / 100) / 12);
    return (m: number) => future(v.capital, v.monthly * (1 - depositFee / 100), netRate, m, v.due);
  };
  const a = scenario(v.a, v.da), b = scenario(v.b, v.db);
  const diff = a(n) - b(n);
  return {
    metrics: [
      metric("פער ביתרה בין המסלולים", Math.abs(diff)), metric("יתרה במסלול א׳", a(n)), metric("יתרה במסלול ב׳", b(n)),
    ],
    series: timeline(n, a, b), line: "מסלול א׳", altLine: "מסלול ב׳", xLabel: months, unit: currency,
    explanation: Math.abs(diff) < 0.005 ? "לשני המסלולים אותה יתרה עד לרמת האגורה."
      : "בהנחות שבחרתם היתרה הגבוהה יותר היא במסלול " + (diff > 0 ? "א׳." : "ב׳."),
  };
}

function loan(id: string, v: Values, r: number, n: number): Result {
  const factor = discounted(r, n);
  const principal = id === "loan" ? v.monthly * factor : v.capital;
  const payment = id === "loan" ? v.monthly : principal / factor;
  // Use the PV of remaining payments instead of subtracting large grown amounts near maturity.
  const balance = (m: number) => m === 0 ? principal : payment * discounted(r, n - m);
  const rows = Array.from({ length: n }, (_, i) => {
    const interest = balance(i) * r;
    return [i + 1, payment, payment - interest, interest, balance(i + 1)];
  });
  return {
    metrics: [
      id === "loan" ? metric("סכום הלוואה משוער", principal) : metric("החזר חודשי", payment),
      metric("סך הריבית", rows.reduce((sum, row) => sum + row[3], 0)), metric("סך התשלומים", payment * n),
    ],
    schedule: { columns: ["חודש", "תשלום", "קרן", "ריבית", "יתרה"], rows },
    series: timeline(n, balance), line: "יתרת ההלוואה", xLabel: months, unit: currency,
  };
}

function conversion(v: Values): Result {
  const n = v.periods;
  const r = v.basis === 0 ? v.rate / 100 / n : Math.expm1(Math.log1p(v.rate / 100) / n);
  const effective = (m: number) => Math.expm1(m * Math.log1p(r)) * 100;
  return {
    metrics: [
      v.basis === 0 ? metric("ריבית שנתית אפקטיבית", effective(n), "%") : percent("ריבית שנתית נומינלית", r * n),
      percent("ריבית לתקופה אחת", r), metric("מספר צבירות בשנה", n, "צבירות"),
    ],
    series: timeline(n, effective, m => m * r * 100), line: "ריבית מצטברת", altLine: "ריבית פשוטה",
    xLabel: "תקופות", unit: "%",
  };
}

function income(id: string, v: Values, r: number, n: number): Result {
  const factor = discounted(r, n, v.due);
  const monthly = id === "annuity" ? v.capital / factor : v.monthly;
  const capital = id === "annuity" ? v.capital : monthly * factor;
  const pv = (m: number) => monthly * discounted(r, m, v.due);
  if (id === "present-value") {
    return {
      metrics: [metric("ערך התשלומים היום", capital), metric("סך התשלומים", monthly * n), metric("הפרש בגין היוון", monthly * n - capital)],
      series: timeline(n, pv, m => monthly * m), line: "שווי מצטבר היום", altLine: "סך התשלומים",
      xLabel: "מספר תשלומים", unit: currency,
    };
  }
  return {
    metrics: [
      id === "annuity" ? metric("משיכה חודשית", monthly) : metric("הון דרוש היום", capital),
      metric("סך המשיכות", monthly * n), metric("רווח או הפסד מצטבר", monthly * n - capital),
    ],
    series: timeline(n, m => m === 0 ? capital : pv(n - m)),
    line: "יתרה אחרי משיכות", xLabel: months, unit: currency,
  };
}

// Detect an exact annuity by inverting the payment formula. For long horizons,
// a one-ulp error compounded forward can otherwise invent a last-month shortfall.
function fundedTerm(capital: number, payment: number, r: number, due: number, horizon: number) {
  if (!capital || !payment) return 0;
  const share = capital * r / (payment * (1 + due * r));
  if (share >= 1) return 0;
  const term = Math.round(r ? -Math.log1p(-share) / Math.log1p(r) : capital / payment);
  if (term < 1 || term > horizon) return 0;
  const cost = payment * discounted(r, term, due);
  return Math.abs(cost - capital) <= 2 * Number.EPSILON * capital ? term : 0;
}

function withdrawals(id: string, v: Values, r: number, n: number): Result {
  const { capital, monthly, due } = v;
  const duration = id === "run-out";
  const horizon = duration ? 1200 : n;
  const exact = fundedTerm(capital, monthly, r, due, horizon);
  const balances = [capital];
  const rows: number[][] = [];
  let total = 0;
  let shortfall = 0;
  for (let m = 1; m <= horizon; m++) {
    const opening = balances[m - 1];
    const available = due ? opening : opening * (1 + r);
    const paid = m <= exact ? monthly : Math.min(monthly, available);
    if (!shortfall && paid < monthly) shortfall = m;
    const closing = m <= exact ? monthly * discounted(r, exact - m, due) : (available - paid) * (1 + due * r);
    balances.push(closing);
    total += paid;
    rows.push([m, opening, paid, closing + paid - opening, closing]);
    if (duration && !closing) break;
  }
  const last = rows.length, remaining = balances[last];
  const full = shortfall ? shortfall - 1 : last;
  const message = shortfall ? "בחודש " + shortfall + " היתרה אינה מספיקה למשיכה מלאה."
    : monthly === 0 ? "לא תוכננו משיכות בתקופה זו."
    : remaining === 0 ? "היתרה נגמרת בדיוק בתום התקופה."
    : duration ? "הכסף לא אזל במהלך 100 שנות ההדמיה. התוצאה מוגבלת לתקופה זו."
    : "היתרה מספיקה לכל המשיכות המתוכננות.";
  return {
    metrics: duration
      ? [metric("חודשי משיכה מלאים בטווח הבדיקה", full, months),
        metric("סך המשיכות", total), metric("יתרה בסוף ההדמיה", remaining)]
      : [metric("יתרה בסוף התקופה", remaining), metric("סך המשיכות", total), metric("סכום שלא היה זמין למשיכה", Math.max(0, monthly * n - total))],
    schedule: { columns: ["חודש", "יתרת פתיחה", "משיכה", "רווח או הפסד", "יתרת סיום"], rows },
    series: timeline(last, m => balances[m]), line: "יתרת החיסכון", xLabel: months, unit: currency,
    explanation: message,
  };
}

function retirement(v: Values, r: number, n: number): Result {
  const length = Math.round(v.withdrawYears * 12);
  const target = v.monthly * discounted(r, length);
  const payment = paymentFor(v.capital, target, r, n);
  const saved = (m: number) => future(v.capital, payment, r, m);
  const excess = payment === 0 ? Math.max(0, saved(n) - target) : 0;
  const remaining = (m: number) => v.monthly * discounted(r, length - m) + excess * growth(r, m);
  const series = [...timeline(n, saved), ...timeline(length, remaining).slice(1).map(p => ({ ...p, x: p.x + n }))];
  return {
    metrics: [metric("הפקדה חודשית עד הפרישה", payment), metric("הון נדרש בפרישה", target), metric("יתרה בסוף המשיכות", remaining(length))],
    series, line: "חיסכון לפני ואחרי הפרישה", xLabel: months, unit: currency,
    explanation: "ההפקדות מסתיימות בחודש " + n + " ולאחריו מתחילות המשיכות.",
  };
}

function alternatives(v: Values, r: number, n: number): Result {
  // Payment one occurs at delay + 1. Only payments within the common horizon count.
  const variant = (lump: number, pay: number, delay: number) =>
    (m: number) => lump + pay * discounted(r, Math.max(0, m - delay)) / growth(r, delay);
  const a = variant(v.a0, v.a, v.ad), b = variant(v.b0, v.b, v.bd);
  return {
    metrics: [metric("הפרש בשווי היום, א׳ פחות ב׳", a(n) - b(n)), metric("חלופה א׳", a(n)), metric("חלופה ב׳", b(n))],
    series: timeline(n, a, b), line: "שווי חלופה א׳ היום", altLine: "שווי חלופה ב׳ היום", xLabel: months, unit: currency,
    explanation: v.ad >= n || v.bd >= n ? "בחישוב חלופה שנדחית לכל התקופה נכלל רק הסכום המיידי." : "הגרף מציג את השווי היום של כל הסכומים שיתקבלו עד כל מועד.",
  };
}

function conversionFactor(id: string, v: Values): Result {
  const pension = id === "pension";
  const amount = (factor: number) => pension ? v.capital / factor : v.monthly * factor;
  const label = pension ? "קצבה חודשית משוערת" : "צבירה נדרשת";
  const lower = Math.max(1, v.factor * 9 / 10), upper = Math.min(5000, v.factor * 11 / 10);
  const series = [lower, v.factor, upper].filter((x, i, all) => !i || all[i - 1] !== x).map(x => ({ x, y: amount(x) }));
  return {
    metrics: [metric(label, amount(v.factor)), metric("מקדם המרה", v.factor, ""),
      pension ? metric("צבירה", v.capital) : metric("קצבת יעד", v.monthly)],
    series, line: label, xLabel: "מקדם המרה", unit: currency,
    explanation: "הגרף מראה כיצד התוצאה משתנה עם המקדם בלבד. המקדמים להשוואה הם להמחשה.",
  };
}

// Israel Tax Authority, 161d guide for 2026, pp. 3–7 and 10–12.
// Only accept offsets already attributed and indexed by a professional. Do not derive eligibility.
function exemption(v: Values): Result {
  if (v.year !== 2026) throw new Error("ההדמיה זמינה רק למי שהגיעו לגיל הזכאות בשנת 2026.");
  if (v.eligible !== 1 || v.verified !== 1) {
    throw new Error("נדרשים אימות תנאי ההדמיה ובדיקה מקצועית של הסכומים לפני החישוב.");
  }
  const ceiling = 9430;
  const multiplier = 180;
  const basket = ceiling * multiplier * 575 / 1000;
  // Tax-free grants can reduce the basic 35% exemption only. A tax-free commutation
  // reduces the remaining basket, including the additional exemption.
  const offset = Math.min(v.grants * 135 / 100, ceiling * multiplier * 35 / 100);
  if (v.commutation > basket - offset + 1e-7) {
    throw new Error("סכום ההיוון גבוה מיתרת סל הפטור לאחר קיזוז המענקים. יש לבדוק את הנתונים.");
  }
  const remaining = Math.max(0, basket - offset - v.commutation);
  const limit = remaining / multiplier;
  const exempt = Math.min(v.pension, limit);
  const series = [...new Set([0, limit, v.pension, Math.max(limit, v.pension) * 1.25])]
    .sort((a, b) => a - b).map(x => ({ x, y: Math.min(x, limit), alt: Math.max(0, x - limit) }));
  return {
    metrics: [
      metric("קצבה פטורה לחודש", exempt),
      metric("קצבה חייבת לפני חישוב מס", v.pension - exempt),
      metric("יתרת סל הפטור", remaining),
    ],
    series, line: "חלק פטור", altLine: "חלק חייב", xLabel: "קצבה מזכה בשקלים", unit: currency,
    explanation: "סל הפטור לשנת 2026 הוא 976,005 ₪ לפי תקרה של 9,430 ₪, שיעור של 57.5% ומכפיל 180. "
      + "קיזוז המענקים מוגבל לרכיב הבסיסי של 35%. לאחר הפחתת ההיוון, היתרה מחולקת ב־180 ומוגבלת לגובה הקצבה.",
  };
}

function indexed(v: Values): Result {
  const multiplier = v.end / v.base;
  const initial = v.capital * multiplier;
  const interest = Math.expm1(v.years * Math.log1p(v.rate / 100));
  const amount = initial * (1 + interest);
  return {
    metrics: [metric("סכום צמוד כולל ריבית", amount), metric("קרן צמודה", initial), metric("סכום הריבית", initial * interest)],
    series: [{ x: 0, y: v.capital, alt: v.capital }, { x: v.years, y: amount, alt: initial }],
    line: "מדד וריבית", altLine: "מדד בלבד", xLabel: "שנים", unit: currency,
    explanation: "ההשוואה מתייחסת לשני המועדים שהזנתם בלבד. אין נתוני מדד לתקופת הביניים.",
  };
}

function capitalTax(v: Values): Result {
  const basis = v.capital * (v.mode === 1 ? v.index : 1);
  const gain = Math.max(0, v.target - basis);
  const tax = gain * v.rate / 100;
  // Include the exact change in slope at the adjusted basis and the actual entered sale price.
  const end = Math.max(1, v.target * 1.25, basis * 1.25);
  const series = [...new Set([0, basis, v.target, end])].sort((a, b) => a - b)
    .map(x => ({ x, y: x - Math.max(0, x - basis) * v.rate / 100, alt: x }));
  return {
    metrics: [metric("תמורה לאחר המס המשוער", v.target - tax), metric("מס בהדמיה", tax), metric("רווח לחישוב המס", gain)],
    series, line: "אחרי מס", altLine: "לפני מס", xLabel: "תמורת המכירה בשקלים", unit: currency,
    explanation: v.target < basis ? "התמורה נמוכה מבסיס העלות. לא חושב מס או החזר בהדמיה." : undefined,
  };
}

function compute(id: string, v: Values): Result {
  const n = Math.round((v.years ?? 0) * 12);
  const r = monthlyRate(v.rate ?? 0, v.basis);
  switch (id) {
    case "future":
    case "goal":
    case "deposit": return projection(id, v, r, n);
    case "implied": {
      const delta = Math.log(v.target / v.capital);
      const annual = Math.expm1(delta * 12 / n);
      return {
        metrics: [percent("תשואה שנתית אפקטיבית", annual), percent("תשואה לכל התקופה", Math.expm1(delta)), metric("שינוי ביתרה", v.target - v.capital)],
        series: timeline(n, m => v.capital * Math.exp(m * delta / n)), line: "יתרה בקצב קבוע", xLabel: months, unit: currency,
      };
    }
    case "fees": return fees(v, r, n);
    case "mortgage":
    case "loan": return loan(id, v, r, n);
    case "effective": return conversion(v);
    case "annuity":
    case "present":
    case "present-value": return income(id, v, r, n);
    case "run-out":
    case "withdrawals": return withdrawals(id, v, r, n);
    case "retire-goal": return retirement(v, r, n);
    case "pension":
    case "lump": return conversionFactor(id, v);
    case "now-later": return alternatives(v, r, n);
    case "exemption": return exemption(v);
    case "index": return indexed(v);
    case "capital-tax": return capitalTax(v);
    default: throw new Error("המחשבון המבוקש אינו קיים.");
  }
}

export function evaluate(id: string, inputs: Values): Result {
  const result = compute(id, inputs);
  const invalid = (value: number) => !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER;
  if (result.metrics.some(m => invalid(m.value)) ||
      result.series.some(p => invalid(p.x) || invalid(p.y) || (p.alt !== undefined && invalid(p.alt))) ||
      result.schedule?.rows.some(row => row.some(invalid))) {
    throw new Error("התוצאה גדולה מדי לחישוב מדויק. נסו לקצר את התקופה או לבדוק את הסכומים והריבית.");
  }
  return result;
}
