// Vercel Routing Middleware: reports each page request to Agent Analytics, which identifies and
// verifies AI crawlers and agents (GPTBot, ClaudeBot, ChatGPT agent...). Crawlers never run
// JavaScript, so they are only visible here, at the server.
// It does nothing unless PUBLIC_AGENT_ANALYTICS_URL and PUBLIC_AGENT_ANALYTICS_KEY are set in Vercel.
// It never changes the response: the report is sent in the background after the page is served.

const HEADERS = ['user-agent', 'referer', 'accept', 'signature', 'signature-input', 'signature-agent'];

export const config = {
  // Pages, plus the files crawlers read to decide what to fetch (robots.txt, llms.txt, sitemap).
  // Astro's hashed assets and other static files are skipped.
  matcher: [
    '/((?!_astro/|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|mjs|map|woff2?|webmanifest|txt|xml)$).*)',
    '/robots.txt',
    '/llms.txt',
    '/sitemap.xml',
    '/sitemap-index.xml',
  ],
};

export default function middleware(request, context) {
  const base = process.env.PUBLIC_AGENT_ANALYTICS_URL;
  const key = process.env.PUBLIC_AGENT_ANALYTICS_KEY;
  if (!base || !key) return;

  const headers = {};
  for (const h of HEADERS) {
    const v = request.headers.get(h);
    if (v) headers[h] = v;
  }
  const event = {
    ts: Date.now(),
    method: request.method,
    url: request.url,
    status: 0, // not known yet in middleware
    ip: request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '',
    country: request.headers.get('x-vercel-ip-country') || '',
    headers,
  };
  const report = fetch(`${base.replace(/\/$/, '')}/api/collect`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-aa-key': key },
    body: JSON.stringify({ events: [event] }),
  }).catch(() => {});
  context?.waitUntil?.(report);
  // Returning nothing lets Vercel serve the page as usual.
}
