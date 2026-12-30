#!/usr/bin/env python3
"""Install the pinned open-source Ruffle WebAssembly distribution for the host."""

import hashlib
from pathlib import Path
import tarfile
import tempfile
from urllib.request import urlretrieve

VERSION = "0.8.0"
ARCHIVE = f"ruffle-{VERSION}.tgz"
SHA256 = "33e36db218a69723bf9263ccaddcabf2a8cf59d4634e28fa89a60d6969357363"
VENDOR = Path(__file__).resolve().parents[1] / "vendor"


def main() -> None:
    VENDOR.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=VENDOR) as temporary:
        package = Path(temporary) / ARCHIVE
        urlretrieve(f"https://registry.npmjs.org/@ruffle-rs/ruffle/-/{ARCHIVE}", package)
        with package.open("rb") as stream:
            actual = hashlib.file_digest(stream, "sha256").hexdigest()
        if actual != SHA256:
            raise SystemExit("Ruffle package SHA-256 mismatch")
        with tarfile.open(package) as archive:
            stage = Path(temporary) / "ruffle"
            stage.mkdir()
            for item in archive.getmembers():
                name = Path(item.name)
                if item.isfile() and name.parent == Path("package"):
                    with archive.extractfile(item) as source:
                        (stage / name.name).write_bytes(source.read())
            target = VENDOR / "ruffle"
            target.mkdir(exist_ok=True)
            for artifact in stage.iterdir():
                artifact.replace(target / artifact.name)
    print(f"Ruffle WebAssembly {VERSION} ready in vendor/ruffle/")


if __name__ == "__main__":
    main()
