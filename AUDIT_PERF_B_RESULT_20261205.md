# ULTRA PERFORMANCE REVIEW B — контрольный аудит и финальный технический отчёт

**Дата:** 2026-12-05.
**Исходная ревизия:** `f6137d1ed095f398e42271b7709fdfc77887c5b8`.
**Проверенная ревизия кода:** `43123a2ec07e8ab4ec593a75bd546724001106a4`.
**Ветка:** `v1.6.2-esp-aim-stability-test`. **Откат:** `backup-v162-pre-perf-review-20261205b`.
**Основная ветка `main`:** не изменялась. Это **новый инкрементальный аудит** поверх результатов `AUDIT_PERF_RESULT_20261205.md`, а не повторное внесение уже выполненных исправлений.

## Этапы, порядок, методы

1. Инвентаризация: полный текст всех 12 источников, точка входа и текущая CI-матрица. Предыдущий аудит оптимизировал Noclip, indexed Avatar FIFO и Aura: эти функции не менялись повторно.
2. **Первый независимый проход:** `AUDIT_PERF_B1_20261205.md` — горячие пути по каждому модулю, события, воркеры, алгоритмическая сложность, создание таблиц/замыканий.
3. **Второй независимый проход:** `AUDIT_PERF_B2_20261205.md` — расписание Render/Physics/ESP/UI/Booster, одновременные нагрузки, streaming storm, смена графических режимов, owner/rollback, ограничения FPS Guard. Оба отчёта сохранены **до** кода.
4. Изменение только подтверждённого источником PRB-01, затем регрессионные тесты и **третий контрольный аудит**.

Это **статический анализ и Luau API mock/fault injection**, не Roblox Studio / MicroProfiler и не аппаратное профилирование.

## Классификация

| ID | Приоритет | Место | Подтверждение | Следствие / решение | Риск регрессии |
|---|---|---|---|---|---|
| PRB-01 | P2 | `src/04_lighting_and_booster.lua`, `optimizeObject` (в базовой версии примерно 451–478) | В цикле свойств `pcall(function() return obj[key] end)` + `pcall(function() obj[key] = target end)` + повторное `pcall(function() return obj[key] end)` | До 3 временных capturing closures на одно изменяемое свойство, структурная нагрузка на GC; **исправлено** shared getter/setter | Низкий–средний; проверен действующим rollback-test |
| PRB-02 | P2, вероятно | `src/03_esp_tracker.lua` / `07_esp_overlays.lua` | O(P log P) сортировка и GUI для ограниченного числа целей | Возможны пики на многолюдных серверах, но baseline FPS нет; не менялось | Высокий риск снижения корректности при агрессивной фильтрации |
| PRB-03 | P2, вероятно | `src/04_lighting_and_booster.lua`, Workspace traversal / `09_misc_and_diagnostics.lua`, streamed events | `GetChildren` отдельного широкого узла может затратить больше soft-budget; событийный всплеск не имеет глобального кадр-среза | Возможно влияние на P99 при StreamEnabled, **не доказано**; не менялось | Высокий для recovery и новых объектов |
| PRB-04 | P3 | `src/06_gui_runtime.lua`, Nocturne showPage | Две таблицы при редких переключениях вкладок | Малый и ограниченный overhead; не менялось | Возможны UI-регрессии при рефакторинге |
| PRB-05 | P2, вероятно | `src/05_player_visuals.lua` | Rain ~24 streaks×18Hz, Aura ~7Hz | Нагрузка CPU/UI/GPU возможна; GPU-профиля нет; не снижали графику | Риск визуального качества |
| PRB-06 | P3 / диагностический | `src/02_state_and_services.lua` | Кольцо из 240 frame samples, p99/1% Low приблизительны | Для p99.9 и долгого soak нужно внешнее накопление | Не исправление игрового узкого места |

**Подтверждённых P0/P1 на реальном клиенте нет**; это отсутствие доказательств, не доказательство отсутствия проблем. Системная утечка памяти или резкий FPS drop из этих файлов не воспроизводились.

## Исправление PRB-01

Игровой модуль `src/04_lighting_and_booster.lua`:
```lua
local function readGraphicsProperty(obj, key)
    return obj[key]
end
local function writeGraphicsProperty(obj, key, value)
    obj[key] = value
end

-- В optimizeObject:
local read, current = pcall(readGraphicsProperty, obj, key)
if read and current ~= target then
    local wrote = pcall(writeGraphicsProperty, obj, key, target)
    local checked, applied = pcall(readGraphicsProperty, obj, key)
    -- Существующая запись снимков, проверки clamping/throws и откат не менялись.
end
```
Каждая операция сохраняет protected `pcall`, включая post-write exception/readback. Общие функции создаются один раз на экземпляр вместо нового замыкания на каждый вызов. Число изменяемых графических свойств, приоритеты, интерфейс, исходные значения и правила rollback не менялись. Специально **не** переписывали транзакционную функцию `restoreBoosterProperty`, у неё другая семантика владения.

