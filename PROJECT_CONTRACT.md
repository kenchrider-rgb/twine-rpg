# PROJECT CONTRACT — Twine SugarCube 2.37.3 RPG

> **Інструкція для ШІ (Gemini):** При редагуванні будь-якого окремого файлу проєкту суворо дотримуйся назв змінних, функцій, параграфів та баз даних, зафіксованих у цьому контракті. Не вигадуй дублікати змінних, не використовуй застарілі характеристики (`strength`, `agility`, `intelligence`, `charisma`, `disciplines`) і не додавай механік пріоритизації/фокусу прокачки.

## 1. Структура репозиторію (`src/`)
- `src/00_core/story_meta.twee` — `:: StoryTitle`, `:: StoryData` (IFID: `87D22B4D-8584-4F91-9223-6C08238274B5`, SugarCube `2.37.3`, start: `Prologue`).
- `src/00_core/story_init.twee` — `:: StoryInit` (ініціалізація всіх `$змінних`, включно з `$physique` та `$mind`).
- `src/00_core/widgets.twee` — `:: Widgets [widget]` (`<<advanceTime mins isSleeping>>`).
- `src/00_core/ui_layout.twee` — `:: PassageHeader`, `:: StoryCaption` (бічна панель із динамічним `Hero Lv.`, шкалами `Physique` та `Mind`, авто-ініціалізацією для старих сейвів).
- `src/01_databases/items_db.js` — `window.ItemDB` (предмети, їжа, ресурси, пастки, спорядження).
- `src/01_databases/disciplines_db.js` — `window.BranchDB` (6 підгілок: `might`, `grace`, `grit`, `influence`, `craft`, `will`; аліас `window.DisciplineDB`), `window.SkillDB` (дерева навичок для кожної з 6 підгілок).
- `src/01_databases/perks_db.js` — `window.PerkDB` (віхові пасивні риси, включно з `carnal_intuition` для розкриття параметрів ворога в бою).
- `src/01_databases/enemies_db.js` — `window.EnemyDB` (вороги, рівень `level`, `gender`, `orientation`, тактична риса `trait`, опціональний розмір зграї `packSize`, складність, лут).
- `src/01_databases/recipes_db.js` — `window.RecipeDB` (рецепти крафту та алхімії).
- `src/02_engines/01_anatomy_ui.js` — `window.applyGenderAnatomy`, `window.openBranchTree`, `window.closeBranchTree`, `window.selectSkillNode` (аліас `window.selectDisciplineTab`).
- `src/02_engines/02_inventory_engine.js` — `window.addItem`, `window.useItem`, `window.scavengeSpot`.
- `src/02_engines/03_disciplines_engine.js` — `window.getBranchRank`, `window.getSkillsInBranch`, `window.getFirstSkillInBranch`, `window.getStatByPath`, `window.isSkillUnlocked`, `window.canUnlockSkill`, `window.unlockSkill`, `window.getSkillStatBonus`.
- `src/02_engines/04_stats_engine.js` — `window.getHeroLevel`, `window.getHeroMilestoneTier`, `window.syncCoreStats`, `window.calcScaledCombatXP`, `window.gainPillarXP`, `window.rollCheck`, `window.checkPassives`.
- `src/02_engines/05_combat_engine.js` — `window.getCombatStat`, `window.canAnalyzeEnemy`, `window.getEnemyStatus`, `window.isEnemyDefeated`, `window.syncCombatTarget`, `window.selectCombatTarget`, `window.calcAttraction`, `window.restoreClothes`, `window.syncDefaultActions`, `window.buildCombatEnemy`, `window.startEncounter` (приймає 1 `enemyId` або масив до 3 `enemyIds`), `window.quickDispatchEncounter`, `window.endEncounter`, `window.applyEnemyArousal`, `window.processCombatTurn`.
- `src/02_engines/06_crafting_engine.js` — `window.canCraftRecipe`, `window.craftRecipe`, розширення `useItem` та `processCombatTurn` для пасток і спорядження.
- `src/03_passages/intro.twee` — `:: Prologue`, `:: Start`.
- `src/03_passages/town_and_forest.twee` — `:: Town_Square`, `:: Forest_Edge`.
- `src/03_passages/tavern_and_craft.twee` — `:: Tavern_Main`, `:: NPC_Marta`, `:: Tavern_Room`, `:: Crafting_Station`.
- `src/03_passages/market_guard_chapel.twee` — `:: Market_Stall`, `:: NPC_Marek`, `:: Chapel_Altar`.
- `src/03_passages/combat.twee` — `:: Combat_Encounter` (компактні картки ворогів 1–3 шт. із бейджами стану, прихованими характеристиками `(???)` та 3 шкалами в рядок `HP`/`GUARD`/`LUST`, компактна панель ресурсів гравця).
- `src/03_passages/menus_and_debug.twee` — `:: Disciplines` (екран `Body & Mind Progression` із розгортанням дерева тільки всередині обраної підгілки), `:: Inventory`, `:: Passive`, `:: Debug_Console`.
- `src/04_styles/main.css` — усі CSS-стилі інтерфейсу, включно з компактними картками ворогів (`.enemy-list`, `.enemy-card`, `.enemy-badge`, `.enemy-bars-grid`).

