@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = array<vec2f,3>(vec2f(-0.8,-0.75), vec2f(0.8,-0.75), vec2f(0,0.8));
  return vec4f(p[i],0,1);
}
@fragment fn fs() -> @location(0) vec4f { return vec4f(1,0.42,0.10,1); }
