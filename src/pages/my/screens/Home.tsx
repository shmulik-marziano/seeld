// Home (spec ס3, the "בית" tab). Design pass 2026-11-29 (the owner's client-area mock): a light greeting card with how many
// covers the file shows and its date, quick actions, the covers that appear with where each comes from (the ones that do not
// appear are on the insurance tab, with what each state means), the money card (saved, how it splits, what is paid for
// insurance), up to three plain notices as a fold-out list, and the contact card. On a wide screen two columns, on a phone
// one column in the order a client reads it. Everything comes from GET /portfolio (shell context); nothing here is computed
// beyond sums of reported figures (lib/client-area/overview.ts). Owner rules: no agent's name, no promise, one action each.
import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { CaError, CaLoading } from "@/components/sd/client";
import { ContactIcons } from "@/components/sd/ContactIcons";
import { MY_ROUTE } from "@/lib/client-area/config";
import { MY_COPY as C } from "@/lib/client-area/copy";
import { buildOverview, frequencyOf } from "@/lib/client-area/overview";
import { useArea } from "../context";
import { amountOf, CompanyMark, dateHe, ProtRow } from "../parts";

const SPLIT_COLOR: Record<string, string> = { pension: "#7FA877", hishtalmut: "#C39A52", gemel: "#6F8DB5", savings: "#D4B37E" };

/** Thin line art behind the greeting (decorative). */
function Waves() {
  const lines = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg className="ma-hello-art" viewBox="0 0 320 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {lines.map((i) => (
        <path key={i} d={`M-10 ${150 - i * 4} C 70 ${150 - i * 9}, 120 ${20 + i * 3}, 200 ${60 + i * 2} S 300 ${10 + i * 6}, 340 ${30 + i * 5}`} />
      ))}
    </svg>
  );
}

