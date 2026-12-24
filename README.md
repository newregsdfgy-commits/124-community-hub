# 124 Visuals / Community Hub

Roblox client-side Luau UI and visual utilities. The original project is preserved;
this is the **v1.6.2 reliability hardening test branch**, not a production release.

## Source and entry points

- `src/`: 12 ordered Luau source fragments, sharing one lexical scope.
- `Hub.lua` and `Visuals.lua`: byte-identical generated executables.
- `Start.lua`: key-gated loader, pinned to immutable payload commit `820cc94eb51a152d9d36270cb99bb444cb4093f3`.
- `tools/build_visuals.py`: deterministic source bundling.
- `tools/verify_release.py` and `tests/`: static and isolated Luau regressions.

Edit `src/*.lua`, never patch only one generated bundle. Rebuild:
```sh
python3 tools/build_visuals.py --write
python3 tools/build_visuals.py --check
python3 tools/verify_release.py
```

## Current safety constraints

- The key in the client is **not server authentication**.
- A successful CI run is **not a real Roblox/Delta/Xeno/Solara run**.
- Scene restoration is best-effort when another script/game denies property writes.
- On a failed rollback, snapshots are retained for subsequent recovery.
- Do not merge this branch into `main` or promote to stable until real-client QA.

See [reliability patch report](RELIABILITY_PATCH_20261224.md) for precise changes
and recommended reproduction tests.
