import { describe, expect, it } from "vitest";
import { draftKey, fresh, parseWorkspace, sheetMetrics, STORAGE_KEY, type Scenario } from "../plan/storage";

const roundTrip = (backup: unknown) => parseWorkspace(JSON.stringify(backup));
const date = "2026-12-20T12:00:00.000Z";
const folders = [{ id: "one", name: "כללי" }, { id: "two", name: "נוסף", age: 26 }];
const data = { capital: 1200, monthly: 100, years: 1, rate: 0 };
const future = { ...data, basis: 0, due: 0 };
const scenario: Scenario = {
  id: "s1", date, caseId: "one", title: "בדיקה", tool: "future", inputs: future,
  metrics: [{ label: "ערך שיוחלף", value: 0, unit: "₪" }],
};
const stored = { ...fresh(), cases: folders, saved: [scenario] };
const oldEntry = {
  id: "s1", date, caseId: "one", title: "חלופה", tool: "calc/future",
  inputs: { ...data, target: 2400 }, summary: "חישוב קודם", value: 2400,
};
const old = { cases: folders, saved: [oldEntry], compact: false, favorites: ["future", "mortgage", "salary"] };
const row = { year: 2026, employee: null, employer: 0, severance: 100, source: "", confirmed: false };

describe("SeelD Plan · workspace", () => {
  it("starts empty without persisting or reading another browser session", () => {
    expect(STORAGE_KEY).toBe("seeld-plan-native-v3");
    const a = fresh();
    expect(a).toEqual({ version: 3, caseId: "", cases: [], saved: [], drafts: {}, favorites: [] });
    expect(roundTrip(a)).toEqual(a);
    a.cases.push(folders[0]);
    expect(fresh().cases).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("isolates anonymous drafts, individual cases and individual tools", () => {
    const drafts = {
      [draftKey("one", "future")]: { capital: "1,000", rate: "-1.", monthly: "", years: "2" },
      [draftKey("two", "future")]: { capital: "100", rate: "-" },
      [draftKey("", "future")]: { capital: 0 },
      [draftKey("one", "mortgage")]: { capital: "12." },
    };
    const state = { ...fresh(), caseId: "one", cases: folders, drafts, favorites: ["future"] };
    expect(roundTrip(state)).toEqual(state);
    expect(draftKey("a:b", "c")).not.toBe(draftKey("a", "b:c"));
    expect(() => roundTrip({ ...state, drafts: { [draftKey("three", "future")]: {} } })).toThrow();
  });

  it("recalculates saved amounts and labels instead of trusting financial results in a file", () => {
    const result = roundTrip(stored);
    expect(result.saved[0].metrics[0].value).toBeCloseTo(2400);
    expect(result.saved[0].metrics[0].label).not.toBe(scenario.metrics[0].label);
    expect(roundTrip(result)).toEqual(result);
    const inputs = { assets: 15, liquid: 10, income: 0, expenses: 10, debt: 3, goal: "תכנון משפחתי" };
    const sheet = roundTrip({ ...stored, saved: [{ ...scenario, tool: "financial", inputs }] });
    expect(sheet.saved[0].metrics.map(m => m.value)).toEqual([12, -10, 10]);
    expect(sheetMetrics("self", { income: 1000, deposit: 50, months: 6 }).map(m => m.value)).toEqual([300, 6000, 6]);
    expect(sheetMetrics("retirement", { income: 1000, capital: 80, grant: 30, retireAge: 68 }).map(m => m.value)).toEqual([1000, 80, 30, 68]);
  });

  it("keeps missing contributions distinct from zero and only counts verified complete years", () => {
    const checked = { ...row, year: 2025, employee: 150, confirmed: true, source: "מסמך" };
    const inputs = { fund: "קופה", rows: [row, checked], notes: "" };
    const state = roundTrip({ ...stored, saved: [{ ...scenario, tool: "recognized", inputs }] });
    expect(state.saved[0].inputs).toEqual(inputs);
    expect(state.saved[0].metrics.map(m => m.value)).toEqual([350, 250, 1]);
    expect(roundTrip(state)).toEqual(state);
    for (const bad of [
      { ...row, confirmed: true }, { ...row, year: 2025 }, { ...row, year: 2300 },
      { ...row, employee: "0" }, { ...row, source: [] }, { ...row, confirmed: 1 },
      { ...row, employer: {} }, { ...row, year: 2026.5 }, { ...row, hidden: 1 },
    ]) {
      expect(() => roundTrip({ ...stored, saved: [{ ...scenario, tool: "recognized", inputs: { ...inputs, rows: [bad, checked] } }] })).toThrow();
    }
  });

  it("accepts a certified balance without inventing unknown deposits, rejects unchecked conversion inputs", () => {
    const empty = { ...row, employer: null, severance: null };
    const values = { fund: "קופה", rows: [empty], certifiedBalance: 80000, factor: 200, certified: true };
    const read = (patch: object) => roundTrip({ ...stored, saved: [{ ...scenario, tool: "recognized", inputs: { ...values, ...patch } }] });
    const result = read({});
    expect(result.saved[0].metrics).toEqual([{ label: "קצבה חודשית משוערת", value: 400, unit: "₪" }]);
    expect(roundTrip(result)).toEqual(result);
    for (const patch of [{ certifiedBalance: null }, { certifiedBalance: -1 }, { certified: false }, { factor: 0 }, { factor: 5001 }, { factor: "200" }, { certified: "true" }]) {
      expect(() => read(patch)).toThrow();
    }
    const drafts = { [draftKey("", "recognized")]: { rows: [empty], certifiedBalance: "", factor: "3.", certified: false } };
    expect(roundTrip({ ...fresh(), drafts }).drafts).toEqual(drafts);
  });

  it("calculates monthly target steps in whole agorot and only for a positive surplus or a reached goal", () => {
    const values = { assets: 0.1, debt: 0, liquid: 0, income: 0.3, expenses: 0.2 };
    const read = (netTarget: unknown, income = 0.3) => roundTrip({ ...stored, saved: [{ ...scenario, tool: "financial",
      inputs: { ...values, netTarget, income } }] }).saved[0].metrics.map(m => m.value);
    expect(read(0.4)).toEqual([0.1, 0.1, 0, 0.3, 3]);
    expect(read(0.4, 0)).toEqual([0.1, -0.2, 0, 0.3]);
    expect(read(0.1, 0)).toEqual([0.1, -0.2, 0, 0, 0]);
    for (const target of [null, "", "100", -2, 1e13]) expect(() => read(target)).toThrow();
  });

  it("adds a one-time contribution once and migrates a missing extra contribution to zero", () => {
    const inputs = { year: 2026, months: 8, income: 100, deposit: 5, depositType: "פנסיה", topUp: 10 };
    const saved = { ...scenario, tool: "self", inputs };
    const result = roundTrip({ ...stored, saved: [saved] });
    expect(result.saved[0].metrics.map(m => m.value)).toEqual([50, 800, 8]);
    expect(roundTrip(result)).toEqual(result);
    const restore = (topUp?: unknown) => roundTrip({ ...stored, saved: [{ ...saved, inputs: { ...inputs, topUp } }] });
    expect(restore().saved[0].inputs.topUp).toBe(0);
    for (const bad of ["1", -2, null, {}]) expect(() => restore(bad)).toThrow();
    const drafts = { [draftKey("", "self")]: { topUp: "1." } };
    expect(roundTrip({ ...fresh(), drafts }).drafts).toEqual(drafts);
  });

  it("handles complete retirement worksheets and rejects impossible ages and tenure", () => {
    const inputs = { age: 64, retireAge: 67, salary: 0, years: 35, grant: 0, income: 10, capital: 1000, step: 4 };
    const read = (patch: object) => roundTrip({
      ...stored, saved: [{ ...scenario, tool: "retirement", inputs: { ...inputs, ...patch } }],
    });
    expect(read({}).saved[0].metrics.map(m => m.value)).toEqual([10, 1000, 0, 67]);
    for (const patch of [{ age: 17 }, { age: 68 }, { years: 50 }, { step: 6 }, { retireAge: 101 }, { grant: "" }]) {
      expect(() => read(patch)).toThrow();
    }
  });

  it("rejects malformed JSON, oversized input, unexpected records, duplicate ids and missing folders", () => {
    for (const raw of ["{", "null", "[]", "{}", "א".repeat(2_000_001)]) {
      expect(() => parseWorkspace(raw)).toThrow(/[א-ת]/);
    }
    const invalid = [
      { version: 4 }, { version: "3" }, { cases: null }, { caseId: "missing" }, { cases: Array(201).fill(folders[0]) },
      { saved: [scenario, scenario] }, { cases: [folders[0], folders[0]] }, { cases: [{ id: "one", name: " " }] },
      { cases: [{ ...folders[0], age: -1 }] }, { favorites: ["not-known"] }, { drafts: { key: {} } }, { unrecognized: true },
      { drafts: { [draftKey("", "future")]: { rate: "abc" } } }, { drafts: { [draftKey("", "financial")]: { income: [] } } },
      { drafts: { [draftKey("", "recognized")]: { rows: [row, row] } } },
    ];
    for (const bad of invalid) expect(() => roundTrip({ ...stored, ...bad })).toThrow();
  });

  it("rejects nonfinite numbers, incomplete saved inputs and unsafe dynamic keys", () => {
    for (const bad of [
      { caseId: "missing" }, { tool: "calc/future" }, { tool: "__proto__" }, { date: "abc" },
      { inputs: { ...future, rate: "" } }, { inputs: { ...future, monthly: -1 } },
      { inputs: { ...future, years: 5000 } }, { inputs: { ...future, capital: null } },
      { inputs: { ...future, due: 5 } }, { inputs: { ...future, capital: {} } },
      { inputs: { ...future, basis: undefined } }, { inputs: { ...future, constructor: {} } },
      { metrics: [{ label: "ניסיון", value: "55", unit: "₪" }] }, { metrics: [] },
    ]) expect(() => roundTrip({ ...stored, saved: [{ ...scenario, ...bad }] })).toThrow();
    expect(() => parseWorkspace(JSON.stringify(stored).replace('"rate":0', '"rate":1e999'))).toThrow();
    expect(() => parseWorkspace(JSON.stringify(stored).replace('"rate":0', '"__proto__":{},"rate":0'))).toThrow();
  });
});

describe("SeelD Plan · older workspaces", () => {
  it.each([undefined, 1, 2])("imports version %s, without counting old summary values as verified results", version => {
    const state = roundTrip({ ...old, version });
    expect(state.saved[0]).toMatchObject({ tool: "future", caseId: "one", inputs: future, metrics: [] });
    expect(state.saved[0].inputs).toEqual(future);
    expect(state.saved[0].summary).toContain("יש לחשב מחדש");
    expect(state.favorites).toEqual(["future", "mortgage"]);
    expect(roundTrip(state)).toEqual(state);
  });

  it("removes unused sample folders while retaining user work in its own renamed folder", () => {
    const samples = [1, 2, 3].map(i => ({ id: "case-" + i, name: "תיק תרגול 0" + i, age: 42, task: "הדגמה" }));
    const state = roundTrip({
      ...old, version: 2, cases: samples, caseId: "case-2", saved: [{ ...oldEntry, caseId: "case-1" }],
      drafts: { [draftKey("case-3", "recognized")]: { ...oldEntry, caseId: "case-3", tool: "recognized", inputs: { rows: [row] } } },
    });
    expect(state.cases).toEqual([{ id: "case-1", name: "תיק מיובא 1" }, { id: "case-3", name: "תיק מיובא 3" }]);
    expect(state.caseId).toBe("");
    expect(state.saved[0].caseId).toBe("case-1");
    expect(state.drafts[draftKey("case-3", "recognized")]).toEqual({ rows: [row] });
    expect(roundTrip(state)).toEqual(state);
  });

  it("migrates draft namespaces, nominal rates, zeroes and blank rows, rejecting conflicting ownership", () => {
    const key = draftKey("one", "calc/effective");
    const entry = { ...oldEntry, tool: "calc/effective" };
    const drafts = {
      [key]: entry,
      [draftKey("", "recognized")]: { ...oldEntry, caseId: "", tool: "recognized", inputs: { fund: "קופה", rows: [row] } },
      [draftKey("two", "self")]: { ...oldEntry, caseId: "two", tool: "self", inputs: { year: 2026, income: 0, deposit: 0 } },
    };
    const state = roundTrip({ ...old, drafts });
    expect(state.drafts[draftKey("one", "effective")]).toEqual({ rate: 0, basis: 0, periods: 12 });
    expect(state.drafts[draftKey("", "recognized")].rows).toEqual([row]);
    expect(state.drafts[draftKey("two", "self")]).toMatchObject({ months: 12, deposit: 0 });
    expect(roundTrip(state)).toEqual(state);
    for (const changes of [{ tool: "calc/future" }, { caseId: "two" }, { inputs: { rate: "0" } }]) {
      expect(() => roundTrip({ ...old, drafts: { [key]: { ...entry, ...changes } } })).toThrow();
    }
  });

  it("archives retired tools and does not promote sample comparisons or autosaved defaults", () => {
    const compare = { ...oldEntry, id: "c", tool: "compare", inputs: { selected: ["a", "b"], notes: "הערה" }, summary: "דוגמה" };
    const inactive = { ...oldEntry, tool: "calc/fees" };
    const result = roundTrip({ ...old, saved: [inactive, compare], drafts: { [draftKey("one", "calc/fees")]: inactive } });
    expect(result.saved.map(s => s.tool)).toEqual(["legacy-fees", "legacy-compare"]);
    expect(result.saved.every(s => !s.metrics.length && s.summary?.includes("לעיון בלבד"))).toBe(true);
    expect(result.saved[1].inputs).toEqual({ notes: "הערה", decision: "" });
    expect(result.drafts).toEqual({});
    expect(roundTrip(result)).toEqual(result);
  });

  it("does not populate the new tax form or transfer a former demo employer", () => {
    const backup = roundTrip({ ...old, saved: [
      { ...oldEntry, tool: "calc/exemption" },
      { ...oldEntry, id: "r", tool: "retirement", inputs: { salary: 0, step: 2, employer: "מעסיק לדוגמה" } },
    ] });
    expect(backup.saved[0].tool).toBe("legacy-exemption");
    expect(backup.saved[1].inputs).toEqual({ salary: 0, step: 2 });
    expect(roundTrip(backup)).toEqual(backup);
  });
});
