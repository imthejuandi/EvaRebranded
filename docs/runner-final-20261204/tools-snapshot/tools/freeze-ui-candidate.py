"""Fingerprint the exact reviewed application/media without self-referential QA docs."""
import argparse
import datetime
import hashlib
import json
import subprocess
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument("--site", type=Path, required=True)
p.add_argument("--out", type=Path, required=True)
p.add_argument("--a-manifest", type=Path, required=True)
a = p.parse_args()
site = a.site.resolve()
if a.out.exists():
    raise SystemExit("Refusing to overwrite an existing frozen candidate")
names = subprocess.check_output(
    ["git", "ls-files", "-c", "-o", "--exclude-standard", "-z"], cwd=site
).decode().split("\0")
rows = []
for name in sorted(set(filter(None, names))):
    # Documentation is kept separate so the final report can name this digest.
    if name.startswith("docs/") or name in ("AGENTS.md", "README.md"):
        continue
    path = site / name
    if not path.is_file():
        raise SystemExit("Missing candidate file: " + name)
    rows.append({"path": name, "bytes": path.stat().st_size,
                 "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
canonical = json.dumps(rows, sort_keys=True, separators=(",", ":")).encode()
manifest = json.loads(a.a_manifest.read_text())
assert len(manifest["frames"]) == 300, "Final 300-frame A authority is required"
asset_base = "public/art/runner-scroll/final-20261204/"
assets = [r for r in rows if r["path"].startswith(asset_base)]
required = ["approach-complete-60-desktop.mp4", "approach-complete-reverse-60-desktop.mp4",
            "approach-complete-hold-60-desktop.png", "light-photographic-60-desktop.mp4",
            "light-photographic-reverse-60-desktop.mp4", "backlight-photographic-60-desktop.png",
            "lighting-hd.pack", "reading-boundary.png"]
for name in required:
    assert any(r["path"] == asset_base + name for r in assets), "Missing final asset: " + name
result = {
    "status": "FROZEN application/media candidate; independent combined acceptance pending",
    "UTC": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "site": str(site),
    "gitParent": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=site, text=True).strip(),
    "uiSHA256": hashlib.sha256(canonical).hexdigest(),
    "uiFileCount": len(rows), "uiFiles": rows, "assets": assets,
    "A_master_manifest": {"path": str(a.a_manifest.resolve()),
                          "sha256": hashlib.sha256(a.a_manifest.read_bytes()).hexdigest()},
    "excludes": "docs/, AGENTS.md and README.md only; documentation/source-commit provenance separate",
    "limits": "Not a timing, optical, physical-device, universal-perfection or publication verdict"
}
a.out.parent.mkdir(parents=True, exist_ok=True)
a.out.write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps({"receipt": str(a.out), "uiSHA256": result["uiSHA256"],
                  "uiFileCount": len(rows), "assetCount": len(assets)}, indent=2))
