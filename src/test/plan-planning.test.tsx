import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import Planning from "@/plan/Planning";
import { draftKey, fresh, parseWorkspace } from "@/plan/storage";

type Sheet = ComponentProps<typeof Planning>;
const field = (label: string) => screen.getByLabelText(label);
const enter = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const save = () => screen.getByRole("button", { name: "שמירת תרחיש" });

function sheet(domain: Sheet["domain"], initial?: Sheet["initial"]) {
  const onDraft = vi.fn<Sheet["onDraft"]>(), onSave = vi.fn<Sheet["onSave"]>(), onOpen = vi.fn<Sheet["onOpen"]>();
  const view = render(<Planning {...{ domain, initial, onDraft, onSave, onOpen }} />);
  return {
    onDraft, onSave, onOpen, ...view,
    saved() {
      fireEvent.click(save());
      expect(onSave).toHaveBeenCalledOnce();
      const [inputs, metrics] = onSave.mock.calls[0];
      const key = draftKey("", domain);
      const draft = onDraft.mock.calls[onDraft.mock.calls.length - 1]?.[0];
      const serialized = JSON.stringify({
        ...fresh(), drafts: draft ? { [key]: draft } : {},
        saved: [{ id: "saved-1", caseId: "", tool: domain, title: "עותק", date: new Date().toISOString(), inputs, metrics }],
      });
      const result = parseWorkspace(serialized);
      expect(result.saved[0].inputs).toEqual(inputs);
      expect(result.saved[0].metrics).toEqual(metrics);
      if (draft) expect(result.drafts[key]).toEqual(draft);
      return { inputs, metrics };
    },
  };
}

