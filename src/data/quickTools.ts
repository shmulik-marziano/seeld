// Keep the directory and direct calculator routes on one set of public IDs.
export const quickTools = [
  { value: "mortgage", label: "משכנתא", title: "מחשבון משכנתא", lede: "מה יהיה ההחזר החודשי וכמה ריבית תשלמו לאורך התקופה?" },
  { value: "pension", label: "פנסיה", title: "מחשבון פנסיה", lede: "איזו קצבה חודשית צפויה לכם לפי החיסכון וההפקדות שלכם?" },
  { value: "savings", label: "חיסכון", title: "מחשבון חיסכון", lede: "כמה יצטבר מההפקדות שלכם עם ריבית דריבית?" },
  { value: "goal", label: "יעד חיסכון", title: "מחשבון יעד כלכלי", lede: "כמה צריך להפקיד בכל חודש כדי להגיע ליעד שלכם בפרישה?" },
  { value: "compare", label: "מסלולים", title: "השוואת מסלולי השקעה", lede: "איך תשואות שונות עשויות להשפיע על אותו סכום לאורך זמן?" },
  { value: "income-tax", label: "מס הכנסה", title: "מחשבון מס הכנסה", lede: "כמה מס תשלמו על השכר לפי מדרגות המס ונקודות הזיכוי לשנת 2026?" },
  { value: "life-insurance", label: "ביטוח חיים", title: "מחשבון ביטוח חיים", lede: "כמה כיסוי המשפחה שלכם צריכה אחרי שקלול החובות והחיסכון הקיים?" },
  { value: "car-insurance", label: "ביטוח רכב", title: "מחשבון ביטוח רכב", lede: "מה טווח המחירים המשוער לפי הנהגים, הרכב וסוג הכיסוי?" },
] as const;

export type QuickToolId = (typeof quickTools)[number]["value"];
