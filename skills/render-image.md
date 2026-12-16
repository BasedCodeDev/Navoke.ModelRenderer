# Preview a 3D model

Use this workflow for a perspective PNG preview, camera framing or texture checks. For true orthographic references, use the external Blender recipe below.

## Prepare a preview

Use one absolute `modelFile` path. Choose an OBJ, an FBX (prefer embedded materials) or a ZIP containing exactly one OBJ or FBX. For textured OBJ files, package the OBJ, MTL and referenced textures together as siblings with matching names. An OBJ with missing referenced files can fail. Preserve the original. For a GLB, export a separate OBJ package with textures in Blender before using this workflow.

```json
{
  "modelFile": "/project/model.zip",
  "rotationX": -15,
  "rotationY": 35,
  "rotationZ": 0,
  "distance": 3.2,
  "width": 1024,
  "height": 1024,
  "backgroundColor": ""
}
```

- Start with zero rotations to inspect the +Z view. The camera orbits the center in Euler XYZ degrees. With X and Z zero, Y values 90, 180 and -90 look from +X, -Z and -X respectively. Verify which face is actually the front. Use a three-quarter view like the example to reveal depth.
- The preview uses a 45° perspective camera. Distance is in normalized scene units. Increase it if clipped, decrease it if the model looks small. Dimensions are 64–4096 pixels per side. An empty background gives transparency. Use `#ffffff` for opaque white.
- Inspect `model-render.png` for framing, orientation, color and texture seams. Check `model-render-metadata.json` for camera settings, dimensions, bounds and the prepared model artifact ID. If materials look wrong, check the model artifact's MTL and texture names. Studio lighting and material adjustments can change appearance.

## True orthographic references with Blender

This is a separate local operation. A distant perspective camera still introduces perspective. Use this recipe for a static mesh when a real turnaround is needed. A GLB can go straight into Blender. Extract ZIPs first and keep sidecars together.

Confirm the model's front and up directions from distinctive features. The example assumes Blender +Z up, front camera at −Y, and left and right named by camera position relative to the front image. Adjust the directions to the asset and destination convention before labeling views. For the top view, +Y points up in the image. Use the same framing and lighting across all views.

Save the following as `views.py`. Run it in a fresh Blender 5.3 background process. It clears the in-memory scene and creates a new output directory. Never run it in an unsaved interactive scene. The source file stays intact.

```sh
blender --background --factory-startup --disable-autoexec -noaudio --python-exit-code 1 --python views.py -- model.glb new-views front back
```

```python
import sys
from pathlib import Path
import bpy
from mathutils import Vector

source, destination, *views = sys.argv[sys.argv.index("--") + 1:]
source = Path(source).resolve(strict=True)
out = Path(destination)
directions = {"front": (0, -1, 0), "back": (0, 1, 0),
              "left": (-1, 0, 0), "right": (1, 0, 0), "top": (0, 0, 1)}
views = views or ["front", "back"]
if set(views) - directions.keys():
    raise ValueError("Use front, back, left, right or top")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
load = {".obj": bpy.ops.wm.obj_import, ".fbx": bpy.ops.wm.fbx_import,
        ".glb": bpy.ops.import_scene.gltf}[source.suffix.lower()]
load(filepath=str(source))
bpy.context.view_layer.update()
corners = [o.matrix_world @ Vector(p) for o in scene.objects
           if o.type == "MESH" and not o.hide_render for p in o.bound_box]
if not corners:
    raise ValueError("No renderable mesh")
low = Vector([min(axis) for axis in zip(*corners)])
high = Vector([max(axis) for axis in zip(*corners)])
center = (low + high) / 2
span = max(high - low)
if span <= 0:
    raise ValueError("Empty model bounds")

for obj in scene.objects:
    if obj.type == "LIGHT":
        obj.hide_render = True
scene.world = bpy.data.worlds.new("Neutral")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs["Color"].default_value = (1, 1, 1, 1)
background.inputs["Strength"].default_value = 1.0
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
camera = bpy.data.objects.new("Turnaround", bpy.data.cameras.new("Ortho"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = 1.15 * span
camera.data.clip_start = max(0.00001, span / 1000)
camera.data.clip_end = 10 * span
out.mkdir(parents=True, exist_ok=False)
for view in views:
    axis = Vector(directions[view])
    camera.location = center + 3 * span * axis
    camera.rotation_euler = ((0, 0, 0) if view == "top"
                             else (-axis).to_track_quat("-Z", "Y").to_euler())
    scene.render.filepath = str((out / (view + ".png")).resolve())
    bpy.ops.render.render(write_still=True)
```

For Hunyuan, start with front and back. Reuse suitable views. Add `left` or `right` to the same command when they show useful geometry or detail, and `top` if useful or requested. Check that the 1024 × 1024 PNGs have matching scale and upright views share a baseline. Verify orientation, lighting, textures and clear edges before handing off paths. If Blender is unavailable, ask for suitable references or explain the missing tool.
