/**
 * JEE PRE private question-bank API
 * Deploy as a Cloudflare Worker. Configure secrets:
 *   GITHUB_TOKEN  = fine-grained token with Contents: Read-only on echo-kernel/Jee-master
 *   APP_PASSWORD  = a long private passphrase you choose
 */
const ALLOWED_ORIGIN = "https://echo-kernel.github.io";
const SOURCE = "https://api.github.com/repos/echo-kernel/Jee-master/contents/data/jee-main-pyqs.json";
function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Password",
    "Vary": "Origin"
  };
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(request.url);
    if (url.pathname !== "/api/questions" || request.method !== "GET")
      return new Response("Not found", { status: 404, headers });
    if (origin !== ALLOWED_ORIGIN)
      return new Response("Origin not allowed", { status: 403, headers });
    const supplied = request.headers.get("X-App-Password") || "";
    if (!env.APP_PASSWORD || supplied.length !== env.APP_PASSWORD.length ||
        supplied !== env.APP_PASSWORD)
      return new Response("Access denied", { status: 401, headers });
    if (!env.GITHUB_TOKEN)
      return new Response("Backend is missing GITHUB_TOKEN secret", { status: 503, headers });
    const upstream = await fetch(SOURCE, {
      headers: {
        "Authorization": "Bearer " + env.GITHUB_TOKEN,
        "Accept": "application/vnd.github.raw+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "JEE-PRE-private-bank"
      },
      cf: { cacheTtl: 0, cacheEverything: false }
    });
    if (!upstream.ok)
      return new Response("Private repository fetch failed (" + upstream.status + ")", { status: 502, headers });
    const outHeaders = new Headers(headers);
    outHeaders.set("Content-Type", "application/json; charset=utf-8");
    outHeaders.set("Cache-Control", "no-store, private");
    outHeaders.set("X-Content-Type-Options", "nosniff");
    return new Response(upstream.body, { status: 200, headers: outHeaders });
  }
};
