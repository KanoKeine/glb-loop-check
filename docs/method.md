# What the numbers mean

The [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) defines animation channels and interpolation rules. A clip begins at zero and ends at the latest sampler key. Each channel clamps to its first or last key outside its own sampled interval. The displayed frame count rounds the duration times the chosen frame rate. It counts playback intervals, so a duplicate closing pose does not add a frame.

## Decision rules

| Measurement | Rule |
| --- | --- |
| Translation | Euclidean distance in local space, multiplied by 1,000 to report millimeters. Flag above 0.1 mm. Parent scale is not applied. |
| Rotation | Form the relative quaternion and use twice the angle from atan2 of vector magnitude and absolute scalar part. Flag above 0.05°. Equivalent signs are accepted. Non-unit key lengths differing from 1 by more than 0.002 are flagged independently. Zero-length rotations are rejected. |
| Scale and morph weights | Maximum absolute component difference. Flag above 0.0001. |
| STEP | Also compare the last value visible strictly before the clip end against the first value. A terminal held pose can differ even if the mathematical endpoints match. |
| Turn | Use incoming and outgoing displacement vectors over equal time windows. For rotations use the shortest signed rotation vector in parent coordinates. Compare the difference of these two vectors against both neighboring within-clip differences. |

A turn flag requires a change above four times the largest of the two adjacent differences and the property tolerance. This local heuristic can flag ordinary walk cycles and stylized movements. It may miss subtle issues. The window is one display interval for splines. For linear tracks use the longest of that interval and the first and last key intervals so oversampling a linear segment cannot by itself make the adjacent differences vanish. The test is omitted for STEP or a duration shorter than four windows. The report records the window in seconds.

For scale and weights we take the largest component magnitude. Position and rotation comparisons use Euclidean magnitudes. The graph samples 41 positions on each side, up to 0.35 seconds per side. It plots distance from the opening pose. A scalar distance plot can hide changes of direction, so the turn test uses vectors separately.

`matched` means none of these checks flagged a channel. `static` means a zero-duration clip or a set of single-key tracks. Multi-key constant tracks can still be marked `matched`. The JSON includes each affected local node and the raw values.

## What we found on real files

[Per-clip table](couriers.csv). Six local Buoypost 1.0 character GLBs, 36 in-place takes, 1,988 intervals at 30 fps. The three rig formats are separate products of the export pipeline. Only the GLBs were measured here. The Khronos validator package 2.0.0-dev.3.10 reported zero errors and warnings on all six GLBs and the training buoy.

The only 30 fps turn alert is `Clinkettle / Scuttle / ShinL1`, node 30. Its angular step changes by about 2.41° at the seam. The pose itself matches. A roughly 4.71° change occurs elsewhere in the same track. Sampling at 24 fps misses this small localized alert. The 60 and 120 fps checks agree with the 30 fps result.

## Boundaries

Local channel agreement cannot establish world-space contact. A matching reverse playback can still conceal a motion discontinuity. A moving root can be completely deliberate. If a curve crosses a zero quaternion between sampled positions it can evade this limited check. Clip names and node names are display labels, so use the numeric clip and node indices for automation.

The inspector does not evaluate geometry, skinning or texture validity. A passing result only covers the parts actually read. The public example is reproducible from `examples/build.cjs`. Rechecking the production measurements requires the separately licensed source GLBs.
