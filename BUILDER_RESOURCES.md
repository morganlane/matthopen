# Builder resources and integration rules

This project follows the supplied free builder/CMS/MCP directory. These rules keep the editor expandable without mixing incompatible runtimes.

## Active integrations

- **Craft.js** is the single component-tree organizer. The existing site schema remains the persistence format while the Craft panel owns layer selection, nesting and reordering.
- **Carbon** supplies editor interaction patterns, semantic colors and the toolbar icon set. The hosted Carbon MCP is configured for authenticated development sessions.
- **Radix Themes** remains available as an exported page component family, not as the editor shell.
- **Playwright MCP** and **Chrome DevTools MCP** are configured for interaction and rendering checks.
- **shadcn/ui MCP** is configured as a registry source for future component imports.
- **Filesystem MCP** is scoped to the repository directory (`.`), not the user home directory.

## Import policy

Component libraries are sources, not a second editor engine. Before adapting a component, record its source URL, version and license. Convert it to the builder's section schema and test editing, keyboard access, mobile layout and publishing.

Do not run Craft.js, GrapesJS, Vvveb and Puck against the same live component tree. Legacy integrations may remain as separate experiments, but Craft.js is canonical for new builder work.

## Font policy

The user-supplied Helvetica files are served from `assets/fonts/helvetica`. The editor, canvas and published site all use the `Matt Helvetica` family name so regular, light, bold, oblique and bold-oblique faces resolve from the same package. Do not reintroduce the former remote Helvetica stylesheet.

The supplied archive did not include a license file. Confirm redistribution rights before using these font binaries outside this repository or in a commercial release.
