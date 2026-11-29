// Shared pieces of the client area screens: the card with its focusable h2, a text field with the house error pattern
// (aria-invalid + aria-describedby + p.sd-q-error[role=alert]), and small formatters. Ids are prefixed `my-`.
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Activity, Bandage, BriefcaseBusiness, Car, HandHeart, HeartPulse, House, Users, type LucideIcon } from "lucide-react";
import { BrandIcon } from "@/components/brand/BrandIcon";
import type { ProtectionKey } from "@/lib/client-area/api";
import { MY_COPY as C } from "@/lib/client-area/copy";
import type { Protection } from "@/lib/client-area/overview";
import { COMPANIES, type Company } from "@/data/companies";

/** The company a product's label names, when we hold its logo: the label starts with the company's name, followed by
 *  nothing, a space or a dash ("כלל ביטוח" is כלל; "כללית" is not). */
export function companyOf(label: string | null | undefined): Company | undefined {
  const s = (label ?? "").trim();
  return COMPANIES.find((c) => s === c.name || (s.startsWith(c.name) && /^[\s\-–]/.test(s.slice(c.name.length))));
}

/** The company's logo on a small white tile, or its first letter when we hold no logo. Decorative: the name is in the text. */
export function CompanyMark({ label }: { label: string }) {
  const c = companyOf(label);
  if (!c) return <span className="ma-mono" aria-hidden="true">{label.trim().charAt(0) || "·"}</span>;
  return <span className="ma-co" aria-hidden="true"><img src={c.logo} alt="" loading="lazy" decoding="async" /></span>;
}

const PROT_ICON: Record<ProtectionKey, LucideIcon> = {
  health: HeartPulse, nursing: HandHeart, life: Users, disability: BriefcaseBusiness,
  accidents: Bandage, critical: Activity, home: House, car: Car,
};

/** A protection's icon on its own soft colour (my.css .ma-pi.is-<key>). */
export function ProtIcon({ k }: { k: ProtectionKey }) {
  const I = PROT_ICON[k];
  return <span className={`ma-pi is-${k}`} aria-hidden="true"><I size={18} strokeWidth={1.75} /></span>;
}

/** One protection row (home page): its icon on its own colour and its name; when a live product proves it, the kind of
 *  product it comes from; when not, the soft "not shown here" line (never "missing"). No company name or logo: the home
 *  page lists no institutions (owner, 29.11.2026); the product screens keep both. */
export function ProtRow({ p }: { p: Protection }) {
  return (
    <li className={p.exists ? "is-ok" : "is-off"}>
      <ProtIcon k={p.key} />
      <span className="ma-protl-t">
        <b>{C.protections[p.key]}</b>
        <small>{p.exists ? C.home.from(p.from[0].type_label, p.from.length - 1) : C.home.notShown}</small>
      </span>
    </li>
  );
}

export function MyCard({ id, title, headingRef, children, aside }: {
  id: string; title: string; headingRef?: RefObject<HTMLHeadingElement>; children: ReactNode; aside?: ReactNode;
}) {
  const hid = `${id}-h`;
  return (
    <section className="sd-q-card sd-my-card" aria-labelledby={hid}>
      <div className="sd-my-card-head">
        <h2 id={hid} ref={headingRef} tabIndex={-1} className="sd-q-qtitle">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A category block's heading bar (colour from the block's `is-<key>` class) with the count beside it; the count is
 *  aria-hidden because the list under it already announces its size. */
export function SecHead({ id, title, n }: { id: string; title: string; n: number }) {
  return (
    <div className="ma-sec-h">
      <h3 id={id}>{title}</h3>
      <span className="ma-sec-n" aria-hidden="true">{n}</span>
    </div>
  );
}

export function FieldError({ id, err }: { id: string; err?: string }) {
  return err ? <p id={`my-${id}-err`} className="sd-q-error" role="alert">{err}</p> : null;
}

export function Field({ id, label, value, onChange, err, inputMode, autoComplete, maxLength, autoFocus }: {
  id: string; label: string; value: string; onChange: (v: string) => void; err?: string;
  inputMode?: "numeric" | "tel" | "text"; autoComplete?: string; maxLength?: number; autoFocus?: boolean;
}) {
  return (
    <div className="sd-q-subfield sd-my-field">
      <label htmlFor={`my-${id}`} className="sd-q-sublabel">{label}</label>
      <input
        id={`my-${id}`} className="sd-q-input" type="text" value={value} onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode} autoComplete={autoComplete} maxLength={maxLength} dir="ltr" style={{ textAlign: "right" }}
        autoFocus={autoFocus} aria-invalid={err ? true : undefined} aria-describedby={err ? `my-${id}-err` : undefined}
      />
      <FieldError id={id} err={err} />
    </div>
  );
}

export function SubmitBar({ cta, busy, busyText, secondary }: { cta: string; busy: boolean; busyText?: string; secondary?: ReactNode }) {
  return (
    <div className="sd-rk-bar sd-my-bar" role="toolbar" aria-label={C.common.navLabel}>
      {secondary}
      <button type="submit" className="sd-q-btn" disabled={busy} aria-busy={busy || undefined} aria-live={busyText ? "polite" : undefined}>
        {busy ? busyText ?? C.common.loading : cta}{!busy && <BrandIcon name="arrow-left" size={18} />}
      </button>
    </div>
  );
}

/** Focus the first field (in DOM order of `order`) that has an error. */
export function focusFirst(order: string[], errors: Record<string, string | undefined>) {
  const first = order.find((k) => errors[k]);
  if (first) window.setTimeout(() => document.getElementById(`my-${first}`)?.focus(), 0);
}

const ILS = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
export const money = (n: number) => ILS.format(n);
/** the amount, or a mask when the client hid the amounts */
export const amountOf = (n: number, hidden: boolean) => (hidden ? "₪ ••••" : money(n));
/** 7.9 -> "+7.9%", -1.25 -> "-1.25%" (two decimals at most) */
export const signedPct = (n: number) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${Math.abs(Math.round(n * 100) / 100)}%`;
export const plainPct = (n: number) => `${Math.round(n * 100) / 100}%`;
/** "2026-10" -> "10/2026" */
export const monthHe = (ym: string) => (/^\d{4}-\d{2}$/.test(ym) ? `${ym.slice(5, 7)}/${ym.slice(0, 4)}` : ym);

/** Bottom sheet dialog: focus moves to its close button, Escape and the backdrop close it, focus returns on close. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; back?.focus?.(); };
  }, [onClose]);
  return (
    <div className="ma-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ma-sheet" role="dialog" aria-modal="true" aria-label={label}>
        <span className="ma-grab" aria-hidden="true" />
        <button ref={closeBtn} type="button" className="ma-x" aria-label={C.common.close} onClick={onClose}><BrandIcon name="close" size={18} /></button>
        {children}
      </div>
    </div>
  );
}
export function dateHe(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; // dd/mm/yyyy, as the wizard prints dates
}
