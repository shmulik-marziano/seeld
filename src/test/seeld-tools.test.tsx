import { describe, it, expect } from "vitest";
import { render, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SeeldTools from "@/pages/SeeldTools";
import { ROUTE_BY_PATH } from "@/data/seo/routes";
import { answerSummaries } from "@/data/answerSummaries";
import { areas, linkTo } from "@/plan/catalog";
import { tools } from "@/plan/engine";
import { quickTools } from "@/data/quickTools";
import { PRODUCTS } from "@/data/boardProducts";

function visit() {
  const { container } = render(<MemoryRouter initialEntries={["/seeld-tools"]}><SeeldTools /></MemoryRouter>);
  const main = container.querySelector("main")!;
  const hrefs = () => Array.from(main.querySelectorAll("a"), a => a.getAttribute("href"));
  return { container, main: within(main), hrefs };
}

describe("SeelD Tools", () => {
  it("offers a single search field and a consistent entry from the header and footer", () => {
    const { container, main } = visit();
    expect(container.querySelector('header a[href="/seeld-tools"]')).toHaveAttribute("aria-current", "page");
    expect(container.querySelector('footer a[href="/seeld-tools"]')).toBeInTheDocument();
    const title = main.getByRole("heading", { level: 1 });
    expect(title).toHaveTextContent(/^SeelD Tools$/);
    expect(title.lastElementChild?.matches('svg[aria-hidden="true"]')).toBe(true);
    expect(container.querySelector("main form, main iframe")).toBeNull();
    expect(container.querySelectorAll("main input")).toHaveLength(1);
    expect(main.getByRole("searchbox")).toBeInTheDocument();
    expect(ROUTE_BY_PATH["/seeld-tools"].pageType).toBe("CollectionPage");
    expect(answerSummaries["/seeld-tools"]).toBeTruthy();
  });

  it("opens each public route once, leads with both pension comparisons and protects private access", () => {
    const { main, hrefs } = visit();
    const paths = hrefs();
    expect(new Set(paths).size).toBe(paths.length);
    expect(main.getAllByRole("heading", {level: 2}).slice(0, 2).map(h => h.closest("a")?.href)).toEqual([
      "https://seeld.co.il/pension/balance", "https://seeld.co.il/pension/expenses",
    ]);
    for (const id of [...tools, ...areas.filter(a => a.id !== "compare" && a.id !== "calculators")]) {
      expect(paths).toContain(linkTo(id.id));
    }
    for (const t of quickTools) expect(paths).toContain("/calculators?tool=" + t.value);
    for (const p of PRODUCTS) expect(paths).toContain("/return-tables/" + p.slug);
    for (const part of ["", "/mortgage.html", "/health.html", "/critical.html"]) {
      expect(paths).toContain("https://seeld.co.il/insprice" + part);
    }
    for (const path of ["/fund-finder", "/fund-finder?tool=cost", "https://seeld.co.il/calculator",
      "https://seeld.co.il/calculator?tool=pair", "/savings/risk-profile#quiz", "/investment-tracks#checker",
      "/investment-tracks#all-tracks", "https://quweb.co.il/quote", "https://catch.seeld-ins.com/"]) {
      expect(paths).toContain(path);
    }
    expect(main.getByText("Inscomp").closest("a")).toBeNull();
    for (const raw of paths) {
      const url = new URL(raw!, "https://seeld.co.il");
      expect(url.href).not.toMatch(/chatgpt|localhost|\/app\//);
      if (url.hostname === "seeld.co.il" && url.search) expect(url.search).toMatch(/^\?tool=[a-z-]+$/);
    }
  });

  it("keeps costs distinct from fee scenarios and lets users clear incompatible filters", () => {
    const { main, hrefs } = visit();
    const search = main.getByRole("searchbox");
    fireEvent.change(search, {target:{value:"דמי ניהול"}});
    expect(hrefs()).toEqual(expect.arrayContaining(["/fund-finder?tool=cost", "/seeld-plan?tool=fees"]));
    expect(hrefs()).not.toContain("https://seeld.co.il/pension/expenses");
    fireEvent.change(search, {target:{value:"משכנתה"}});
    expect(hrefs()).toContain("/calculators?tool=mortgage");
    fireEvent.click(main.getByRole("button", {name:"ביטוח"}));
    expect(hrefs()).toContain("https://seeld.co.il/insprice/mortgage.html");
    expect(hrefs()).not.toContain("/calculators?tool=mortgage");
    fireEvent.change(search, {target:{value:"איזון אקטוארי"}});
    fireEvent.click(main.getByRole("button", {name:"חיפוש בכל הנושאים"}));
    expect(hrefs()).toContain("https://seeld.co.il/pension/balance");
    fireEvent.change(search, {target:{value:"xyz123"}});
    fireEvent.click(main.getByRole("button", {name:"חזרה לכל הכלים"}));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(hrefs()).toContain("/fund-finder");
  });
});
