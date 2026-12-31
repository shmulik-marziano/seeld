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

  it("leads with both pension comparisons and links only to verified visitor destinations", () => {
    const { container } = render(<MemoryRouter initialEntries={["/seeld-tools"]}><SeeldTools /></MemoryRouter>);
    const main = within(container.querySelector("main")!);
    const cards = main.getAllByRole("listitem");
    expect(cards).toHaveLength(8);
    const destinations = new Map([
      ["השוואת איזון אקטוארי", "https://seeld-pension.smshmil.chatgpt.site/balance/"],
      ["השוואת הוצאות ניהול השקעות", "https://seeld-pension.smshmil.chatgpt.site/expenses/"],
      ["חישוב מהיר", "https://seeld.co.il/calculators"],
      ["SeelD Comp", "https://seeld.co.il/calculator"],
      ["SeelD Plan", "https://seeld.co.il/seeld-plan"],
      ["SeelD Info", "https://seeld.info/"],
      ["Inscomp", null],
      ["Insprice", "https://seeld.co.il/insprice"],
    ]);
    expect(main.getAllByRole("link")).toHaveLength(7);
    expect(cards[0]).toHaveTextContent("השוואת איזון אקטוארי");
    expect(cards[1]).toHaveTextContent("השוואת הוצאות ניהול השקעות");
    expect(cards[1]).toHaveTextContent("לחלק מהמסלולים");
    for (const [label, destination] of destinations) {
      const card = main.getByText(label).closest("li")!;
      expect(within(card).getByRole("heading", { level: 2 })).toBeInTheDocument();
      if (destination) expect(within(card).getByRole("link")).toHaveAttribute("href", destination);
      else {
        expect(within(card).queryByRole("link")).toBeNull();
        expect(card).toHaveTextContent("עדיין לא פתוח לציבור");
      }
    }
    expect(main.getByText("SeelD Plan").closest("li")).toHaveTextContent(/20 מחשבונים.*להמחשה בלבד/);
    expect(main.getByText("חישוב מהיר").closest("li")).toHaveTextContent("8 מחשבונים");
  });
});
