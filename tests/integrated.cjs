// Offline cross-repository check. Run after building both worktrees.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createRequire } = require("node:module");
const { setTimeout: delay } = require("node:timers/promises");

async function main() {
  assert.equal(process.argv.length, 4, "Expected Navoke directory and fixture path");
  const [core, model] = process.argv.slice(2).map(file => fs.realpathSync(file));
  const { _electron } = createRequire(path.join(core, "package.json"))("playwright");
  const scratch = path.resolve(__dirname, "../.tmp");
  fs.mkdirSync(scratch, { recursive: true });
  const root = fs.mkdtempSync(path.join(scratch, "render-"));
  const project = path.join(root, "project");
  const plugin = path.join(root, "plugin");
  fs.mkdirSync(project);
  fs.mkdirSync(plugin);
  for (const name of ["dist", "plugin.json", "skills"]) {
    fs.cpSync(path.join(__dirname, "..", name), path.join(plugin, name), { recursive: true });
  }
  const input = path.join(root, "input.json");
  const cli = (...args) => JSON.parse(execFileSync(process.execPath, [
    path.join(core, "dist/cli/index.js"), "--project", project, ...args
  ], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
  const app = await _electron.launch({
    ...(process.env.NAVOKE_TEST_EXECUTABLE ? { executablePath: process.env.NAVOKE_TEST_EXECUTABLE } :
      { args: [path.join(core, "dist/main/main.js")] }),
    env: { ...process.env, NAVOKE_USER_DATA_DIR: path.join(root, "profile") }
  });
  try {
    const page = await app.firstWindow();
    await page.evaluate(async dir => {
      await window.navoke.dismissFirstRunAgentSetup();
      await window.navoke.openProject(dir);
    }, project);
    await page.reload();
    await page.getByRole("button", { name: "Runs", exact: true }).waitFor();
    cli("plugin-install", plugin);
    const manifest = require("../plugin.json");
    const available = cli("workflows").workflows;
    for (const id of manifest.workflows) {
      const guide = fs.readFileSync(path.join(plugin, manifest.agentInstructions[id]), "utf8");
      const summary = guide.split(/\r?\n/).find(line => line.trim() && !line.startsWith("#"));
      const listed = available.find(entry => entry.manifest.id === id);
      assert.deepEqual(listed.agentInstructions, { summary });
      const detail = cli("workflow", id).workflow;
      assert.equal(detail.plugin.version, manifest.version);
      assert.deepEqual(detail.agentInstructions, { summary, markdown: guide });
    }
    const fbx = path.resolve(__dirname, "fixtures/color-plane.fbx");
    for (const modelFile of [model, fbx]) {
      let bounds;
      for (const kind of ["geometry-bounds", "render-image", "render-image"]) {
        const render = kind === "render-image";
        const camera = modelFile === fbx ? { rotationX: 0, rotationY: 0, backgroundColor: "#ffffff" } :
          { rotationX: 12, rotationY: 25 };
        fs.writeFileSync(input, JSON.stringify({ modelFile, ...(render ? {
          width: 640, height: 640, distance: 3.2, ...camera
        } : {}) }));
        const start = Date.now();
        const id = cli("run", "navoke.model-renderer." + kind, "--input", input).run.id;
        for (let attempt = 0; ; attempt++) {
          const { run, artifacts } = cli("get", id).detail;
          if (run.status === "completed") {
            assert.ok(run.output.bounds.vertexCount > 0);
            if (bounds) assert.deepEqual(run.output.bounds, bounds);
            bounds = run.output.bounds;
            if (modelFile === fbx) assert.equal(bounds.vertexCount, 6);
            if (render) {
              const file = artifacts.find(item => item.kind === "image");
              assert.ok(file && run.output.artifactIds.includes(file.id));
              const pixels = await app.evaluate(({ nativeImage }, filename) => {
                const image = nativeImage.createFromPath(filename);
                const bitmap = image.toBitmap();
                let foreground = 0, colored = 0;
                for (let i = 0; i < bitmap.length; i += 4) {
                  const [b, g, r, a] = bitmap.subarray(i, i + 4);
                  if (a < 100 || Math.min(r, g, b) > 245) continue;
                  foreground++;
                  if (Math.max(r, g, b) - Math.min(r, g, b) > 15) colored++;
                }
                return { size: image.getSize(), alpha: bitmap[3], foreground, colored };
              }, file.path);
              assert.deepEqual(pixels.size, { width: 640, height: 640 });
              assert.equal(pixels.alpha, modelFile === fbx ? 255 : 0);
              assert.ok(pixels.foreground > 100, "Blank render");
              assert.ok(pixels.colored > 100, "Missing FBX colors or OBJ textures");
            }
            console.log(path.basename(modelFile), kind, Date.now() - start, "ms", bounds.vertexCount, "vertices");
            break;
          }
          assert.ok(["queued", "running"].includes(run.status), run.error || run.status);
          if (attempt >= 100) {
            cli("cancel", id);
            throw Error("Renderer timed out");
          }
          await delay(150);
        }
        const open = await app.evaluate(({ webContents }) => webContents.getAllWebContents().map(c => c.getType()));
        assert.deepEqual(open, ["window"]);
      }
    }
  } finally {
    await app.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