## 2. Глобальні змінні стану (`State.variables` / `$`)
- **Профіль:** `$playerName`, `$age`, `$gender` (`"Male"|"Female"|"Other"`), `$body` (`{ penis, vagina, breasts, anus }` — зарезервовано суворо під анатомію!), `$money`.
- **Два базові стовпи прокачки (замість старих 4 статів і 6 дисциплін):**
  - `$physique`: `{ level, xp, nextXp, points, might, grace, grit }`
    - `might` — ближній бій, фізична сила, домінування.
    - `grace` — рефлекси, ухилення, скритність, обшук, травництво.
    - `grit` — витривалість, HP/Stamina, опір болю, свята стійкість і мутації паразитів.
  - `$mind`: `{ level, xp, nextXp, points, influence, craft, will }`
    - `influence` — спокуса, харизма, оголення, соціальні перевірки.
    - `craft` — алхімія, пастки, ремесло, спорядження.
    - `will` — магія, концентрація, контроль збудження, торгівля.
- **Ресурси:** `$health`, `$maxHealth`, `$mana`, `$maxMana`, `$stamina`, `$maxStamina`.
- **Потреби (0–100):** `$hunger`, `$thirst`, `$sleep`, `$hygiene` (100 = ситий/чистий); `$bladder`, `$arousal`, `$pain`, `$lewdness`, `$parasiteLoad`, `$worldFleshCorruption` (0 = норма).
- **Одяг:** `$clothes` (`{ upper, lower, under }`: `"dressed"|"displaced"|"stripped"`).
- **Час і світ:** `$timeInMinutes`, `$gameDay`, `$gameHour`, `$gameMinute`, `$dayPhase` (`"Day"|"Evening"|"Night"`), `$inCombat`, `$combat`, `$scavengedToday`, `$hasInnRoom`, `$innRoomPaidDay`.
- **Стан бою (`$combat`):**
  - `enemies`: масив об'єктів ворогів (від 1 до 3), кожен має `{ id, name, desc, gender, orientation, trait, packSize, attraction, isBoss, level, tier, baseXp, dmgMult, hp, maxHp, guard, maxGuard, arousal, anger, lustGain, roughness, difficulty, lootCoins, staggered }`.
  - `targetIndex`: індекс поточної обраної цілі в `enemies`.
  - `enemy`, `enemyId`, `attraction`: посилання на активну ціль (`enemies[targetIndex]`), які обов'язково оновлюються через `window.syncCombatTarget($combat)` для сумісності з усіма бойовими та крафтовими модулями.
  - Інші поля: `returnPassage`, `inTown`, `zone`, `range`, `turn`, `outcome`, `outcomeText`, `canQuickDispatch`, `submissiveActs`, `dominantActs`, `evading`, `player`, `actions`, `log`.
- **Інвентар і прогрес:** `$inventory` (`{ itemId: qty }`), `$gear` (`{ weapon, armor }`), `$unlockedSkills` (`[]`), `$activeBranchTree` (`null | "might" | "grace" | "grit" | "influence" | "craft" | "will"`), `$selectedSkill` (`null | skillId`), `$passives` (`[]`), `$stats` (категорії: `combat, survival, craft, trauma, adult, morality, faith, corruption, crime, social`).

## 3. Правила балансу та архітектурні обмеження
1. **Єдиний Рівень Героя (`HeroLevel`):** Ніколи не створювати окрему змінну `$heroLevel`. Рівень героя завжди обчислюється динамічно через `window.getHeroLevel()` за формулою `Math.max($physique.level, $mind.level)`.
2. **Віхи Рівнів Героя (`getHeroMilestoneTier`):** Кожні 5 рівнів героя (`Math.floor(getHeroLevel() / 5)`) автоматично дають `+15` до `maxHealth`/`maxStamina`/`maxMana`, `+10%` до монет із луту, `+1` до фізичного захисту та опору збудженню.
3. **Анти-грінд у бою:** Якщо `getHeroLevel() - enemy.level >= 3` в одиночному бою проти не-боса, бойовий досвід ріжеться на `-80%` (`mult = 0.20`), і стає доступною швидка зачистка (`Quick Dispatch`).
4. **Без фокусу прокачки:** У `$physique` та `$mind` немає поля `focus`. Очки розподіляються гравцем напряму у 6 підгілок при піднятті рівня, а дерева навичок (`SkillDB`) відкриваються лише всередині обраної підгілки при досягненні потрібного рангу (`reqRank`) та лічильника дій (`statPath >= reqCount`).
5. **Обмеження карток ворогів і розкриття інфи:** У бою одночасно відображається не більше 3 карток ворогів (`$combat.enemies.slice(0, 3)`); численні слабкі вороги об'єднуються в один юніт із `packSize > 1`. Деталі ворога в дужках (`gender`, `orientation`, `attraction`, `trait`) приховані як `(???)`, доки `window.canAnalyzeEnemy()` не поверне `true`. Стани ворога визначаються виключно через `window.getEnemyStatus(enemy)` (`aggressive`, `guarded`, `aroused`, `broken`, `staggered`).
6. **Заборонений технічний борг:** У новому коді заборонено використовувати `$strength`, `$agility`, `$intelligence`, `$charisma`, `$disciplines`, `getStat()`, `skillCheck()` та `gainDisciplineXP()`.