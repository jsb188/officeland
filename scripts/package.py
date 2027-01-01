"""Build both Chrome entry points and package the complete offline project."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
preview = root / "preview"
preview.mkdir(exist_ok=True)
source = root / "extension"
manifest = json.loads((source / "manifest.json").read_text())
for mapping in ("icons", "chrome_url_overrides"):
    manifest[mapping] = {key: "extension/" + file for key, file in manifest[mapping].items()}
manifest["background"]["service_worker"] = "extension/" + manifest["background"]["service_worker"]
(root / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")

files = ["manifest.json", "Shoreline.png", "Install Companion.command", "README.md"]
# Only include known exports, never local studies or the ZIP itself.
exports = [
    "OfficeSpace Preview.html", "Wildlings.html", "Rain Garden Preview.html", "Village.jpg",
    "Village at Night.jpg", "Villa Gardens.jpg", "Villa Gardens at Night.jpg",
    "Fishing Dock.jpg", "Forest Garden.jpg", "Cove Lake.jpg", "Duck Walk.jpg", "West Road.jpg",
    "Garden Border.jpg",
]
files.extend(Path("preview") / name for name in exports if (preview / name).is_file())
for folder, patterns in {
    "extension": ("*.js", "*.html", "*.css", "*.json", "*.png", "tiles/*.webp",
                  "shore/*.png", "shore/*.webp", "shore/*.json"),
    "native": ("*.py", "*.md"),
    "scripts": ("*.mjs", "*.py"),
    "tests": ("*.mjs",),
    "paintings": ("*.jpg", "*.md", "Coast.png", "Shore-*.png"),
}.items():
    for pattern in patterns:
        files.extend(path.relative_to(root) for path in sorted((root / folder).glob(pattern))
                     if path.is_file() and not path.name.startswith("."))
with ZipFile(preview / "OfficeSpace.zip", "w", ZIP_DEFLATED) as archive:
    for file in files:
        archive.write(root / file, str(file))
