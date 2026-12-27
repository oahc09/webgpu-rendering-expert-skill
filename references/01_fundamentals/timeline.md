# 黑屏：先让一帧可以解释
在 examples/triangle 的正常入口，顶点来自 vertex_index，无顶点缓冲、纹理、相机或深度测试。深蓝清屏和橙色三角形应同时出现。
1. Content：请求 adapter/device，获取 canvas 的 webgpu 上下文。任一步不可用，记录环境失败而不是 GPU 回归。
2. Device：编译 WGSL，用与 canvas 配置相同的格式创建管线。错误作用域与异步管线错误必须分别观察。
3. Content：创建 commandEncoder，beginRenderPass，setPipeline，draw(3)，end，finish。仅编码不执行。
4. Queue：submit 把命令排队。onSubmittedWorkDone 表示此前提交完成，仍不是 GPU 时间戳或已呈现的证明。
5. Presentation：用浏览器可见输出另作验证。?draw=0 是故意只清屏的对照：如果清屏正常，问题在 draw 或下游，不是没有提交。删掉查询参数再比较。
Device lost 时此例停止。完整恢复须重建设备及其资源，不复用旧管线或纹理。

[冻结规范的顶层声明索引](../../registry/webgpu_api.json) 与 [生成方法](../../tools/registry/README.md)。删除一个顶层声明应在 audit 的 changed 输出中列出其名称。
