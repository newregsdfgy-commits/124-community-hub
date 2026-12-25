# RenderBatch / Dirty UI 1.6.2 — 25 Dec 2026

**Status: experimental branch, not yet tested on a live Roblox client.**
Source branch: `v1.6.2-render-batching-dirty-20261225`; based on validated Performance Guard branch.
The old launcher remains unchanged. New launcher: `Start_RenderBatch.lua`, pinned to immutable payload `076ad55076a0ec149916941cf7b49f3e698f8a8b` with complete `Visuals.lua` / `Hub.lua`.

## Diagnosis from source, not a Roblox MicroProfiler trace

- The ESP tracker scanned the entire player roster and updated GUI for every accepted player in one callback; this could concentrate engine property lookups / GUI setters into one simulation slice.
- The GUI helper `setIfDifferent` always read an Instance property before deciding whether to write, even if its own previous write was already known. Every ESP box segment could allocate fresh `UDim2` values before that check.
- Box and Tracer projection updated every target in one render callback, even with separate visual-Hz throttling.
- Existing Guard throttled total overlay refresh rate, but did not explicitly skip render callbacks when FPS was below 60.

## Changes

1. **ESP C-Bridge / cache:** one weak-key `espPropertyCache` per owned Roblox GUI Instance (not Drawing API). The first property access uses the engine getter, subsequent unchanged values stay in the Luau cache. The setter remembers only successful writes. `Position` accumulates subpixel motion against the last committed UDim2, with a threshold of **0.75 pixels**. Script-owned ESP visibility writes use the same helper.
2. **Tracer / Box dirty geometry:** geometry caches avoid redundant `UDim2.fromOffset` construction and property writes when the center and length move below 0.75px; changed colours still update. Cache uses weak keys for line Frames, and an individual instance stamp for tracers.
3. **Tracer + Box round-robin:** each ESP render tick updates at most **16 targets** when 24+ targets are active (Guard OFF), or Guard L0/L1/L2 **12 / 8 / 5 targets**. The box cap of 32 remains an independent eligibility cap. Invalid boxes are hidden when visited and cached old boxes are disposed of by one off-render worker in batches of eight.
4. **ESP scan time slicing:** full roster checks run through cooperative slices of eight players or 0.8ms (soft deadline), with a single-flight lock and `pcall`-protected unlocking. Candidate records and the next ordered list are reused; the current full render roster stays published until the new scan is complete. Scans are never run inside the camera RenderStepped handler. GUI construction limits remain in place.
5. **Guard frame skip:** when enabled and measured FPS falls below **60**, UI render callbacks skip every second frame; below **38**, every third. FPS recovery uses a four-sample hysteresis: at >=49 FPS level 3 recovers to 2, at >=67 FPS level 2 recovers to 1. This is additive to existing 30/16/10Hz Guard rate limits and 250/170/110m distance limits.
6. **Camera property caching:** `aimFrame` reads `camera.CFrame` once for origin/orientation; `recoilFrame` computes the corrected camera CFrame from that sample and avoids a second post-write property read. Box/Tracer loops cache local Root.Position once and per-target Root.Position once.
7. **No Drawing.new:** production overlays are owned Roblox Frame/BillboardGui/Highlight Instances. No proprietary injector Drawings are created by this code, and therefore no Drawing cache is added.

## Important limits and risks

- A property value changed directly by a third-party script behind this script's back can make its write cache stale. We cache only script-owned ESP GUI elements, not the game's general world Instances.
- Timer thresholds are approximate and the first call of each property remains an engine access. There is no guarantee of zero allocations or zero frame spikes; Roblox native callbacks / other game scripts and executor overhead can still dominate frame time.
- Rendering many targets round-robin lowers per-frame work at the cost of less frequent position updates for an individual target. This does **not** make the engine run faster than its own rendering or physics can handle.
- Initial streaming of huge worlds, expensive Booster sweeps and engine-level graphics settings are not fixed by these ESP-specific changes.
- In-client FPS, 1% lows, latency and replay correctness require real Roblox test at the target device/executor. No claim is made of a measured FPS improvement.

## Recommended acceptance test

Compare three 60-second runs in the **same world, same location and comparable player count**:
Guard OFF / Guard ON with frame skip / last stable Performance build. Record average FPS, worst frame time, 1% low, GUI counts and memory. Then test respawns, team changes, tool switch, AIM lock/LOS, Box+Tracer on/off, StreamingEnabled, multiple Guard transitions, self-unload and restoration of scene effects. Verify positions and colors continue updating despite dirty cache.
