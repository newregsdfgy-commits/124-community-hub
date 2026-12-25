local state = {
    esp = false,
    names = true,
    health = true,
    distance = true,
    teamColors = true,
    tracers = false,
    espBox = false,
    espEnemyOnly = false,
    crosshairLocal = false, -- Сохраняемый локальный прицел.
    espRangeMeters = 200,
    -- Each overlay has its own maximum visibility radius, capped by ESP master range.
    espNameMaxMeters = CONFIG.EspCompactNameMaxMeters,
    espHealthMaxMeters = CONFIG.EspCompactDetailsMaxMeters,
    espDistanceMaxMeters = CONFIG.EspCompactDetailsMaxMeters,
    espBoxMaxMeters = CONFIG.EspRangeMaxMeters,
    espTracerMaxMeters = CONFIG.EspRangeMaxMeters,
    espMaxTargets = CONFIG.EspMaxPlayers, -- Настраиваемая вместимость ESP, отдельно от метров.
    espColorPreset = "TEAM", -- TEAM / GOLD / GREEN / WHITE
    espLineThickness = 1, -- Новая тонкая графика по умолчанию.
    performanceMode = "AUTO", -- AUTO / ECO / QUALITY
    performanceGuard = false, -- Opt-in adaptive render/scene load control; AIM steering stays full-rate.
    guardWorldFx = true, -- When Guard is ON, optionally simplify scene effects (reversible).
    moduleCpuMonitor = false, -- Opt-in instrumentation: no os.clock per module if OFF.
    lazyLoading = true, -- Deferred ESP ScreenGui: create only on first use.
    sessionDiagnostics = false, -- Анализ LogService только по запросу.
    activeHud = true,
    aimRangeMeters = 180,
    aimSmoothness = 3, -- 0 = мгновенно, 1 = быстро, 10 = максимально плавно.
    aimSmoothX = 5,
    aimSmoothY = 5,
    prediction = false,
    predictionSeconds = 0.08,
    targetLock = true,
    aimFovPixels = CONFIG.AimFovDefaultPixels,
    fovVisible = true,
    fovThickness = 2,
    visibleCheck = true, -- ON: только видимые, OFF: допускаются цели за стенами.
    fullbright = false,
    booster = false, -- По умолчанию без изменения карты.
    boosterMode = "BALANCED", -- Сохраняемый выбор режима; раньше nil ломал Booster.
    airAlerts = false, -- Фоновый мониторинг только по запросу.
    aimbot = false,
    controlRecoil = false, -- По умолчанию выключено: не трогаем камеру без согласия.
    noRecoil = false, -- Только локальная компенсация наблюдаемого подброса камеры.
    noSpread = false, -- Только явные клиентские настройки Tool; серверный spread не меняет.
    recoilStrength = 75, -- Процент подавления измеренного вертикального скачка.
    aimKeyName = CONFIG.AimKeyDefault,
    aimMode = "body", -- head / body / legs; сохраняем прежний режим по умолчанию.
    teamCheck = true,
    aimOnlyRegisteredWeapons = true, -- Без подтверждения оружия AIM не наводится.
    aimWeaponNames = "", -- Храним список точных имён через "|", без угадывания.
    antiAfk = false,
    cameraFovEnabled = false, -- Отдельный FOV камеры; не совпадает с пиксельным AIM FOV.
    cameraFovDegrees = 85, -- Вертикальный угол обзора камеры, 55..110 градусов.
    antiAim = false, -- Визуальная локальная крутилка; стартует только по нажатию.
    antiAimSpeed = 1080, -- Градусов в секунду; ограничение задаётся ползунком.
    antiAimTilt = 12, -- Визуальный наклон туловища в градусах.
    speedEnabled = false,
    speedValue = 32, -- WalkSpeed, стандарт игры сохраняется при активации.
    noclip = false,
    fly = false,
    flySpeed = 60, -- Скорость полёта в studs/сек.
    musicId = "", -- Локальный звук НЕ запускается автоматически при загрузке.
    musicVolume = 35,
    musicLoop = true,
    -- PLAYER: local-only graphics; toggles start OFF even after loading a profile.
    playerAuraEnabled = false,
    playerGlowEnabled = false,
    playerAuraColor = "PURPLE",
    playerGlowPower = 3,
    playerAuraQuality = "AUTO", -- AUTO / ECO / ULTRA, adapt to actual local FPS.
    playerGlowPulse = true, -- Animation is inactive until Aura or Glow is enabled.
    playerWeatherEnabled = false,
    playerWeatherMode = "CLEAR",
    playerEnvironmentEnabled = false,
    playerEnvironmentColor = "VIOLET",
    playerEnvironmentStrength = 40,
    hud = true,
}

