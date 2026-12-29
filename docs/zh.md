# GLB 动画循环检查

[在线检查本机 GLB](https://kanokeine.github.io/glb-loop-check/check.html) · [逐帧对照三种问题和修改示例](https://kanokeine.github.io/glb-loop-check/) · [七段动作教学版](../lab/README.md)

[下载离线单页](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/GLB-Loop-Check-1.0.html) · [航标样例](../examples/Bell-07.glb) · [逐动作检测表](couriers.csv)

下载 HTML 文件，保存在电脑上，用浏览器打开。可在右上角切换中文。把一个 GLB 拖进页面，选择动作，再点具体节点。图表左边是结尾，右边是开头，纵轴是该时刻与起始姿势的距离。航标始终是示例动画。如需看自己的角色，请在目标引擎里回放。

文件在本机内存中读取。报告中包含动作和节点名称，分享前请检查。检查器不加载外部缓冲或远端纹理。点击外链才会打开外部页面。

## 先试四个动作

- **Harbor bob** 可直接当作正常循环使用。灯塔转了一整圈，结尾旋转四元数与开头符号相反，但姿势相同。
- **Drift 60 mm** 横移 6 厘米。原地待机通常要核对这一项，带根运动的动作可能需要保留。
- **Bell reversal** 铃铛回到起始角度，接缝处运动方向突然反转。
- **Flag reset** 旗子最后一个关键帧与第一帧相同，但切回开头前的姿势相差约 24 度。

首尾容差为局部位移 0.1 毫米、旋转 0.05 度、缩放和形变权重单分量 0.0001。变速提示会比较接缝处和附近的运动变化，不能据此直接认定动作有问题。没有检查脚底接触、重定向、碰撞或最终蒙皮。详见[方法](method.md)。

## 实际样例

使用六个自有 Buoypost 角色的 GLB，按每秒 30 帧检测了 36 段动作、600 条轨道。首尾姿势都在容差内。灯塔蟹的横移动作里，左腿 ShinL1 在接缝处有一次变速提示。该段动作的其他位置也有更大的角度变化，建议看完一个完整周期再决定是否调整。

[27 秒短片](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/Buoypost-36-Moves.mp4)和[中英逐帧查看器](https://github.com/KanoKeine/glb-loop-check/releases/download/v1.0.0/Buoypost-Motion-Gallery.html)是独立预览，版权归 KanoFormLab。查看器含我们的付费商品链接。免费包不含付费角色或其源文件。

## 程序接入

用 Node.js 22 或更新版本解压后在项目目录运行以下命令。

```sh
node check.cjs examples/Bell-07.glb
node check.cjs --json --fps 30 examples/Bell-07.glb > report.json
node --test test/*.cjs
```

加 `--fail-on-review` 后，有需复核或静态动作时退出码为 1。文件不支持或参数错误时为 2。检查通过返回 0。示例特意含有三段需复核的动作。程序和航标按 MIT 授权，再分发时请保留许可声明。生成式 AI 辅助制作了程序、建模、文档和测试。
