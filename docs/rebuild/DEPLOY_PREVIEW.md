# First Worker preview

After the owner approves, these steps create one assets-only Worker named `nickcollins-site-preview`, with its first deployed version at `https://nickcollins-site-preview.<subdomain>.workers.dev`. Use the URL printed by Wrangler. The target account needs an existing `workers.dev` subdomain and the Worker name must be free. Version URLs are disabled in the committed config. A first `wrangler deploy` uploads the static assets and activates the version at the dedicated Worker's hostname. [Static Assets](https://developers.cloudflare.com/workers/static-assets/) · [Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)

This touches no DNS record, custom domain or zone route. Mail records, the existing Framer site and the Vercel projects for `lab.` and `invoice.` stay as they are.

## Token

Use the **Edit Cloudflare Workers** API token template and remove every permission except **Account → Workers Scripts → Write** (labelled **Edit** in some dashboards). Scope account resources to **Include → Specific account**, selecting the target account. Use no zone or user permissions. Set a short expiry, such as one hour. This permission is account-scoped, so check the Worker name and account before running the command. Supply the account ID explicitly for Wrangler's account selection. [Token templates](https://developers.cloudflare.com/fundamentals/api/reference/template/)

## Build and upload

From the reviewed checkout at the repository root, use Bash or Git Bash and Node 24. Run the stealth check before deploying.

```bash
set -e
node scripts/check-stealth.mjs --tree apps
node scripts/check-stealth.mjs --tree docs/rebuild
cd apps/site
npm ci
SITE_ENV=preview npm run build
npm run budgets
npx playwright install chromium
npm run test:e2e
```

In the same directory, use the token only in the environment of the upload command. Keep it out of repository files and CI.

```bash
(
  read -rp 'Cloudflare account ID: ' preview_account
  read -rsp 'Cloudflare API token: ' preview_token
  printf '\n'
  test -n "$preview_account" && test -n "$preview_token" || exit 1
  CLOUDFLARE_ACCOUNT_ID="$preview_account" CLOUDFLARE_API_TOKEN="$preview_token" \
    npx --yes wrangler@4.171.1 deploy --config wrangler.jsonc --strict
)
```

## Verify

```bash
read -rp 'Preview URL printed by Wrangler: ' preview_url
preview_url="${preview_url%/}"
curl -fsSI "$preview_url/"
curl -sSI "$preview_url/portfolio"
curl -sSI "$preview_url/404"
curl -fsS "$preview_url/robots.txt"
node ../../scripts/migrate/redirects/check.mjs --base "$preview_url" --env preview
```

Expect 200, 308 and 404 respectively, each with `X-Robots-Tag: noindex`. Expect `Disallow: /` in robots and zero probe failures, with the two reviewed differences listed by name. The probe's completeness check needs the original local Phase 0 export. [Remaining preview checks](PLUMBING.md#verify-on-the-preview)

The `workers.dev` URL is public. Indexing directives do not restrict access. If private review is required, the owner separately configures Cloudflare Zero Trust Access for this Worker's deployment hostname with an allow policy for reviewers. Automated probes would then need a separately authorised Access service token or a browser session signed in as an allowed reviewer. [Access on workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/#manage-access-to-workersdev)

## Remove the preview

After owner approval, delete **nickcollins-site-preview** in **Workers & Pages → Worker → Settings → Delete** in the same account. Verify the printed preview URL no longer serves the site and revoke the short-lived token if it is still active.
