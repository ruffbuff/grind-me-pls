# PoE2 Helper: инструкция для агентов

Десктопное приложение (Tauri 2 + Rust) для Path of Exile 2: билды, снаряжение, камни, дерево пассивок с ассенданси, цены, крафт, помощник на Claude или OpenAI. Репозиторий git (локальный, без remote): коммит на каждый блок правок.

## Структура

- `frontend/index.html` — разметка. Стили в `frontend/css/app.css`, код в `frontend/js/*.js`: обычные (не module) скрипты с общей глобальной областью, порядок подключения в конце `index.html` важен. Сборщика нет.
  - `core.js` хранилище, состояние, загрузка RePoE, `safeUrl`/`openExternal`/`linkEl`; `builds.js` навигация, сайдбар, обзор; `pob.js` импорт PoB (код и ссылки); `equipment.js` слоты, поиск базы предмета (`dbItem`/`dataItem`); `gems.js`; `tree.js`; `notes.js`; `craft.js`; `tools.js` цены (биржа GGG или poe.ninja), сравнение, данные; `castles.js` война за замки (схема по данным GGG); `settings.js`; `agent.js`; `buildplanner.js`; `tooltips.js`; `main.js` старт.
  - Динамические `import()` внутри `js/` пишутся от папки `js/`: `../vendor/...`.
- В браузере интерфейс требует HTTP-сервера (модули и `fetch` не работают по `file://`).
- `frontend/vendor/tree-core/` — движок дерева `@poe2-toolkit/tree-core` 3.6.2 (MIT, `LICENSE` внутри). Геометрия, дуги, правила выбора узлов, раскладка хаба.
- `frontend/tree-assets/` — **игровые ассеты, не публикуются** (см. `.gitignore`): `data.json`, `classes.json`, атласы `assets/*.png`, арт центра `centre/*.png`, `version.json` с номером патча.
- `src-tauri/src/main.rs` — Rust-команды: `fetch_prices` (poe.ninja, кэш 1 ч, пауза 3 с), `fetch_leagues`, `fetch_exchange`/`fetch_castles` (открытые данные GGG на web.poecdn.com), `fetch_pob` (ссылка сайта билдов → сырой код PoB, только хосты из списка, как `BuildSiteTools.lua` в PoB), `save_key`/`load_key` (Windows Credential Manager; пустой ключ удаляет запись), `store_read`/`store_write` (JSON в папке данных, атомарная запись, копия `.json.bak`), `bp_list`/`bp_write` (папка Build Planner игры), `img_cache`/`img_prefetch` (кэш картинок). Плагин `tauri-plugin-opener`: внешние ссылки открываются через него (`openExternal`), webview сам `target=_blank` не открывает.
- `tools/tree-build/` — сборка ассетов дерева из игры (см. ниже).

## Команды

- Проверка Rust: `cd src-tauri && cargo check`, тесты `cargo test` (разбор ссылок на билды, пути web.poecdn.com).
- **Место на диске:** `src-tauri/target` после сборки занимает 4–5 ГБ (в exe встраивается весь `frontend/`). При нехватке места сборка падает с os error 112: чистить `cargo clean`.
- Отладочный exe: `npx tauri build --debug --no-bundle` → `src-tauri/target/debug/poe2-helper.exe`. В exe попадает весь `frontend/`, включая ассеты (около 160 МБ).
- Пересборка ассетов дерева при новом патче (в `tools/tree-build`):
  1. `npm run tables` — декодирует таблицы игры для текущего патча.
  2. `npm run extract` — собирает bundle в `frontend/tree-assets`.
  3. Обновить `frontend/tree-assets/version.json` (поля `patch`, `built`).
