import { describe, expect, it } from "vitest";
import { calculate, tools } from "@/plan/engine";

type Inputs = Record<string, number>;
const defaults = (id: string): Inputs =>
  Object.fromEntries(tools.find(tool => tool.id === id)!.fields.map(field => [field.key, field.initial]));
const run = (id: string, values: Inputs = {}) => calculate(id, { ...defaults(id), ...values });
const confirmed = { year: 2026, pension: 10000, grants: 0, commutation: 0, eligible: 1, verified: 1 };
const first = (id: string, values: Inputs = {}) => run(id, values).metrics[0].value;

describe("SeelD Plan calculations", () => {
  it("has distinct tools with ordered finite graph points, usable fields and a consistent table schema", () => {
    expect(new Set(tools.map(t => t.id)).size).toBe(20);
    for (const tool of tools) {
      expect(new Set(tool.fields.map(f => f.key)).size).toBe(tool.fields.length);
      const r = run(tool.id, tool.id === "exemption" ? confirmed : {});
      expect(r.metrics).toHaveLength(3);
      expect(r.metrics.every(m => m.label && Number.isFinite(m.value))).toBe(true);
      expect(r.series.length).toBeGreaterThan(1);
      expect(r.series.every((p, i) => Number.isFinite(p.y) && (r.altLine ? Number.isFinite(p.alt) : p.alt === undefined)
        && (!i || p.x > r.series[i - 1].x))).toBe(true);
      if (r.schedule) expect(r.schedule.rows.every(row => row.length === r.schedule!.columns.length && row.every(Number.isFinite))).toBe(true);
      for (const field of tool.fields) {
        for (const bad of [NaN, Infinity, field.min - 1, field.max + 1]) {
          expect(() => run(tool.id, { ...(tool.id === "exemption" ? confirmed : {}), [field.key]: bad })).toThrow();
        }
      }
    }
    expect(() => calculate("missing", {})).toThrow();
    expect(() => run("future", { due: 0.5 })).toThrow();
    expect(() => run("effective", { periods: 4.5 })).toThrow();
    expect(() => run("future", { capital: 1e9, years: 100, rate: 30 })).toThrow();
  });

  // Regression fixtures from the eight active SeelD Plan tools before migration (nominal, end-of-month).
  it.each([
    ["future", 2400, 955807.4608764725],
    ["goal", 100, 2120.4896303614346],
    ["deposit", 2400, 449927.1391883229],
    ["mortgage", 100, 605.9803292994186],
    ["annuity", 100, 605.9803292994186],
    ["present", 1200, 330043.7164870062],
    ["present-value", 1200, 330043.7164870062],
    ["effective", 0, 4.074154291978964],
  ] as const)("preserves %s at zero, near zero and the original default rate", (id, zero, original) => {
    const inputs = { capital: 1200, monthly: 100, years: 1, target: 2400, rate: 0 };
    expect(first(id, inputs)).toBeCloseTo(zero, 8);
    expect(first(id, { ...inputs, rate: 1e-10 })).toBeCloseTo(zero, 6);
    expect(first(id)).toBeCloseTo(original, 6);
  });

  it("matches an independent month-by-month ledger, including negative and effective returns", () => {
    for (const basis of [0, 1]) for (const due of [0, 1]) for (const rate of [-3, 0, 4.5, 12]) {
      const v = { capital: 50_123.12, monthly: 999.95, years: 9.5, rate, basis, due };
      const multiplier = basis ? (1 + rate / 100) ** (1 / 12) : 1 + rate / 1200;
      let balance = v.capital;
      for (let m = 0; m < 114; m++) balance = (balance + due * v.monthly) * multiplier + (1 - due) * v.monthly;
      expect(first("future", v)).toBeCloseTo(balance, 6);
      expect(first("goal", { ...v, target: balance })).toBeCloseTo(v.monthly, 7);
      expect(first("deposit", { ...v, target: balance })).toBeCloseTo(balance / multiplier ** 114, 6);
      expect(first("present-value", v)).toBeCloseTo(balance / multiplier ** 114 - v.capital, 6);
    }
    expect(run("future", { years: 1.23 }).explanation).toContain("15 חודשים");
    expect(first("goal", { capital: 50_000, target: 5_000 })).toBe(0);
    expect(first("implied", { capital: 100, target: 81, years: 2 })).toBeCloseTo(-10, 9);
  });

  it("deducts deposit charges only from new payments and annual fees from cumulative assets", () => {
    const v = { capital: 10_000, monthly: 0, years: 2, rate: 5, basis: 1, a: 0.5, b: 0, da: 7, db: 0 };
    const r = run("fees", v);
    expect(r.metrics[1].value).toBeCloseTo(10_000 * (1.05 * 0.995) ** 2, 8);
    expect(r.metrics[2].value).toBeCloseTo(10_000 * 1.05 ** 2, 8);
    expect(first("fees", { ...v, rate: 0, a: 0, monthly: 100 })).toBeCloseTo(24 * 7, 8);
    expect(first("fees", { a: 0.2, b: 0.2, da: 1, db: 1 })).toBe(0);
  });

  it("matches each loan payment, the inverse principal and the full repayment ledger", () => {
    for (const years of [1 / 12, 2.5, 15, 40]) for (const rate of [0, 5.2, 12]) {
      const capital = 480_000;
      const result = run("mortgage", { capital, years, rate });
      const payment = result.metrics[0].value;
      expect(first("loan", { monthly: payment, years, rate })).toBeCloseTo(capital, 6);
      expect(result.schedule.rows.length).toBe(years * 12);
      let balance = capital;
      for (const [, paid, principal, interest, closing] of result.schedule.rows) {
        expect(interest).toBeCloseTo(balance * rate / 1200, 6);
        expect(paid).toBeCloseTo(principal + interest, 6);
        expect(balance - principal).toBeCloseTo(closing, 6);
        balance = closing;
      }
      expect(balance).toBe(0);
      expect(result.metrics[1].value + capital).toBeCloseTo(result.metrics[2].value, 6);
    }
  });

  it("recovers the nominal rate after conversion for every selected frequency", () => {
    for (const periods of [1, 4, 12, 365]) {
      const effective = first("effective", { rate: 5.25, periods });
      expect(effective).toBeCloseTo(100 * ((1 + 0.0525 / periods) ** periods - 1), 9);
      expect(first("effective", { rate: effective, periods, basis: 1 })).toBeCloseTo(5.25, 9);
    }
  });

  it("funds the exact number of withdrawals and preserves the distinction between last full and partial amounts", () => {
    for (const due of [0, 1]) for (const rate of [-4, 0, 5]) {
      const v = { capital: 600_000, years: 15, due, rate };
      const monthly = first("annuity", v);
      expect(first("present", { ...v, monthly })).toBeCloseTo(v.capital, 6);
      expect(first("run-out", { ...v, monthly })).toBe(180);
      expect(first("withdrawals", { ...v, monthly })).toBeCloseTo(0, 6);
    }
    const v = { capital: 250, monthly: 100, rate: 0 };
    expect(first("run-out", v)).toBe(2);
    expect(run("withdrawals", { ...v, years: 1 }).schedule.rows[2]).toEqual([3, 50, 50, 0, 0]);
    expect(run("withdrawals", { ...v, years: 1 }).metrics[2].value).toBe(950);
    expect(first("run-out", { ...v, capital: 0 })).toBe(0);
    const stable = run("run-out", { capital: 10000, monthly: 100, rate: 12 });
    expect(stable.metrics[0].value).toBe(1200);
    expect(stable.explanation).toContain("100 שנות");
  });

  it("does not lose the final withdrawal to rounding over a long horizon", () => {
    for (const years of [1, 50, 75, 100]) for (const rate of [1, 10, 12, 24, 30]) for (const due of [0, 1]) {
      const v = { capital: 300_000, years, rate, due };
      const monthly = first("annuity", v);
      expect(first("run-out", { ...v, monthly })).toBe(years * 12);
      expect(first("withdrawals", { ...v, monthly })).toBe(0);
    }
  });

  it("switches from accumulation to spending on the retirement month and keeps surplus capital", () => {
    const v = { capital: 0, monthly: 3000, years: 10, withdrawYears: 20, rate: 0 };
    const r = run("retire-goal", v);
    expect(r.metrics.map(m => m.value)).toEqual([6000, 720000, 0]);
    expect(r.series.find(p => p.x === 120)?.y).toBe(720000);
    expect(r.series[r.series.length - 1]).toEqual({ x: 360, y: 0 });
    expect(run("retire-goal", { ...v, capital: 800000 }).metrics[2].value).toBe(80000);
    const factor = 189.75;
    const monthly = first("pension", { capital: 1_300_000, factor });
    expect(first("lump", { monthly, factor })).toBeCloseTo(1_300_000, 6);
  });

  it("places deferred payments on a common clock and never defers the cash amount", () => {
    const v = { years: 1, rate: 12, ad: 11, bd: 12, a: 1000, b: 999, a0: 2500, b0: 1000 };
    const result = run("now-later", v);
    expect(result.metrics[0].value).toBeCloseTo(1500 + 1000 / 1.01 ** 12, 8);
    expect(result.metrics[2].value).toBe(1000);
  });

  it("uses the supplied index ratio and explicit assumed tax rate, with no fictional loss refund", () => {
    expect(first("index", { capital: 1000, base: 200, end: 210, years: 2, rate: 5 })).toBeCloseTo(1050 * 1.05 ** 2);
    const v = { capital: 1000, target: 1300, rate: 20, index: 1.1 };
    expect(first("capital-tax", v)).toBe(1240);
    expect(first("capital-tax", { ...v, mode: 1 })).toBe(1260);
    expect(first("capital-tax", { ...v, target: 400 })).toBe(400);
    expect(first("capital-tax", { ...v, rate: 0 })).toBe(1300);
    expect(() => calculate("capital-tax", { capital: 1000, target: 1300, mode: 0, index: 1 })).toThrow();
  });
});

