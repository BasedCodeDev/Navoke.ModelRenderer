import fs from "node:fs";
import path from "node:path";
import extractZip from "extract-zip";
import { chromium } from "playwright";
import { z } from "zod";
import type { WorkflowSdk } from "../src/sdkTypes";

export function createWorkflowSdk(): WorkflowSdk {
  return {
    schema: { z },
    files: {
      inferMimeType: file => file.endsWith(".obj") ? "model/obj" : "application/octet-stream",
      writeJson: (file, value) => fs.writeFileSync(file, JSON.stringify(value)),
      extractZip: (file, dir) => extractZip(file, { dir })
    },
    browser: {
      async evaluateLocalPage(options, evaluate, input) {
        const browser = await chromium.launch({ args: ["--use-angle=swiftshader"] });
        try {
          const page = await browser.newPage({ viewport: { width: options.width, height: options.height } });
          await page.route("**/*", async route => {
            const url = new URL(route.request().url());
            if (url.origin !== "https://fixture.invalid") return route.abort();
            if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: options.html });
            const [, mount, ...parts] = url.pathname.split("/");
            const root = options.roots[mount];
            if (!root) return route.abort();
            const file = path.resolve(root, decodeURIComponent(parts.join("/")));
            if (!file.startsWith(root + path.sep)) return route.abort();
            return route.fulfill({ path: file });
          });
          await page.goto("https://fixture.invalid/");
          return await page.evaluate(evaluate as any, input);
        } finally { await browser.close(); }
      }
    },
    packages: { resolvePackageRoot: name => path.dirname(path.dirname(require.resolve(name))) },
    errors: { WorkflowConfigurationError: Error }
  };
}
