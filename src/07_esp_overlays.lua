-- Round-robin visual work. The slow ESP tracker owns roster/range validation.
local function espVisualBatch(count)
    if state.performanceGuard then
        local level = perfCounters.guard.level
        return math.min(count, level >= 2 and CONFIG.GuardVisualBatchL2
            or level == 1 and CONFIG.GuardVisualBatchL1
            or CONFIG.GuardVisualBatchL0)
    end
    return count >= CONFIG.EspVisualCrowdThreshold
        and math.min(count, CONFIG.EspVisualBatchWhenCrowded) or count
end
local tracerCursor = 1
-- Линии над игроками обновляются по кругу, без прохода всех 30+ за кадр.
clearTracers = function()
    for _, data in pairs(renderData) do
        if data.tracer then
            pcall(function() data.tracer:Destroy() end)
            data.tracer = nil
        end
    end
end

local function refreshTracers()
    if not alive or not state.esp or not state.tracers then
        clearTracers()
        return
    end
    local camera = Workspace.CurrentCamera
    if camera and (not tracerGui or not tracerGui.Parent) then
        perfCounters.lazy.ensureTracer()
    end
    if not camera or not tracerGui or not tracerGui.Parent then
        -- Не оставляем старые линии на экране при смене/потере CurrentCamera.
        for _, item in pairs(renderData) do
            if item.tracer then setIfDifferent(item.tracer, "Visible", false) end
        end
        return
    end
    local viewportSize = camera.ViewportSize
    -- Scalar geometry avoids temporary Vector2 objects for every target.
    local sourceX, sourceY = viewportSize.X * 0.5, 12
    local myCharacter = LocalPlayer.Character
    local _, myRoot = espParts(myCharacter)
    if not myRoot then
        -- Во время локального респавна прячем линии, а не создаём их заново.
        for _, item in pairs(renderData) do
            if item.tracer and item.tracer.Parent then setIfDifferent(item.tracer, "Visible", false) end
        end
        return
    end
    local radiusStuds = math.min(perfCounters.guard.effectiveDistance(),
        state.espTracerMaxMeters) / CONFIG.StudMeters
    local radiusSquared = radiusStuds * radiusStuds
    local ordered = perfCounters.espVisual.ordered
    local count = #ordered
    if tracerCursor > count then tracerCursor = 1 end
    local last = math.min(count, tracerCursor + espVisualBatch(count) - 1)
    for i = tracerCursor, last do
        local player = ordered[i]
        local data = renderData[player]
        if data then
        local ch = data.character
        local head, root = data.head, data.root
        local visible = false
        local screenPosition
        if data.inactiveSince == nil and player.Parent == Players and ch == player.Character
            and head and head.Parent == ch and root and root.Parent == ch
            -- Health/team eligibility is checked by the slower ESP roster scan.
            and perfCounters.espWithinRange(root, myRoot, radiusSquared) then
            local point, onScreen = camera:WorldToViewportPoint(head.Position + Vector3.new(0, 1.8, 0))
            visible = onScreen and point.Z > 0
            screenPosition = point
        end
        if visible then
            if not data.tracer or not data.tracer.Parent then
                data.tracer = mk("Frame", {
                    Name = "Army124TopTracer", AnchorPoint = Vector2.new(0.5, 0.5),
                    BackgroundColor3 = CONFIG.Neutral, BackgroundTransparency = 0.74,
                    BorderSizePixel = 0, ZIndex = 1,
                }, tracerGui)
            end
            local dx, dy = screenPosition.X - sourceX, screenPosition.Y - sourceY
            local length = math.sqrt(dx * dx + dy * dy)
            setIfDifferent(data.tracer, "Visible", length > 2)
            if length > 2 then
                local midpointX, midpointY = sourceX + dx * 0.5, sourceY + dy * 0.5
                local changed = data.tracerGeometryInstance ~= data.tracer
                    or data.lastTracerX == nil
                    or math.abs(midpointX - data.lastTracerX) >= CONFIG.EspPositionEpsilonPixels
                    or math.abs(midpointY - data.lastTracerY) >= CONFIG.EspPositionEpsilonPixels
                    or math.abs(length - data.lastTracerLength) >= CONFIG.EspPositionEpsilonPixels
                if changed then
                    setIfDifferent(data.tracer, "Size", UDim2.fromOffset(length, 1))
                    setIfDifferent(data.tracer, "Position",
                        UDim2.fromOffset(midpointX, midpointY))
                    setIfDifferent(data.tracer, "Rotation", math.deg(math.atan2(dy, dx)))
                    data.tracerGeometryInstance = data.tracer
                    data.lastTracerX, data.lastTracerY, data.lastTracerLength =
                        midpointX, midpointY, length
                end
                setIfDifferent(data.tracer, "BackgroundColor3", getPlayerColor(player))
            end
        elseif data.tracer then
            setIfDifferent(data.tracer, "Visible", false)
        end
        end -- cached data still exists
    end
    tracerCursor = last >= count and 1 or last + 1
