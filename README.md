# GLB Loop Check

[Open the free checker in a browser](https://kanokeine.github.io/glb-loop-check/check.html) · [Compare original and edited animations frame by frame](https://kanokeine.github.io/glb-loop-check/) · [Seven-clip workshop guide](lab/README.md)

[Download the offline app](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/GLB-Loop-Check-1.0.html) · [Example GLB](examples/Bell-07.glb) · [中文](docs/zh.md) · [All files](https://github.com/KanoKeine/glb-loop-check/releases/tag/v1.0.0)

<img src="examples/Bell-07.webp" width="235" align="right" alt="An orange signal buoy with a turning beacon and a small brass bell">

Find the exact node that jumps at an animation wrap. This local, dependency-free inspector checks translation, quaternion rotation, scale and morph tracks in embedded glTF 2.0 binary files.

Download the HTML asset and open the saved file in a desktop browser. Choose a GLB, click a clip and select a node. The two curves show distance from the opening pose immediately before and after the wrap. The buoy illustration always shows the included example. For a visual inspection of your model use Blender, Godot or your target engine.

The tool reads the file into memory. It makes no network requests. JSON reports include node and clip names. Check them before sharing.

## See a failure before inspecting your own model

**Bell 07** is a small MIT-licensed animated buoy. Its four takes have distinct outcomes. Import the file directly in Godot or Blender. For an ordinary looping prop play only `Harbor bob`.

| Example take | What to look for |
| --- | --- |
| Harbor bob | The buoy returns to its opening pose. The beacon turns a full revolution. Its last quaternion has the opposite sign but describes the same orientation. |
| Drift 60 mm | The float moves 6 cm on X. That can be useful root motion or a bug in a stationary idle. |
| Bell reversal | The bell returns to its initial angle with a sharp change in velocity. |
| Flag reset | A STEP track holds a different angle right up to a matching closing key. Check the visible jump of about 24°. |

## Use in an export check

Use Node.js 22 or newer. There are no packages to install. From the root of the source tree run

```sh
node check.cjs examples/Bell-07.glb
node check.cjs --fps 30 --json examples/Bell-07.glb > report.json
node check.cjs --fail-on-review examples/Bell-07.glb
```

The last example deliberately exits with 1 because the training file contains three review cases. Normal success exits with 0. An unreadable or unsupported input exits with 2. A matched endpoint alone cannot certify a visually seamless loop. The tool checks local animation channels. It cannot infer intent, contacts, foot sliding or final skinned vertex positions.

## Production example

We ran the same tool on six of our own courier rigs. At 30 fps it checked **36 clips and 600 tracks**. Every endpoint was within tolerance. One track was worth inspecting more closely. In the crab’s `Scuttle` clip, the direction of a lower leg changes rapidly at the wrap. Other parts of that same gait change faster. It deserves a look in motion before considering an edit.

[Clip-level results](docs/couriers.csv) · [Read the field notes](docs/method.md) · [Separate 27-second motion reel](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/Buoypost-36-Moves.mp4) · [Offline clip viewer](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/Buoypost-Motion-Gallery.html)

The optional Buoypost previews demonstrate the checked assets. They are viewing copies, © 2026 KanoFormLab, distributed separately from the MIT source. The viewer links to our paid editions. Paid rigs and source scenes are excluded from this repository and the MIT archive.

## Scope and reproduction

- One local GLB with an embedded BIN buffer, at most 128 MiB and 12 MiB of JSON. At most 2,048 animations, 20,000 channels and 12 million decoded scalar values. Additional work limits apply. Large files can still require considerable memory.
- Handles LINEAR, STEP and CUBICSPLINE animation channels, normalized rotation and weight data, and sparse overrides. It does not load textures, URIs or external buffers. Required extensions outside a small explicit list, meshopt animation data, interleaved animation views and pointer targets are unsupported.
- For structural validation of the complete asset, use the [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator). This inspector reads only the parts of the file needed for its measurements.
- The example GLB was imported into Blender 4.5 and Godot 4.5.1 and 4.8. Tests exercise the command line, mathematics and event logic. The UI tests use in-memory objects. They do not verify browser layout.

```sh
node examples/build.cjs
node build.cjs
node --test test/*.cjs
```

`build.cjs` embeds the example and its prepared Blender render into `GLB-Loop-Check.html`. The command reproduces the app from the included sources and rendered images. It does not need Blender. Keep the MIT notice when redistributing the code or sample. Generative AI assisted with development, procedural modeling, tests and written material.
