// Only the approved consumer release. Never forward client headers, query parameters,
// report content or cookies. Refresh the digest after reviewing a new Inscomp release.
const source = "https://inscomp.smshmil.chatgpt.site/inscomp/data/catalog.json";
const approvedDigest = "902ab836f6eb365c758d2b047c8856fc0172f1c5634f1eed664e269849ca51c1";

async function handler(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const result = await fetch(source, {
      redirect: "error",
      credentials: "omit",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(7800),
    });
    if (!result.ok || Number(result.headers.get("content-length")) > 2500000) throw Error();
    const bytes = await result.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const digest = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
    if (digest !== approvedDigest) throw Error();
    return new Response(request.method === "HEAD" ? null : bytes, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=604800",
        "X-Robots-Tag": "noindex, noarchive",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
export default { fetch: handler };