end

-- Tactical HUD 2D Box: eight lightweight corner segments per visible player.
local shapeData = {}
local shapeNewContainersLeft = 0
local shapeNewLinesLeft = 0
local function shapeLine(parent)
    return mk("Frame", {BackgroundColor3 = CONFIG.Accent,
        BackgroundTransparency = 0.30, BorderSizePixel = 0,
        AnchorPoint = Vector2.new(0.5, 0.5), Visible = false,
        Size = UDim2.fromOffset(1, 1)}, parent)
end
local function clearShapes()
    for player, item in pairs(shapeData) do
        pcall(function() item.container:Destroy() end)
        shapeData[player] = nil
    end
    perfCounters.shapeCount = 0
end
-- Weak-key projected geometry cache: avoid UDim2 allocation and UI writes
-- when the target moved less than a visible subpixel threshold.
local lineGeometryCache = setmetatable({}, {__mode = "k"})
local function setLineXY(line, ax, ay, bx, by, thick, color)
    local dx, dy = bx - ax, by - ay
    local length = math.sqrt(dx * dx + dy * dy)
    if length < 0.5 then
        setIfDifferent(line, "Visible", false)
        return
    end
    setIfDifferent(line, "Visible", true)
    local centerX, centerY = (ax + bx) * 0.5, (ay + by) * 0.5
    local cache = lineGeometryCache[line]
    local changed = not cache
        or math.abs(centerX - cache.x) >= CONFIG.EspPositionEpsilonPixels
        or math.abs(centerY - cache.y) >= CONFIG.EspPositionEpsilonPixels
        or math.abs(length - cache.length) >= CONFIG.EspPositionEpsilonPixels
        or cache.thickness ~= thick
    if changed then
        setIfDifferent(line, "Size", UDim2.fromOffset(length, thick))
        setIfDifferent(line, "Position", UDim2.fromOffset(centerX, centerY))
        setIfDifferent(line, "Rotation", math.deg(math.atan2(dy, dx)))
        if not cache then
            cache = {}
            lineGeometryCache[line] = cache
        end
        cache.x, cache.y, cache.length, cache.thickness =
            centerX, centerY, length, thick
    end
    setIfDifferent(line, "BackgroundColor3", color)
end
local function shapeItem(player, character)
    local item = shapeData[player]
    if item and item.container.Parent and item.character == character then return item end
    if shapeNewContainersLeft <= 0 then return nil end
    shapeNewContainersLeft = shapeNewContainersLeft - 1
    -- Респавн: старые кости относятся к другой модели, их нельзя переиспользовать.
    if item then pcall(function() item.container:Destroy() end) end
    local container = mk("Frame", {Name = "S" .. player.UserId, Size = UDim2.fromScale(1, 1),
        BackgroundTransparency = 1, Active = false}, shapeGui)
    item = {container = container, character = character, box = {}}
    shapeData[player] = item
    return item
end
local function hideShape(item)
    for _, line in ipairs(item.box) do setIfDifferent(line, "Visible", false) end