export function Home() {
  const { me, portfolio, reloadPortfolio, hidden, toggleHidden, requestsEnabled, openRequest } = useArea();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const asOf = portfolio.state === "ok" ? portfolio.data.as_of : me.data_as_of;
  const ov = useMemo(() => (portfolio.state === "ok" ? buildOverview(portfolio.data.categories, new Date()) : null), [portfolio]);
  const found = ov ? ov.protections.filter((p) => p.exists) : [];
  const showMoney = !!ov && (ov.savingsTotal > 0 || ov.policiesActive > 0);

  return (
    <div className="ma-stack ma-home">
      <section className="ma-hello" aria-labelledby="ma-hello-h">
        <Waves />
        <h2 id="ma-hello-h" ref={heading} tabIndex={-1} className="ma-hello-h">{C.home.title(me.client.first_name)}</h2>
        {found.length > 0 && (
          <p className="ma-hello-big"><b>{found.length}</b><span>{C.home.coveredK(found.length)}</span></p>
        )}
        {asOf && <p className="ma-hello-date">{C.home.asOf(dateHe(asOf))}</p>}
      </section>

      {portfolio.state === "loading" && <CaLoading label={C.common.loading} tone="sage" />}
      {portfolio.state === "error" && <CaError title={portfolio.text} onRetry={reloadPortfolio} actionLabel={C.errors.retry} />}
      {ov && !ov.hasData && <p className="sd-my-empty">{C.home.noData}</p>}

      <div className="ma-grid">
        <div className="ma-col">
          {found.length > 0 && (
            <section className="ma-card ma-o-prot" aria-labelledby="ma-prot-h">
              <div className="ma-card-head">
                <h3 id="ma-prot-h" className="ma-h2">{C.home.protectionsTitle}</h3>
                <Link to={`${MY_ROUTE}/insurance`} className="ma-more">{C.home.toInsurance}<BrandIcon name="arrow-left" size={15} /></Link>
              </div>
              <ul className="ma-protl" aria-labelledby="ma-prot-h">
                {found.map((p) => <ProtRow key={p.key} p={p} />)}
              </ul>
              <p className="ma-fine">{C.home.protectionsNote}</p>
            </section>
          )}

          {ov && ov.notices.length > 0 && (
            <section className="ma-card ma-o-notes" aria-labelledby="ma-notes-h">
              <div className="ma-card-head"><h3 id="ma-notes-h" className="ma-h2">{C.home.noticesTitle}</h3></div>
              <div className="ma-acc">
                {ov.notices.map((n, i) => n.kind === "ending" ? (
                  <details key={n.product.id} className="ma-acc-i" open={i === 0}>
                    <summary>
                      <span className="ma-acc-t">{C.home.ending(n.product.type_label, dateHe(n.product.end))}</span>
                      <CompanyMark label={n.product.company_label} />
                      <BrandIcon name="chevron-down" size={18} className="ma-acc-chev" />
                    </summary>
                    <div className="ma-acc-b">
                      <p>{n.product.company_label}{typeof n.product.premium === "number" ? ` · ${amountOf(n.product.premium, hidden)} ${C.insurance.per[frequencyOf(n.product)]}` : ""}. {C.home.endingText}</p>
                      {requestsEnabled && <button type="button" className="ma-btn is-line is-s" onClick={() => openRequest("insurance")}>{C.home.askCta}</button>}
                    </div>
                  </details>
                ) : (
                  <details key="inactive" className="ma-acc-i" open={i === 0}>
                    <summary>
                      <span className="ma-acc-t">{C.home.inactiveEmpty(n.count)}</span>
                      <BrandIcon name="chevron-down" size={18} className="ma-acc-chev" />
                    </summary>
                    <div className="ma-acc-b">
                      <p>{C.home.inactiveEmptyText}</p>
                      <Link to={`${MY_ROUTE}/savings?f=gemel`} className="ma-btn is-line is-s">{C.home.view}</Link>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="ma-col">
          <section className="ma-card ma-o-quick" aria-labelledby="ma-quick-h">
            <h3 id="ma-quick-h" className="ma-h2">{C.home.quickTitle}</h3>
            <ul className="ma-quick">
              {requestsEnabled && (
                <li><button type="button" onClick={() => openRequest(null)}><span className="ma-qi is-ask"><BrandIcon name="message" size={20} /></span>{C.home.askCta}</button></li>
              )}
              {requestsEnabled && (
                <li><Link to={`${MY_ROUTE}/requests`}><span className="ma-qi is-track"><BrandIcon name="clock" size={20} /></span>{C.home.quickTrack}</Link></li>
              )}
              <li><Link to={`${MY_ROUTE}/documents`}><span className="ma-qi is-docs"><BrandIcon name="document" size={20} /></span>{C.documents.title}</Link></li>
            </ul>
          </section>

          {showMoney && ov && (
            <section className="ma-card ma-o-money" aria-labelledby="ma-money-h">
              <div className="ma-card-head">
                <h3 id="ma-money-h" className="ma-h2">{C.savings.title}</h3>
                <button type="button" className="ma-eye" onClick={toggleHidden} aria-pressed={hidden} aria-label={hidden ? C.common.showAmounts : C.common.hideAmounts}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                </button>
              </div>
              {ov.savingsTotal > 0 && (
                <>
                  <Link to={`${MY_ROUTE}/savings`} className="ma-money-row">
                    <span className="ma-money-k">{C.home.moneyK}</span>
                    <span className="ma-hero-num">{amountOf(ov.savingsTotal, hidden)}</span>
                    <BrandIcon name="arrow-left" size={16} />
                  </Link>
                  {ov.split.length > 1 && (
                    <div className="ma-bar" role="img" aria-label={ov.split.map((s) => `${C.savings.filters[s.key] ?? ""} ${s.pct}%`).join(", ")}>
                      {ov.split.map((s) => <span key={s.key} style={{ width: `${Math.max(s.pct, 2)}%`, background: SPLIT_COLOR[s.key] }} />)}
                    </div>
                  )}
                  <ul className="ma-split">
                    {ov.split.map((s) => (
                      <li key={s.key}><span><i style={{ background: SPLIT_COLOR[s.key] }} />{C.savings.filters[s.key]}</span><b>{amountOf(s.amount, hidden)}</b></li>
                    ))}
                  </ul>
                </>
              )}
              {ov.policiesActive > 0 && (
                <Link to={`${MY_ROUTE}/insurance`} className="ma-money-row is-ins">
                  <span className="ma-money-k">{C.home.insuranceK}
                    {ov.yearlyPremium > 0 && <small>{C.home.plusYearly(amountOf(ov.yearlyPremium, hidden))}</small>}
                  </span>
                  <span className="ma-hero-num is-s">{amountOf(ov.monthlyPremium, hidden)} <small>{C.home.perMonth}</small></span>
                  <BrandIcon name="arrow-left" size={16} />
                </Link>
              )}
            </section>
          )}

          <section className="ma-contact ma-o-contact" aria-labelledby="ma-ask-h">
            <div className="ma-contact-top">
              <span className="ma-contact-ic" aria-hidden="true"><BrandIcon name="user" size={20} /></span>
              <div>
                <h3 id="ma-ask-h" className="ma-h3">{C.home.askTitle}</h3>
                {me.client.agency_name && <p className="ma-contact-name">{me.client.agency_name}</p>}
              </div>
            </div>
            <p className="ma-contact-txt">{C.home.askText}</p>
            <div className="ma-contact-act">
              {requestsEnabled && <button type="button" className="ma-btn is-green" onClick={() => openRequest(null)}>{C.home.askCta}</button>}
              {requestsEnabled !== null && <ContactIcons dept="general" tone="dark" />}
            </div>
          </section>
        </div>
      </div>

      <p className="ma-disclaimer">{C.home.disclaimer}</p>
    </div>
  );
}
