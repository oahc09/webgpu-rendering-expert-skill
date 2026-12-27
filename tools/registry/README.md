# Frozen WebIDL index
Use the dated W3C WebGPU HTML from registry/source_manifest.json; download it separately. From this directory:

```sh
npm ci --ignore-scripts
python extract_idl.py /path/to/dated-spec.html /tmp/webgpu.idl
node snapshot.mjs audit /tmp/webgpu.idl ../../registry/webgpu_api.json
```

The Python extractor takes exactly the IDL Index block. The pinned WebIDL2 parser visits every top-level declaration, counting partial interfaces and includes edges separately. Each record contains a normalized signature digest, direct parent, own member/value count. The registry does **not** claim complete semantics, feature coverage, inherited members, or independent CTS acceptance. Keep changes in a separate candidate and review before replacing a baseline.
