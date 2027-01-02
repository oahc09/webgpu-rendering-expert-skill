---
name: webgpu-rendering-expert-skill
description: "Diagnose browser WebGPU rendering, explain WGSL and command timelines, and verify candidate fixes with scoped evidence. Use for WebGPU rendering questions, blank frames, performance attribution and integration decisions."
---

# WebGPU rendering expert
1. Read [hard rules](references/00_expert_entry/hard_rules.md) before choosing any route.
2. Consult [route table](references/00_expert_entry/task_routing_rules.md) or run `python tools/webgpu.py route "黑屏且帧率下降"`.
3. Use the [response contracts](references/00_expert_entry/response_formats.md). Distinguish implemented material from suggested follow-up modules.
4. For blank output start with [the triangle and timeline](references/01_fundamentals/timeline.md); do not diagnose the entire application from one sample.
5. Link observations to a source and report what was *not* measured. [Evidence rules](references/00_expert_entry/evidence_policy.md).
6. When batched objects silently sample each other’s data, use the [dynamic-offset diagnosis and paired draw](references/05_bindings/dynamic_offsets.md). An empty validation scope alone does not prove correct pixels.