local alive = true
local connections = {}
-- Pre-UI lifecycle owner. A failed controller must be unloadable even
-- before initializeHubUI installs the full GUI cleanup.
local bootLifecycle = {hooks = {}}
function bootLifecycle.stop()
    alive = false
    for i = #bootLifecycle.hooks, 1, -1 do
        local fn = bootLifecycle.hooks[i]
        bootLifecycle.hooks[i] = nil
        local ok, err = pcall(fn)
        if not ok then warn("[124 Visuals] Early cleanup: " .. tostring(err)) end
    end
    for i = #connections, 1, -1 do
        local connection = connections[i]
        connections[i] = nil
        pcall(function() connection:Disconnect() end)
    end
    if env.ARMY124_CLEANUP == bootLifecycle.stop then
        env.ARMY124_CLEANUP = nil
    end
    return true
end
env.ARMY124_CLEANUP = bootLifecycle.stop
local renderData = {}
local savedLighting = nil
local savedGraphics = setmetatable({}, { __mode = "k" })
local boosterRevision = 0
-- Один объект состояния, чтобы избежать избытка локальных переменных в Luau.
local boosterPro = {
    originalFPS = {}, afterFPS = {}, baseline = nil, after = nil,
    complete = false, readyAt = nil, running = false,
    label = nil, revision = 0, mode = nil, restoreFailures = 0,
    guardLowSince = nil, guardLastCheck = 0, guardWarned = false,
    queued = {}, queuedSeen = setmetatable({}, {__mode = "k"}),
    queueHead = 1, queueTail = 0, queueCount = 0, queueCap = 8192,
    queuedProcessed = setmetatable({}, {__mode = "k"}),
    queueDropped = 0, scanned = 0, repairing = false,
    repairCoveredDrops = 0, repairRetryAt = 0, repairErrors = 0,
    queueLastAt = 0, slicePeakMs = 0, queuePeakMs = 0,
    changedProperties = 0, unverifiedWrites = 0, deniedWrites = 0,
    phase = "OFF", lastError = nil,
    -- Weak object keys track values actively written by Booster.
    graphicsWritten = setmetatable({}, {__mode = "k"}),
    -- Exact instances owned by Player FX; name-based protection is unsafe.
    playerFxOwned = setmetatable({}, {__mode = "k"}),
    recoveryFailures = 0, recoveryNextAt = 0,
    restoreRetryAt = 0, restoreRetryRunning = false,
    terrainRestoreRetryAt = 0, -- Backoff on inaccessible Terrain: no recurring 1s spikes.
    workers = {scan = 0, restore = 0, repair = 0, avatar = 0},
    lastRestoredAt = 0, lastRestoredComplete = nil,
    bootRoots = {}, -- Единственные ScreenGui, созданные данной копией Hub.
}
-- Только для исполнителей, умеющих читать/писать Terrain.Decoration.
-- Если это недоступно, не трогаем Terrain: полноценного SmoothPlastic для него нет.
local savedTerrainDecoration = nil
local savedTerrainColors = nil -- Цвета всех поддерживаемых материалов Terrain; полный откат.
local aimHeldMouse = false
local aimHeldTouch = false
local aimHeldKey = false
local captureAimKey = false
local lastAimKeyToggle = -10
local keybindButton = nil
local keybindHint = nil
local repaintAimKeybind = function() end
local aimBound = false
local aimBindingName = "Army124CommunityAim_" .. tostring(LocalPlayer.UserId)
local statusMessage = nil
local refreshToggles = {}
local refreshChoices = {}
local measuredFps = 60
local perfCounters = {espCount = 0, shapeCount = 0, aimScanMs = 0}
perfCounters.guard = {
    level = 0, low = 0, critical = 0, good = 0, changed = 0,
    maxDistance = nil, frameStride = 1, frameStable = 0,
}
function perfCounters.guard.reset()
    local g = perfCounters.guard
    g.level, g.low, g.critical, g.good = 0, 0, 0, 0
    g.frameStride, g.frameStable = 1, 0
    g.changed = os.clock()
    g.maxDistance = state.performanceGuard and CONFIG.GuardMaxRenderMetersL0 or nil
