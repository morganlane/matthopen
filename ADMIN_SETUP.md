# GitHub Pages admin setup

Public site: https://morganlane.github.io/matthopen/
Admin: https://morganlane.github.io/matthopen/admin/

GitHub Pages is static and cannot safely validate a password or commit to GitHub. A Cloudflare Worker provides those operations.

1. Deploy the Worker in `worker/` with Cloudflare Workers (Wrangler deploy, or paste `worker/src/index.js` into a new Worker).
2. Add **encrypted Worker secrets** `ADMIN_PASSWORD` (choose a unique strong password), `SESSION_SECRET` (random 32+ character secret), and `GITHUB_TOKEN` (fine-grained PAT restricted to `morganlane/matthopen`, Contents read/write).
3. Edit `admin/config.js` to set `window.MATT_HOPEN_API = 'https://YOUR-WORKER.workers.dev';` and commit it. This URL is public and is not a credential.
4. Visit /matthopen/admin/ and log in with username `matthopen` and your configured `ADMIN_PASSWORD`.
5. Save & Publish writes a new `site.json` commit to GitHub; GitHub Pages deploys that commit. Deployment is asynchronous. Version History restores old commits via a new commit.

**Do not put your password or GitHub token in the repository.** The originally requested password `matthopen` is insecure and should not be used. The worker restricts CORS to the GitHub Pages origin; authentication is still enforced by the Worker on every API request. Sessions expire after one hour.

This is a minimal initial admin implementation; it has no rate limiter, account lockout, binary media upload, or multiuser roles. Add Cloudflare WAF/rate limiting to /login before public production use.
