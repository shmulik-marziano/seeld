import { describe, it, expect } from "vitest";
import { render, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SeeldTools from "@/pages/SeeldTools";
import { ROUTE_BY_PATH } from "@/data/seo/routes";
import { answerSummaries } from "@/data/answerSummaries";

describe("SeelD Tools", () => {
  it("offers the same gateway from the site header and footer, with no intake or calculation on the page", () => {
    const { container } = render(<MemoryRouter initialEntries={["/seeld-tools"]}><SeeldTools /></MemoryRouter>);
    expect(container.querySelector('header a[href="/seeld-tools"]')).toHaveAttribute("aria-current", "page");
    expect(container.querySelector('footer a[href="/seeld-tools"]')).toBeInTheDocument();
    const title = container.querySelector('main h1[lang="en"][dir="ltr"]')!;
    expect(title).toHaveTextContent(/^SeelD Tools$/);
    expect(title.lastElementChild?.matches('svg[aria-hidden="true"]')).toBe(true);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(container.querySelector("main form, main input, main button, main iframe")).toBeNull();
    expect(ROUTE_BY_PATH["/seeld-tools"].pageType).toBe("CollectionPage");
    expect(answerSummaries["/seeld-tools"]).toBeTruthy();
  });

  it("lists exactly five products and links only to verified visitor destinations", () => {
    const { container } = render(<MemoryRouter initialEntries={["/seeld-tools"]}><SeeldTools /></MemoryRouter>);
    const main = within(container.querySelector("main")!);
    const cards = main.getAllByRole("listitem");
    expect(cards).toHaveLength(5);
    const destinations = new Map([
      ["SeelD Comp", "https://seeld.co.il/calculator"],
      ["SeelD Plan", "https://seeld-plan.higgsfield.app/#calculators"],
      ["SeelD Info", "https://seeld.info/"],
      ["Inscomp", null],
      ["Insprice", "https://seeld.co.il/insprice"],
    ]);
    for (const [brand, destination] of destinations) {
      const card = main.getByText(brand).closest("li")!;
      expect(within(card).getByRole("heading", { level: 2 })).toBeInTheDocument();
      if (destination) expect(within(card).getByRole("link")).toHaveAttribute("href", destination);
      else {
        expect(within(card).queryByRole("link")).toBeNull();
        expect(card).toHaveTextContent("עדיין לא פתוח לציבור");
      }
    }
    expect(main.getByText("SeelD Plan").closest("li")).toHaveTextContent("לתרגול בלבד");
  });
});
