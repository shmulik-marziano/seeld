import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SeeldPlan from "@/pages/SeeldPlan";
import { STORAGE_KEY } from "@/plan/storage";

function visit(tool = "") {
  return render(
    <MemoryRouter initialEntries={["/seeld-plan" + (tool ? "?tool=" + tool : "")]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SeeldPlan />
    </MemoryRouter>
  );
}
const main = () => within(screen.getByRole("main"));
const output = () => within(main().getByRole("region", { name: "תוצאת החישוב" }));
const go = (name: string | RegExp) => fireEvent.click(main().getByRole("link", { name }));
const press = (name: string) => fireEvent.click(main().getByRole("button", { name }));
const enter = (name: string, value: string) => fireEvent.change(main().getByLabelText(name), { target: { value } });
const search = (value: string) => enter("חיפוש מחשבון או נושא", value);
const saved = (name: string) => within(main().getByRole("heading", { name, level: 3 }).closest("article")!);

function submitDialog(name: string, value: string) {
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(name), { target: { value } });
  fireEvent.click(dialog.getByRole("button", { name: "שמירה" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
}
function save(title: string) {
  press("שמירת תרחיש");
  submitDialog("שם התרחיש", title);
}

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY);
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.removeItem(STORAGE_KEY);
});

describe("SeelD Plan user journeys", () => {
  it("connects all six home cards, searches across subjects and keeps a favorite in quick access", () => {
    const { container } = visit();
    expect(main().getByRole("heading", { level: 1 })).toHaveTextContent("SeelD Plan");
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector("footer")).toBeInTheDocument();
    expect(container.querySelector('iframe, a[href*="higgsfield"]')).toBeNull();
    const cards = main().getAllByRole("heading", { level: 2 }).map(h => h.closest("a")).filter(Boolean);
    expect(cards.map(a => a!.getAttribute("href"))).toEqual([
      "/seeld-plan?tool=calculators", "/seeld-plan?tool=financial", "/seeld-plan?tool=retirement",
      "/seeld-plan?tool=recognized", "/seeld-plan?tool=self", "/calculator",
    ]);
    go(/^תכנון פיננסי/);
    expect(main().getByRole("heading", { level: 1, name: "תכנון פיננסי" })).toBeVisible();
    expect(main().getByLabelText("סך הנכסים")).toBeVisible();
    go("ראשי");
    go(/^מחשבונים /);
    press("הלוואות");
    expect(main().getAllByRole("article")).toHaveLength(3);
    expect(main().queryByRole("heading", { name: "צמיחת החיסכון" })).toBeNull();
    search("חסכון דריבית");
    expect(main().getAllByRole("article")).toHaveLength(1);
    press("מועדף · צמיחת החיסכון");
    search("שדה שאינו קיים");
    expect(main().getByRole("heading", { name: "לא נמצא כלי מתאים" })).toBeVisible();
    press("ניקוי החיפוש");
    press("מועדפים");
    expect(main().getAllByRole("article")).toHaveLength(1);
    go(/צמיחת החיסכון/);
    expect(main().getByRole("button", { name: "מועדף" })).toHaveAttribute("aria-pressed", "true");
    go("ראשי");
    expect(main().getByRole("heading", { name: "המועדפים שלי" })).toBeVisible();
    expect(main().getByRole("link", { name: "צמיחת החיסכון" })).toBeVisible();
  });

  it("finds specialist sources separately from local calculators", () => {
    visit();
    search("תיקון 190");
    const guide = main().getByRole("link", { name: /קופת גמל לפי תיקון 190/ });
    expect(guide.closest("details")).toHaveAttribute("open");
    expect(guide.getAttribute("href")).toContain("pension-insurance-csc-2026.pdf");
    expect(main().queryByRole("article")).toBeNull();
    search("ימי מחלה");
    expect(main().getByRole("link", { name: /פדיון ימי מחלה/ })).toHaveAttribute("href", "https://www.gov.il/he/service/retirement-simulator");
  });

  it("removes the result, chart and actions on invalid input, then recalculates and pages through a loan", () => {
    visit("mortgage");
    enter("סכום ההלוואה", "24,000");
    enter("תקופת ההלוואה", "2");
    enter("ריבית שנתית נומינלית", "0");
    expect(output().getByRole("status")).toHaveTextContent("1,000 ₪");
    press("לוח חודשי");
    expect(output().getAllByRole("row")).toHaveLength(13);
    press("לעמוד הבא");
    expect(output().getByText("עמוד 2 מתוך 2")).toBeVisible();
    expect(output().getAllByRole("row")[12].lastElementChild).toHaveTextContent(/^0$/);
    enter("סכום ההלוואה", "1,23");
    expect(main().getByLabelText("סכום ההלוואה")).toHaveAttribute("aria-invalid", "true");
    expect(output().queryByRole("status")).toBeNull();
    expect(output().queryByRole("region", { name: "פירוט החישוב" })).toBeNull();
    expect(output().queryByRole("button", { name: "שמירת תרחיש" })).toBeNull();
    expect(output().getByRole("heading", { name: "השלמת הנתונים" })).toBeVisible();
    enter("סכום ההלוואה", "12000");
    expect(output().getByRole("status")).toHaveTextContent("500 ₪");
    press("איפוס");
    expect(main().getByLabelText("סכום ההלוואה")).toHaveValue("100,000");
  });

  it("pins only the current calculation and drops its comparison on reset", () => {
    visit("mortgage");
    enter("סכום ההלוואה", "24000");
    enter("תקופת ההלוואה", "2");
    enter("ריבית שנתית נומינלית", "0");
    press("הצמדה להשוואה");
    enter("תקופת ההלוואה", "");
    expect(output().queryByText("לפני השינוי")).toBeNull();
    enter("תקופת ההלוואה", "4");
    expect(output().getByRole("status")).toHaveTextContent("500 ₪");
    expect(output().getByText("1,000 ₪")).toBeVisible();
    expect(output().getByText("−500 ₪")).toBeVisible();
    const changes = output().getByText("מה השתנה בחישוב?");
    fireEvent.click(changes);
    const details = within(changes.closest("details")!);
    expect(details.getByText("תקופת ההלוואה")).toBeVisible();
    expect(details.getByText("2 שנים")).toBeVisible();
    expect(details.getByText("4 שנים")).toBeVisible();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    press("איפוס");
    expect(output().queryByText("הפרש")).toBeNull();
    expect(output().getByRole("button", { name: "הצמדה להשוואה" })).toBeVisible();
  });

  it("uses percentage points and avoids comparing nominal and effective rates", () => {
    visit("effective");
    enter("מספר צבירות בשנה", "1");
    press("הצמדה להשוואה");
    enter("ריבית שנתית", "4.0123");
    expect(output().getByText("+0.0123").parentElement).toHaveTextContent("+0.0123 נק׳ אחוז");
    press("אפקטיבית");
    expect(output().queryByText("הפרש")).toBeNull();
    expect(output().getByText(/סוג התוצאה השתנה/)).toBeVisible();
    press("סיום השוואה");
    expect(output().queryByText(/סוג התוצאה השתנה/)).toBeNull();
  });

  it("displays the same monetary precision in the result, legend and last data row", () => {
    visit("future");
    enter("הפקדה חודשית", "1000");
    enter("תקופת החישוב", "1");
    enter("ריבית שנתית", "12");
    press("אפקטיבית");
    expect(output().getByRole("status")).toHaveTextContent("124,646.5 ₪");
    expect(output().getByRole("slider")).toHaveAttribute("aria-valuetext", expect.stringContaining("124,646.5 ₪"));
    press("טבלה");
    press("לעמוד הבא");
    expect(output().getByRole("row", { name: "12 124,646.5 112,000" })).toBeVisible();
  });

  it("compares two saved alternatives in selection order and shows the changed assumption", () => {
    visit("future");
    enter("הון התחלתי", "1000");
    enter("תקופת החישוב", "1");
    enter("ריבית שנתית", "0");
    enter("הפקדה חודשית", "100");
    save("בסיס");
    enter("הפקדה חודשית", "200");
    save("הגדלה");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    go(/^התכנון שלי/);
    fireEvent.click(saved("בסיס").getByRole("button", { name: "השוואה" }));
    fireEvent.click(saved("הגדלה").getByRole("button", { name: "השוואה" }));
    const comparison = within(main().getByRole("region", { name: "השוואת תרחישים" }));
    const row = comparison.getByRole("row", { name: /^יתרה בסוף התקופה/ });
    expect(within(row).getAllByRole("cell").map(c => c.textContent)).toEqual(["2,200 ₪", "3,400 ₪", "1,200 ₪"]);
    expect(comparison.getByRole("row", { name: /^הפקדה חודשית/ })).toHaveTextContent("100 ₪200 ₪");
    press("ניקוי הבחירה");
    expect(main().queryByRole("region", { name: "השוואת תרחישים" })).toBeNull();
  });

  it("stores only after opt-in, isolates cases, restores a scenario after remount and clears local storage on opt-out", () => {
    const page = visit("future");
    enter("הון התחלתי", "12500");
    save("יעד שנתי");
    enter("הון התחלתי", "20000");
    go(/^התכנון שלי/);
    press("תיק חדש");
    submitDialog("כינוי לתיק", "תיק נוסף");
    expect(main().getByRole("heading", { name: "עדיין אין תרחישים בתיק הזה" })).toBeVisible();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    fireEvent.click(main().getByRole("checkbox", { name: "שמירה בדפדפן הזה" }));
    expect(localStorage.getItem(STORAGE_KEY)).toContain("יעד שנתי");
    go("ראשי");
    go("צמיחת החיסכון");
    expect(main().getByLabelText("הון התחלתי")).toHaveValue("100,000");
    enter("הון התחלתי", "700");
    page.unmount();
    visit("future");
    expect(main().getByLabelText("הון התחלתי")).toHaveValue("700");
    go(/^תיק נוסף/);
    enter("בחירת תיק", "");
    press("צמיחת החיסכון");
    expect(main().getByLabelText("הון התחלתי")).toHaveValue("20,000");
    go(/^התכנון שלי/);
    fireEvent.click(saved("יעד שנתי").getByRole("button", { name: "פתיחת התרחיש" }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("טיוטה"));
    expect(main().getByLabelText("הון התחלתי")).toHaveValue("12,500");
    go(/^התכנון שלי/);
    fireEvent.click(main().getByRole("checkbox", { name: "שמירה בדפדפן הזה" }));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(main().getByRole("heading", { name: "יעד שנתי" })).toBeVisible();
  });

  it("requires explicit exemption data and fresh confirmations on changes and scenario restore", () => {
    visit("exemption");
    const blocked = () => {
      expect(output().queryByRole("status")).toBeNull();
      expect(output().queryByRole("button", { name: "שמירת תרחיש" })).toBeNull();
    };
    blocked();
    expect(main().getByLabelText("שנת ההגעה לגיל הזכאות")).toHaveValue("");
    enter("שנת ההגעה לגיל הזכאות", "2026");
    enter("קצבה מזכה חודשית ברוטו", "10000");
    enter("מענקים פטורים שנכללים בקיזוז", "0");
    enter("היוון פטור שנבדק לקיזוז", "0");
    press("אומתו");
    blocked();
    press("נבדקו");
    expect(output().getByRole("status")).toHaveTextContent("5,422.25 ₪");
    save("בדיקת קצבה");
    enter("מענקים פטורים שנכללים בקיזוז", "300000");
    blocked();
    expect(main().getByRole("button", { name: "נבדקו" })).toHaveAttribute("aria-pressed", "false");
    press("נבדקו");
    expect(output().getByRole("status")).toHaveTextContent("3,172.25 ₪");
    enter("שנת ההגעה לגיל הזכאות", "2027");
    blocked();
    expect(main().getByRole("button", { name: "אומתו" })).toHaveAttribute("aria-pressed", "false");
    press("אומתו");
    press("נבדקו");
    blocked();
    go(/^התכנון שלי/);
    fireEvent.click(saved("בדיקת קצבה").getByRole("button", { name: "פתיחת התרחיש" }));
    expect(main().getByLabelText("שנת ההגעה לגיל הזכאות")).toHaveValue("2026");
    blocked();
    for (const name of ["אומתו", "נבדקו"]) {
      expect(main().getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
    }
  });
});
