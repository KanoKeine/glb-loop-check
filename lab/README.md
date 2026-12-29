# Bell 07 workshop

[Open the animation comparison](https://kanokeine.github.io/glb-loop-check/) · [Open GLB Loop Check](https://kanokeine.github.io/glb-loop-check/check.html) · [Download the seven-clip model](../examples/Bell-07-Workshop.glb)

A loop can have matching endpoint poses and still look wrong. Drag the slider from frame −1 to frame 0. Both panes use the same 30 fps clock. Press the center marker to return to the first frame. The side buttons step by a single frame. Play at ¼×, ½× or 1×. The small orange marker on the light makes a full revolution visible.

| Left pane | Right pane | What changes |
| --- | --- | --- |
| Drift 60 mm | Float in place | The original moves 30 mm each second. The alternative returns from 60 mm to the start during the second half of the clip. |
| Bell reversal | Bell eased | The original angle reverses sharply. The edit samples a cosine at 30 fps and slows down near the extreme angles. |
| Flag reset | Pennant held | The original has a closing key of zero but holds an angle of about 24.1° until the end. The edit takes smaller steps and holds zero from 1.6 seconds. |
| Harbor bob | The same clip at time zero | Compare the orientation of the beacon as the angle passes from just under 360° to 0°. No repair is needed. |

One cycle lasts exactly two seconds. At 30 fps there are 60 display intervals. For measurement the original drift reaches 60 mm at two seconds. A typical loop player shows frame 59 at 59 mm, then frame zero. Root motion, stepped animation and sharp reversals can all be intentional. Review the motion in your own engine.

## Use the model

Bell 07 Workshop uses the original four animation clips, plus three alternate takes. Its bell mount projects farther out to give the bell clearance. The base model in the original release has four takes and a shorter mount. The right pane for the fourth case is a frozen reference. It uses the original clip. The GLB includes all geometry, materials, keys and the MIT notice.

**In Blender**, import the workshop GLB and isolate the matching tracks in the NLA editor. Mute tracks you are not inspecting. **In Godot**, open the imported scene's AnimationPlayer and select one clip at a time. For a simple idle, set Harbor bob to repeat. The model uses translation and rotation tracks. It has no external dependencies.

The lesson renders the bundled model only. The separate checker opens local files and analyzes channels without drawing the visitor's meshes. It ships with the original four-clip buoy. To test all seven clips, download the workshop model and open it in the checker. The full checker can handle more files than this purpose-built training renderer.

## Reproduce locally

Node.js 22 or later. At the repository root run

```sh
node examples/build.cjs
node examples/build.cjs --workshop
node build.cjs
node lab/build.cjs
node --test test/*.cjs
```

Open `docs/index.html`. Its checker links point to the adjacent `check.html`. An optional `--offline` parameter on the final build creates `Bell-07-Workshop.html` with links for the portable package. Keep `GLB-Loop-Check-1.0.html` next to that copy to use the checker. Both pages do their work locally. Source and supporting material links open external pages when selected.

The renderer uses a software depth buffer and flat lighting. It transforms the model's actual nodes using the same glTF interpolation code as the checker. It does not reconstruct motion from rendered pictures. Tests cover source data, curves, visible frame changes, checks at five frame rates, navigation and downloads through memory-backed controls. Browser layout is not covered.

## 中文操作

点击上面的在线对照页，右上角可以切换中文。在时间轴中点附近，按 −1 和 +1 观察末帧和首帧。两秒钟一轮，按每秒 30 帧显示。左边是原始动作，前三组的右边是修改示例。第四组的右边固定在初始姿势，用于对照完整旋转。

下载航标后可以直接导入 Blender 或 Godot，选择其中一段动画播放。日常浮动请选择 Harbor bob。检查器自带四段原始动作。要检查全部七段，请在检查器里另行选择教学版 GLB。模型和代码均适用 MIT 许可，使用时请保留版权与许可声明。

Created by Kanokeine Tools with AI assistance. [MIT license](../LICENSE).
