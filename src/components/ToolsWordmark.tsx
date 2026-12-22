import "./ToolsWordmark.css";

export default function ToolsWordmark() {
  return (
    <h1 className="st-wordmark" lang="en" dir="ltr">
      <span className="st-seeld">SeelD</span>{" "}
      <span className="st-tools">Tools</span>
      <svg className="st-glyph" aria-hidden="true" viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient id="st-core" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#38c8f3" />
            <stop offset="1" stopColor="#087cae" />
          </linearGradient>
        </defs>
        <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M16 4v6m8-7v7m8-6v6M16 38v6m8-6v7m8-7v6" />
          <path d="M4 16h6m-7 8h7m-6 8h6M38 16h6m-6 8h7m-7 8h6" />
        </g>
        <rect x="9" y="9" width="30" height="30" rx="7" fill="#003d30" />
        <rect x="13" y="13" width="22" height="22" rx="4" fill="url(#st-core)" />
        <path fill="#fff" d="M24 15.5C25 21 27 23 32.5 24 27 25 25 27 24 32.5 23 27 21 25 15.5 24 21 23 23 21 24 15.5Z" />
      </svg>
    </h1>
  );
}
