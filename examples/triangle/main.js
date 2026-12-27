const status = document.querySelector('#status');
const canvas = document.querySelector('canvas');
let stage = 'capability', lost = false;
function show(code, note) { status.textContent = code + ': ' + note; status.dataset.state = code; }
async function main() {
  if (!globalThis.isSecureContext || !navigator.gpu) return show('ENV_BLOCKED', 'WebGPU unavailable; use a secure context.');
  const a = await navigator.gpu.requestAdapter();
  if (!a) return show('ENV_BLOCKED', 'No GPUAdapter');
  stage = 'device'; const d = await a.requestDevice();
  d.lost.then(info => { lost = true; show('DEVICE_LOST', info.reason); });
  d.addEventListener('uncapturederror', e => { lost = true; show('FAIL', e.error.message); });
  const ctx = canvas.getContext('webgpu');
  if (!ctx) return show('ENV_BLOCKED', 'No GPUCanvasContext');
  const format = navigator.gpu.getPreferredCanvasFormat();
  d.pushErrorScope('validation'); stage = 'configure'; ctx.configure({device:d,format});
  stage = 'shader'; const req = await fetch('./triangle.wgsl'); if (!req.ok) throw Error('shader HTTP ' + req.status);
  const m = d.createShaderModule({code:await req.text()});
  stage = 'pipeline'; const pipeline = await d.createRenderPipelineAsync({layout:'auto',vertex:{module:m,entryPoint:'vs'},fragment:{module:m,entryPoint:'fs',targets:[{format}]},primitive:{topology:'triangle-list'}});
  stage = 'encode'; const enc = d.createCommandEncoder();
  const pass = enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:{r:.03,g:.05,b:.1,a:1},loadOp:'clear',storeOp:'store'}]});
  const draw = new URLSearchParams(location.search).get('draw') !== '0';
  pass.setPipeline(pipeline); if (draw) pass.draw(3); pass.end();
  stage = 'submit'; d.queue.submit([enc.finish()]);
  const val = await d.popErrorScope(); if(val) throw Error(val.message);
  await d.queue.onSubmittedWorkDone();
  if (!lost) show('QUEUE_COMPLETE', draw ? 'triangle submitted; verify visible output separately' : 'clear only (negative control)');
}
main().catch(e=>show('FAIL',stage+': '+e.message));
