# Measure model geometry

Use this workflow for dimensions, position, scale comparisons or a geometry check without producing a preview image. A completed render already reports these bounds for the same asset.

Use one absolute `modelFile` path. Choose an OBJ, an FBX (prefer embedded materials) or a ZIP containing exactly one OBJ or FBX. For textured OBJ files, package the OBJ, MTL and referenced textures together as siblings with matching names. An OBJ with missing referenced files can fail. Preserve the original. For a GLB, export a separate OBJ package with textures in Blender before using this workflow.

```json
{
  "modelFile": "/project/model.fbx"
}
```

## Interpret the values

Read `bounds` from the run output or `model-bounds.json`. The axis-aligned box uses the loaded model coordinates before preview centering and scaling. Confirm which axis represents height and what a unit means before giving real-world dimensions.

- `min` and `max` are opposite corners. `size` is their difference on each axis. For example, X from −2 to 6 spans 8 model units.
- `center` is the midpoint of the box. In the example its X value is 2. To center a copy, translate it by the negative center. The origin and center can differ.
- `boundingSphere.radius` is half the box diagonal. It is useful for framing estimates. The renderer's camera distance uses normalized units.
- `meshCount` counts loaded mesh, line and point objects. `vertexCount` counts position entries and can include duplicates. Neither value gives a triangle count.

## Validate and report

Check `modelFormat` and the prepared model artifact against the intended source. Expect finite bounds, nonnegative spans, some nonzero extent and positive vertex and object counts. A flat panel can legitimately have zero depth. If the size is surprising, check orientation, import units, outlying geometry and the selected archive member before recommending rescaling.

Report X, Y and Z spans, units if known, center, counts and the JSON path. If a target size is given in compatible units, compute a uniform scale factor as target span divided by the corresponding nonzero source span. This workflow measures geometry only.
