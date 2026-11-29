import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { isBrokenName, repairBankName, repairBranchName } from "../lib/bankNames";
import { isFormRoute, isQuietRoute } from "../lib/quietRoutes";

const ROOT = path.resolve(__dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

describe("bank names on the direct-debit form", () => {
  it("keeps a clean name as is", () => {
    expect(repairBankName("12", " בנק הפועלים ")).toBe("בנק הפועלים");
    expect(repairBranchName("600", "ראשי - תל אביב")).toBe("ראשי - תל אביב");
  });

  it("replaces a mis-decoded name (U+FFFD), as seen on bank 26", () => {
    const broken = "��\"��� ���-��";
    expect(isBrokenName(broken)).toBe(true);
    expect(repairBankName("26", broken)).toBe("יובנק");
    expect(repairBankName("12", broken, "בנק הפועלים")).toBe("בנק הפועלים");
    expect(repairBankName("77", broken)).toBe("בנק 77");
    expect(repairBranchName("123", broken)).toBe("סניף 123");
    expect(repairBranchName("600", broken, "ראשי - תל אביב")).toBe("ראשי - תל אביב");
  });

  it("treats an empty or missing name as broken", () => {
    expect(repairBankName("88", "")).toBe("בנק 88");
    expect(repairBankName("88", undefined)).toBe("בנק 88");
  });

  it("the page runs every live name through the repair", () => {
    const src = read("src/pages/DirectDebit.tsx");
    expect(src).toMatch(/repairBankName\(code, name, fallback\?\.name\)/);
    expect(src).toMatch(/repairBranchName\(num, branchName, fallback\?\.branches\[num\]\)/);
  });

  it("claims no certification it does not hold", () => {
    const src = read("src/pages/DirectDebit.tsx");
    expect(src).not.toMatch(/PCI/);
    expect(src).toMatch(/data-testid="dd-trust-note"/);
  });
});

describe("form routes are calm (no floating chat or WhatsApp)", () => {
  it.each(["/direct-debit", "/forms/personal", "/forms/health/2", "/report/start", "/report/start/order", "/q/abc123", "/my", "/my/portfolio"])(
    "%s is a form route", (p) => expect(isFormRoute(p)).toBe(true),
  );

  it.each(["/", "/forms", "/report", "/contact", "/insurance/health", "/learn", "/myself", "/direct-debit-info"])(
    "%s is not a form route", (p) => expect(isFormRoute(p)).toBe(false),
  );

  it("reading routes are unchanged", () => {
    expect(isQuietRoute("/learn/guides/x")).toBe(true);
    expect(isQuietRoute("/direct-debit")).toBe(false);
  });

  it("the WhatsApp button and the chat launcher both step out on form routes", () => {
    expect(read("src/components/FloatingWhatsApp.tsx")).toMatch(/if \(isFormRoute\(pathname\)\) return null;/);
    expect(read("src/components/AIChatBotLoader.tsx")).toMatch(/isQuietRoute\(pathname\) \|\| isFormRoute\(pathname\)/);
  });
});
