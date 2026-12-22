# Studio redesign — staged release candidate

Base repository: morganlane/matthopen, commit 5cd92eafe7c29320a49c6377015584aec92b13b7.

## What's included
- Carbon-inspired semantic color roles, high-contrast header, separate Layers and Components views, more compact inspector, blue focus and active states, responsive shell.
- Actual Carbon icons generated from @carbon/icons-react and Carbon React buttons in the Craft layer panel.
- Rich text toolbar on heading/body selections: double-click canvas text or use Format text / Format heading / Format body in inspector. Apply commits rich HTML plus a plain-text compatibility field into the same site.json model. Sanitizer runs at save and render; unsafe tags, event handlers, and unsupported links are dropped.
- Craft.js 0.2.12 integrated in Organize layers: drag, reorder, nest, select, undo, redo, and apply changes to original page schema. Native canvas and its existing section model remain canonical; this is not a full Craft migration.
- Input control attachment inserts a URL, not binary upload. Standalone checkboxes in public text can be toggled locally, not submitted. Rich formatting is designed for headings/body, not every arbitrary custom HTML element.
- Existing site.json, publishing authentication, API endpoint and public assets are unchanged.
- Carbon MCP config is prepared for Codex and MCP JSON clients; actual remote authentication needs IBMid. Session-level install failed because the home config filesystem was read-only. No tokens stored.
- Design references: https://www.carbondesignsystem.com/getting-started/carbon-mcp/overview ; https://www.carbondesignsystem.com/building-blocks/core/patterns/text-toolbar ; https://craft.js.org/docs/concepts/nodes ; https://craft.js.org/docs/api/useEditor ; https://github.com/ryanthedev/design-for-ai

## Build
Run npm ci --ignore-scripts, then npm run build in a checkout. The committed static assets allow existing no-build hosting. Build: npm run build:craft and npm run build:icons. The generated bundle contains library code; associated licenses are in admin/vendor/licenses.

## Local tests
Install Playwright Python and a compatible Chromium. Set CHROMIUM_PATH to the executable path, then run npm test. Tests intercept all network traffic and mock the authenticated API: they will not publish real changes. Test fixtures add temporary example sections in-memory, never into site.json.

Passed in Chromium:
- selected-word bold and italic, live DOM computed font weight/style, undo and redo
- whole-heading font weight and italic in Style inspector
- typeface, type size, underline, strike, text color, highlight, clear formatting
- unordered/ordered/check lists, alignment, indent/outdent, quote
- hyperlink/unlink, URL attachment, table creation, checked state
- clipboard copy/cut/paste, delete, toolbar undo/redo, find, arrow-key navigation
- sanitizer rejection of executable markup and javascript URL
- layers and components tabs, component searching, Craft node selection and move up, actual drag reorder preserving identities
- 390px shell width, mock publish payload, no page errors on tested path

## Pending before production
- Authorize Carbon MCP using IBMid and use its code-audit capability.
- Full regression across existing third-party Radix, Vvveb and GrapesJS modules, all responsive/breakpoint/state style controls, every pre-existing template, full browser/device matrix and production-authenticated upload/history/publish paths. Existing legacy editor was not completely replaced with Craft.
- Review actual deployment and verify the published site after a test deployment to a nonproduction branch or staging environment.

No changes have been pushed to main. Do not use the test publisher against the production site.
