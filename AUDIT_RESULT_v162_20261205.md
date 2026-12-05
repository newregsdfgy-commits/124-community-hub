# v1.6.2 — двойной аудит №2, восстановление фоновых workers

Дата аудита: 2026-12-05. Состояние **до** правок: `f904d85568c5a6a4f3de706c92d02f5416a05e1d`.
Кодовая ревизия с итоговыми проверками: `e70e0c202a0996ada3d06b9eec009560d6b51b1e`.
Ветка `v1.6.2-esp-aim-stability-test`. Резервный снимок: `backup-v162-before-audit2-20261205`.
Ветка `main` не менялась.

## Разделение аудитов

1. **Аудит №1** (архитектура/стабильность/производительность): `AUDIT_PASS1_v162_20261205.md`, GitHub commit `792f1f178a6794dc3d093e49280a7c088f725881`.
2. **Аудит №2** (независимый проход по streaming/failure paths/сочетаниям состояний): `AUDIT_PASS2_v162_20261205.md`, GitHub commit `fc69329ec7950589b1d2171f348c542d4e11e001`.

Оба документа зафиксированы **до изменений исходного кода**. Проверялись 12 исходных модулей, startup, Nocturne, ESP/AIM, Player FX, Weapon, Booster, Movement, Perf Guard, callbacks и тестовое покрытие. Это анализ кода и изолированные fault-injection tests; полная симуляция реального Roblox/Android недоступна.

## Реестр проблем и решение

| ID | Где | Уверенность в дефекте | Значимость | Исправление / причина отказа |
|---|---|---|---|---|
| A2-01 | `src/10_run_and_cleanup.lua`, HUD loop (исходные 209–388) | **Подтверждённый структурный дефект**: необработанная ошибка завершает coroutine; наличие реальной ошибки в конкретной игре не доказано | HIGH | Патч: protected tick; время тика пишется и при исключении, предупреждения с cooldown, один worker, гарантированная `task.wait()` после защищённого участка |
| B2-01 | `src/09_misc_and_diagnostics.lua`, Booster FIFO (исходные 1197–1275) | **Подтверждённый структурный дефект**: ошибка одного `optimizeObject` завершает единственный worker; реальный такой API-отказ не наблюдался | HIGH | Патч: `pcall(optimizeObject, obj)`, счётчик пропущенных объектов для существующего bounded-repair, throttle log. Нет per-object Lua closure |
| A2-02 | `src/10_run_and_cleanup.lua`, Recoil callback | Подтверждено отсутствие внешней защиты, реальный crash не доказан | MEDIUM / probable | Без правки: дополнительный покадровый `pcall` имеет цену, требуется fault reproduction |
| B2-02 | `src/08_ui_controls.lua`, asynchronous Noclip initial scan | Вероятная редкая ошибка, только при исключении Instance API | MEDIUM / probable | Без правки: начальный проход уже bounded и отменяется по generation; нельзя менять без тестового случая |
| A2-03/B2-03 | Noclip passive scan / Nav repaint / Workspace GetChildren | Возможная нагрузка, без измерений | WATCH | Без спекулятивных оптимизаций |

Нет доказанной общей утечки памяти, нет данных о приросте FPS, нет оснований заявлять абсолютную стабильность.

## Изменённые файлы

- `src/10_run_and_cleanup.lua`: защищён HUD maintenance tick, восстановление worker после transient failure.
- `src/09_misc_and_diagnostics.lua`: Booster FIFO pcall по объекту, fault isolation и существующий cooldown repair.
- `Hub.lua` / `Visuals.lua`: точная сборка всех 12 источников, равенство проверено.
- `tests/DoubleAuditRecovery162.test.cjs`: новые структурные assertions.
- `tests/build-double-recovery162-runtime.cjs`: извлечение и выполнение настоящего HUD worker и ветки Booster FIFO с искусственными ошибками.
- `.github/workflows/v162-esp-aim-ci.yml`: новый тест и Luau harness включены в полный CI.
- Отчёты Pass1, Pass2 и этот документ.

`Start.lua` без изменений: pinned branch URL уже указывает на обновлённый `Visuals.lua`. Android-layout, Aim, ESP, управление кнопками, Player FX не менялись.

## Тестирование

Проверенный исходный код: commit `e70e0c202a0996ada3d06b9eec009560d6b51b1e`.

- [Release integrity, run 47476677310](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47476677310): **SUCCESS**.
- [Full Luau workflow, run 47476677325](https://github.com/newregsdfgy-commits/124-community-hub/actions/runs/47476677325): **SUCCESS**.
- 91/91 static release assertions.
- 211/211 Node regression tests.
- Official Luau parse + binary compile: `Hub.lua`, `Visuals.lua`, `Start.lua` **PASS**.
- All existing source-extracted Luau suites and new fault injection **PASS**, включая строки лога `PASS: actual HUD worker continues after fault injection` и `PASS: actual Booster FIFO body isolates one object failure`.
- **НЕ проводились:** запуск реального Roblox, измерения frame time / CPU / FPS до и после, Android touch QA на устройстве, load/soak и длительные стресс-тесты.

## Актуальный запуск

```lua
loadstring(game:HttpGet("https://raw.githubusercontent.com/newregsdfgy-commits/124-community-hub/v1.6.2-esp-aim-stability-test/Start.lua"))()
```

Эта строка использует актуальный код **тестовой** ветки; `main` остаётся прежней. Откат возможен через `backup-v162-before-audit2-20261205` (коммит `f904d855`). Никакого изменения пользовательских сохранений GitHub напрямую не выполнялось.
