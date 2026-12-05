# RV_STATE — 2026-12-05 / INCREMENTAL PERFORMANCE REVIEW B

- Source baseline `f6137d1ed095f398e42271b7709fdfc77887c5b8`, rollback `backup-v162-pre-perf-review-20261205b`.
- Independent passes saved **before source modifications**: `AUDIT_PERF_B1_20261205.md`, `AUDIT_PERF_B2_20261205.md`. Full third control audit + limitations: `AUDIT_PERF_B_RESULT_20261205.md`.
- One confirmed improvement: `src/04_lighting_and_booster.lua` Booster `optimizeObject` now passes two reused protected accessor functions to `pcall`, replacing three ephemeral closures per changed graphic property, while preserving write-readback and rollback snapshots. No new RenderSteps, GUI elements or workers.
- Built `Hub.lua` / `Visuals.lua` from all 12 modules, kept identical. Test updates: `tests/BoosterDeep143.test.cjs`, `tests/PerfReviewB162.test.cjs`, `tests/build-perfreviewb162-runtime.cjs`, CI workflow.
- **Verified game-code commit `43123a2ec07e8ab4ec593a75bd546724001106a4`**: [release #47537154671](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47537154671) SUCCESS (91/91), [full Luau #47537154680](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47537154680) SUCCESS (217/217 Node, Luau compile and 512-instance rollback fault injection).
- **Real Roblox/Android FPS, 1% lows, p99/p99.9, GPU/GC and long-run memory are NOT MEASURED**. No FPS/latency gain claimed.
- Start remains: `loadstring(game:HttpGet("https://raw.githubusercontent.com/newregsdfgy-commits/124-community-hub/v1.6.2-esp-aim-stability-test/Start.lua"))()`.

---

# RV_STATE — 2026-12-05 / ULTRA PERFORMANCE AUDIT (v1.6.2)

- Baseline code `e0aa2a4b71e879b529e367dc7372c279da13083a`; rollback `backup-v162-before-perf-audit-20261205`.
- **Both passes recorded before source fixes:** `AUDIT_PERF1_20261205.md`, `AUDIT_PERF2_20261205.md`. Full follow-up and third control audit: `AUDIT_PERF_RESULT_20261205.md`.
- Optimized Noclip steady-state 30Hz per-part read/write/Parent guards by sharing protected property functions; preserved the same snapshots and readback behavior.
- Changed Booster protected avatar restoration from `table.remove(queue,1)` to indexed FIFO with cursor reset/compaction; bound outer loop to a maximum of 16 tiny models between yields.
- Aura rate update no longer builds four temporary tables per tick; original particle rates and quality preserved.
- Source edits: `src/04_lighting_and_booster.lua`, `src/05_player_visuals.lua`, `src/08_ui_controls.lua`, `src/09_misc_and_diagnostics.lua`. Bundles `Hub.lua` / `Visuals.lua` regenerated; launcher and Android UI unchanged.
- **Verified production code `f26e0da752fe51122dd5dbb9aabaff09f44987b7`**: [release #47536035228](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47536035228) SUCCESS, [full Luau #47536035238](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47536035238) SUCCESS. 91/91 static, 215/215 Node, Luau compile and source-extracted Noclip (128 parts×120) / Avatar FIFO (321 models) PASS.
- **No Roblox FPS, p99, 1% low, GPU, actual heap or device soak measurements**. No FPS improvement claimed.
- Start remains: `loadstring(game:HttpGet("https://raw.githubusercontent.com/newregsdfgy-commits/124-community-hub/v1.6.2-esp-aim-stability-test/Start.lua"))()`.

---

# RV_STATE — 2026-12-05 / v1.6.2 SECOND DOUBLE AUDIT

- Baseline code `f904d85568c5a6a4f3de706c92d02f5416a05e1d`; rollback branch `backup-v162-before-audit2-20261205`.
- **Two independent source audits committed before code changes**: `AUDIT_PASS1_v162_20261205.md`, `AUDIT_PASS2_v162_20261205.md`. Full consolidated report: `AUDIT_RESULT_v162_20261205.md`.
- Confirmed failure modes repaired: HUD maintenance worker previously could terminate on one exception; Booster FIFO worker previously could terminate on one invalid streamed object. Existing repair process used after a failed FIFO optimization.
- Changed source: `src/09_misc_and_diagnostics.lua`, `src/10_run_and_cleanup.lua`; rebuilt `Hub.lua` / `Visuals.lua` from all 12 modules, exact same content.
- CI commit **`e70e0c202a0996ada3d06b9eec009560d6b51b1e`**: release [47476677310](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47476677310) SUCCESS and full Luau [47476677325](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47476677325) SUCCESS. 91/91 static, 211/211 Node, Luau parse/binary compile + production source fault-injection PASS.
- No changes to Aim, ESP, Nocturne GUI geometry, Android sizing, startup loader, or `main`. Same launch command pinned to `v1.6.2-esp-aim-stability-test/Start.lua`.
- No live Roblox/Android FPS, memory, or stress test; no performance increase claimed.

---

# RV_STATE — 2026-12-05 / v1.6.2 DOUBLE AUDIT

- Source base: `e179305bd236b65aa3429b625957c14fcea4a268`. Backup: `backup-v1.6.2-pre-double-audit-20261205`. Work branch: `v1.6.2-esp-aim-stability-test`.
- Independent passes: architecture/lifecycle/performance, then cross-module state and CI coverage. Full details: `AUDIT_DOUBLE_v1.6.2.md`.
- Confirmed source issue A-01: initial Noclip descendant processing synchronous and unbounded. Fixed with 24-node/0.5ms slices, event-first hookup and revision cancellation on unload/respawn/OFF.
- Confirmed issue A-03: CPU monitoring omitted failed callbacks. Fixed with protected call, elapsed record, and rethrow.
- Probable only: repeated passive collision scans under heavy avatars. No speculative edit; requires Roblox MicroProfiler baseline.
- Modified source: `src/00_config.lua`, `src/02_state_and_services.lua`, `src/08_ui_controls.lua`. Bundles `Hub.lua` / `Visuals.lua` are exact ordered concatenation of all 12 source files.
- Tests: `tests/DoubleAudit162.test.cjs`, `tests/build-double-audit-runtime.cjs`, current `v162` workflow extended; old `tests/build-movement148-runtime.cjs` mock updated for `noclipScanRevision=0`.
- Verified **PASS** on `3e327cec241643b39ed27c0eee8d9816a1634260`: [release #47475744309](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47475744309), [full Luau #47475744294](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47475744294). 91/91 static, 208/208 Node, entrypoint compilation and all source-extracted Luau callbacks. First full run failed in old test mock, now repaired.
- Real Roblox/Android FPS and soak test: **NOT RUN**. No FPS gain claimed.
- No edits to `main`, launcher URL, Android geometry, Aim or ESP behavior.

---

# RV_STATE — v1.5.9 editable ESP ranges (2026-11-15)

- Branch `v1.5.9-esp-independent-range-controls-test` from v1.5.8 `cf6722be1561db3790ba6462fb81626f1681d18e`.
- Added five independent ESP distance sliders (Nick 155m, HP 90m,
  Distance 90m, 2D Box 1000m, Tracers 1000m defaults), 10–1000m, step 5.
- Global ESP search radius is the upper cap for every overlay; original
  feature switches, 116×29 Compact HUD and other systems unchanged.
- Settings persist in CUSTOM via validatedSettings numeric clamps.
- New tests: `EspRanges159.test.cjs`,
  `build-esp159-runtime.cjs` plus source-extracted test template.
- **Verified CI SUCCESS:** release 43726646008 and full 43726646036 (166/166 Node, Luau compile and executable ESP range/profile/cap tests). Real-client visuals/FPS unverified.
- Details: `AUDIT_ESP_RANGES_v1.5.9.md`.

---

# RV_STATE — 124 Visuals v1.5.8 Full Stability Audit (2026-11-15)

- Test branch `v1.5.8-full-audit-stability-fix-test` from v1.5.7 commit `6005ed702a0ca03ec16621e3f4e73e1e46ebb62c`.
- Two source fixes: ESP camera-motion respects 350/700m AUTO long-range budgets;
  Noclip per-part CanCollide setter failures no longer disable independent Speed/Fly.
- Current Compact ESP appearance/toggles, AIM, Key, Player FX, music and Booster preserved.
- New tests `DeepAudit158.test.cjs`, `build-stability158-runtime.cjs`.
- **CI verified:** release #43721490644 and extended #43721490709 SUCCESS on code commit `b121429e4fe98558157a1bafc4d94638aca74c21`; 161/161 Node tests, all Luau compilation and source-extracted Noclip/ESP fault injection. Roblox/Android client not tested. Details `AUDIT_DEEP_v1.5.8.md`.

---

# RV_STATE — 124 Visuals v1.5.7 Compact ESP (2026-11-15)

- Base v1.5.6 `b752f64fff2aa74334eeb9625d791bf7baca8fc7`; patch branch `v1.5.7-compact-esp-ui-test`.
- Screenshot-driven ESP size reduction: 176x49 -> 116x29 px; HP/distance chips 21 -> 11 px.
- Tiered labels at 90/155 m; far ESP tracked and outlined without HUD chips; independent toggles retained.
- Lighter highlight, thin tracer, shorter corners, no additional per-frame workers.
- Tests: `EspCompact157.test.cjs`, `build-esp157-runtime.cjs`, previous v1.5.6 and system suites.
- **Verified CI success**: release run #43719232823, full Luau/Node run #43719232660 (156/156 Node tests; 0 failures; all executable source suites passed). No live Roblox/Android or measured FPS validation. See `AUDIT_ESP_v1.5.7.md`.

---

# RV_STATE — 124 Visuals v1.5.6 Modern ESP (2026-11-15)

- Branch `v1.5.6-modern-esp-visual-redesign-test`; base v1.5.5 @ `0edb58df06767dc8c88b490d9fa759e421a27d9c`.
- New UI: compact team-accent name badge, proportional HP strip, distance badge,
  eight-segment corner box, subtler Highlight and 2px top tracers.
- All original ESP toggles, roster/range/team logic, caching, performance
  budgets and cleanup retained; no weapon/AIM changes.
- Increased bounded 2D line creation budget from 8 to 12.
- New tests: `EspModern156.test.cjs`, `build-esp156-runtime.cjs`.
- Verified GitHub Actions: release #43717367794 SUCCESS; extended regression #43717367789 SUCCESS (150/150 Node tests, official Luau compilation and corner geometry runtime). Roblox/Android visuals and FPS still require live tests.
- See `AUDIT_ESP_v1.5.6.md`.

---

# RV_STATE — 124 Visuals v1.5.5 Camera FOV & Music Reliability (2026-11-15)

- Candidate branch: `v1.5.5-deep-audit-camera-music-reliability-test`; base v1.5.4 `c9708a34538b0882fdb4e10e33b6a1537a12139f`.
- FOV: weak-key written-value ownership, preserve external game FOV when disabling.
- Music: recreate a Sound removed/reparented by game before same-ID replay.
- Full 12-module build, pinned launcher and official Luau regression workflow.
- New tests: `OwnershipRecovery155.test.cjs`, `build-ownership155-runtime.cjs`.
- Verified CI success: release #43716341918; extended regression #43716341929, 145/145 Node tests, Luau compilation of Hub/Visuals/Start and executable Camera/Music plus preserved callback harnesses. Real Roblox and Android QA unperformed.
- See `AUDIT_DEEP_v1.5.5.md`.

---

# RV_STATE — 124 Visuals v1.5.4 Deep Audit / UI Visibility Stability (2026-11-15)

- Branch: `v1.5.4-deep-audit-visibility-stability-test` from v1.5.3 at `1ac82f682367ae39bfb0f6f88d5609d96b42347f`; main and v1.5.3 preserved.
- One source behavior fix: generic `safeActivate` rejects late events on hidden controls/pages or disabled GUI using the existing ancestor visibility helper. AIM targeting and pinned AIM behavior untouched.
- Source-fragment builder updated to v1.5.4; identical Hub/Visuals bundles and pinned launcher prepared.
- **Verified GitHub Actions SUCCESS**: release #43712640897; full v1.5.4 regression #43712640815 (141/141 Node tests, official Luau compilation of 3 entrypoints and 11 executable source callback harnesses). Historical v1.1.41 screenshot UI test suite is not applicable to the current UI.
- No Roblox live test, Android screen test, weapon runtime or FPS measurement. Review `AUDIT_DEEP_v1.5.4.md`.

---

# RV_STATE — v1.4.4 Player/Weather/AIM/Menu Stability (2026-11-14)

- Test branch `v1.4.4-controls-player-ui-fix-test` from v1.4.3; `main` unchanged.
- Fixed late UI controls stranded in hidden right column after initial responsive pass: `columnFor` now obeys cached `info.singleColumn`.
- Removed global scroll-inertia tap suppression; maintain touch gesture drag identity through `Activated`.
- Unified `safeActivate` path for GUI TextButtons with `MouseButton1Click` fallback and shared duplicate latch; removed separate Aimbot row handler.
- Player weather master ON from CLEAR now starts FOG; preset FOG/RAIN/NIGHT enables weather and CLEAR restores. Choices repaint on automated profile state changes.
- Aura particle size/visibility and rate boosted; shared Highlight available with Aura alone while PointLight remains Glow-only.
- Luau source rebuilt from 12 ordered fragments to identical `Hub.lua` and `Visuals.lua`.
- **GitHub Actions #43588549310 SUCCESS**: 80/80 integrity checks, 106/106 Node regression tests, Luau compiler passed Hub/Visuals/Start, executed actual UI click, touch, weather callback, Player/Booster/ESP/Key and viewport harnesses.
- Detailed report: `AUDIT_CONTROLS_v1.4.4.md`.
- Real Roblox/Android visual and interaction testing remains pending; no measured FPS gain is claimed.

---

# RV_STATE — v1.4.3 FPS Booster Deep Stability (2026-11-14)

- Working/test branch `v1.4.3-booster-stability-test`, base `v1.4.2-ui-layout-repair-test`; `main` unchanged.
- **Critical fix:** `restoreBoosterProperty` no longer uses `written and written[key] or nil`, which loses boolean false and skipped restoring disabled PostEffects/CastShadow. Explicit `if written then lastWritten = written[key] end` passed actual Luau tests.
- `optimizeObject` snapshots actual readback and detects denied/no-op/clamped writes, with `deniedWrites` / `unverifiedWrites` diagnostics.
- Terrain material rollback now respects game-owned color changes, retains only failed restore snapshots and skips already-white/no-op writes; grass ownership also preserved on external updates.
- Lighting post-effects optimized before expensive WHITE/ULTRA Workspace traversal. BALANCED retains fast path. Client PlayerFX excluded from queue.
- 12-source Luau bundle rebuilt: `Hub.lua` and `Visuals.lua` byte-identical; `Start.lua` branch/version v1.4.3.
- **Verified GitHub Actions #43530511917 SUCCESS:** 75/75 release checks, 93/93 regression tests, official Luau parse and binary compile on Hub/Visuals/Start and executable source callbacks for Booster/Terrain/Player/ESP/Key/UI.
- `AUDIT_BOOSTER_v1.4.3.md` contains findings, code changes and required QA. **No real Roblox/Android FPS/renderer test was done.** Do not promote to main without a fresh test session.

---

# RV_STATE — UI repair v1.4.2 (2026-11-14)

- Test branch `v1.4.2-ui-layout-repair-test` from v1.4.1. Main untouched. Detail: `AUDIT_UI_v1.4.2.md`.
- Screenshot 1237×683 exposed legacy `buildReferenceMenu()` still creating search/status/timer and overwriting Close/Minimize even though its ESP pane was hidden. Removed the entire 550-line legacy screenshot UI in `src/09_misc_and_diagnostics.lua`; removed dead optional hooks in `src/06_gui_runtime.lua` and `src/10_run_and_cleanup.lua`.
- Native ESP section remains in `src/08_ui_controls.lua`; no feature was moved to an external UI library.
- Safe desktop/mobile margins, 930×505 desktop preference, auto single-column when usable content <720px, shorter desktop nav, five-tab UI audit, corrected vertical heading accent.
- Exact-name stale screen guard for `Army124CommunityVisualsGUI` only.
- Both `Hub.lua` and `Visuals.lua` generated from 12 source fragments; launch branch and Version = 1.4.2.
- **Observed GitHub Actions #43528411824 SUCCESS**: exact source bundle, 70/70 release checks, 76/76 regression tests, real Luau compilation of Hub.lua/Visuals.lua/Start.lua, isolated Luau viewport, ESP, Key, Player and Booster tests passed. Roblox live visual screenshot comparison still pending.

---

# RV_STATE — v1.4.1 Deep Stability Audit (2026-11-12)

- Fixed test branch: `v1.4.1-deep-audit-fixes-test` from v1.4.0; main unchanged.
- Player Highlight now under LocalPlayer.Character, not PlayerGui; root removal watcher and emitter teardown prevent stale FX.
- Rain RenderStepped handler checks exact owned GUI before any stopRain, preventing cross-generation OFF/ON cleanup.
- Booster `playerFxOwned` weak-key registry protects exact instances. Player weather explicitly restores Booster Atmosphere snapshots before modification and returns ownership/optimized state on weather OFF.
- Launcher checks payload `Version = "1.4.1"`. Builder/old test suites aligned to v1.4.1.
- Tests: 60 release assertions; previous focused suites + `tests/DeepAudit141.test.cjs` (14 more); executable isolated Player/ESP/Key and actual Booster restore code via `tests/build-booster141-runtime.py`.
- **GitHub Actions #43120099593 SUCCESS:** 12-module build matched, 60/60 release integrity checks, 64/64 focused regressions, official Luau parser/compiler passed on Hub.lua, Visuals.lua, Start.lua, isolated real Luau Player/Booster/ESP/Key tests passed. No live Roblox/Android visual, FPS or executor tests were performed.
- Detailed audit: `AUDIT_v1.4.1.md`. Still requires real Android/Roblox visual and FPS QA.

---

# RV_STATE — Player Visuals v1.4.0 (2026-11-12)

- Test branch `v1.4.0-player-visuals-test`, based on v1.3.1 deep audit; main unchanged.
- Player nav: Aura/Glow on LocalPlayer character (R6/R15 root), colors and intensity; Weather CLEAR/FOG/RAIN/NIGHT with a local bounded 24-frame rain overlay; Environment tint ColorCorrection and intensity.
- In `src/05_player_visuals.lua` (12th compile-time module), with restoration/cleanup wired into bootstrap abort, normal unload and existing recovery callback.
- Roblox documentation confirms Fog* may be hidden/ignored when Atmosphere exists. Code uses existing Atmosphere with last-written ownership/restore in that case, Fog otherwise; watches Atmosphere changes and protects player-owned effects from Booster.
- Toggles default OFF and autoload OFF; selected modes/colors saved using existing validation. No game/server changes and no server authentication.
- Compiled source `Hub.lua` and `Visuals.lua` identical after latest rebuild. Detailed report `AUDIT_PLAYER_v1.4.0.md`.
- **Verified GitHub Actions #43118103219 SUCCESS:** 60/60 static checks, 50/50 Node regressions, 12-part bundle check, full Luau parse + compile of Hub.lua/Visuals.lua/Start.lua; real Luau isolated behavior tests passed for Player FX (including Atmosphere insertion/external baseline), ESP and Key. Live Roblox/Android FPS/visual appearance is still untested.
- Real Android/Roblox gameplay and FPS measurement still pending.

---

# RV_STATE — Deep Audit v1.3.1 (2026-11-11)

- Test branch: `v1.3.1-deep-audit-stability-test`, base: `v1.3.0-esp2-key2-modular-test`, main unchanged.
- ESP: preserve highlight/labels/tracers during local respawn, dedup superseded urgent scans using latest event timestamp, skip no-op watcher teardown and camera CFrame sampling when no 2D ESP visuals.
- Key: preserve feedback during duplicate empty Android submission; hold one-shot accepted result before BindableEvent.Wait; AncestryChanged failure is fail-closed.
- Byte-identical `Hub.lua` and `Visuals.lua` generated from 11 fragments; `Start.lua` points to this branch and checks v1.3.1.
- Added `tests/FullAudit131.test.cjs` and `tests/build-131-runtime-audit.py`, workflow `.github/workflows/v131-audit-ci.yml` uses real Luau compiler AND runtime on extracted production ESP/Key callbacks.
- Static release CI observed 60/60 pass, focused Node tests 36/36 pass on current test branch (first attempt 35/36 due obsolete `response:Fire(accepted)` assertion, updated for latched result).
- Detailed findings `AUDIT_v1.3.1.md`. GitHub Actions #43053577977 **SUCCESS**: source bundle verified, 60/60 static release checks; 36/36 focused regressions; actual Luau parser/compiler for the 3 entrypoints; actual isolated ESP and Key production callback fault injection passed. No real Roblox/Android gameplay, FPS measurements, server-side spread or production stability claims.

---

# RV_STATE — v1.3.0 ESP 2.0 / Key System 2.0 / modular build (2026-11-11)

Current test branch: `v1.3.0-esp2-key2-modular-test`; base: `v1.2.2-weapons-2-compatibility-test`; main untouched.
- ESP urgent respawn and local/remote late-part watchers; generation-safe task + 45ms coalescing / 100ms minimum; 0.5s far label refresh and motion-adaptive 2D frame Hz.
- Key 2.0: local 5 failures / 25s cooldown, second tap for cancel, Return/FocusLost dedup and Android keyboard card position. Key remains local plaintext; no server auth.
- `src/` split into 11 compile-time modules, byte exact concat to `Hub.lua` / `Visuals.lua`. Builder: `python3 tools/build_visuals.py --check|--write`. Not runtime ModuleScripts.
- `Start.lua` repointed and version checked v1.3.0. Old cleanup/boot ownership remains.
- New `tests/EspKeyArchitecture130.test.cjs` (17 focused checks), previous Weapons2 suite adapted to v1.3.0, CI `.github/workflows/v130-ci.yml` builds and parses Luau.
- Report `AUDIT_v1.3.0.md`. GitHub Actions run `43049389991` SUCCESS: modular bundle matches exactly; 55/55 static release assertions, 26/26 focused Node regression tests, real Luau parse/compile of Hub.lua, Visuals.lua and Start.lua. Real Roblox/Android/rendering/FPS QA remains pending.

---

# RV_STATE — Weapons 2.0 / 124 Visuals v1.2.2 (2026-11-11)

- Current test branch: `v1.2.2-weapons-2-compatibility-test`, base: `v1.2.1-purple-neon-ui-2-test`, no changes to main.
- Hub.lua and Visuals.lua identical blob SHA `02c5ff462491fc846231f6d2c9e87b670a336308`.
- Fixed source-level issues W2-01..W2-07: No Spread-only shot counting, most recently observed positive baseline for rollback, generation-safe post-shot refresh, subtree watcher cleanup, remaining Tool handoff, safe apply with diagnostics, explicit compatibility language.
- On-demand button `Диагностика Weapons 2.0` in MISC prints separate sources (Tool/Mouse/Touch/Gamepad), candidate parameters/attributes, correction frames, errors, pending restores and reason strings to Roblox Output.
- Inputs remain off by default, No Recoil and Control Recoil mutually exclusive. Purple Neon UI 2.0, AIM, ESP, FPS Booster, movement, music, startup key and cleanup preserved.
- `Start.lua` points at this branch and verifies `Version = "1.2.2"`. `tools/verify_release.py` has focused invariants; `tests/Weapons2Compatibility.test.cjs` contains nine static tests; `.github/workflows/weapons-2-ci.yml` adds Luau compile checks.
- Source patch preflight: 28 exact patches applied + subsequent dual-file multi-Tool fix; no live Roblox tests. Some previous obsolete v1.1.x regression checks cannot be used as a pass/fail signal on 1.2.x.
- Detailed report: `AUDIT_WEAPONS_v1.2.2.md`. GitHub Actions focused run `43045644213` SUCCESS: 49/49 static release checks; 9/9 focused Node tests; actual Luau parser/compiler succeeds for Hub.lua, Visuals.lua, Start.lua. Roblox/device/weapon live behavior remains untested.
- Follow-up: actual weapon QA, then decide whether to merge into main.

---

# RV_STATE — Purple Neon UI 2.0 / 124 Visuals v1.2.1

Date: 2026-11-11. Current test branch: `v1.2.1-purple-neon-ui-2-test`. Based on v1.2.0; previous stable/test branches unchanged.

- Purple Neon 2.0: darker violet palette, active nav contrast and new header subtitle.
- Compact landscape/portrait layouts: 610 px / 460 px preferred widths, 68/78/94 px sidebars, 44 px nav items, 42 px header buttons.
- Wide touch layout requires safe viewport >=960×540; avoids over-scaling small tap targets.
- Fast switches cancel old tweens before new animations; slider drag zone now 32 px and rotates safely (gesture reset).
- On-demand Memory action `Проверка адаптации UI 2.0` reports actual sizes and 7 UI invariants in Roblox Output.
- Hub.lua and Visuals.lua mirrored blob SHA `12a1222eb5e3d2e7236205a5010630ac110a9a37`.
- Start.lua SHA `1a69cc6b314309fe27b491bd55966839036dfe98`.
- `tools/verify_release.py` updated for 18 viewport scenarios and Purple Neon UI-specific assertions; GitHub Actions branch filter includes all `v*`.
- User gameplay systems and cleanup before/after UI are byte-identical to v1.2.0. Key remains `124HUB`.
- Audit file: `AUDIT_UI_v1.2.1.md`; **46/46 in-chat static/layout checks**, **18/18 simulated viewports**. CI not confirmed.
- No real Luau compiler run, Roblox client rendering, live touch/rotation/FPS measurements performed. No production stability guarantee.

## Previous notes

# RV_STATE — 124 Visuals v1.2.0 Stability & Performance Update

Date: 2026-11-11. Test branch: `v1.2.0-stability-performance-test`. Baseline `v1.1.66-deep-audit-race-spread-test` remains intact.

## Current work
- FPS Booster processing budgets reduced: 64 objects/batch, 0.75 ms nominal slice and 0.35 ms low-FPS, 24 streaming queue objects/batch, 0.35 ms queue slice; checks CPU budget every four objects.
- Safer hot reload: `connect()` and `mk()` refuse stale instance's signal/UI creation based on `alive` and `CONFIG.BootToken`.
- Worker counters: scan, restore, repair, avatar. Sliced rollback completion timestamp/status recorded.
- Memory tab: new **Аудит ресурсов / восстановления** and **Самопроверка стабильности** actions; snapshot diagnostic read is capped at 2048 objects, runs on-demand only.
- Source files `Hub.lua` and `Visuals.lua` mirrored SHA: `8c4318f17fa21b30472440d62fc3c20974f90ea4`.
- Loader `Start.lua` SHA: `e55357ea1fa85b80b87782476973e9de4a706bdd` (correct v1.2.0 branch).
- Added `tools/verify_release.py` and `.github/workflows/visuals-static-checks.yml` for reproducible future checks. CI execution NOT confirmed.
- Report `AUDIT_v1.2.0.md`. In-chat checks 30/30, whole-source lexical scan 8528 lines / 39999 tokens / zero structural findings.
- Key `124HUB`, Purple Neon, ESP/AIM/NoRecoil/NoSpread/Booster/movement/music preserved.
- **Not tested** with Luau compiler or Roblox/Delta live gameplay. No measured FPS claims. Do not merge into main without device QA.

## Previous history

# RV_STATE — 124 Visuals v1.1.66 (2026-11-11)

Current test branch: `v1.1.66-deep-audit-race-spread-test`. Old `v1.1.65-purple-neon-ui-test` remains intact.

- Main files `Hub.lua` / `Visuals.lua` are identical: blob `82ec22bee0ef88fe3a0bba6ad0214f92e5633ce9`.
- `Start.lua` points to v1.1.66 and validates returned instance token: blob `acd99220683700cc10e4d91b5859bbcec3188ad4`.
- **K-05** fixed shared startup phase overwrite: `CONFIG.BootToken`, `ARMY124_BOOT_TOKEN` and owner checks after yielding transitions and at final ready/failed phases.
- **K-06** fixed stale `Army124StartupError` overlay in direct script runs.
- **S-05** fixed missed late attributes/renamed NumberValues: Tool discovery every 3 sec, 48 candidate checks per pass; watchers and rollback retained.
- Previous Purple Neon visual implementation, navigation and all GUI builders byte-identical.
- Focused static: **135/135**, plus lexical 8,442 lines / 39,577 tokens / no structural errors, plus viewport math **12/12**.
- Detailed report: `AUDIT_v1.1.66.md`.
- **No real Lua compiler run, Roblox client, executor, weapon runtime or FPS measurement performed**. Not certified production/stable.
- Key remains **`124HUB`**, client-local plaintext only. Directly loading in unrelated separate executor states may not share ownership.

## Previous entries

# RV_STATE — 124 Visuals v1.1.65 Purple Neon UI

Date: 2026-11-11. Current test branch: `v1.1.65-purple-neon-ui-test`.

- User selected reference **Purple Neon №1**. Implemented neon palette, unified full-width header, permanent left nav ESP/Aim/Misc/Memory, compact right-hand toggles with click-only tween, responsive narrow sidebar, scrollable nav on very short displays.
- Core gameplay pre-UI and post-UI initialization remain identical to previous v1.1.63 core. Previous v1.1.64 serialized key-loader retained and repointed to v1.1.65.
- `Hub.lua` and `Visuals.lua` identical blob: `8d5de300e14b8cd4ec18fd4d3598346ed5ea838d`.
- `Start.lua` new blob: `3daa4572d7a130a8b9dc9d8d383df580695af8dc`.
- `AUDIT_UI_v1.1.65.md` created: 69/69 static checks, 7/7 viewport scenario calculations, structural lexical scan 8,391 lines / 39,331 tokens without syntax-structure findings.
- **Unverified:** Roblox Luau compile, actual UI rendering, Android touch behavior, performance/FPS, live ESP/AIM functionality. Do not present these as tested.
- Key System `124HUB` unchanged; it is client-local, not server-secured.
- Known earlier lifecycle caveat: directly loading Hub.lua/Visuals.lua concurrently can race on shared boot phase. Loader guard only serializes Start.lua in the same environment. Not changed in UI-only update.

## Previous history

# RV_STATE — 124 Visuals / launcher-only audit fixes (11 Nov 2026)

Current test branch: `v1.1.64-lifecycle-key-race-audit-test`.
- Working core version is **v1.1.63**, NOT v1.1.64. `Hub.lua` / `Visuals.lua` unchanged, same blob: `02c2e68c861f8ed249d5dc7880324402c06d17a8`.
- `Start.lua` was modified and is ready for *unverified* test: mutex `ARMY124_START_RUNNING` avoids overlapping launcher invocations; removes stale error overlay; validates `124HUB` gate is present in fetched source. New blob `7626b1d3da65abae097da798b9276fadcc4d3d99`.
- One attempt to update both full Lua core files in this branch was blocked. No source-code fixes to core were applied.
- Static checks: 18/18 focused launcher/source consistency checks, 99-line Start.lua lexical scan zero issues.
- Detailed findings: `AUDIT_v1.1.64_pending.md`.
- Pending core fix: per-invocation boot token to prevent races for direct loads; bounded candidate rediscovery in No Spread.
- No Roblox, executor, weapon or FPS live tests. Do not claim all bugs fixed or production readiness.
- The key remains `124HUB` and is validated locally only.
- Old `v1.1.63-independent-reaudit-test` branch untouched.

## Older history

# RV_STATE — 124 Visuals v1.1.63

Current branch: `v1.1.63-independent-reaudit-test`  
Base: `v1.1.62-audit-fixes-test`  
User requested repeated audit and bug fixes. Existing functions preserved.

## Changes
- G-04: explicitly use mobile `TextBox.ReturnPressedFromOnScreenKeyboard`; no accidental submit on blur.
- S-04: spread change events coalesced with bounded 0.05-second reactive interval.
- R-02: mouse held state checked when Tool.Activated occurs without InputBegan callback.

## Verification
- Static asserts: **83/83**.
- Lexer/balanced Luau-like structure: 8,365 lines, 39,214 tokens, zero structural issues.
- Sources identical blob `02c2e68c861f8ed249d5dc7880324402c06d17a8`.
- Launcher blob `8199616e431766480dae89823228497c4394939d`.
- Detail: `AUDIT_v1.1.63.md`.
- Actual Luau compile / Roblox runtime / key UI / executor compatibility / FPS tests: NOT performed.
- Plaintext gate key remains `124HUB`, not server-authorized.

## Next
Test key input and weapon compatibility in Roblox. Preserve prior branch and avoid claiming live behavior before logs/screenshots.

## Previous entries

# RV_STATE — v1.1.62

## Current
- Branch: `v1.1.62-audit-fixes-test`
- Gate code: `124HUB` (client-local, every run).
- Hub / Visuals Git blob: `37e05e9bd9941cd5b688985779060fd3ebf703eb`.
- Start Git blob: `81db382ddf0f14edddfd7e40f110a9db43b62a5e`.
- Audit: `AUDIT_v1.1.62.md`. 114/114 static checks; lexical scanner zero issues in 8,344-line file.
- Runtime / true Luau compilation: **not performed**.
- Key UI: transactional widgets, mobile fallback and cleanup, silent cancel.
- Recoil: orphan watchdog prevents extended ghost compensation.
- Spread: per-instance watcher cleanup, deferred-safe DescendantRemoving and slower fallback verification.
- Existing main branch untouched. Baseline `v1.1.61-shared-key-gate-test` preserved.
- Open work: live device / weapon compatibility, actual mobile keyboard UX, FPS benchmark.

## Previous state

# 124 Visuals — RV_STATE

## v1.1.61 / shared key gate (2026-11-11)

- Base: `v1.1.60-recoil-spread-stability-test`
- Branch: `v1.1.61-shared-key-gate-test`
- Shared local access key: `124HUB`. Case-sensitive; trims leading/trailing whitespace.
- Every run opens a centered purple key entry panel inside PlayerGui, after previous-session cleanup and pending recovery, before creation of `state`, module controllers, GUI and render callbacks.
- `Hub.lua` and `Visuals.lua` contain the same gate; direct loading of either current-branch file also requires the key.
- Mouse/touch button and Enter key submit. Wrong key clears input and retains the gate. Cancel or GUI destruction exits without creating modules.
- No key saving across sessions. Existing function state is not initialized until authorization.
- File blob: Hub.lua / Visuals.lua `dbd62506d52c962ce9386f2a702e9619b6adc565`; Start.lua `ef6ab06623d4590f4e8a4319cd29afb0859b0b3e`.
- Validation: 22 / 22 **static** assertions passed; both source files identical; only Hub.lua / Visuals.lua / Start.lua changed versus v1.1.60.
- **Unverified:** Luau compile in real executor, interactive GUI input, gameplay tests in Roblox, mobile keyboard visibility and screen-size fit.
- **Security model:** local shared-key gate, not remote authentication. The key is visible in client source, and anyone loading previous branches or modifying source can circumvent it; do not claim server-side secure licensing.

## Prior state

# RV_STATE.md

## Состояние
- Релиз-кандидат: **124 Visuals v1.1.60**.
- Базовая ветка: `v1.1.59-recovery-crosshair-graphics-audit`.
- Рабочая ветка: `v1.1.60-recoil-spread-stability-test`.
- `Hub.lua` и `Visuals.lua`: зеркальные, Git blob `23c8c9800945ee0ae696971f190cd6cd9eba5d03`.
- `Start.lua`: обновлён на v1.1.60 и текущую ветку, Git blob `3dc700484de9baf5019abb22bfb1be618af455cb`.

## Изменения
- No Recoil: дополнен распознаванием нажатия MouseButton1, ButtonR2 и касания явно названных GUI-кнопок Fire/Shoot/Attack/Trigger; `Tool.Activated` сохранён.
- Дубликаты одновременных сигналов подсчитываются один раз; сброс удержания по `InputEnded`.
- No Spread: подписка на `Value` и `AttributeChanged`, коалесцирование обновлений и контрольный проход не чаще раза в 0.30 с.
- Добавлены имена числовых параметров, обнаружение конфигурационных атрибутов, отключение наблюдателей перед восстановлением снимков.
- UI, AIM, ESP, FPS Booster, настройки профилей и откат сохранены.

## Проверки
- Сравнение исходников и загрузчика GitHub: **22/22 статических утверждения успешно**.
- `Hub.lua` и `Visuals.lua` идентичны по содержимому и Git blob.
- Компиляция Luau: **не выполнялась** (компилятора нет в доступной среде).
- Реальный Roblox, Delta/Xeno, FPS, оружейные скрипты и мобильные касания: **не проверялись**.
- Статические проверки не доказывают отсутствие ошибок во время выполнения.

## Известные пределы
- Не изменяется разброс, вычисляемый сервером или скрытый внутри модулей, не представленный доступными числовыми свойствами/атрибутами.
- Не вся кастомная мобильная кнопка стрельбы имеет узнаваемое имя.
- Компенсация камеры по-прежнему вертикальная; во время активного AIM приоритет управления камерой сохранён.
- Не заявлять о 100% совместимости с каждым оружием до испытаний в конкретном месте.

## Следующая проверка
Испытать на двух видах оружия: где раньше работало и где раньше не работало. Отдельно проверить нажатие, удержание, сброс при смене Tool, включение/выключение No Spread, сохранение прицела и отсутствие новых ошибок Output.
