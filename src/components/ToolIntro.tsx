import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SdCrumbs } from "@/components/sd/primitives";
import SdSpot from "@/components/sd/SdSpot";
import type { SpotName } from "@/components/sd/spots";
import "@/plan/plan.css";
import "./ToolIntro.css";

interface ToolIntroProps {
  title: string;
  lead: string;
  illustration: SpotName;
  tone: "lilac" | "mint" | "sky";
  crumbs: { label: string; to?: string }[];
  details?: ReactNode;
  secondary?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}

export default function ToolIntro({ title, lead, illustration, tone, crumbs, details, secondary, actions, meta, children }: ToolIntroProps) {
  return (
    <section className="sd-wrap sp tool-intro" data-tone={tone} aria-labelledby="tool-title">
      <div className="tool-intro-top">
        <Link className="tool-intro-back" to="/seeld-tools">
          <ArrowRight size={18} aria-hidden="true" />למרכז הכלים
        </Link>
        <SdCrumbs items={crumbs} />
        {secondary}
      </div>
      <div className="tool-intro-card">
        <h1 id="tool-title">{title}</h1>
        <p>{lead}</p>
        <SdSpot name={illustration} size={144} />
        {details && <details><summary>איך עובד השאלון?</summary><p>{details}</p></details>}
      </div>
      {actions && <div className="tool-intro-actions">{actions}</div>}
      {meta && <div className="tool-intro-meta">{meta}</div>}
      {children}
    </section>
  );
}
