#!/usr/bin/env bash
# Browser-first prototype doctor: no native Ruffle binary, no PC install.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SWF="$ROOT/assets/kof-wing-ex-v1.0.swf"
EXPECTED_SHA="d124733aecf3998fea353266a809b4d62bff0c154a82464510c7000578388334"

# Gitignore hygiene: no proprietary payload, scratch, or build output in Git.
for ignored in assets work vendor refs target; do
    grep -qxE "/${ignored}/" "$ROOT/.gitignore" || {
        printf 'gitignore missing /%s/\n' "$ignored" >&2
        exit 1
    }
done

# Prototype is not installed: no native launcher binary in the user's PATH.
if command -v kof-wing >/dev/null 2>&1; then
    printf 'native kof-wing binary still installed: %s\n' "$(command -v kof-wing)" >&2
    exit 1
fi

# If bootstrapped locally, verify the audited SWF payload.
if [[ -f "$SWF" ]]; then
    actual="$(sha256sum "$SWF" | cut -d' ' -f1)"
    [[ "$actual" == "$EXPECTED_SHA" ]] || {
        printf 'SWF hash mismatch: %s\n' "$SWF" >&2
        exit 1
    }
    printf 'kof-wing browser-first prototype: ok (assets bootstrapped)\n'
else
    printf 'kof-wing browser-first prototype: ok (bootstrap assets/ per README.md)\n'
fi
