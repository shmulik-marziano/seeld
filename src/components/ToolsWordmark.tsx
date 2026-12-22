import "./ToolsWordmark.css";

export default function ToolsWordmark() {
  return (
    <div className="st-wordmark" lang="en" dir="ltr">
      <svg className="st-glyph" aria-hidden="true" viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g className="st-traces" stroke="currentColor" strokeWidth="2.6">
          <path d="M6 24h5l9-9V9M24 42v-5l9-9h6" />
          <circle cx="20" cy="6" r="2.7" />
          <circle cx="42" cy="28" r="2.7" />
        </g>
        <path fill="#ddf4fc" stroke="#003d30" strokeWidth="3.1"
          d="M33.1 5.2a10.2 10.2 0 0 0-8.3 13.2L6.4 34.2a5.4 5.4 0 1 0 7.5 7.6l15.9-18.4A10.3 10.3 0 0 0 43 14.3l-6.7 4.2-5.9-3.3-.3-5.4 5.6-4.5a10.3 10.3 0 0 0-2.6-.1Z" />
        <circle cx="10.1" cy="38" r="2.1" fill="currentColor" />
        <path d="m16 32 8-8" stroke="currentColor" strokeWidth="2.2" />
        <path d="M6.7 12.2h6m-3-3v6" stroke="currentColor" strokeWidth="2.4" />
      </svg>
      <span className="st-seeld">SeelD</span>{" "}
      <span className="st-tools">Tools</span>
    </div>
  );
}
