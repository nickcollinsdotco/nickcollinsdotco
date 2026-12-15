import { canonicalHost } from "../../integrations/site.mjs";

export function GET() {
  const expires = new Date();
  const month = expires.getUTCMonth();
  expires.setUTCFullYear(expires.getUTCFullYear() + 1);
  if (expires.getUTCMonth() !== month) expires.setUTCDate(0);
  return new Response([
    "Contact: mailto:hi@nickcollins.co",
    `Expires: ${expires.toISOString()}`,
    `Canonical: ${canonicalHost}/.well-known/security.txt`,
    "Preferred-Languages: en",
    "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