describe("2026 qualifying pension exemption, Tax Authority 161d guide", () => {
  // The guide displays whole shekels. Retain full precision until formatting.
  it.each([
    [10000, 0, 0, 976005, 5422],
    [5400, 0, 0, 976005, 5400],
    [12000, 550000 * 32 / 40, 0, 382005, 2122],
    [14000, 300000, 0, 571005, 3172],
    [10000, 0, 976005, 0, 0],
    [12000, 0, 500000, 476005, 2644],
    [7000, 200000, 400000, 306005, 1700],
  ])("reproduces the examples for pension %s, adjusted grants %s and commutation %s", (pension, grants, commutation, remaining, rounded) => {
    const [exempt, taxable, basket] = run("exemption", { ...confirmed, pension, grants, commutation }).metrics.map(m => m.value);
    expect(basket).toBe(remaining);
    expect(exempt).toBeCloseTo(Math.min(pension, remaining / 180), 8);
    expect(Math.round(exempt)).toBe(rounded);
    expect(exempt + taxable).toBeCloseTo(pension, 9);
  });
  it("limits grant erosion, rejects out-of-scope inputs and requires both confirmations", () => {
    expect(first("exemption", confirmed)).toBe(5422.25);
    expect(first("exemption", { ...confirmed, grants: 600000 })).toBeCloseTo(9430 * 0.225, 8);
    expect(() => run("exemption")).toThrow();
    for (const changes of [{ year: 2025 }, { year: 2027 }, { verified: 0 }, { eligible: 0 }, { pension: 0 },
      { grants: -1 }, { grants: 200000, commutation: 706005.01 }]) {
      expect(() => run("exemption", { ...confirmed, ...changes })).toThrow();
    }
    expect(() => calculate("exemption", { ...confirmed, commutation: undefined })).toThrow();
  });
});