- Данные для тултипов предметов: `node extract-items.mjs` (в `tools/tree-build`) пишет `frontend/item-assets` (предметы, моды, описания, лестницы). Тултипы игры: `frontend/tooltip-assets` (`extract-tooltips.mjs`), вендор `frontend/vendor/tooltip-core` (MIT). Оба каталога в `.gitignore`.
- Проверка синтаксиса: `for f in frontend/js/*.js; do node --check $f; done`.
- Тест в браузере: локальный HTTP-сервер (`python -m http.server` в папке `frontend`), затем Chrome/Edge headless с `--remote-debugging-port` и управление через DevTools Protocol (`Runtime.evaluate`, `Page.captureScreenshot`).
- Тест exe: переменная `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` не работает (Tauri передаёт свои аргументы WebView2). Порт отладки задаётся временным конфигом: `npx tauri build --debug --no-bundle --config test.conf.json`, где у окна `additionalBrowserArgs: "--remote-debugging-port=9466 --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection"`. Такой exe не отдавать пользователю.

## Источники данных

| Что | Откуда | Как проверяется актуальность |
|---|---|---|
| Предметы, камни (база) | `repoe-fork.github.io/poe2` (`uniques`, `base_items`, `skill_gems`) | `Last-Modified` у `base_items.min.json` |
| Дерево пассивок, ассенданси, классы, иконки | Патч-сервер и CDN через `@poe2-toolkit/ggpk`, `tree-extractor` (MIT) → bundle в `tree-assets` | номер патча в `version.json` |
| Иконки предметов и камней (в интерфейсе) | `image.ggpk.exposed/poe2/<путь>.dds?format=png` | сторонний сервис, иногда 500 |
| Цены валют (по умолчанию) | Официальная биржа GGG: `web.poecdn.com/api/currency-exchange/poe2/<час, unix>` (все лиги, все пары за час, без OAuth). Цена в Exalted = объём B / объём A по паре, иначе через Divine. Названия по `Metadata/...` id из RePoE `base_items` (`CUR`) | только через Rust (`fetch_exchange`), час кэшируется |
| Цены валют (запасной) | `poe.ninja/poe2/api/economy/exchange/current/overview?league=…&type=Currency` | только через Rust, из браузера запрещён CORS |
| Война за замки | `web.poecdn.com/api/endgame-castles/<лига>` (новость GGG 13210): владельцы, фракции, сила, соседство, флаги `UnderAttack` и т. п. | Rust `fetch_castles`, CDN кэширует ~1 мин |
| Модели агента | Claude: `GET /v1/models` (пагинация `after_id`); OpenAI: `GET /v1/models` | кнопка «Загрузить список моделей» |

Текущая версия bundle: патч 1.0.0.5 (см. `version.json`).

Важно про моды: в данных клиента PoE2 настоящих весов выпадения модов нет (в RePoE и в таблицах игры все веса 1 или 0). Пул модов (семейства, тиры, уровни) точный, шансы только оценка. Крафт и инструмент агента `search_mods` показывают семейства и честно помечают оценку.

## Правила проекта

- Игровые ассеты (арт, атласы, арт центра, таблицы) не коммитятся и не распространяются. Только личное использование.
- Дерево строится движком `tree-core` поверх данных GGG и ассетов из патча. Не копировать код и ассеты сторонних сайтов (Mobalytics и подобных). Брать открытые проекты с лицензией и официальные экспорты.
- Патч-сервер используется через MIT-инструментарий `@poe2-toolkit`, как и в PoB. Это отступление от старого правила «не использовать недокументированные эндпоинты GGG»: решение пользователя.
- Trade API GGG: пользователь разрешил прайс-чек предметов (как Exiled Exchange 2): только поиск, с соблюдением лимитов запросов из заголовков ответа, без автопокупки. Ещё не реализовано.
- Без автопокупки и ботов.
- API-ключи не сохранять в файлы проекта.
- Ссылки из билдов и ответов модели открывать только через `safeUrl`/`linkEl` (только http/https).
- Перед рекомендацией по API сверяться с документацией: `platform.claude.com/docs/en/api/models/list`, `.../tool-use/web-search-tool`.

## Устройство дерева (для изменений)