describe("planning sheets", () => {
  it("treats liquid assets as part of gross assets and supports a deficit", () => {
    const view = sheet("financial");
    expect(save()).toBeDisabled();
    expect(view.onDraft).not.toHaveBeenCalled();
    enter("סך הנכסים", "30,000");
    enter("מתוכם נכסים נזילים", "31,000");
    enter("יתרת ההתחייבויות", "40,000");
    enter("הכנסה חודשית נטו", "1000.85");
    enter("הוצאה חודשית כוללת", "1,090.95");
    expect(field("מתוכם נכסים נזילים")).toHaveAttribute("aria-invalid", "true");
    expect(save()).toBeDisabled();
    enter("מתוכם נכסים נזילים", "5000");
    enter("מטרת התכנון", "רכישת נכס");
    expect(screen.getByText("-10,000 ₪")).toBeInTheDocument();
    const { metrics, inputs } = view.saved();
    expect(inputs.assets).toBe(30000);
    expect(metrics.map(m => m.value)).toEqual([-10000, -90.1, 5000]);
    press("לחישוב חיסכון ליעד");
    expect(view.onOpen).toHaveBeenCalledWith("goal");
  });

  it("computes a personal target gap and avoids an invented date when there is no monthly surplus", () => {
    const view = sheet("financial", { assets: 100, debt: 50, income: 100, expenses: 120, liquid: 0 });
    enter("יעד שווי נטו (רשות)", "150");
    expect(screen.getByText(/אין כרגע עודף/)).toBeInTheDocument();
    enter("יעד שווי נטו (רשות)", "50");
    expect(screen.getByText(/כבר הגעתם ליעד/)).toBeInTheDocument();
    enter("הכנסה חודשית נטו", "140");
    enter("יעד שווי נטו (רשות)", "150.01");
    expect(view.saved().metrics.map(m => m.value)).toEqual([50, 20, 0, 100.01, 6]);
  });

  it("requires independent certified inputs, never converts raw contributions into a pension", () => {
    const view = sheet("recognized", { fund: "קרן א", rows: [{ year: 2024, employee: 1000, employer: 2000, severance: 0 }] });
    expect(screen.queryByText("קצבה חודשית משוערת")).not.toBeInTheDocument();
    const confirm = field("בדקתי את היתרה והמקדם מול הגוף המנהל");
    enter("יתרה לקצבה מוכרת", "80000");
    enter("מקדם המרה לקצבה", "0");
    expect(confirm).toBeDisabled();
    enter("מקדם המרה לקצבה", "200");
    expect(save()).toBeDisabled();
    fireEvent.click(confirm);
    expect(screen.getByText("400 ₪")).toBeInTheDocument();
    enter("מקדם המרה לקצבה", "160");
    expect(confirm).not.toBeChecked();
    expect(screen.queryByText("400 ₪")).not.toBeInTheDocument();
    fireEvent.click(confirm);
    expect(view.saved().metrics.map(m => m.value)).toEqual([3000, 0, 0, 500]);
  });

  it("updates self-employed projections for active months, treating explicit zero differently than missing", () => {
    const view = sheet("self", { year: 2026, income: 20000, deposit: 2000 });
    expect(screen.getAllByText("24,000 ₪").length).toBeGreaterThan(0);
    enter("חודשי פעילות בשנה", "13");
    expect(save()).toBeDisabled();
    enter("חודשי פעילות בשנה", "7");
    enter("הכנסה חודשית ממוצעת", "");
    expect(save()).toBeDisabled();
    enter("הכנסה חודשית ממוצעת", "0");
    expect(screen.queryByText(/Infinity|NaN/)).not.toBeInTheDocument();
    expect(view.saved().metrics.map(m => m.value)).toEqual([14000, 0, 7]);
    press("לחישוב החיסכון העתידי");
    expect(view.onOpen).toHaveBeenCalledWith("future");
  });

  it("counts a one-time contribution once and shows only the selected year and product reference", () => {
    const view = sheet("self", { year: 2026, income: 10000, deposit: 1000 });
    enter("סוג ההפקדה", "הפקדות לקצבה");
    expect(screen.getByText("26,436 ₪")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /לוח רשות המסים/ }).getAttribute("href")).toContain("2026.pdf#page=12");
    fireEvent.click(field("אישורי הפקדות לקצבה"));
    expect(screen.getByText(/סומנו 1 מתוך/)).toBeInTheDocument();
    enter("הפקדה חד־פעמית נוספת", "600");
    expect(screen.getByText("10.5 %")).toBeInTheDocument();
    enter("סוג ההפקדה", "קרן השתלמות לעצמאים");
    expect(screen.queryByText("26,436 ₪")).not.toBeInTheDocument();
    expect(screen.getByText("293,397 ₪")).toBeInTheDocument();
    expect(screen.getByText(/סומנו 0 מתוך/)).toBeInTheDocument();
    enter("שנת התכנון", "2025");
    expect(screen.queryByText("293,397 ₪")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /מדריך רשות המסים/ }).getAttribute("href")).toContain("2025.pdf");
    enter("שנת התכנון", "2027");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(view.saved().metrics[0].value).toBe(12600);
  });

  it("blocks inconsistent ages and service before completing the retirement worksheet", () => {
    const view = sheet("retirement");
    enter("גיל נוכחי", "65");
    enter("גיל יעד לפרישה", "64");
    expect(screen.getByRole("button", { name: "השלב הבא" })).toBeDisabled();
    enter("גיל יעד לפרישה", "67");
    press("השלב הבא");
    enter("הכנסה חודשית ברוטו", "15000");
    enter("ותק בשנים", "54");
    expect(screen.getByRole("button", { name: "השלב הבא" })).toBeDisabled();
    enter("ותק בשנים", "30.5");
    press("השלב הבא");
    enter("סך הצבירה בקופות", "1200000");
    enter("מענק פרישה צפוי", "80000");
    press("השלב הבא");
    enter("הכנסה חודשית רצויה", "9200");
    press("לסיכום");
    const { inputs, metrics } = view.saved();
    expect(inputs).toMatchObject({ age: 65, step: 4, years: 30.5 });
    expect(metrics.map(m => m.value)).toEqual([9200, 1200000, 80000, 67]);
    press("לחישוב משיכה חודשית");
    expect(view.onOpen).toHaveBeenCalledWith("annuity");
    view.unmount();
    sheet("retirement", { ...inputs, capital: "" });
    expect(screen.queryByRole("button", { name: "שמירת תרחיש" })).not.toBeInTheDocument();
    expect(field("סך הצבירה בקופות")).toHaveValue("");
    enter("סך הצבירה בקופות", "5");
    expect(field("סך הצבירה בקופות")).toHaveValue("5");
  });

  it("lets the user choose the first year and offers the preceding year without duplicating", () => {
    sheet("recognized");
    enter("שנת הדיווח", "2019");
    expect(field("שנה נוספת")).toHaveValue("2018");
    press("הוספת שנה");
    press("צמצום שנת 2019");
    expect(screen.getAllByLabelText("תגמולי עובד")).toHaveLength(1);
    press("פתיחה שנת 2019");
    expect(screen.getAllByLabelText("תגמולי עובד")).toHaveLength(2);
    expect(field("שנה נוספת")).toHaveValue("2017");
  });

  it("only verifies complete, sourced years and invalidates verification on edits", () => {
    const view = sheet("recognized", { fund: "קופה א", rows: [{ year: 2022, source: "דוח", employee: null,
      employer: 120.34, severance: 0, confirmed: true }] });
    const tick = field("בדקתי מול האסמכתה");
    expect(tick).not.toBeChecked();
    expect(tick).toBeDisabled();
    enter("תגמולי עובד", "0");
    fireEvent.click(tick);
    expect(tick).toBeChecked();
    enter("אסמכתה", "דוח שנתי");
    expect(tick).not.toBeChecked();
    fireEvent.click(tick);
    enter("תגמולי עובד", "300.01");
    expect(tick).not.toBeChecked();
    fireEvent.click(tick);
    enter("שנה נוספת", "2021");
    press("הוספת שנה");
    const row = within(screen.getByRole("group", { name: "שנת 2021" }));
    fireEvent.change(row.getByLabelText("תגמולי עובד"), { target: { value: "400" } });
    const { metrics, inputs } = view.saved();
    expect(metrics.map(m => m.value)).toEqual([820.35, 420.35, 1]);
    expect(inputs.rows).toMatchObject([{ employee: 300.01, severance: 0, confirmed: true }, { year: 2021, employer: null, confirmed: false }]);
    press("הסרת שנת 2021");
    press("ביטול");
    expect(row.getByLabelText("תגמולי עובד")).toHaveValue("400");
    press("הסרת שנת 2021");
    press("אישור הסרה");
    expect(screen.queryByRole("group", { name: "שנת 2021" })).not.toBeInTheDocument();
  });
});
