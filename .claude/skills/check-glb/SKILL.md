---
name: check-glb
description: Check that generated GLB files meet the Popmesh requirements. Use after generating, cleaning or exporting a 3D model, and before saying a mesh task or phase is done.
---

# Check GLB files

Check every exported file, not a sample. Report measured values, not impressions.

1. The file loads in a fresh Blender process with no errors.
2. It holds one object, with no loose pieces left over from cleanup.
3. The triangle count is reasonable for the outline (hundreds, not tens of thousands).
4. It has UVs and an embedded texture. Vertex colours alone do not pass.
5. Its size is sensible and its origin is usable in a game engine.
6. Render it from the front, side and back, then look at the images. Each side should show what was chosen for it, the right way round, and no picture background should show on the sides or corners.

When several objects are supported, also confirm that each downloads as its own file.
If Blender or a game engine is not available, list that check as **not tested**.
