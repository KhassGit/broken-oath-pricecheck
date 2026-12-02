# oath.tools — источники и авторство

Новый код адаптации, документация и упаковка написаны OpenAI Codex по запросам KhassGit. Этот перечень отделяет работу Codex от существующих компонентов, игровых данных и сервисов.

| Источник | Использование |
|---|---|
| [Awakened PoE Trade, точная ревизия](https://github.com/SnosMe/awakened-poe-trade/tree/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f) | Из оригинальных файлов собраны **FilterBtnNumeric.vue**, **FilterBtnLogical.vue** и **ItemModifierText.vue**. Копии в [desktop/vendor](desktop/vendor), рядом MIT License и ссылка на ревизию. |
| [Окно оверлея](https://github.com/SnosMe/awakened-poe-trade/blob/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f/main/src/windowing/OverlayWindow.ts), [экран прайсчека и фильтры](https://github.com/SnosMe/awakened-poe-trade/tree/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f/renderer/src/web/price-check), [Quick Start](https://snosme.github.io/awakened-poe-trade/quick-start) | Референсы компоновки, вызова Ctrl+D, выбора модификаторов, состояния включения и редактирования границ. При исследовании также изучалась структура установленного Electron-пакета Awakened с REA. Код API Path of Exile в сборку не входит. |
| [Broken Oath Public API](https://api.playbrokenoath.com/), [SC Trade market index](https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/market/bt1-sc-trade/index.json) | Data: Broken Oath public API. Публичные листинги, моды, цены и валюты. В релизе отсутствует персональная копия рыночного снимка. |
| [Broken Oath / Crater Studios](https://playbrokenoath.com/) | Названия предметов, моды, числовые шаблоны и типы читаются при запуске из локальных JSON установки игрока: item_bases, uniques, affixes, affixes_riven95, affixes_pen95, affixes_vowfx98, mythic_lines, runes, stat_text. Права на игру и её данные принадлежат их владельцам. |
| [Broken Oath Builder](https://builder.lilshrimper.dev/) | Референс словаря аффиксов и баз раннего прототипа. Публичная версия строит каталог из файлов игры пользователя. |
| [Electron](https://github.com/electron/electron), [Chromium](https://www.chromium.org/Home/) | Исполняемая оболочка Windows и движок интерфейса. В релиз входят лицензии Electron и Chromium. |
| [Vue](https://github.com/vuejs/core), [vue-i18n](https://github.com/intlify/vue-i18n), [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Компоненты, локализация и обработка исходных стилей компонентов. |
| [Node.js](https://nodejs.org/), [npm](https://www.npmjs.com/), [Vite](https://vite.dev/), [plugin-vue](https://github.com/vitejs/vite-plugin-vue), [TypeScript](https://www.typescriptlang.org/), [PostCSS](https://postcss.org/) | Инструменты сборки. Все разрешённые версии и транзитивные зависимости перечислены в [package-lock.json](desktop/package-lock.json). |
| [Python](https://www.python.org/), [Pillow ImageGrab](https://pillow.readthedocs.io/en/stable/reference/ImageGrab.html), [PyInstaller](https://pyinstaller.org/) | Локальный обработчик, захват окна и упаковка Python. PyInstaller распространяется с исключением для созданных им сборок. |
| [Windows.Media.Ocr](https://learn.microsoft.com/uwp/api/windows.media.ocr.ocrengine), [RegisterHotKey](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-registerhotkey), [PowerShell](https://learn.microsoft.com/powershell/) | Системное распознавание английского текста, хоткей при активной игре, WinRT-мост для OCR. |
| [Playwright](https://playwright.dev/), [GitHub CLI](https://cli.github.com/), [OpenAI Codex](https://openai.com/codex/) | Проверка интерфейса, публикация и разработка. Тестовые скриншоты предоставлены пользователем и не опубликованы. |

Портреты предметов загружаются из каталога [Broken Oath Builder](https://builder.lilshrimper.dev/). art.json сопоставляет игровые идентификаторы с именами изображений. Игровые пиктограммы золота, Ember и Oathsteel взяты из интерфейса кузницы Broken Oath на предоставленном скриншоте. Права на игровую графику принадлежат правообладателям Broken Oath, лицензия MIT проекта на неё не распространяется.
В 1.1.3 использованы CSS панели заголовка, имени, кнопки и строк таблицы из локальной сборки Awakened PoE Trade 3.29.102 (MIT) и шрифт Exo 2 из её app.asar. Лицензия шрифта находится в desktop/public/font/OFL.txt. rcedit встраивает значок Windows при упаковке.
Установщик Windows использует electron-builder и NSIS. Проверка GitHub Releases и установка обновлений реализованы через electron-updater. Изображение Rivenstone взято из предоставленного игрового скриншота.
Значки 17 материалов взяты из игровых текстур T_Forge_Mat_* установленной Steam-версии Broken Oath. Контейнер прочитан через [retoc v0.1.5](https://github.com/trumank/retoc), изображения BC7 декодированы Pillow. Игровая графика принадлежит правообладателям Broken Oath.

Market layout reference: https://poe.ninja/poe1/economy/ . Additional base icons in desktop/public/items are reduced copies of the corresponding Broken Oath Playtest ItemIcons textures.
Market artwork is bundled from Broken Oath ItemIcons. Jewel shapes and colours follow runes.json. Scar and Suture use related in-game Wound sigil art as substitutes.

The ladder uses the class and gem sprite sheets and icon coordinates from [Broken Oath Builder](https://builder.lilshrimper.dev/ladder/). Game artwork belongs to Crater Studios.

The shared ladder index runs the public [Broken Oath Builder simulator](https://builder.lilshrimper.dev/ladder/) in Chromium and uses its character import, skill selection and boss configuration. The simulator runs in the snapshot job only.

The mechanics Codex uses the in-game guide (UI/guide30.json). Item Vow transfer and ordering were cross-checked with the [Broked DB crafting planner](https://broked-db.pages.dev/crafting.html). Its skill-level exception differs from the in-game tooltip, so the article attributes that rule to the game.

Rift history sigil icons come from Broken Oath UI textures named T_Sigil_* and are matched using Data/Rifts/sigils.json. Ordinary sigils use the first texture variant for their family.
