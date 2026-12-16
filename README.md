# Navoke Model Renderer

Navoke workflow plugin `navoke.model-renderer` for plugin API 2. Requires Navoke 0.3.0 or later. The desktop app supplies Three.js and runs an offscreen Electron page with a fresh in-memory session per operation. No sign-in, listening server or separate browser is needed. Upgrade Navoke first. Older installations can use the previous plugin version.

Render an OBJ or FBX, or a ZIP containing the model and textures. Convert GLB to a textured OBJ package first. The image workflow returns a PNG and camera metadata. Both workflows include bounds in their outputs.

Run `node tests/integrated.cjs /path/to/built/Navoke /path/to/textured.zip` from the plugin checkout to compare render and analysis bounds, check pixel colors, alpha and cleanup with a textured model and the FBX fixture. Choose a colored subject that fits within the default camera. Set `NAVOKE_TEST_EXECUTABLE` to test a packaged app.

Playwright is a development dependency for the independent test harness only. For rendering tests, run `npx playwright install chromium` after installing development dependencies. On headless Linux, unset DISPLAY if X11 is unavailable.

## Workflows

Use `navoke workflows` to choose a workflow and `navoke workflow <workflowId>` to read its installed guide before preparing inputs.

- [`navoke.model-renderer.render-image`](skills/render-image.md)
- [`navoke.model-renderer.geometry-bounds`](skills/geometry-bounds.md)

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
