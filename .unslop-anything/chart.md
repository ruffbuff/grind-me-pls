# Chart: PoE2 Helper

- Platforms: Windows desktop (Tauri 2 + WebView2). Also opened in a browser for tests. No phone layout.
- Stack: plain HTML, CSS and classic scripts in `frontend/`, no framework, no bundler. Detector: `--platform web`.
- Top tasks: import a build (PoB code or link) and read it (gear, gems, tree); plan the passive tree; check currency prices; ask the assistant about the build.
- Use: at a desk next to the game, often on a second monitor, many short visits per session. Dense is fine.

## Brand
- Gold accent `--gold` (PoE item-name gold) and Georgia serif for headings and the build title: the game's own look. Keep.
- Dark slate theme by default, light theme as an option. Both are real palettes in `:root`.
- Game art carries the colour: item icons, class portraits, the tree atlas. Chrome stays quiet.

## Accepted
- `tracked-caps-label` on empty paperdoll slot labels (`.pslot .plbl`): mirrors the in-game inventory, not a section eyebrow.
- `status-dot` in the castle legend (`.cleg`): each dot is a faction colour with its name and count beside it.
- `welcome-back` hit in `tree.js` (hover hub code): false positive.

## Off limits without asking
- Top navigation order (Билды, Инструменты, Крафт, Данные, Настройки, Помощник) and the build tabs.
- The «От создателей» sidebar group: a placeholder the owner plans to fill.
