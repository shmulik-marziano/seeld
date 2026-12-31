import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useNavigate, useLocation } from "react-router-dom";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import Calculators from "@/pages/Calculators";

vi.mock("@/components/SaveCalculationButton", () => ({ default: () => null }));

beforeAll(() => vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
}));
afterAll(() => vi.unstubAllGlobals());

function HistoryControls() {
  const navigate = useNavigate();
  const { search } = useLocation();
  return <>
    <output>{search}</output>
    <button onClick={() => navigate(-1)}>Back</button>
    <button onClick={() => navigate(1)}>Forward</button>
  </>;
}

function openTool(id: string) {
  return render(
    <MemoryRouter initialEntries={["/calculators?tool=" + id]}>
      <Calculators />
      <HistoryControls />
    </MemoryRouter>
  );
}

describe("Quick calculators", () => {
  it.each([
    ["mortgage", "loanAmount"],
    ["pension", "pensionAge"],
    ["savings", "savingsInitial"],
    ["goal", "goalTarget"],
    ["compare", "compareAmount"],
    ["income-tax", "taxGrossSalary"],
    ["life-insurance", "lifeMonthlyNeed"],
    ["car-insurance", "carDriverAge"],
  ])("opens %s directly from the directory", (key, field) => {
    const { container } = openTool(key);
    expect(container.querySelector("#" + field)).toHaveAccessibleName();
    expect(screen.getByRole("combobox", { name: "בחירת מחשבון" })).toHaveValue(key);
    expect(screen.getByRole("link", { name: "למרכז הכלים" })).toHaveAttribute("href", "/seeld-tools");
  });

  it.each([
    ["savings", ["savingsInitial", "savingsMonthly"]],
    ["goal", ["goalBalance", "goalTarget"]],
  ] as const)("shows guidance rather than an undefined percentage for an empty %s scenario", (key, fields) => {
    const { container } = openTool(key);
    for (const field of fields) fireEvent.change(container.querySelector("#" + field)!, { target: { value: "0" } });
    expect(screen.getByText(/גדולה מאפס/)).toBeVisible();
    expect(container).not.toHaveTextContent(/NaN|Infinity/);
    fireEvent.change(container.querySelector("#" + fields[1])!, { target: { value: "1000" } });
    expect(screen.queryByText(/גדולה מאפס/)).not.toBeInTheDocument();
  });

  it("compares a revised calculation, retains it across tools and resets only the active calculator", () => {
    const { container } = openTool("mortgage");
    const mobile = screen.getByRole("combobox", { name: "בחירת מחשבון" });
    const principal = container.querySelector<HTMLInputElement>("#loanAmount")!;
    const defaultValue = principal.value;
    fireEvent.click(screen.getByRole("button", { name: "הצמדה להשוואה" }));
    fireEvent.change(principal, { target: { value: "1250000" } });
    const comparison = screen.getByRole("table", { name: /השוואת התוצאות/ });
    const row = within(comparison).getByText("סכום המשכנתא").closest("tr")!;
    expect(row).toHaveTextContent(defaultValue);
    expect(row).toHaveTextContent("1,250,000");
    const cells = within(comparison).getAllByRole("cell");
    expect(cells[0].textContent).not.toEqual(cells[1].textContent);
    fireEvent.change(mobile, { target: { value: "goal" } });
    expect(comparison).not.toBeVisible();
    fireEvent.change(container.querySelector("#goalTarget")!, { target: { value: "16000" } });
    fireEvent.change(mobile, { target: { value: "mortgage" } });
    expect(comparison).toBeVisible();
    expect(principal.value).toBe("1,250,000");
    fireEvent.click(screen.getByRole("button", { name: "איפוס" }));
    expect(comparison).not.toBeInTheDocument();
    expect(container.querySelector("#loanAmount")).toHaveValue(defaultValue);
    fireEvent.change(mobile, { target: { value: "goal" } });
    expect(container.querySelector("#goalTarget")).toHaveValue("16,000");
  });

  it("shares only the calculator ID, excluding user entries and unrelated query parameters", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const prior = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      const { container } = openTool("mortgage&other=private");
      fireEvent.change(container.querySelector("#loanAmount")!, { target: { value: "1750000" } });
      fireEvent.click(screen.getByRole("button", { name: "העתקת קישור" }));
      expect(writeText).toHaveBeenCalledWith(window.location.origin + "/calculators?tool=mortgage");
      expect(await screen.findByText(/הקישור הועתק/)).toBeVisible();
    } finally {
      if (prior) Object.defineProperty(navigator, "clipboard", prior);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("falls back to mortgage and keeps both pickers in sync with browser history", () => {
    const { container } = openTool("missing");
    const mobile = screen.getByRole("combobox", { name: "בחירת מחשבון" });
    expect(container.querySelector("#loanAmount")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "חיסכון" }));
    expect(mobile).toHaveValue("savings");
    fireEvent.change(mobile, { target: { value: "pension" } });
    expect(screen.getByText("?tool=pension")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Back"));
    expect(container.querySelector("#savingsInitial")).toBeInTheDocument();
    expect(mobile).toHaveValue("savings");
    fireEvent.click(screen.getByText("Forward"));
    expect(screen.getByRole("link", { name: "פנסיה", current: "page" })).toBeInTheDocument();
    expect(container.querySelector("#pensionAge")).toBeInTheDocument();
  });
});
