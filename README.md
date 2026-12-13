# Navoke Model Renderer

Navoke workflow plugin `navoke.model-renderer` for plugin API 1. Navoke supplies Three.js and Chromium at runtime. For rendering tests, run `npx playwright install chromium` after installing development dependencies. On headless Linux, unset DISPLAY if X11 is unavailable.

## Workflows

- `navoke.model-renderer.render-image`
- `navoke.model-renderer.geometry-bounds`

## Install

Open a project in Navoke and paste the public GitHub repository URL into **Plugins**.
Review the source and capabilities before approving. For a local install, use a clean
checkout of this repository and select its root folder in **Plugins**.
The compiled JavaScript is included. Navoke supplies the workflow SDK.

## Development

Use Node.js 22.12 or newer. Run `npm ci`, `npm run typecheck`, `npm run build`
and `npm test`. Keep the plugin ID and workflow IDs stable. For an update,
increase the semantic version in `plugin.json` and synchronize the package and
workflow versions. Rebuild and commit the runtime files in `dist/` to `main`.
Navoke installs from that branch without running npm.

Extracted from Based.Navoke at `4e4f5d9`. See [LICENSE](LICENSE).
