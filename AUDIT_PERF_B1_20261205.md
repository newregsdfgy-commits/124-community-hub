# PERFORMANCE REVIEW B / PASS 1 — per-module source audit

**UTC date:** 2026-12-05. **Unmodified source baseline:** `f6137d1ed095f398e42271b7709fdfc77887c5b8`.
Backup branch: `backup-v162-pre-perf-review-20261205b`.
This is a new, incremental audit **after** the earlier same-day performance audit (`AUDIT_PERF1_20261205.md`, `AUDIT_PERF2_20261205.md`). Do not count those existing fixes again.

## Inventory and hot paths

Full text of all 12 `src/*.lua` files was fetched for this pass; review includes `Start.lua` / deterministic bundle layout as documented by current CI. Distinguish event invocation from expensive operations: `03_esp_tracker` has 2 timer jobs, 6 local direct event connections; `04_lighting_and_booster` has 3 major worker spawns and Workspace scanning; `05_player_visuals` has 7 Hz Aura + 18 Hz rain when on; `06_gui_runtime` contains UI construction/animations and save debounce; `07_esp_overlays` 2D Tracer/Box up to 32 targets; `08_ui_controls` physics/Noclip; `09_misc_and_diagnostics` AirWatch/Booster queue/recovery; `10_run_and_cleanup` contains camera+1/+2/+3/+4 bindings, O(1) frametime sampling and 2 background loops. Modules `00,01,02,05_weapons` provide config, gate, state/diagnostics and Tool events; not a per-frame GUI recreation path.

| ID | Priority | Source evidence | Classification / possible impact |
|---|---|---|---|
| PRB-01 | P2 | `src/04_lighting_and_booster.lua`, `optimizeObject`: for **each** desired property, uses `pcall(function() return obj[key] end)`, `pcall(function() obj[key] = target end)`, and a fresh readback closure; 3 context-capturing functions are constructed per changed property. | **Confirmed avoidable allocations**, but effect on Roblox frame time is unmeasured. Worst exposure is broad Booster WHITE/ULTRA traversal; short-lived Lua closures can increase GC work. Replace with shared protected getter/setter, preserving pcall/readback/rollback |
| PRB-02 | P2 probable | `src/03_esp_tracker.lua` 375–525 O(P log P) candidate sort, followed by up to 96 render updates; `src/07_esp_overlays.lua` per-player UI frames | Event/periodic bursts possible with many characters; effective caps and scan frequency exist. Do **not** sacrifice targets/visibility without benchmark |
| PRB-03 | P2 probable | `src/04_lighting_and_booster.lua` GetChildren on every visited tree node; `src/09_misc_and_diagnostics.lua` streamed DescendantAdded events | A very wide node can exceed the soft slice budget even with existing yields. Engine-side cost not measured; no speculative rearchitecture |
| PRB-04 | P3 confirmed tiny allocations | `src/06_gui_runtime.lua` 1919–1937 tab-switch dictionary creation; 16-element dashboard `table.remove(history,1)` when sampled | Bounded and event/1 Hz only. Avoid UI/Android regression from cosmetic refactor |
| PRB-05 | P2 probable | `src/05_player_visuals.lua` rain uses 24 UI streak writes at ~18Hz; Aura uses 7Hz fixed three-emitter updates | GPU compositing/GUI invalidation may matter on weak hardware. No GPU trace; preserve graphics |
| PRB-06 | P2 instrumentation limit | `src/02_state_and_services.lua` 240-frame window estimates p99 and 1% lows, not long 0.1% low distribution | Profiling limitation, not measured FPS defect |

## Negative findings / already fixed

The **previous** perf audit already addressed: Noclip 30Hz per-part capturing closures, protected-avatar FIFO O(K²) head deletion and 16-model outer cap, Aura-rate table recreation. Current code retains those fixes and passed 215 Node tests at `f26e0da`. No new proven unlimited cache, recurring GUI tween loop, runaway worker, or GPU bottleneck identified. `main` unchanged.

No real baseline 30/60/120/144/240 FPS, P50/P95/P99/P99.9, CPU/GPU, GC, thermal or 5–60min soak can be collected through GitHub source alone. All such measurements are **NOT MEASURED**. No production code was changed before this report.
