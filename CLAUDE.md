# PoE2 Helper: инструкция для агентов

Десктопное приложение (Tauri 2 + Rust) для Path of Exile 2: билды, снаряжение, камни, дерево пассивок с ассенданси, цены, помощник на Claude или OpenAI. План по этапам: `C:\Users\elo\Desktop\PLAN.md`.

## Структура

- `frontend/index.html` — интерфейс (HTML, CSS, JS в одном файле). Работает в Tauri; в браузере дерево требует HTTP-сервера (модули и `fetch` не работают по `file://`).
- `frontend/vendor/tree-core/` — движок дерева `@poe2-toolkit/tree-core` 3.6.2 (MIT, `LICENSE` внутри). Геометрия, дуги, правила выбора узлов, раскладка хаба.
- `frontend/tree-assets/` — **игровые ассеты, не публикуются** (см. `.gitignore`): `data.json`, `classes.json`, атласы `assets/*.png`, арт центра `centre/*.png`, `version.json` с номером патча.
- `src-tauri/src/main.rs` — Rust-команды: `fetch_prices` (poe.ninja, кэш 1 ч, пауза 3 с), `save_key`/`load_key` (Windows Credential Manager), `store_read`/`store_write` (JSON-файлы в папке данных приложения).
- `tools/tree-build/` — сборка ассетов дерева из игры (см. ниже).

## Команды

- Проверка Rust: `cd src-tauri && cargo check`
- Отладочный exe: `npx tauri build --debug --no-bundle` → `src-tauri/target/debug/poe2-helper.exe`. В exe попадает весь `frontend/`, включая ассеты (около 160 МБ).
- Пересборка ассетов дерева при новом патче (в `tools/tree-build`):
  1. `npm run tables` — декодирует таблицы игры для текущего патча.
  2. `npm run extract` — собирает bundle в `frontend/tree-assets`.
  3. Обновить `frontend/tree-assets/version.json` (поля `patch`, `built`).
- Данные для тултипов предметов: `node extract-items.mjs` (в `tools/tree-build`) пишет `frontend/item-assets` (предметы, моды, описания, лестницы). Тултипы игры: `frontend/tooltip-assets` (`extract-tooltips.mjs`), вендор `frontend/vendor/tooltip-core` (MIT). Оба каталога в `.gitignore`.
- Проверка синтаксиса скрипта: вытащить `<script>` из `index.html` и `node --check`.
- Тест в браузере: локальный HTTP-сервер (`python -m http.server` в папке `frontend`), затем Edge с `--remote-debugging-port` и управление через DevTools Protocol (`Runtime.evaluate`, `Page.captureScreenshot`).

## Источники данных

| Что | Откуда | Как проверяется актуальность |
|---|---|---|
| Предметы, камни (база) | `repoe-fork.github.io/poe2` (`uniques`, `base_items`, `skill_gems`) | `Last-Modified` у `base_items.min.json` |
| Дерево пассивок, ассенданси, классы, иконки | Патч-сервер и CDN через `@poe2-toolkit/ggpk`, `tree-extractor` (MIT) → bundle в `tree-assets` | номер патча в `version.json` |
| Иконки предметов и камней (в интерфейсе) | `image.ggpk.exposed/poe2/<путь>.dds?format=png` | сторонний сервис, иногда 500 |
| Цены валют | `poe.ninja/poe2/api/economy/exchange/current/overview?league=…&type=Currency` | только через Rust, из браузера запрещён CORS |
| Модели агента | Claude: `GET /v1/models` (пагинация `after_id`); OpenAI: `GET /v1/models` | кнопка «Загрузить список моделей» |

Текущая версия bundle: патч 1.0.0.4.3 (см. `version.json`).

## Правила проекта

- Игровые ассеты (арт, атласы, арт центра, таблицы) не коммитятся и не распространяются. Только личное использование.
- Дерево строится движком `tree-core` поверх данных GGG и ассетов из патча. Не копировать код и ассеты сторонних сайтов (Mobalytics и подобных). Брать открытые проекты с лицензией и официальные экспорты.
- Патч-сервер используется через MIT-инструментарий `@poe2-toolkit`, как и в PoB. Это отступление от старого правила «не использовать недокументированные эндпоинты GGG»: решение пользователя. Внутренний trade API GGG не использовать.
- Без автопокупки и ботов.
- API-ключи не сохранять в файлы проекта.
- Перед рекомендацией по API сверяться с документацией: `platform.claude.com/docs/en/api/models/list`, `.../tool-use/web-search-tool`.

## Устройство дерева (для изменений)

- Модель `TREE`: `nodes` (skill id → имя, стат, координаты, `k` = вид узла из движка, `a` = ассенданси-владелец), `starts` (индекс класса → стартовый узел), `classes` (10 игровых классов, у каждого `ascs`), `ascStart` (id ассенданси → стартовый узел ассенданси).
- Класс выбирается из 10 классов движка; ассенданси — из `ascs` класса. Стартовые узлы классов делят 6 базовых хабов.
- Клик по узлу: `CORE.buildTreeGraph` + `CORE.allocationOutcome` (правила PoB: путь, снятие с пересчётом). Вызывать со **числовыми** id (`Number(...)`), в модели id хранятся строками.
- Вид: `buildView()` строит сцену (`buildScene`) под выбор, асценданси смещается в хаб через `ascendancyOffset`. Рисует `drawTree()` на canvas по атласам: иконка `<kind>Active:<путь>`, рамка по `frameKey(kind, on)`, эффекты мастерств `masteryEffectActive:<путь>.png`.
- Состояние билда: `b.tree = {cls, asc, nodes, total}`.

## Структура интерфейса

- Верхняя панель: «Билды», «Инструменты», «Данные», «Настройки», «Помощник» (правая панель агента).
- Сайдбар (☰): билды по группам `own` (Мои), `scratch` (С нуля), `foreign` (Чужие), `creators` (От создателей — заглушка).
- Вкладки билда: Обзор, Снаряжение, Камни, Прокачка, Дерево, Заметки.
- Инструменты: калькуляторы крафта и DPS, цены, сравнение билдов.

## Что ещё не сделано

- Этап 8: вход через локальный CLI (сначала проверить условия провайдера).
- Характеристики предметов (моды): в RePoE есть `mods_by_base`, не подключено.
- Пререквизиты и ограничения по самоцветам в дереве — проверить по движку, сейчас не выведены в UI.
- Открытые вопросы из `PLAN.md`: платформы, язык интерфейса, свой DPS или движок PoB.
