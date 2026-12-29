# KOF Wing — browser-first prototype

**Status: prototype only — not installed.** No native launcher is installed on
this machine, no pinned native Ruffle binary is required, and no proprietary
game byte is committed to Git. The repository is being isolated into a
content-agnostic, browser-first execution harness for Flash/SWF content.

## Direction

High-craft, browser-first execution via **Ruffle WebAssembly**: one static web
app loads a locally supplied SWF into Ruffle's WASM runtime. That removes the
native Ruffle binary, OS-specific projector extraction, platform pinned tool
hashes, and per-PC installation entirely. The same codebase runs across Linux,
Windows, macOS, and any static web host (cross-infra), with zero native runtime
dependency on the player's machine.

The harness is **100% content-agnostic**: no fighter names, stage names, rules,
text strings, key bindings, or audio tracks are hardcoded. Everything is driven
by JSON:

| Domain | JSON configuration |
|---|---|
| Controls | keyboard / gamepad bindings, players, deadzones, chords |
| Stages | stage manifests and overrides |
| Music | track manifests and overrides |
| i18n | UI catalogue, per-language strings, fallback chain |
| Rules | game/runtime rules, display, scaling, behaviour flags |

## Layout

```text
assets/       gitignored; locally bootstrapped SWF payload (never committed)
work/         gitignored; scratch / derived state
vendor/       gitignored; optional vendored web dependencies
refs/         gitignored; upstream reference material
target/       gitignored; build output
config/       JSON configuration for controls, stages, music, i18n, rules (planned)
src/          legacy Rust launcher sources retained as historical research
research/     audited findings and architecture notes
scripts/      local research / QA helpers
```

`assets/`, `work/`, `vendor/`, `refs/`, and `target/` are gitignored. The only
large local asset is `assets/kof-wing-ex-v1.0.swf` (106 MiB), preserved out of
Git and mirrored read-only on Google Drive.

## Asset bootstrap

The SWF is **not** in Git. Populate `assets/kof-wing-ex-v1.0.swf` before
running the prototype:

- **Read-only Gdrive share link (folder):**
  <https://drive.google.com/open?id=1TMgioeFJm3dO9ZPuXQtzHRr75FOdlqXJ>
  (anyone with the link can view; no edit access)

- **With rclone** (preferred for reliable large-file download):

  ```console
  mkdir -p assets
  HOME=/home/kpihx rclone copy \
    gdrive:Labs/KpihX-Labs/Games/kof-wing/assets/kof-wing-ex-v1.0.swf assets/
  sha256sum assets/kof-wing-ex-v1.0.swf
  ```

- **From the read-only share link** in a browser (or `curl -L` on the file ID
  `1HDe8gLAr3ZlKprAzcZ1evMt5Zbyi5I_E`), then place the file at
  `assets/kof-wing-ex-v1.0.swf`.

Expected SHA-256:
`d124733aecf3998fea353266a809b4d62bff0c154a82464510c7000578388334`

The migration uploaded the exact same bytes (`110581643` bytes) to
`gdrive:Labs/KpihX-Labs/Games/kof-wing/assets/` and created the read-only link
above.

## Prototype milestones

1. Static web shell embedding Ruffle WebAssembly with local SWF loading and
   zero native binary dependencies.
2. 100% JSON-driven configuration schema (controls, stages, music, i18n, rules)
   with strict validation and explicit error reporting.
3. High-craft presentation: responsive canvas, fullscreen, crisp scaling,
   accessible controls overlay, save persistence in browser storage.
4. Cross-infra verification (local static server, offline file hosting, web
   hosting) with no per-machine install step.

## Archived 0.1.0 native launcher notes (historical only)

The legacy Rust launcher sources, `CHANGELOG.md`, and `research/` are retained
as historical documentation only. None of this is installed or part of the
browser-first runtime contract; `make check` still guards these archived notes
and the legacy source tree.

- `lan setup-host` wrote one per-profile Sunshine config and `apps.json`, with
  `origin_web_ui_allowed = pc` denying remote web UI requests and Linux
  redirecting Sunshine `non-config state` (such as display persistence) into
  the profile. On Windows, `portable.dat` keeps settings, pairing state, logs,
  and caches beside the portable executable; Linux AppImages were always run
  through `--appimage-extract-and-run`, and
  `saved Moonlight preferences cannot silently change a session`.
- `lan host --transport sunshine` and `lan join --transport moonlight` invoked
  pinned Sunshine/Moonlight with `--multi-controller` derived from enabled
  devices; `lan pair` required an explicit one-time PIN ceremony.
- Those commands were negotiation/transport experiments, not gameplay proof.
  `not yet proof of full gameplay`: physical two-PC validation was never
  completed, which is why the native install path is retired in favour of the
  browser-first WASM prototype.
