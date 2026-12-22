# Matt Hopen · Cloudflare Pages CMS

This repository contains a public portfolio and an authenticated admin editor.

## Deploy

1. In Cloudflare, create **Workers & Pages → Pages → Connect to Git** and select `morganlane/matthopen`, branch `main`.
2. Framework preset: **None**. Build command: leave empty. Output directory: `.` (repository root). Deploy. Pages Functions in `functions/` provide the server API.
3. Add a Cloudflare Access **self-hosted application** protecting BOTH `yourdomain.com/admin/*` and `yourdomain.com/api/*` (also protect `/admin` and `/api` as needed). Use a policy permitting only Matt's verified email. This is **not** a username/password form; Cloudflare Access handles identity and MFA.
4. Copy the Access application AUD tag. Set Cloudflare Pages environment variables: `ACCESS_TEAM_DOMAIN` (e.g. `https://your-team.cloudflareaccess.com`), `ACCESS_AUD` (AUD tag), and **encrypted secret** `GITHUB_TOKEN`.
5. Create a fine-grained GitHub PAT with **Contents: Read and write**, scoped ONLY to `morganlane/matthopen`. Store it as an encrypted Cloudflare secret; NEVER commit it. Rotate it periodically. Alternatively use a GitHub App installation token broker.
6. Set production branch to `main`, enable auto deployments, and attach the custom domain. Visit `/admin/`, authenticate with Cloudflare Access, edit and publish. Publishing updates `site.json` on GitHub, which triggers a Cloudflare Pages deployment (usually not instantaneous).

## Version history

Every Publish writes a GitHub commit with the entered change notes. History shows the most recent 40 commits affecting `site.json`. Restore reads that file at a historical commit and creates a NEW commit; history is preserved.

## Security / limitations

- **Never use `matthopen` as the password.** It is publicly disclosed and easy to guess. Set up Cloudflare Access with email OTP or identity provider and MFA.
- The server verifies Cloudflare Access RS256 JWTs against the team's JWKS and AUD. Configure Access protection on both routes before use.
- Publishing changes the site content; deployment takes time. The editor is not a production-grade WYSIWYG and does not yet support uploading binary images. Use HTTPS image URLs. Custom HTML is displayed in a sandboxed iframe without scripts.
- GitHub Contents API uses optimistic file SHA checks, so simultaneous publishes can conflict instead of silently overwriting.
- Do not remove `functions/` or expose the GitHub token in browser JavaScript.

## Radix Themes in Studio

Open the Components panel and expand **Radix Themes**. Drag or click a Button, Badge, Card, Callout, Text field, Checkbox, Switch, Slider, or Separator. Set label/heading and component content in Content, then set accent, appearance, radius, size, and variant under Style. These are native section models and use the same draft, undo, preview, duplication and publishing flow as existing blocks. Input controls are standalone UI elements (not a form submission service); buttons can link to a destination. Radix Themes 3.2.1 and React 18.3.1 are loaded from pinned browser CDN URLs only when a page contains a Radix section, so the existing no-build GitHub Pages setup stays unchanged. Native fallback controls are used if the library fails to load. The existing portfolio content is not modified.

## Studio revamp release candidate

See [STUDIO_REVAMP.md](STUDIO_REVAMP.md) for the Carbon-based shell, rich text toolbar, Craft.js layer organizer, local browser tests, and deployment gates. The existing renderer remains compatible with existing published content.
