export type BoardProduct = "pensia" | "hishtalmut" | "gemel" | "gemel_invest" | "polisa" | "child_savings";

export const PRODUCTS: { key: BoardProduct; slug: string; label: string; short: string }[] = [
  { key: "pensia", slug: "pension", label: "קרנות פנסיה", short: "קרן פנסיה" },
  { key: "hishtalmut", slug: "hishtalmut", label: "קרנות השתלמות", short: "קרן השתלמות" },
  { key: "gemel", slug: "gemel", label: "קופות גמל", short: "קופת גמל" },
  { key: "gemel_invest", slug: "gemel-invest", label: "קופות גמל להשקעה", short: "גמל להשקעה" },
  { key: "polisa", slug: "policies", label: "פוליסות חיסכון", short: "פוליסת חיסכון" },
  { key: "child_savings", slug: "child-savings", label: "חיסכון לכל ילד", short: "חיסכון לכל ילד" },
];
