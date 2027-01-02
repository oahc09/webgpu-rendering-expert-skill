"""Public skill entry: verify caller intent, signals and a real guide outside repo cwd."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
guide = "references/05_bindings/dynamic_offsets.md"
cases = [
    ("setBindGroup dynamic offsets select the wrong model color", "diagnose", True),
    ("动态偏移顺序导致对象串色", "diagnose", True),
    ("验证 setBindGroup 动态偏移", "verify", True),
    ("What is hasDynamicOffset?", "explain", True),
    ("设计灯光方案", "design", False),
    ("undefined-topic", None, False),
]
with tempfile.TemporaryDirectory() as cwd:
    for question, intent, has_guide in cases:
        cmd = [sys.executable, str(root / "tools" / "webgpu.py"), "route", question, "--json"]
        run = subprocess.run(cmd, cwd=cwd, text=True, capture_output=True, check=False)
        payload = json.loads(run.stdout)
        if not (run.returncode == (0 if intent else 3) and payload.get("intent") == intent
                and ("W05" in payload["signals"]) == has_guide
                and payload.get("guides", []) == ([guide] if has_guide else [])):
            raise SystemExit(f"FAIL {question!r}: {run.returncode} {payload}")
        if has_guide and not (root / guide).is_file():
            raise SystemExit(f"Missing guide: {guide}")
print(f"PASS: {len(cases)} public route cases")
