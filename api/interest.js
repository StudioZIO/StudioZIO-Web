// Sonavyr expression-of-interest UI has been removed; close the public HTTP
// endpoint so no external traffic can consume Upstash quota or mint cookies.
// Existing Redis records and server/interest.mjs remain intact.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.statusCode = 410;
  res.end(JSON.stringify({ error: 'Interest endpoint is closed.' }));
}
