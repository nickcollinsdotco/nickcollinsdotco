# Lab deployment

The public origin is **https://nickcollins-lab.vercel.app/**. The custom domain is **https://lab.nickcollins.co/**. It is live over HTTPS. Its Cloudflare DNS record is configured and Vercel reports a valid domain configuration.

- Vercel project: `nickcollins-lab`
- Team: `Nick's projects` (`nicks-projects-e1bb002d`)
- Project ID: `prj_rZg9MZIbsmLb5lCyLlrlFTfduORb`
- Current production deployment: `dpl_FZDZLZDn5xgR2dmngEpPQAQvqgtw`
- Framer project: [NFBento](https://framer.com/projects/NFBento--X21agpuwyRuksE803Qlf)
- Intended public URL: `https://lab.nickcollins.co/`

## Custom-domain DNS

The domain is assigned to the Vercel project and ownership is verified. Cloudflare is authoritative for `nickcollins.co`. The CNAME below was saved on 2026-11-02; Vercel confirms `configuredBy: CNAME` and `misconfigured: false`.

Configured record in the existing Cloudflare zone:

| Field | Value |
| --- | --- |
| Type | CNAME |
| Name | `lab` |
| Target | `78c1185325737165.vercel-dns-017.com` |
| Proxy status | DNS only |
| TTL | Auto |

This target was returned by Vercel for this project. The invoice app uses the same approach but has a different CNAME target. Preserve the existing `www`, apex, invoice, and email records. No Framer changes or hosting add-on are needed.

Verified on 2026-11-02: valid Vercel domain configuration, HTTPS, six gallery demos, successful JavaScript/CSS asset responses, theme switching, and a component share link restoring its saved values. TLS certificate `cert_KanL1LAQ0Duok1yDXLhzBoFp` has automatic renewal enabled.

The app is served at the subdomain root. Assets remain under `/lab/assets/`, and the earlier `/lab/` entry also continues to work so existing links are preserved. The prior proposal for `www.nickcollins.co/lab` is superseded; no Framer rewrite was created.

## Updating the deployed lab

Run from `workbench`:

```powershell
npm run deploy:prepare
```

This builds the app and writes `.local/deployment-files.json`, a manifest containing only the production build, mounted under `lab/`, plus a static Vercel configuration. Upload its files using the Vercel file-upload API, then create a production deployment on the existing project with the manifest's `file`, `sha`, and `size` fields. The project has no remote build/install commands: it serves the verified build directly. Check the deployment reaches READY before reporting a release.

The stable `nickcollins-lab.vercel.app` alias updates with each production deployment. There is no automatic Git deployment connection yet. The inspiration archive, source credentials, and browser notebook data are excluded. Production is public, with no Vercel sign-in requirement.

Keep notebook backups when changing origins: local development, Vercel, and `lab.nickcollins.co` each have separate browser storage. Export from the old origin and import on the new one.