end
function perfCounters.guard.update(fps, spikes)
    local g = perfCounters.guard
    if not state.performanceGuard then
        if g.level ~= 0 or g.low ~= 0 or g.critical ~= 0
            or g.good ~= 0 or g.frameStride ~= 1 then
            g.reset()
        end
        return
    end
    if type(fps) ~= "number" or fps <= 0 or fps ~= fps or fps == math.huge then return end
    -- Three sustained readings to step down; eight good readings to
    -- step UP. The guard is reversible and never modifies profile settings.
    -- Sustained 50ms+ frametime spikes matter even if average FPS looks fine.
    local stutters = type(spikes) == "number" and spikes or 0
    -- Frame skip reacts faster than the separate scene-fidelity level.
    -- Hysteresis prevents 1/2/3-frame oscillation near the thresholds.
    local neededStride = fps < CONFIG.GuardSkipThreeBelowFps and 3
        or fps < CONFIG.GuardSkipTwoBelowFps and 2 or 1
    if neededStride > g.frameStride then
        g.frameStride, g.frameStable = neededStride, 0
    elseif neededStride < g.frameStride then
        local recoverFps = g.frameStride == 3
            and CONFIG.GuardSkipRecoverFromThreeFps
            or CONFIG.GuardSkipRecoverFromTwoFps
        if fps >= recoverFps and stutters == 0 then
            g.frameStable = g.frameStable + 1
            if g.frameStable >= CONFIG.GuardSkipRecoverSamples then
                g.frameStride, g.frameStable = g.frameStride - 1, 0
            end
        else
            g.frameStable = 0
        end
    else
        g.frameStable = 0
    end
    g.low = (fps < CONFIG.GuardLowFps or stutters >= 3) and g.low + 1 or 0
    g.critical = (fps < CONFIG.GuardCriticalFps or stutters >= 6)
        and g.critical + 1 or 0
    g.good = (fps >= CONFIG.GuardRecoveryFps and stutters == 0)
        and g.good + 1 or 0
    local nextLevel = g.level
    if g.level < 2 and g.critical >= CONFIG.GuardLowSamples then
        nextLevel = 2
    elseif g.level < 1 and g.low >= CONFIG.GuardLowSamples then
        nextLevel = 1
    elseif g.level > 0 and g.good >= CONFIG.GuardRecoverSamples then
        nextLevel = g.level - 1
    end
    local now = os.clock()
    -- Critical stutters must not wait 12 seconds before entering ECO.
    -- Keep the longer dwell only for recovery to avoid oscillations.
    if nextLevel < g.level and now - g.changed < CONFIG.GuardMinStepSeconds then return end
    if nextLevel > g.level and g.level > 0
        and now - g.changed < CONFIG.GuardEscalateSeconds then return end
    if nextLevel ~= g.level then
        g.level, g.changed = nextLevel, now
        g.low, g.critical, g.good = 0, 0, 0
    end
    g.maxDistance = g.level == 2 and CONFIG.GuardMaxRenderMetersL2
        or g.level == 1 and CONFIG.GuardMaxRenderMetersL1
        or CONFIG.GuardMaxRenderMetersL0
end
function perfCounters.guard.description()
    local g = perfCounters.guard
    return state.performanceGuard
        and ("Guard ON | L" .. g.level .. " | ESP ≤"
            .. tostring(g.maxDistance or CONFIG.GuardMaxRenderMetersL0)
            .. "m | skip x" .. tostring(g.frameStride or 1) .. " | FX "
            .. (state.guardWorldFx and "ON" or "OFF"))
        or "Guard OFF | original visual settings"
end
function perfCounters.guard.effectiveDistance()
    if state.performanceGuard then
        return math.min(state.espRangeMeters,
            perfCounters.guard.maxDistance or CONFIG.GuardMaxRenderMetersL0)
    end
    return state.espRangeMeters