## Изменённые файлы

- `src/04_lighting_and_booster.lua` — две shared accessor функции и три замены pcall.
- `Hub.lua` и `Visuals.lua` — одинаковый результат объединения 12 source-модулей.
- `tests/BoosterDeep143.test.cjs` — обновлено прежнее буквальное выражение (логика проверки сохранена).
- `tests/PerfReviewB162.test.cjs` — новые статические assertions и идентичность bundles.
- `tests/build-perfreviewb162-runtime.cjs` — генерация Luau stress для 512 PostEffect-моков и fault injection.
- `.github/workflows/v162-esp-aim-ci.yml` — оба новых теста включены в существующий CI.
- `AUDIT_PERF_B1_20261205.md`, `AUDIT_PERF_B2_20261205.md`, этот отчёт.
- `Start.lua`, Android UI, AIM, ESP, Player, Movement, FPS Guard, аудио и камера **без изменений**.

## Третий контрольный аудит

1. GitHub diff от `f6137d1`: из **12 source-модулей** изменён только `04_lighting_and_booster.lua`; нет новых систем или изменений `main`.
2. В изменённом модуле: `:Connect(` было и осталось 1, `task.spawn(` 3, новые `BindToRenderStep`/RenderStep-обработчики не добавлены. Три hot-path capturing `pcall(function()...obj[key]...)` заменены на вызовы двух shared-функций.
3. `Hub.lua` и `Visuals.lua` имеют одинаковый Git blob SHA и проверяются builder/release CI как конкатенация **всех 12 модулей**.
4. Shadowed/new state, persistent Instance references и новым образом инициируемые worker отсутствуют в этом патче.
5. Возможные регрессии запрета записи, игнорирования setter, post-write throw и rollback проверены в изолированном Luau runtime.

## Регрессия: подтверждённые CI результаты

Проверенный игровой код (конечный файл тестового workflow) на `43123a2ec07e8ab4ec593a75bd546724001106a4`:
- [Release integrity #47537154671](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47537154671): **SUCCESS**, 91/91 проверок.
- [Luau / Node full #47537154680](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47537154680): **SUCCESS**, 217/217 Node-тестов, Luau parse/binary compile `Start.lua`, `Hub.lua`, `Visuals.lua`; все executable Luau regression suites, включая существующие Booster/Aura/Noclip/ESP/UI, **PASS**.
- Новый тест: 512 mock PostEffect с массовым отключением и восстановлением, + denied setter, ignored setter, post-mutation throw; исходные metadata и rollback проверены; **PASS**. В GitHub runner он зафиксировал **0.96 ms выполнения синтетического теста**, без baseline и без Roblox: **не** сравнивать с реальным frame time и FPS.

## Метрики до / после (реальный Roblox клиент)

| Показатель | До | После |
|---|---|---|
| Средний FPS | Не измерено | Не измерено |
| 1% Low FPS | Не измерено | Не измерено |
| 0.1% Low FPS | Не измерено | Не измерено |
| Среднее время кадра | Не измерено | Не измерено |
| P50 / P95 / P99 / P99.9 | Не измерено | Не измерено |
| Максимальный пик Frame Time | Не измерено | Не измерено |
| Количество микрофризов | Не измерено | Не измерено |
| Нагрузка CPU / GPU | Не измерено | Не измерено |
| Память и её долгосрочный рост | Не измерено | Не измерено |
| Активные RBXScriptConnection | Не измерено | Не измерено |

Исходные значения невозможно собрать из GitHub; **5/15/30/60 минут Roblox/Android soak не выполнялись**. Ни один процент прироста FPS или GC не выдуман. Единственное подтверждённое уменьшение — число временных capturing closure объектов в конкретном горячем пути.

## Запуск

```lua
loadstring(game:HttpGet("https://raw.githubusercontent.com/newregsdfgy-commits/124-community-hub/v1.6.2-esp-aim-stability-test/Start.lua"))()
```

Эта строка загружает текущий `Start.lua`, который получает `Visuals.lua` тестовой ветки. Для отката исходное состояние сохранено в `backup-v162-pre-perf-review-20261205b` с SHA `f6137d1`.

## Оставшиеся ограничения и фактический итог

Устранено доказанное неэффективное создание замыканий в Booster. Результат в тестовой среде подтверждён, но **прирост FPS, снижение p99 и отсутствие настоящих микрофризов не доказаны**. Не трогать остальные системы без сопоставимых Roblox MicroProfiler-профилей на одинаковой карте, устройстве и одинаковых сценариях.
