#!/usr/bin/env python3
"""Official figures for the quarterly market review (seeld.co.il/review).

    python3 scripts/review/quarter_data.py 2026Q4            # a quarter
    python3 scripts/review/quarter_data.py 2026-11           # a single month

Sources, all public and without a key:
  provident funds  data.gov.il, "gemelnet" (Capital Market Authority)
  dollar, interest edge.boi.gov.il (Bank of Israel)
  inflation        api.cbs.gov.il (Central Bureau of Statistics)
  indices          Yahoo Finance closing prices; Tel Aviv Banks is not served there and is taken by hand
                   from the TASE monthly review

Fund averages: gemel and hishtalmut funds open to the general public, without self-managed (IRA) and
sick-pay funds. Each fund's months are compounded, then weighted by its assets at the end of the period.
Returns are nominal and before management fees, as Gemel Net publishes them.
"""
import calendar, csv, datetime as dt, io, json, re, sys, urllib.parse, urllib.request

GEMEL = "a30dcbea-a1d2-482c-ae29-8f781f5025fb"
TRACKS = {
    "general": ("כללי", "כללי"),
    "equity": ("מתמחים בניהול אקטיבי", "מניות"),
    "sp500_ils": ("עוקבי מדדים", "עוקב מדד s&p 500"),
}
CLASSES = ("תגמולים ואישית לפיצויים", "קרנות השתלמות")
INDICES = {"TA-35": "TA35.TA", "TA-90": "TA90.TA", "TA-125": "^TA125.TA", "S&P 500": "^GSPC", "Nasdaq": "^IXIC",
           "Dow Jones": "^DJI", "STOXX 600": "^STOXX", "Nikkei 225": "^N225", "Hang Seng": "^HSI"}


def fetch(url):
    # Yahoo refuses the default agent; the Central Bureau of Statistics drops browser-like ones
    agent = "Mozilla/5.0" if "yahoo" in url else "curl/8.5.0"
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": agent}), timeout=60) as r:
                return r.read().decode("utf-8")
        except OSError:
            if attempt == 2:
                raise


def period(arg):
    m = re.fullmatch(r"(\d{4})(?:Q([1-4])|-(\d{2}))", arg)
    if not m:
        sys.exit(__doc__)
    year = int(m[1])
    months = [int(m[2]) * 3 - 2 + i for i in range(3)] if m[2] else [int(m[3])]
    last = dt.date(year, months[-1], calendar.monthrange(year, months[-1])[1])
    return year, months, dt.date(year, months[0], 1) - dt.timedelta(days=1), last


def month_funds(year, month):
    q = urllib.parse.urlencode({"resource_id": GEMEL, "limit": 5000, "filters": json.dumps({"REPORT_PERIOD": year * 100 + month})})
    return json.loads(fetch("https://data.gov.il/api/3/action/datastore_search?" + q))["result"]["records"]


def num(v):
    return None if v in (None, "") else float(v)


def funds(year, months):
    data = {m: month_funds(year, m) for m in months}
    before = month_funds(*((year, months[0] - 1) if months[0] > 1 else (year - 1, 12)))
    counts = {m: len(r) for m, r in data.items()}
    if not counts[months[-1]] or counts[months[-1]] < 0.95 * len(before):
        sys.exit(f"INCOMPLETE: Gemel Net has {counts} funds, {len(before)} in the month before. Do not publish; try again in a few days.")
    monthly = {(r["FUND_ID"], m): num(r["MONTHLY_YIELD"]) for m, rs in data.items() for r in rs}
    out = {"funds_reported": counts}
    for name, key in TRACKS.items():
        rows = []
        for r in data[months[-1]]:
            if (r["SPECIALIZATION"], r["SUB_SPECIALIZATION"]) != key or r["FUND_CLASSIFICATION"] not in CLASSES:
                continue
            if r["TARGET_POPULATION"] != "כלל האוכלוסיה" or re.search("ניהול אישי|IRA|מחלה", r["FUND_NAME"]):
                continue
            ys = [monthly.get((r["FUND_ID"], m)) for m in months]
            if None in ys or not num(r["TOTAL_ASSETS"]):
                continue
            total = 1.0
            for y in ys:
                total *= 1 + y / 100
            rows.append((num(r["TOTAL_ASSETS"]), (total - 1) * 100, num(r["YEAR_TO_DATE_YIELD"])))

        def average(i):
            use = [r for r in rows if r[i] is not None]
            return round(sum(r[0] * r[i] for r in use) / sum(r[0] for r in use), 2)

        out[name] = {"funds": len(rows), "assets_bn": round(sum(r[0] for r in rows) / 1000, 1), "period": average(1),
                     "year_to_date": average(2), "lowest": round(min(r[1] for r in rows), 2), "highest": round(max(r[1] for r in rows), 2)}
    return out


def boi(path, start, end):
    url = f"https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/{path}?startperiod={start}&endperiod={end}&format=csv"
    return {r["TIME_PERIOD"]: float(r["OBS_VALUE"]) for r in csv.DictReader(io.StringIO(fetch(url)))}


def change(series, start, end, year):
    def at(day):
        days = [d for d in series if d <= day.isoformat()]
        return max(days) if days else None
    a, b, y = at(start), at(end), at(dt.date(year - 1, 12, 31))
    return {"from": [a, round(series[a], 3)], "to": [b, round(series[b], 3)], "period": round((series[b] / series[a] - 1) * 100, 2),
            "year_to_date": round((series[b] / series[y] - 1) * 100, 2) if y else None}


def index(symbol, year, end):
    t0 = calendar.timegm((year - 1, 12, 20, 0, 0, 0)); t1 = calendar.timegm((end + dt.timedelta(days=2)).timetuple())
    r = json.loads(fetch(f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(symbol)}?period1={t0}&period2={t1}&interval=1d"))["chart"]["result"][0]
    offset = r["meta"]["gmtoffset"]
    return {dt.datetime.fromtimestamp(t + offset, dt.timezone.utc).date().isoformat(): c
            for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c}


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    year, months, start, end = period(sys.argv[1])
    out = {"period": [str(start), str(end)], "funds": funds(year, months)}
    out["usd_ils"] = change(boi("EXR/1.0/RER_USD_ILS", dt.date(year - 1, 12, 20), end), start, end, year)
    rate = boi("BR/1.0/MNT_RIB_BOI_D", start, end)
    out["boi_rate"] = {"start": rate[min(rate)], "end": rate[max(rate)]}
    cpi = json.loads(fetch("https://api.cbs.gov.il/index/data/price?id=120010&format=json&download=false&last=24"))["month"][0]["date"]
    out["cpi"] = [{"month": f"{c['year']}-{c['month']:02d}", "monthly": c["percent"], "yearly": c["percentYear"]}
                  for c in cpi if c["year"] == year and c["month"] in months][::-1]
    out["indices"] = {}
    for name, symbol in INDICES.items():
        try:
            out["indices"][name] = change(index(symbol, year, end), start, end, year)
        except Exception as e:  # one missing index must not hide the rest; the reader sees the gap
            out["indices"][name] = f"MISSING, take from the exchange's own site ({type(e).__name__})"
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
