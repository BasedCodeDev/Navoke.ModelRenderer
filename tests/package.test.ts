import { expect, it } from "vitest";
import { z } from "zod";
import type { WorkflowDefinition } from "../src/sdkTypes";

it("loads the Model Renderer workflow package with render and bounds workflows", () => {
  const plugin = require("../plugin.json");
  const definitions = require("../" + plugin.entrypoint).createWorkflows({ schema: { z }, browser: {}, files: {} });
  const registrations: { definition: WorkflowDefinition }[] = definitions.map((definition: WorkflowDefinition) => ({ definition }));
  expect(definitions.map((workflow: WorkflowDefinition) => workflow.manifest.id)).toEqual(plugin.workflows);
  for (const workflow of definitions) expect(workflow.manifest.version).toBe(plugin.version);
  expect(plugin.version).toBe(require("../package.json").version);
  expect(plugin).toMatchObject({
    id: "navoke.model-renderer",
    pluginApiVersion: "2",
    capabilities: ["filesystem.artifacts", "browser"]
  });
  expect(registrations.map((registration) => registration.definition.manifest.id)).toEqual([
    "navoke.model-renderer.render-image",
    "navoke.model-renderer.geometry-bounds"
  ]);

  const renderWorkflow = registrations
    .find((registration) => registration.definition.manifest.id === "navoke.model-renderer.render-image")!.definition;
  const boundsWorkflow = registrations
    .find((registration) => registration.definition.manifest.id === "navoke.model-renderer.geometry-bounds")!.definition;

  expect(renderWorkflow.manifest).toMatchObject({
    title: "Model Render Image",
    requiresBrowser: true,
    outputKinds: ["image", "model", "json"]
  });
  expect(renderWorkflow.manifest.inputFields[0]).toMatchObject({
    name: "modelFile",
    type: "fileList",
    fileValue: "single",
    maxFiles: 1,
    fileFilters: [
      { name: "Models", extensions: ["obj", "fbx", "zip"] },
      { name: "All files", extensions: ["*"] }
    ]
  });
  const parsedRender = renderWorkflow.inputSchema.safeParse({ modelFile: "C:\\tmp\\model.zip" });
  expect(parsedRender.success).toBe(true);
  if (!parsedRender.success) throw new Error("Expected model render input defaults to parse.");
  expect(parsedRender.data).toMatchObject({
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    distance: 3.2,
    width: 1024,
    height: 1024
  });
  expect(boundsWorkflow.inputSchema.safeParse({ modelFile: "C:\\tmp\\model.fbx" }).success).toBe(true);
  expect(boundsWorkflow.inputSchema.safeParse({ modelFile: "C:\\tmp\\model.png" }).success).toBe(false);
});
