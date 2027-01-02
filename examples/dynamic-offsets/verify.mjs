// Demos are dependency-free in browsers. For optional Node execution see the guide.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {drawPair} from './case.mjs';
const {create, globals} = await import(process.env.DAWN_MODULE
  ? pathToFileURL(resolve(process.env.DAWN_MODULE)).href : 'webgpu');
Object.assign(globalThis, globals);
const gpu = create(process.env.DAWN_BACKEND ? ['backend=' + process.env.DAWN_BACKEND] : []);
const adapter = await gpu.requestAdapter();
if (!adapter) { console.error('ENV_BLOCKED: no WebGPU adapter'); process.exitCode = 5; }
else {
  const d = await adapter.requestDevice();
  try {
    const outcome = await drawPair(d);
    console.log(JSON.stringify({adapter: adapter.info.description, ...outcome}));
    const red=[255,0,0,255], green=[0,255,0,255], yellow=[255,255,0,255];
    assert.deepEqual(outcome.binding, [...red, ...green, ...yellow]);
    assert.deepEqual(outcome.declaration, [...green, ...red, ...yellow]);
    console.log('PASS: 2 corrected pixels, 1 unchanged control; both draws validation-clean');
  } finally { d.destroy(); }
}