- Модель `TREE`: `nodes` (skill id → имя, стат, координаты, `k` = вид узла из движка, `a` = ассенданси-владелец), `starts` (индекс класса → стартовый узел), `classes` (10 игровых классов, у каждого `ascs`), `ascStart` (id ассенданси → стартовый узел ассенданси).
- Класс выбирается из 10 классов движка; ассенданси — из `ascs` класса. Стартовые узлы классов делят 6 базовых хабов.
- Клик по узлу: `CORE.buildTreeGraph` + `CORE.allocationOutcome` (правила PoB: путь, снятие с пересчётом). Вызывать со **числовыми** id (`Number(...)`), в модели id хранятся строками.
- Вид: `buildView()` строит сцену (`buildScene`) под выбор, асценданси смещается в хаб через `ascendancyOffset`. Рисует `drawTree()` на canvas по атласам: иконка `<kind>Active:<путь>`, рамка по `frameKey(kind, on)`, эффекты мастерств `masteryEffectActive:<путь>.png`.
- Состояние билда: `b.tree = {cls, asc, nodes, total, ws, attr, variants}`: `ws` узел → набор оружия 1/2, `attr` узел → `str|dex|int` (выбор на узлах атрибутов, из PoB), `variants` узел → выбранный эффект. Выбор доступен в окне «Поиск и свойства» (tree-panel.js).

## Структура интерфейса

- Верхняя панель: «Билды», «Инструменты», «Данные», «Настройки», «Помощник» (правая панель агента).
- Сайдбар (☰): билды по группам `own` (Мои), `scratch` (С нуля), `foreign` (Чужие), `creators` (От создателей — заглушка).
- Вкладки билда: Обзор, Снаряжение, Камни, Прокачка, Дерево, Заметки.
- Инструменты: калькуляторы крафта и DPS, цены, сравнение билдов.

## Что ещё не сделано

- Поиск по модам и оценка цен по объявлениям. В 0.4.0 есть оверлей и переход на официальный рынок по имени или базе.
- Расширить набор тестов зависимостей дерева за пределы Lessons in War.
- OAuth GGG (персонажи, загрузка фильтров лута): публичный клиент, PKCE, redirect на `http://127.0.0.1:<порт>`. Регистрация новых приложений у GGG сейчас закрыта («unable to process new applications»). Требования: User-Agent `OAuth {clientId}/{version} (contact: ...)`, дисклеймер «not affiliated with or endorsed by Grinding Gear Games», лимиты по заголовкам `X-Rate-Limit-*`.
- Этап 8: вход через локальный CLI (сначала проверить условия провайдера).
- Пререквизиты и ограничения по самоцветам в дереве — проверить по движку, сейчас не выведены в UI.
- Открытые вопросы из `PLAN.md`: платформы, язык интерфейса, свой DPS или движок PoB.

## Продолжение работы

Сначала прочитать CHANGELOG.md. Обновлять его с каждым блоком изменений. Версии приложения вести по SemVer через npm version patch или minor с флагом --no-git-tag-version, затем npm run check:version. Версия игры ведётся отдельно. Скрипт planners.js подключается перед pob.js.

### Проверки с 0.3.0

- npm run test:ui запускает тест в локальном Chrome с отключёнными сетевыми источниками. Нужны игровые ассеты и npm ci. Для npm run test:ui -- --desktop использовать только отдельный тестовый профиль local.poe2helper.qa30 с портом 19466. Тест создаёт искусственные билды, проверяет идентификатор перед записью.
- npm run tauri -- build --no-bundle собирает обычный EXE. Не передавать TAURI_CONFIG от тестового профиля. В поставку не включать отладочную сборку, ключи или сохранения.
- Build Planner принимает ZIP и несколько .build. frontend/vendor/fflate.js — UMD fflate 0.8.4, лицензия рядом.

### 0.4.0

- frontend/js/item-analysis.js используется и в главном окне, и в trade.html. Не обращаться к DOM главного окна до initTrade. Результат characterBonuses содержит только распознанные прибавки.
- src-tauri/src/trade.rs регистрирует необязательную комбинацию Alt+Shift+D. Тест node tools/test-trade.cjs работает только с отдельным профилем QA, как test-ui.cjs --desktop. Не передавать приватное содержимое буфера в тесты.
- Ссылка пользователя на гайд — пример. Пользователь сам импортирует актуального персонажа при ручном тестировании.
