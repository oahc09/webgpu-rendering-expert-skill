# Capability negotiation and stale callbacks
[device.ts](../../templates/typescript/device.ts) is a pure planning and ownership helper. It does not call requestDevice or re-upload GPU resources. Use a fresh adapter and recheck the actual device's enabled features after a successful request; do not mistake the adapter snapshot for the device contract. A maximum limit must meet or exceed the requirement; a minimum alignment must be no larger than what the caller can tolerate. For alignment a smaller advertised value is better.

Capture a generation when starting asynchronous work. Only install if it still owns the slot; dispose rejected late resources at the caller. Distinguish deliberate disposal from loss; neither is valid proof of successful recovery on real hardware.
