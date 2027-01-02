# W05 · 两个物体颜色互换，但没有 validation error

**先核对传给 `setBindGroup` 的偏移数组，不要先改 WGSL 或颜色空间。** 两个偏移都合法、都对齐，仍可能选中了邻近物体的数据。用同一批绘制里可区分的颜色做一次离屏读回，空的 validation error scope 不能代替观察。

## 从症状走到修复

1. 写下每个 binding 的 **编号、类型、静态 offset/size、hasDynamicOffset、此 draw 的目标记录**。布局条目的书写顺序、创建 bind group 时的资源数组顺序，都不是动态偏移数组的顺序。
2. 只保留 `buffer.hasDynamicOffset === true` 的条目，按 **binding 编号升序**组装 offsets。不从不带动态偏移的槽位取元素，不按偏移值自身排序。最终地址是静态 offset 加该槽位的动态 offset；不可把两个都当绝对地址。
3. 每个槽位使用它自己的 `device.limits.minUniformBufferOffsetAlignment` 或 `minStorageBufferOffsetAlignment`，并让 `resource.size` 明确表示本次绑定的字节数。设备限制不是通用的硬编码 256。批渲染的热循环可以在创建布局时预排好 binding 编号，draw 时只取值。
4. 如果两个 draw 用同样的偏移，错序会被隐藏。给两件物体选择相反的记录，再加一件同偏移的对照；两种组装策略应只改变前两件。如果结果不符合，继续核查 buffer 写入、静态地址和管线布局，不应直接判定是排序问题。

## 一个可以直接运行的案例

[实际渲染代码](../../examples/dynamic-offsets/case.mjs)把三个 draw 写入同一张 RGBA8 离屏纹理，分别占一列像素。声明顺序是 4（动态 storage）、2（静态 uniform）、0（动态 uniform），但 offsets 仅按 0、4 的顺序排列。两份输入记录的间距相同，避免错误策略因为对齐失败而被拦截。shader、管线、数据、纹理和目标几何均相同。

| 观测 | 物体 A | 物体 B | 同偏移对照 |
|---|---|---|---|
| 独立期望 | 红 | 绿 | 黄 |
| 按声明顺序组装（故意错误的负对照） | 绿 | 红 | 黄 |
| 按 binding 编号组装 | 红 | 绿 | 黄 |

复现（Node、已有可执行 WebGPU 适配器，临时安装 Dawn，不改变工程依赖）：

```sh
npm install --prefix /tmp/w05-dawn --ignore-scripts --no-audit --no-fund webgpu@0.6.2
DAWN_MODULE=/tmp/w05-dawn/node_modules/webgpu/index.js node examples/dynamic-offsets/verify.mjs
```

无适配器返回 `ENV_BLOCKED`，不降级为 CPU 数组模拟。Windows 使用 PowerShell 设置 `$env:DAWN_MODULE` 为本地安装的 `index.js` 后执行同一条 Node 命令。这里的颜色是 readback，不是屏幕截图。

**实测（2027-01-02，北京时间）**：Node 24.24.0 / Dawn Node 0.6.2 / Vulkan llvmpipe（Mesa 25.0.7、LLVM 19.1.7），设备报告的限制决定了本次记录步长 256 字节。读取到上表两组 RGB，alpha 均为 255；两种策略的 validation scope 都没有错误。主线此前没有这个示例，错误策略是对照，不是声称旧主线已有错误渲染器。结果只证明此案例的绑定路由与像素修复，不证明浏览器显示器呈现、物理 GPU、性能提升或一般模型回答质量。

## 为什么这期吸收这两项

- [GPUWeb #11155](https://github.com/gpuweb/gpuweb/pull/11155)，2026-12-29 北京时间合入：修正规范动态偏移示例中的 visibility、hasDynamicOffset 和资源范围。工程上应按可运行描述符复现，不能照抄旧示意代码。
- [GPUWeb #11156](https://github.com/gpuweb/gpuweb/pull/11156)，同日合入：明确按索引取当前偏移，再依 uniform 或 storage 类型检查对齐。这两条都是**编辑澄清**，不是浏览器新功能，也不更改仓库已冻结的规范版本。
- 本次窗口：2026-12-20 至 2027-01-02（北京时间）。检索 X 的 WebGPU、Dawn、bind groups、dynamic offsets；公开搜索页无法读取，限定站点的结果中没有经作者、日期及内容核验的相关技术帖。X 增量**暂未核实**，未用作依据。
