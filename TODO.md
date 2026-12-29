# TODO — browser-first prototype

Status: **prototype, not installed**. The native launcher is no longer installed
on the PC; target execution is browser-first through Ruffle WebAssembly, with
zero native Ruffle binary and no OS-specific install step.

## Bootstrap & isolation

- [x] Uninstall native `kof-wing` binary, config, and data directories via
      trash-safe `rm`.
- [x] Move the single 106 MiB SWF to gitignored `assets/kof-wing-ex-v1.0.swf`.
- [x] Purge ~1.9 GB of re-downloadable/redundant `work/` and `target/` debris.
- [x] Gitignore `assets/`, `work/`, `vendor/`, `refs/`, `target/`.
- [x] Mirror the SWF to `gdrive:Labs/KpihX-Labs/Games/kof-wing/assets/` and
      publish a read-only share link with bootstrap instructions in `README.md`.
- [x] Publish public GitLab mirror and push to both GitLab and GitHub.

## Browser-first runtime (Ruffle WebAssembly)

- [ ] Add a static web shell that loads Ruffle WebAssembly and the local
      `assets/kof-wing-ex-v1.0.swf` with no native binary dependency.
- [ ] Support local static serving (`python3 -m http.server`) and hosted
      deployment across Linux, Windows, macOS, and web infra (cross-infra).
- [ ] Add high-craft presentation: responsive canvas, crisp scaling,
      fullscreen, focus management, and accessible overlay UI.
- [ ] Verify SWF integrity (SHA-256) before launch with a clear bootstrap error
      when `assets/` is empty.
- [ ] Persist browser-side save state in isolated storage; never write to the
      user's original game directory.

## 100% JSON customization (content-agnostic)

- [ ] Define one strict, versioned JSON configuration schema with zero
      hardcoded content identifiers.
- [ ] Controls JSON: players, keyboard/gamepad bindings, deadzones, chords,
      presets, conflict detection.
- [ ] Stages JSON: stage manifest and overrides.
- [ ] Music JSON: track manifest and overrides.
- [ ] i18n JSON: UI catalogues, per-language bundles, canonical language IDs,
      explicit fallback chain.
- [ ] Rules JSON: runtime/game rules, display and behaviour flags.
- [ ] Validate every domain with actionable errors; support import/export of
      the complete configuration.
- [ ] Keep all content payloads (SWF, stages, music, fonts) outside Git.

## Verification & release gates

- [ ] Automated smoke test of the web shell against the bootstrapped SWF.
- [ ] Cross-browser verification (Chromium, Firefox, WebKit) and gamepad
      input check.
- [ ] Document offline bootstrap and read-only Gdrive mirror in `README.md`.
- [ ] No native install path, no pinned native Ruffle binaries, no services.
