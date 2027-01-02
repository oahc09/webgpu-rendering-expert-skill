# webgpu-rendering-expert-skill

面向普通 WebGPU 渲染开发：解释编码、提交、执行和呈现，先恢复画面，再谈优化。初始开发切片，不是 v1.0 发布或硬件认证。

- 技能入口：[SKILL.md](SKILL.md)；[English](README_EN.md)
- 离线使用（Python 3.11+，无需第三方包）：`python tools/webgpu.py route "黑屏且帧率下降" --json`、`python tools/webgpu.py doctor --json`。
- 三角形：仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [本地示例](http://localhost:8000/examples/triangle/)。浏览器不支持时显示阻塞原因，不做 Canvas 替代。
- [批渲染串色的定位与验证](references/05_bindings/dynamic_offsets.md)：同一布局对照两种偏移顺序，实际读回像素。
- 独立验证：[测试仓库](https://github.com/oahc09/webgpu-rendering-expert-skill-tests)。无设备、无软件或无原始附件均不可作为通过证据。
- 状态：[CHANGELOG.md](CHANGELOG.md)；源码出处及范围：[registry/source_manifest.json](registry/source_manifest.json)。
