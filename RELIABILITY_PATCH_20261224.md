# Reliability hardening — v1.6.2 candidate (2026-12-24)

**Original revision:** `5dd81d796381f65486180166517433554607566c`

**Test branch:** `v1.6.2-reliability-hardening-20261224`

**Immutable executable payload:** `820cc94eb51a152d9d36270cb99bb444cb4093f3` (`Visuals.lua`; byte-identical to `Hub.lua`).

**Scope:** Reliability patch, not a feature redesign. All 12 production source
fragments remain, the existing controls/UI/ESP/AIM/recoil, Booster, Player FX,
Movement, diagnostics and music are preserved.

## Changes

1. **Early startup self-unload:** `src/02_state_and_services.lua` installs
   `bootLifecycle.stop` before general events. Booster player watchers,
   equipped weapon listeners and Player FX register shutdown hooks in
   `src/04_lighting_and_booster.lua`, `src/05_weapons_and_recoil.lua`
   and `src/05_player_visuals.lua`.
2. **Partial UI failure:** `src/06_gui_runtime.lua` now disables optional
   session diagnostics in emergency cleanup.
3. **Settings apply failure:** `src/06_gui_runtime.lua` snapshots primitive
   settings before mutation, reports Lighting/Spread exceptions and attempts
   separate best-effort rollback of subsystem controllers on failure.
   Rollback is not atomic across Roblox game-owned properties.
4. **Noclip collision:** `src/08_ui_controls.lua` updates the rollback
   baseline if the game itself changes `CanCollide` from false to true.
   Other Noclip and Movement behavior is preserved.
5. **Unload race:** `src/09_misc_and_diagnostics.lua` sets `alive=false`
   before `flushConfig`, which may yield in an executor.
6. **Loader integrity:** `Start.lua` downloads `Visuals.lua` from an
   **immutable commit**, not a mutable branch, and uses a bounded 15-second
   wait for the HTTP response. Existing version and key-gate checks remain.
7. **Regressions:** `tests/Reliability162.test.cjs`,
   `tests/build-noclip-reliability162-runtime.cjs` and updated legacy
   expectations. CI checks the source/bundle relationship and extracts actual
   production Noclip Luau into a small behavior test.

## Verification levels

- GitHub CI: inspect the latest workflow conclusion on the candidate branch.
- Full Roblox client runtime: **not executed in this environment**.
- Executor/platform compatibility: **not newly certified**.
- Memory/FPS on real mobile hardware: **not measured**.
- Key system is client-side UX, **not an authorization boundary**.
- Historical secrets scan of every branch/commit: **not completed**.

## Priority QA checklist

1. Launcher: no internet / very slow HTTP / missing `loadstring` / wrong key /
   abort / repeated start.
2. Load with no Character, while respawning, and while changing camera.
3. Repeated enable/disable ESP, AIM, Noclip, Fly, NoSpread, Booster.
4. Noclip with a game controller changing `CanCollide` while it is active.
5. Enable session diagnostics and force an exception midway through UI setup,
   checking there are no surviving LogService subscriptions.
6. Booster restoration with StreamingEnabled and a large Workspace tree.
7. Compare FPS, 1% lows, memory and UI responsiveness on desktop and Android.

**Known limitation:** Per-instance `GetChildren()` is synchronous and cannot
be made real-time by outer batch budgets alone. Profile in a live client before
changing scan frequency, visual quality or feature behavior.
