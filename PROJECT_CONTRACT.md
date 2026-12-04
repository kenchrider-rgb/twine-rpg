# PROJECT CONTRACT — Twine SugarCube 2.37.3 RPG

> **Інструкція для ШІ (Gemini):** При редагуванні будь-якого окремого файлу проєкту суворо дотримуйся назв змінних, функцій, параграфів та баз даних, зафіксованих у цьому контракті. Не вигадуй дублікати змінних і не змінюй сигнатури існуючих функцій без запиту.

## 1. Структура репозиторію (`src/`)
- `src/00_core/story_meta.twee` — `:: StoryTitle`, `:: StoryData` (IFID: `87D22B4D-8584-4F91-9223-6C08238274B5`, SugarCube `2.37.3`, start: `Prologue`).
- `src/00_core/story_init.twee` — `:: StoryInit` (ініціалізація всіх `$змінних`).
- `src/00_core/widgets.twee` — `:: Widgets [widget]` (`<<advanceTime mins isSleeping>>`).
- `src/00_core/ui_layout.twee` — `:: PassageHeader`, `:: StoryCaption` (бічна панель).
- `src/01_databases/items_db.js` — `window.ItemDB` (предмети, їжа, ресурси, пастки, спорядження).
- `src/01_databases/disciplines_db.js` — `window.DisciplineDB` (6 дисциплін), `window.SkillDB` (дерево навичок).
- `src/01_databases/perks_db.js` — `window.PerkDB` (віхові пасивні риси).
- `src/01_databases/enemies_db.js` — `window.EnemyDB` (вороги, орієнтація, складність, лут).
- `src/01_databases/recipes_db.js` — `window.RecipeDB` (рецепти крафту та алхімії).
- `src/02_engines/01_anatomy_ui.js` — `window.applyGenderAnatomy`, `window.selectDisciplineTab`, `window.selectSkillNode`.
- `src/02_engines/02_inventory_engine.js` — `window.addItem`, `window.useItem`, `window.scavengeSpot`.
- `src/02_engines/03_disciplines_engine.js` — `window.gainDisciplineXP`, `window.hasSkill`, `window.getStatCounterValue`, `window.getSkillState`, `window.unlockSkill`, `window.getSkillNode`, `window.getFirstSkillInDiscipline`, `window.renderDisciplineStats`.
- `src/02_engines/04_stats_engine.js` — `window.getStat`, `window.skillCheck`, `window.getStatMult`, `window.checkPassives`.
- `src/02_engines/05_combat_engine.js` — `window.calcAttraction`, `window.restoreClothes`, `window.syncDefaultActions`, `window.startEncounter`, `window.endEncounter`, `window.applyEnemyArousal`, `window.processCombatTurn`.
- `src/02_engines/06_crafting_engine.js` — `window.canCraftRecipe`, `window.craftRecipe`, розширення `useItem` та `processCombatTurn` для пасток і спорядження.
- `src/03_passages/intro.twee` — `:: Prologue`, `:: Start`.
- `src/03_passages/town_and_forest.twee` — `:: Town_Square`, `:: Forest_Edge`.
- `src/03_passages/tavern_and_craft.twee` — `:: Tavern_Main`, `:: NPC_Marta`, `:: Tavern_Room`, `:: Crafting_Station`.
- `src/03_passages/market_guard_chapel.twee` — `:: Market_Stall`, `:: NPC_Marek`, `:: Chapel_Altar`.
- `src/03_passages/combat.twee` — `:: Combat_Encounter`.
- `src/03_passages/menus_and_debug.twee` — `:: Disciplines`, `:: Inventory`, `:: Passive`, `:: Debug_Console`.
- `src/04_styles/main.css` — усі CSS-стилі інтерфейсу.

## 2. Глобальні змінні стану (`State.variables` / `$`)
- **Профіль:** `$playerName`, `$age`, `$gender` (`"Male"|"Female"|"Other"`), `$body` (`{ penis, vagina, breasts, anus }`), `$money`.
- **Атрибути:** `$strength`, `$agility`, `$intelligence`, `$charisma` (завжди читати через `window.getStat("...")`).
- **Ресурси:** `$health`, `$maxHealth`, `$mana`, `$maxMana`, `$stamina`, `$maxStamina`.
- **Потреби (0–100):** `$hunger`, `$thirst`, `$sleep`, `$hygiene` (100 = ситий/чистий); `$bladder`, `$arousal`, `$pain`, `$lewdness`, `$parasiteLoad`, `$worldFleshCorruption` (0 = норма).
- **Одяг:** `$clothes` (`{ upper, lower, under }`: `"dressed"|"displaced"|"stripped"`).
- **Час і світ:** `$timeInMinutes`, `$gameDay`, `$gameHour`, `$gameMinute`, `$dayPhase` (`"Day"|"Evening"|"Night"`), `$inCombat`, `$combat`, `$scavengedToday`, `$hasInnRoom`, `$innRoomPaidDay`.
- **Інвентар і прогрес:** `$inventory` (`{ itemId: qty }`), `$gear` (`{ weapon, armor }`), `$disciplines` (`lust, survival, soul, craft, body, mind`), `$unlockedSkills` (`[]`), `$activeDiscTab`, `$selectedSkill`, `$passives` (`[]`), `$stats` (категорії: `combat, survival, craft, trauma, adult, morality, faith, corruption, crime, social`).
