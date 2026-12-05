# PERFORMANCE REVIEW B / PASS 2 — independent system-level execution and rollback audit

**Baseline:** `f6137d1ed095f398e42271b7709fdfc77887c5b8`. Completed **before any production code edit**.
Unlike pass 1 (individual modules), this pass follows event-to-frame workloads, Booster mode transitions and failure-injection requirements. It reviews all 12 modules as participating in active/off/rerun scenarios.

## Timeline of overlapping work

- **Per rendered frame:** FOV ownership (Camera+1), AIM (Camera+2), Recoil (Camera+3), ESP draw wrapper (Camera+4), single frametime sample + per-second Guard aggregation. ESP heavy visual refresh independently throttled by mode, long-distance budgets and Guard.
- **Physics:** Noclip/Speed callback exists while relevant; Noclip maintenance at 30Hz, Speed only at 4Hz. Recent shared property functions remove its prior GC hotspot.
- **Burst:** WHITE/ULTRA Booster traversal processes a bounded number of objects between yields; each eligible BasePart/MeshPart can have 4–6 properties. Every changed property currently builds **three fresh pcall closures** (read, write, readback). 1,000 changed properties means up to 3,000 such closures structurally; this is **a count from source, not a measured runtime allocation/GC sample**. Streaming FIFO can overlap the traversal, though queue and revision guards exist.
- **Background:** ESP roster 0.35–0.65sec, HUD maintenance 1.0–1.5sec, AirWatch sampling 0.45sec while on, rain ~18Hz, Aura ~7Hz, profile debounce on demand. No proof that tasks collide at an actual P99 outlier without a Roblox trace.
- **Recovery:** Booster retains original and last-written values and refuses to overwrite a newer external edit; property setter denial, silent clamp or post-mutation throw must **not** fabricate success. `restoreBoosterProperty` has a single transactional pcall and is not included in the proposed accessor refactor.

## Independent confirmation and false-positive filtering

| ID | Conclusion | Risk |
|---|---|---|
| PRB-01 | **Confirmed source-level overhead** from 3 closures for each changed Booster property; reusable `readGraphicsProperty(obj,key)` and `writeGraphicsProperty(obj,key,value)` can be passed as functions to `pcall`, without changing semantics of `read/wrote/checked` values | Low–medium: any mismatch in pcall return arguments could corrupt snapshots. Preserve existing fault-injection suite and add executable regression |
| PRB-02 | ESP nearest-target prioritization and 2D redraw budgets already defend heavy per-frame work. Filtering more targets or fewer visual updates could degrade correctness | Do not patch unmeasured |
| PRB-03 | Broad `GetChildren` traversal and streamed event volume are plausible spike paths; already bounded per slice. Do not equate 0.75ms configured budget with guaranteed maximum native call duration | Do not patch unmeasured |
| PRB-04 | UI dictionaries and dashboard 16-element queue have negligible bounded sizes. Refactor risks outweigh unmeasured benefit | Reject |
| PRB-05 | Aura/rain graphics have active-only callbacks and no continuous off-state rendering. GPU bottleneck is **not proven** | Reject |
| PRB-06 | 240 samples cannot reliably estimate 0.1% low. Instrumentation is a diagnostic limitation rather than an FPS bug | Document |

## Stress/model plan

Use existing `tests/build-booster143-runtime.py` which executes **actual source extracted functions** under official Luau CLI with Roblox API stand-ins, including denied writes, ignored setters, clamped values, post-write exceptions, terrain ownership, and mode reversions. Add a dedicated generated Luau test to exercise the optimized protected getter/setter on a large synthetic batch, while preserving all snapshot and write-readback behavior. Compare GC allocation **structurally**, not claim a CPU/GPU improvement. Update one existing static assertion for the changed idiom; do not weaken ownership assertions.

## Decisions after 2 passes

Only PRB-01 qualifies for a safe, valuable code change. Keep Android layout, Nocturne animations, FOV/AIM/ESP, 30Hz Noclip, Perf Guard and Booster mode/visual targets unchanged. Regenerate deterministic `Hub.lua` / `Visuals.lua` from all 12 modules and run full available CI. Confirm source diff is limited to shared local property helpers plus call sites and tests. Existing benchmark data: **NOT MEASURED**. No long-run Roblox stress test is possible from this connector.
