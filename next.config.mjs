/**
 * Security headers on every page.
 *
 * - frame-ancestors / X-Frame-Options: no other site can show Iris Monde inside
 *   a frame, which stops "clickjacking" (an invisible copy of the app placed
 *   over a fake page so the user clicks real buttons without knowing).
 * - object-src / base-uri / form-action: no plugins, no rewriting where links
 *   point, and forms can only submit to Iris Monde itself.
 * - nosniff: the browser never guesses a file's type (an upload can't turn
 *   into a script).
 * - Referrer-Policy: other sites only ever see the domain, never a full link
 *   (links can carry invitation or reset tokens).
 * - Permissions-Policy: the app never uses the camera, microphone or location.
 *
 * Scripts and styles are deliberately not restricted here: Next.js needs
 * inline scripts, and a strict script policy needs nonces on every page.
 */
const csp = [
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
