# ULTRA PERFORMANCE FIX — исправление подтверждённых проблем, без повторного полного аудита

**Дата:** 2026-12-05.
**Исходная ревизия:** `e0ddcd0446bcaf3efaa4de615374e471a2a3f723`.
**Финальная проверенная CI-ревизия:** `1c6895d18d2cd9bcdd18c79b0354c6a4cb85bf55`.
**Ветка:** `v1.6.2-esp-aim-stability-test`. **Откат:** `backup-v162-pre-perf-fix-c-20261205`.
Ветка `main` не менялась.

## Техническое основание

Работа выполнена по уже существующим отчётам:
- `AUDIT_PERF1_20261205.md`, `AUDIT_PERF2_20261205.md`, `AUDIT_PERF_RESULT_20261205.md`;
- `AUDIT_PERF_B1_20261205.md`, `AUDIT_PERF_B2_20261205.md`, `AUDIT_PERF_B_RESULT_20261205.md`.

**Нового полного аудита не проводилось.** Перед правкой выполнена только локальная проверка `showPage` и существующих тестов его поведения.

### Статус технических проблем из предыдущего реестра

| ID | Приоритет | Дефект, подтверждённый кодом | Состояние |
|---|---|---|---|
| PERF-01 | P2 | 30Hz Noclip создавал временные захватывающие функции на BasePart | **Исправлено ранее** в `src/08_ui_controls.lua`, shared protected-access функции, regression PASS |
| PERF-02 | P2 | `table.remove(queue,1)` в Avatar restoration, квадратичные сдвиги при очереди K | **Исправлено ранее** в `src/04_lighting_and_booster.lua`, indexed FIFO, regression PASS |
| PERF-03 | P2 | Много пустых Avatar-моделей могло обрабатываться без yield | **Исправлено ранее**, ограничен внешний пакет до 16 моделей, regression PASS |
| PERF-04 | P3 | Aura заново создавал 4 таблицы при частом обновлении Rate | **Исправлено ранее** в `src/05_player_visuals.lua`, regression PASS |
| PRB-01 | P2 | 3 замыкания на изменяемое графическое свойство в Booster WHITE/ULTRA | **Исправлено ранее** в `src/04_lighting_and_booster.lua` reusable accessor functions, regression PASS |
| **PRB-04 / P1-CPU-04** | **P3** | **Nocturne `showPage` создавал две одинаковые словарные таблицы на каждый переход вкладки** | **Исправлено в этом обновлении**: таблицы теперь создаются один раз на жизнь экземпляра UI, тесты PASS |

Другие ранее упомянутые **вероятные или диагностические** пункты не выдаются за подтверждённые корневые причины лагов:
- PRB-02: ESP O(P log P) sorting / overlay writes с текущими лимитами и reuse, без реального профиля;
- PRB-03: возможный costly wide `GetChildren()` и streaming event storms;
- PRB-05: rain/Aura UI/GPU cost без GPU-профиля;
- PRB-06: диагностический 240-frame ring не даёт статистически устойчивую p99.9 на длинном интервале.

Их не меняли вслепую: сокращение частоты ESP/визуального качества или переделка streaming ownership без воспроизведения могла создать регрессию. `table.remove(dash.history,1)` у Dashboard работает только с максимум 16 значениями и раз в секунду, поэтому не является доказанным источником микрофризов.

## Изменение в этом обновлении

`src/06_gui_runtime.lua`: `pageTitles` и `pageDescriptions` вынесены **до** `local function showPage(key)`. Тексты, структура вкладок, `currentPage`, `sliderDrag`, `captureAimKey`, `TweenService` и цвета оставлены прежними.

Структурно устранено **ровно две лишние table allocations при каждом переключении вкладки** (не измерение реальной интенсивности GC или изменения FPS). Новых обработчиков/воркеров нет. Android-вёрстка и размер кнопок не менялись.

## Изменённые файлы

- `src/06_gui_runtime.lua` — static tab dictionaries;
- `Hub.lua` / `Visuals.lua` — одинаково пересобраны из 12 модулей;
- `tests/PerfFixC162.test.cjs` — 2 новые Node-проверки статической структуры/сборки;
- `tests/build-perffixc162-runtime.cjs` — executable Luau production `showPage` test;
- `tests/build-ui42-nav-runtime.cjs` — существующий test fixture обновлён на новый lexical scope `pageTitles` и `pageDescriptions`;
- `.github/workflows/v162-esp-aim-ci.yml` — новые тесты включены в полный workflow;
- этот итоговый отчёт и актуальный `RV_STATE.md`.

**Не изменялись:** `Start.lua`, config, AIM, ESP, Booster graphics ownership, Player FX, Movement, FPS Guard, AirWatch, Android UI geometry, `main`.

## Проверки и отладка CI

**Первая попытка:** full run [#47539585870](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47539585870) завершилась с FAILURE в **устаревшем тестовом стенде** `NocturneNav42.luau`: извлекал `showPage`, но не новые outer-scope таблицы. Производственные Luau файлы компилировались, 219 Node tests проходили. Fixture исправлен — теперь извлекает весь настоящий lexical scope metadata + showPage.

**Итоговый проверенный коммит `1c6895d18d2cd9bcdd18c79b0354c6a4cb85bf55`:**
- [Release integrity #47539733964](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47539733964) — **SUCCESS**, 91/91 checks.
- [Full Luau + Node #47539733822](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47539733822) — **SUCCESS**, **219/219 Node tests**, Luau parse/binary compile `Start.lua`/`Hub.lua`/`Visuals.lua`, все source-extracted Luau tests PASS.
- Лог отдельно подтверждает `PASS: real Nocturne Dashboard shortcut, tab navigation, fallback and cleanup` и `PASS: production Nocturne showPage header, tab state, tween lifecycle and unchanged same-tab behavior`.
- Сравнение исходников: из 12 source-модулей поменялся **только** `06_gui_runtime.lua`; новые `RenderStepped`/`Heartbeat` или `:Connect` не добавлены. Исходные bundles совпадают с конкатенацией 12 модулей.

## Аппаратные измерения до/после

| Показатель | До | После |
|---|---|---|
| Средний FPS | Не измерено | Не измерено |
| 1% Low FPS / 0.1% Low FPS | Не измерено | Не измерено |
| P95/P99/P99.9 Frame Time | Не измерено | Не измерено |
| Максимальный пик Frame Time | Не измерено | Не измерено |
| Частота микрофризов | Не измерено | Не измерено |
| Нагрузка CPU/GPU | Не измерено | Не измерено |
| Объём/скорость роста памяти | Не измерено | Не измерено |
| Фактическое число активных подписок и задач | Не измерено | Не измерено |

Реальный Roblox Studio или игровой клиент и Android здесь недоступны; не выполнялись 5/15/30/60мин soak, MicroProfiler, GPU/GC и термотесты. **Отсутствие лагов и прирост FPS не подтверждены**. Все выводы об уменьшении аллокаций структурные по исходнику.

## Запуск

```lua
loadstring(game:HttpGet("https://raw.githubusercontent.com/newregsdfgy-commits/124-community-hub/v1.6.2-esp-aim-stability-test/Start.lua"))()
```

Этот launcher получает `Visuals.lua` текущей ветки. При проблеме откат через `backup-v162-pre-perf-fix-c-20261205` (`e0ddcd04`).
