// Runs on a GPUDevice supplied by a browser or by Dawn. No backend fallback.
export function dynamicOffsets(layoutEntries, byBinding) {
  return layoutEntries.filter(e => e.buffer?.hasDynamicOffset)
    .sort((a, b) => a.binding - b.binding)
    .map(e => {
      if (!byBinding.has(e.binding)) throw Error('Missing offset for binding ' + e.binding);
      return byBinding.get(e.binding);
    });
}

export async function drawPair(device) {
  const d = device;
  const layoutEntries = [
    {binding: 4, visibility: GPUShaderStage.FRAGMENT, buffer: {type: 'read-only-storage', hasDynamicOffset: true}},
    {binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: {type: 'uniform'}},
    {binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: {type: 'uniform', hasDynamicOffset: true}},
  ];
  const stride = Math.max(16, d.limits.minUniformBufferOffsetAlignment, d.limits.minStorageBufferOffsetAlignment);
  const owned = [];
  function records(usage, values) {
    const buf = d.createBuffer({size: stride * (values.length - 1) + 16, usage: usage | GPUBufferUsage.COPY_DST});
    owned.push(buf);
    values.forEach((value, i) => d.queue.writeBuffer(buf, i * stride, new Float32Array([value, 0, 0, 0])));
    return buf;
  }
  d.pushErrorScope('validation');
  try {
    const object = records(GPUBufferUsage.UNIFORM, [1, 0]);
    const palette = records(GPUBufferUsage.STORAGE, [1, 0]);
    const blue = records(GPUBufferUsage.UNIFORM, [0]);
    const bgl = d.createBindGroupLayout({entries: layoutEntries});
    const group = d.createBindGroup({layout: bgl, entries: [[0, object],[2, blue],[4, palette]]
      .map(([binding, buffer]) => ({binding, resource: {buffer, offset: 0, size: 16}}))});
    const module = d.createShaderModule({code: `
      @group(0) @binding(0) var<uniform> objectColor: vec4f;
      @group(0) @binding(2) var<uniform> tint: vec4f;
      @group(0) @binding(4) var<storage, read> palette: array<vec4f>;
      @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
        let p = array(vec2f(-1,-1), vec2f(3,-1), vec2f(-1,3));
        return vec4f(p[i], 0, 1);
      }
      @fragment fn fs() -> @location(0) vec4f {
        return vec4f(objectColor.x, palette[0].x, tint.x, 1);
      }`});
    const pipeline = await d.createRenderPipelineAsync({layout: d.createPipelineLayout({bindGroupLayouts: [bgl]}),
      vertex: {module, entryPoint: 'vs'}, fragment: {module, entryPoint: 'fs', targets: [{format:'rgba8unorm'}]}});
    const selections = [new Map([[0,0], [4,stride]]), new Map([[0,stride], [4,0]]), new Map([[0,0], [4,0]])];
    const results = {};
    for (const mode of ['declaration', 'binding']) {
      const texture = d.createTexture({size: [3,1], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC});
      const read = d.createBuffer({size: 256, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST});
      owned.push(texture, read);
      const encoder = d.createCommandEncoder();
      const pass = encoder.beginRenderPass({colorAttachments:[{view:texture.createView(), loadOp:'clear',
        storeOp:'store', clearValue:[1,0,1,1]}]});
      pass.setPipeline(pipeline);
      selections.forEach((selected, x) => {
        const offsets = mode === 'binding' ? dynamicOffsets(layoutEntries, selected)
          : layoutEntries.filter(e => e.buffer.hasDynamicOffset).map(e => selected.get(e.binding));
        pass.setScissorRect(x, 0, 1, 1); pass.setBindGroup(0, group, offsets); pass.draw(3);
      });
      pass.end();
      encoder.copyTextureToBuffer({texture}, {buffer:read, bytesPerRow:256}, [3,1]);
      d.queue.submit([encoder.finish()]);
      await read.mapAsync(GPUMapMode.READ);
      results[mode] = Array.from(new Uint8Array(read.getMappedRange(), 0, 12));
      read.unmap();
    }
    return {stride, ...results};
  } finally {
    try {
      const error = await d.popErrorScope();
      if (error) throw Error(error.message);
    } finally { for (const item of owned) item.destroy(); }
  }
}