end
-- Optional, reversible world-FX relief. No permanent scene edits,
-- no Descendants scan on a render callback, and no Drawing API dependency.
perfCounters.guard.world = (function()
    local world = {
        enabled = false, level = -1, scannedLevel = -1, generation = 0, restoring = false,
        saved = setmetatable({}, {__mode = "k"}),
        known = setmetatable({}, {__mode = "k"}),
        queue = {}, first = 1, last = 0, queued = setmetatable({}, {__mode = "k"}),
        draining = false, scanRunning = false, watchers = {},
        shadowOriginal = nil, shadowOwned = false, modified = 0,
    }
    -- Only decorative graphics, never character equipment or terrain geometry.
    local classLevel = {
        BloomEffect = 1, BlurEffect = 1, SunRaysEffect = 1,
        DepthOfFieldEffect = 1, ColorCorrectionEffect = 1,
        ParticleEmitter = 2, Trail = 2, Beam = 2,
        Smoke = 2, Fire = 2, Sparkles = 2,
    }
    local function characterOwned(object)
        if boosterPro.playerFxOwned[object] then return true end
        local ancestor = object.Parent
        while ancestor and ancestor ~= Workspace and ancestor ~= Lighting do
            if ancestor:IsA("Model") and ancestor:FindFirstChildOfClass("Humanoid") then
                return true
            end
            ancestor = ancestor.Parent
        end
        return false
    end
    local function restoreEffect(object)
        local record = world.saved[object]
        if not record then return end
        if not object.Parent then
            world.saved[object] = nil
            return
        end
        local ok = pcall(function()
            if object.Enabled == false then object.Enabled = record.original end
            if object.Enabled ~= record.original then error("Guard FX restore mismatch") end
        end)
        if ok then world.saved[object] = nil end
    end
    local function applyEffect(object)
        local level = classLevel[object.ClassName]
        if not level then return end
        world.known[object] = true
        if not object.Parent then
            world.known[object], world.saved[object] = nil, nil
            return
        end
        if not world.enabled or world.level < level or characterOwned(object) then
            restoreEffect(object)
            return
        end
        local ok, current = pcall(function() return object.Enabled end)
        if not ok or current ~= true then return end
        if not world.saved[object] then
            world.saved[object] = {original = true}
        end
        local wrote = pcall(function() object.Enabled = false end)
        local checked, actual = pcall(function() return object.Enabled end)
        if wrote and checked and actual == false then
            world.modified = world.modified + 1
        end
        -- Preserve the snapshot even if a setter mutates and then throws.
    end
    local function shadowApply()
        if not world.enabled or state.fullbright or state.booster then return end
        local ok, current = pcall(function() return Lighting.GlobalShadows end)
        if not ok then return end
        if current == true then
            if world.shadowOriginal == nil then world.shadowOriginal = true end
            pcall(function() Lighting.GlobalShadows = false end)
            world.shadowOwned = true
        end
    end
    local function shadowRestore()
        if world.shadowOriginal == nil then return end
        if state.fullbright or state.booster then return end
        local ok, done = pcall(function()
            if world.shadowOwned and Lighting.GlobalShadows == false then
                Lighting.GlobalShadows = world.shadowOriginal
            end
            return Lighting.GlobalShadows == world.shadowOriginal
        end)
        if ok and done then
            world.shadowOriginal = nil
            world.shadowOwned = false
        end
    end
    local function drain()
        if world.draining then return end
        world.draining = true
        local generation = world.generation
        task.spawn(function()
            local count, started = 0, os.clock()
            while world.enabled and generation == world.generation
                and world.first <= world.last do
                local index = world.first
                local object = world.queue[index]
                world.queue[index] = nil
                world.first = index + 1
                world.queued[object] = nil
                if object and object.Parent then
                    local ok, err = pcall(applyEffect, object)
                    if not ok then warn("[124 Guard] FX: " .. tostring(err)) end
                end
                count = count + 1
                if count >= CONFIG.GuardFxBatch
                    or os.clock() - started >= CONFIG.GuardFxSliceSeconds then
                    count, started = 0, os.clock()
                    task.wait()
                end
            end
            -- A previous generation must not erase a newer Guard queue.
            if generation == world.generation then
                table.clear(world.queue)
                table.clear(world.queued)
                world.first, world.last, world.draining = 1, 0, false
            end
        end)
    end
    local function enqueue(object, force)
        if not world.enabled or not object or world.queued[object] then return end
        local threshold = classLevel[object.ClassName]
        if not threshold or (not force and threshold > world.level) then return end
        world.last = world.last + 1
        world.queue[world.last] = object
        world.queued[object] = true
        drain()
    end
    local function scanExisting()
        if world.scanRunning then return end
        world.scanRunning = true
        local generation = world.generation
        local scanLevel = world.level
        task.spawn(function()
            -- L0 only disables shadows; avoid walking the entire Workspace.
            -- L1 inspects Lighting post effects; L2 additionally walks Workspace.
            local stack = {Lighting}
            if scanLevel >= 2 then stack[#stack + 1] = Workspace end
            local count, started = 0, os.clock()
            while world.enabled and world.generation == generation and #stack > 0 do
                local parent = stack[#stack]
                stack[#stack] = nil
                if parent and parent.Parent then
                    if classLevel[parent.ClassName] then enqueue(parent) end
                    local skip = parent:IsA("Model")
                        and parent:FindFirstChildOfClass("Humanoid") ~= nil
                    if not skip then
                        local ok, children = pcall(parent.GetChildren, parent)
                        if ok then
                            for i = 1, #children do stack[#stack + 1] = children[i] end
                        end
                    end
                end
                count = count + 1
                if count >= CONFIG.GuardFxBatch
                    or os.clock() - started >= CONFIG.GuardFxSliceSeconds then
                    count, started = 0, os.clock()
                    task.wait()
                end
            end
            if generation == world.generation then
                world.scanRunning = false
                world.scannedLevel = scanLevel
            end
        end)
    end
    local function restoreAll()
        if world.restoring then return end
        world.restoring = true
        task.spawn(function()
            local count, started = 0, os.clock()
            for object in pairs(world.saved) do
                restoreEffect(object)
                count = count + 1
                if count >= CONFIG.GuardFxBatch
                    or os.clock() - started >= CONFIG.GuardFxSliceSeconds then
                    count, started = 0, os.clock()
                    task.wait()
                end
            end
            shadowRestore()
            world.restoring = false
            if alive and state.performanceGuard and state.guardWorldFx then
                world.sync()
            end
        end)
    end
    function world.sync()
        local desired = alive and state.performanceGuard and state.guardWorldFx
        if not desired then
            if world.enabled then
                world.enabled = false
                world.generation = world.generation + 1
                for _, conn in ipairs(world.watchers) do
                    pcall(function() conn:Disconnect() end)
                end
                table.clear(world.watchers)
                table.clear(world.queue)
                table.clear(world.queued)
                world.first, world.last, world.draining = 1, 0, false
                world.scanRunning, world.scannedLevel = false, -1
                restoreAll()
            elseif world.shadowOriginal ~= nil then
                shadowRestore()
            end
            return
        end
        if world.restoring then return end
        if not world.enabled then
            world.enabled = true
            world.generation = world.generation + 1
            world.level, world.scannedLevel = perfCounters.guard.level, -1
            world.watchers[1] = Workspace.DescendantAdded:Connect(enqueue)
            world.watchers[2] = Lighting.DescendantAdded:Connect(enqueue)
        elseif world.level ~= perfCounters.guard.level then
            world.level = perfCounters.guard.level
            -- Existing decorative objects are cached with weak keys; rescan
            -- only those, rather than traversing Workspace on every level.
            for object in pairs(world.known) do enqueue(object, true) end
        end
        if world.level > world.scannedLevel and not world.scanRunning then
            if world.level == 0 then world.scannedLevel = 0
            else scanExisting() end
        end
        shadowApply()
    end
    function world.shutdown()
        world.enabled = false
        world.generation = world.generation + 1
        for _, conn in ipairs(world.watchers) do
            pcall(function() conn:Disconnect() end)
        end
        table.clear(world.watchers)
        table.clear(world.queue)
        table.clear(world.queued)
        world.first, world.last = 1, 0
        world.scanRunning, world.scannedLevel = false, -1
        -- Cleanup may yield, as the existing Booster restoration already does.
        local count, started = 0, os.clock()
        for object in pairs(world.saved) do
            restoreEffect(object)
            count = count + 1
            if count >= CONFIG.GuardFxBatch
                or os.clock() - started >= CONFIG.GuardFxSliceSeconds then
                count, started = 0, os.clock()
                task.wait()
            end
        end
        shadowRestore()
    end
    return world
end)()
bootLifecycle.hooks[#bootLifecycle.hooks + 1] = perfCounters.guard.world.shutdown

-- Optional per-call wall-time instrumentation. No timers, tracing or
-- collections when disabled. Samples are not a whole-process CPU percentage.
perfCounters.cpu = {entries = {}, keys = {
    "AIM", "Recoil", "ESP Draw", "ESP Scan", "Booster Q", "HUD"},
    wrapped = {}, lastSummary = ""}
function perfCounters.cpu.reset()
    table.clear(perfCounters.cpu.entries)
end
function perfCounters.cpu.record(name, elapsedMs)
    local entries = perfCounters.cpu.entries
    local item = entries[name]
    if not item then
        item = {count = 0, total = 0, peak = 0}
        entries[name] = item
    end
    item.count = item.count + 1
    item.total = item.total + elapsedMs
    if elapsedMs > item.peak then item.peak = elapsedMs end
end
function perfCounters.cpu.instrument(name, fn)
    return function(...)
        if not state.moduleCpuMonitor then return fn(...) end
        local start = os.clock()
        -- Учитываем время обработчика даже при исключении, затем возвращаем ошибку.
        local ok, a, b, c = pcall(fn, ...)
        perfCounters.cpu.record(name, (os.clock() - start) * 1000)
        if not ok then error(a, 0) end
        return a, b, c
    end
end
function perfCounters.cpu.summary()
    if not state.moduleCpuMonitor then return "Module CPU OFF (enable to measure)" end
    local out = {}
    for _,name in ipairs(perfCounters.cpu.keys) do
        local sample = perfCounters.cpu.entries[name]
        if sample and sample.count > 0 then
            out[#out + 1] = string.format("%s %.3f/%.3f ms (%d)",
                name, sample.total/sample.count, sample.peak, sample.count)
        else
            out[#out + 1] = name .. " --"
        end
    end
    return table.concat(out, " | ")
end
-- Покадровый рендер ESP (после Camera/AIM/Recoil); НЕ сканируем игроков каждый кадр.
perfCounters.espVisual = {bound = false, bindingName = "Army124CommunityESP_" .. tostring(LocalPlayer.UserId),
    errorAt = 0, scanErrorAt = 0, active = {}, projected = {}, ordered = {},
    nextOrdered = {}, rosterGeneration = 0, candidatePool = {},
    eligible = 0, missing = 0, omitted = 0, lastScanAt = 0,
    localReady = false, renderFailures = 0, watcherFailures = 0,
    urgentEvents = 0, urgentScans = 0, urgentSkipped = 0, motionCamera = nil,
    motionFrame = nil, motionUntil = 0}
-- Логи отключены без подписки. Игровые события могут приходить сотнями/сек.
-- Подписка создаётся только после явного включения пользователем.
perfCounters.session = {
    messages = 0, warnings = 0, errors = 0, keywordHits = 0,
    listening = false, label = nil, lastShown = "", connection = nil,
    keywords = {"anti-cheat", "anticheat", "exploit detected",
        "suspicious activity", "kick", "ban", "античит", "нарушение"},
}
function perfCounters.session.observe(message, level)
    if type(message) ~= "string" then return end
    local record = perfCounters.session
    record.messages = record.messages + 1
    local kind = tostring(level)
    local okName, enumName = pcall(function() return level.Name end)
    if okName and type(enumName) == "string" then kind = enumName end
    if kind:find("MessageError", 1, true) then
        record.errors = record.errors + 1
    elseif kind:find("MessageWarning", 1, true) then
        record.warnings = record.warnings + 1
    end
    -- Совпадение ключевого слова НЕ доказывает наличие античита.
    local lower = string.lower(message)
    for _, keyword in ipairs(record.keywords) do
        if string.find(lower, keyword, 1, true) then
            record.keywordHits = record.keywordHits + 1
            break
        end
    end
end
function perfCounters.session.summary()
    local r = perfCounters.session
    return string.format("Logs %s | Warn %d | Err %d | Keywords %d",
        r.listening and "ON" or "OFF", r.warnings, r.errors, r.keywordHits)
end
function perfCounters.session.setEnabled(enabled)
    local record = perfCounters.session
    if not enabled or not alive then
        if record.connection then
            pcall(function() record.connection:Disconnect() end)
            record.connection = nil
        end
        record.listening = false
        record.lastShown = ""
        return
    end
    if record.connection then return end
    local ok, connection = pcall(function()
        return game:GetService("LogService").MessageOut:Connect(record.observe)
    end)
    if ok and connection then
        record.connection = connection
        record.listening = true
    else
        record.listening = false
        state.sessionDiagnostics = false
        warn("[124 Community Visuals] Log diagnostics unavailable: " .. tostring(connection))
    end
    record.lastShown = ""
end

-- Fixed-size ring buffer for frametime. O(1) work, no allocations per frame.
-- Percentile/sort only when diagnostics are requested or Memory is visible.
perfCounters.frametime = {data = {}, cursor = 1, count = 0, scratch = {},
    lastUpdated = 0, label = nil, lastShown = "", spikesThisSecond = 0}
function perfCounters.frametime.observe(dt)
    if type(dt) ~= "number" or dt <= 0 or dt ~= dt then return end
    local ft = perfCounters.frametime
    -- Показываем даже долгие зависания, не теряя >2 с. 10-секундный
    -- потолок защищает расчёты от Inf/экстремальных значений.
    ft.data[ft.cursor] = math.min(dt * 1000, 10000)
    if state.performanceGuard and dt * 1000 >= CONFIG.FrameTimeSpikeMs then
        ft.spikesThisSecond = ft.spikesThisSecond + 1
    end
    ft.cursor = ft.cursor % CONFIG.FrameTimeWindow + 1
    ft.count = math.min(ft.count + 1, CONFIG.FrameTimeWindow)
end
function perfCounters.frametime.summary()
    local ft = perfCounters.frametime
    if ft.count < 60 then return "Frame Time: собираем минимум 60 кадров" end
    local ordered = ft.scratch
    table.clear(ordered)
    local worst, spikes = 0, 0
    for i = 1, ft.count do
        local ms = ft.data[i]
        ordered[i] = ms
        if ms > worst then worst = ms end
        if ms >= CONFIG.FrameTimeSpikeMs then spikes = spikes + 1 end
    end
    table.sort(ordered)
    local p99ms = ordered[math.max(1, math.ceil(ft.count * 0.99))]
    -- 1% low: обратное среднему времени худших 1% кадров в окне,
    -- а не обратное одному p99-кадру.
    local worstCount = math.max(1, math.ceil(ft.count * 0.01))
    local worstSum = 0
    for i = ft.count - worstCount + 1, ft.count do
        worstSum = worstSum + ordered[i]
    end
    local low = math.floor(1000 / math.max(worstSum / worstCount, 0.01) + 0.5)
    return string.format("1%% Low %d FPS | p99 %.0f ms | Max %.0f ms | 50ms+ %d/%d",
        low, p99ms, worst, spikes, ft.count)
end
local shapeGui, activeInfo
local defaultSettings = nil
local profileName = "CUSTOM"
local clearTracers = function() end
local syncEspVisuals = function() end -- Переопределяется после создания ESP GUI.
local flushConfig = function() end
local releaseAntiAfk = function() end
local stopESPWatchers = function() end
local syncESPWatchers = function() end
local emergencyUIRollback = function() return true end
local refreshSliders = {}
local repaintAimMode = function() end
local repaintColors = function() end
local repaintPerf = function() end

local requestSave = function() end
local lightingApplying = false
local aimTarget = nil
local aimNextScan = 0
-- Общий кеш экипированного Tool; Recoil уже отслеживает ChildAdded/ChildRemoved.
local aimPro = {
    equipped = nil,
    nextLos = 0,
    blockedSince = 0,
    transientSince = 0, -- Таймер краткого сбоя проекции/Streaming, не разрешение на наведение.
    rayParams = RaycastParams.new(),
    rayIgnore = {},
    candidates = {},
    candidateCache = setmetatable({}, {__mode = "k"}),
    wroteCamera = false, -- True only when the current AIM frame actually writes CFrame.
    allowedNames = {}, allowedNamesSource = nil,
    changed = function() end,
}
aimPro.rayParams.FilterType = Enum.RaycastFilterType.Exclude
aimPro.rayParams.IgnoreWater = true
function aimPro.reset()
    aimTarget = nil
    aimNextScan = 0
    aimPro.nextLos = 0
    aimPro.blockedSince = 0
    aimPro.transientSince = 0
    aimPro.wroteCamera = false
end
function aimPro.equippedTool()
    local tool = aimPro.equipped
    local character = LocalPlayer.Character
    if not character or not character.Parent or not tool or tool.Parent ~= character then
        return nil
    end
    if state.aimOnlyRegisteredWeapons then
        local names = state.aimWeaponNames or ""
        if aimPro.allowedNamesSource ~= names then
            local set = {}
            for name in string.gmatch(names, "[^|]+") do
                set[name] = true
            end
            aimPro.allowedNames = set
            aimPro.allowedNamesSource = names
        end
        if not aimPro.allowedNames[tool.Name] then return nil end
    end
    return tool
end
local tracerGui = nil
local fovGui = nil

local function validAimKeyName(name)
    if type(name) ~= "string" then return false end
    if name == "NONE" then return true end
    if name == CONFIG.MenuKey.Name then return false end -- Клавиша управления меню зарезервирована.
    local ok, keycode = pcall(function() return Enum.KeyCode[name] end)
    return ok and keycode ~= nil and keycode ~= Enum.KeyCode.Unknown
end

local function saveAimKey(name)
    if not validAimKeyName(name) then return end
    CONFIG.PlaceCache.aimKey = name
    -- Совместимость со старым конфигом сохраняем только в исходной игре.
    if game.PlaceId == CONFIG.OriginalPlaceId then env.ARMY124_AIM_KEY = name end
    if type(writefile) == "function" then
        pcall(writefile, CONFIG.AimKeyFile, name)
    end
end

local function restoreAimKey()
    local stored = CONFIG.PlaceCache.aimKey
    if stored == nil and game.PlaceId == CONFIG.OriginalPlaceId then
        stored = env.ARMY124_AIM_KEY
    end
    if type(readfile) == "function" then
        local ok, fileValue = pcall(readfile, CONFIG.AimKeyFile)
        if ok and validAimKeyName(fileValue) then stored = fileValue end
    end
    if validAimKeyName(stored) then state.aimKeyName = stored end
end
restoreAimKey()

local function connect(signal, fn)
    -- Старый UI/модуль после hot reload не должен создавать новые подписки.
    if not alive or env.ARMY124_BOOT_TOKEN ~= CONFIG.BootToken then
        error("124 Visuals: stale signal registration", 2)
    end
    local c = signal:Connect(fn)
    table.insert(connections, c)
    return c
end

-- Единый roster без выделения массива на каждом AIM/ESP скане.
-- Удаление через swap-with-last сохраняет плотность массива.
perfCounters.roster = Players:GetPlayers()
perfCounters.rosterIndex = {}
for index, player in ipairs(perfCounters.roster) do
    perfCounters.rosterIndex[player] = index
end
connect(Players.PlayerAdded, function(player)
    if perfCounters.rosterIndex[player] then return end
    local index = #perfCounters.roster + 1
    perfCounters.roster[index] = player
    perfCounters.rosterIndex[player] = index
end)
connect(Players.PlayerRemoving, function(player)
    -- Clear pooled aim candidate records explicitly when a Player leaves.
    aimPro.candidateCache[player] = nil
    local roster, indices = perfCounters.roster, perfCounters.rosterIndex
    local index = indices[player]
    if not index then return end
    local last = roster[#roster]
    roster[index] = last
    roster[#roster] = nil
    indices[player] = nil
    if last and last ~= player then indices[last] = index end
end)

local function mk(class, properties, parent)
    -- Предотвращает создание UI старой корутиной после нового запуска.
    if not alive or env.ARMY124_BOOT_TOKEN ~= CONFIG.BootToken then
        error("124 Visuals: stale GUI construction", 2)
    end
    local instance = Instance.new(class)
    -- Transactional construction: a failed property or Parent assignment
    -- must not leave an untracked, half-initialized Instance in memory.
    local ok, err = pcall(function()
        for key, value in pairs(properties or {}) do instance[key] = value end
        instance.Parent = parent
    end)
    if not ok then
        pcall(function() instance:Destroy() end)
        error(err, 2)
    end
    if class == "ScreenGui" and parent == PlayerGui then
        local roots = boosterPro.bootRoots
        roots[#roots + 1] = instance
    end
    return instance
end

local function round(instance, radius)
    mk("UICorner", {CornerRadius = UDim.new(0, radius)}, instance)
end

local function outline(instance, color)
    mk("UIStroke", {Color = color, Transparency = 0.30, Thickness = 1}, instance)
end

local function isLive(instance)
    return typeof(instance) == "Instance" and instance.Parent ~= nil
end

local function tell(message)
    if statusMessage and statusMessage.Parent then
        statusMessage.Text = message
    end
    print("[124 Community Visuals] " .. message)
end