end
local function ensureShapeLines(item, kind, count)
    local lines = item[kind]
    while #lines < count and shapeNewLinesLeft > 0 do
        lines[#lines + 1] = shapeLine(item.container)
        shapeNewLinesLeft = shapeNewLinesLeft - 1
    end
    -- Incomplete shapes stay hidden and finish incrementally on later frames.
    return #lines >= count
end
-- One bounded eight-segment corner frame, reusing the previous Box toggle.
local function drawCornerBox(item, top, bottom, thickness, color)
    local topY, bottomY = math.min(top.Y, bottom.Y), math.max(top.Y, bottom.Y)
    local height = bottomY - topY
    if height < 4 then
        hideShape(item)
        return
    end
    local half = math.clamp(height * 0.23, 4, 160)
    local left, right = top.X - half, top.X + half
    local cornerX = math.max(2, math.min(10, half * 0.48))
    local cornerY = math.max(2, math.min(10, height * 0.12))
    -- Upper corners: eight bounded segments without temporary vectors.
    setLineXY(item.box[1], left, topY, left + cornerX, topY, thickness, color)
    setLineXY(item.box[2], left, topY, left, topY + cornerY, thickness, color)
    setLineXY(item.box[3], right - cornerX, topY, right, topY, thickness, color)
    setLineXY(item.box[4], right, topY, right, topY + cornerY, thickness, color)
    -- Lower corners.
    setLineXY(item.box[5], left, bottomY, left + cornerX, bottomY, thickness, color)
    setLineXY(item.box[6], left, bottomY - cornerY, left, bottomY, thickness, color)
    setLineXY(item.box[7], right - cornerX, bottomY, right, bottomY, thickness, color)
    setLineXY(item.box[8], right, bottomY - cornerY, right, bottomY, thickness, color)
end

local function refreshShapes()
    if not alive or not state.esp or not state.espBox then
        if next(shapeData) ~= nil then clearShapes() end
        return
    end
    local camera = Workspace.CurrentCamera
    if camera and (not shapeGui or not shapeGui.Parent) then
        perfCounters.lazy.ensureShapes()
    end
    if not camera or not shapeGui or not shapeGui.Parent then
        for _, item in pairs(shapeData) do hideShape(item) end
        perfCounters.shapeCount = 0
        return
    end
    local _, myRoot = espParts(LocalPlayer.Character)
    if not myRoot then
        for _, item in pairs(shapeData) do hideShape(item) end
        perfCounters.shapeCount = 0
        return
    end
    local activeCount, active = 0, perfCounters.espVisual.active
    local radiusStuds = math.min(perfCounters.guard.effectiveDistance(),
        state.espBoxMaxMeters) / CONFIG.StudMeters
    local radiusSquared = radiusStuds * radiusStuds
    -- ESP 2.1: performance tiers may reduce draw Hz and new GUI quotas,
    -- but must never evict a valid box merely because FPS crossed a boundary.
    -- The stable cap of 32 bounds 2D objects across all performance modes.
    local budget = math.min(espLimit(), CONFIG.EspShapeQualityLimit)
    table.clear(active)
    for _, player in ipairs(perfCounters.espVisual.ordered) do
        if activeCount >= budget then break end
        local info = renderData[player]
        local char = info and info.character
        local head, root, hum = info and info.head, info and info.root, info and info.humanoid
        if info and player.Parent == Players and head and head.Parent == char
            and root and root.Parent == char
            and (not hum or (hum.Parent == char and hum.Health > 0))
            and player.Character == char
            and (not state.espEnemyOnly or not sameTeamESP(player))
            and perfCounters.espWithinRange(root, myRoot, radiusSquared) then
            -- Check visibility BEFORE allocating any Box GUI.
            local top, onTop = camera:WorldToViewportPoint(
                head.Position + Vector3.new(0, head.Size.Y * 0.5 + 0.25, 0))
            local bottom, onBottom = camera:WorldToViewportPoint(
                root.Position - Vector3.new(0, 3, 0))
            if onTop and onBottom and top.Z > 0 and bottom.Z > 0 then
                activeCount = activeCount + 1
                local item = shapeItem(player, char)
                if item then
                    active[player] = true
                    item.inactiveSince = nil
                    if ensureShapeLines(item, "box", 8) then
                        drawCornerBox(item, top, bottom, state.espLineThickness, getPlayerColor(player))
                    else
                        hideShape(item) -- Incomplete boxes never display partially.
                    end
                end
            end
        end
    end
    local now, cached = os.clock(), 0
    for player, item in pairs(shapeData) do
        if not active[player] then
            hideShape(item)
            local invalid = player.Parent ~= Players or item.character ~= player.Character
                or not renderData[player] or not item.container.Parent
            local expired = item.inactiveSince
                and now - item.inactiveSince >= (state.performanceGuard
                    and 6.0 or CONFIG.EspCacheIdleSeconds)
            if invalid or expired or cached >= CONFIG.EspCacheMaxExtra then
                pcall(function() item.container:Destroy() end)
                shapeData[player] = nil
            else
                if not item.inactiveSince then item.inactiveSince = now end
                cached = cached + 1
            end
        end
    end
    perfCounters.shapeCount = activeCount
end

syncEspVisuals = function()
    -- State toggles must not force roster sorting/geometry in input callbacks.
    if state.esp then queueESPRefresh() else refreshESP() end
    if not state.esp or not state.tracers then clearTracers() end
    if not state.esp or not state.espBox then clearShapes() end
end

