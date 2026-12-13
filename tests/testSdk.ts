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
      launchPersistentProfile: ({ headless }) => chromium.launchPersistentContext("", { headless })
    },
    packages: { resolvePackageRoot: name => path.dirname(path.dirname(require.resolve(name))) },
    errors: { WorkflowConfigurationError: Error }
  };
}
