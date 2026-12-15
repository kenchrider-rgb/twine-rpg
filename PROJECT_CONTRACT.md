# PROJECT CONTRACT — Twine SugarCube 2.37.3 RPG

> **Інструкція для ШІ (Gemini):** При редагуванні будь-якого окремого файлу проєкту суворо дотримуйся назв змінних, функцій, параграфів та баз даних, зафіксованих у цьому контракті. Не вигадуй дублікати змінних, не використовуй застарілі характеристики (`strength`, `agility`, `intelligence`, `charisma`, `disciplines`) і не додавай механік пріоритизації/фокусу прокачки.

## 1. Структура репозиторію (`src/`)
- `src/00_core/story_meta.twee` — `:: StoryTitle`, `:: StoryData` (IFID: `87D22B4D-8584-4F91-9223-6C08238274B5`, SugarCube `2.37.3`, start: `Prologue`).
- `src/00_core/story_init.twee` — `:: StoryInit` (ініціалізація всіх `$змінних`, включно з `$physique`, `$mind`, `$regionThreat`, `$isEnslaved`, `$slaveCaptor`).
- `src/00_core/widgets.twee` — `:: Widgets [widget]` (`<<advanceTime mins isSleeping>>`).
- `src/00_core/ui_layout.twee` — `:: PassageHeader`, `:: StoryCaption` (бічна панель із динамічним `Hero Lv.`, шкалами `Physique` та `Mind`, індикатором загрози регіону та авто-ініціалізацією для старих сейвів).
- `src/01_databases/items_db.js` — `window.ItemDB` (предмети, їжа, ресурси, пастки, спорядження).
- `src/01_databases/disciplines_db.js` — `window.BranchDB` (6 підгілок: `might`, `grace`, `grit`, `influence`, `craft`, `will`; аліас `window.DisciplineDB`), `window.SkillDB` (дерева навичок для кожної з 6 підгілок).
- `src/01_databases/perks_db.js` — `window.PerkDB` (віхові пасивні риси, включно з `carnal_intuition` для розкриття параметрів ворога в бою).
- `src/01_databases/enemies_db.js` — `window.EnemyDB` (вороги, `level`, `gender`, `orientation`, тактична риса `trait`, `intent`: `"predator"|"slaver"|"bandit"|"corruptor"|"lethal"`, `lustThreshold`, опціональний розмір зграї `packSize`, лут).
- `src/01_databases/recipes_db.js` — `window.RecipeDB` (рецепти крафту та алхімії).
- `src/02_engines/01_anatomy_ui.js` — `window.ensureBodyParts`, `window.applyGenderAnatomy`, `window.triggerFutanariTransform`, `window.openBranchTree`, `window.closeBranchTree`, `window.selectSkillNode` (аліас `window.selectDisciplineTab`).
- `src/02_engines/02_inventory_engine.js` — `window.addItem`, `window.useItem`, `window.scavengeSpot`.
- `src/02_engines/03_disciplines_engine.js` — `window.getBranchRank`, `window.getSkillsInBranch`, `window.getFirstSkillInBranch`, `window.getStatByPath`, `window.isSkillUnlocked`, `window.canUnlockSkill`, `window.unlockSkill`, `window.getSkillStatBonus`, `window.hasSkill`, `window.getStatMult`.
- `src/02_engines/04_stats_engine.js` — `window.getHeroLevel`, `window.getHeroMilestoneTier`, `window.syncCoreStats`, `window.calcScaledCombatXP`, `window.gainPillarXP`, `window.rollCheck`, `window.checkPassives`.
- `src/02_engines/05_combat_engine.js` — `window.getCombatStat`, `window.canAnalyzeEnemy`, `window.getEnemyStatus`, `window.isEnemyDefeated`, `window.syncCombatTarget`, `window.selectCombatTarget`, `window.calcAttraction`, `window.restoreClothes`, `window.createClinchSlots`, `window.getActiveBodySlots`, `window.getSlotClothingLabel`, `window.selectClinchSlot`, `window.enterClinchPhase`, `window.buildCombatEnemy`, `window.startEncounter`, `window.quickDispatchEncounter`, `window.endEncounter`, `window.applyEnemyArousal`, `window.processCombatTurn`.
- `src/02_engines/06_crafting_engine.js` — `window.canCraftRecipe`, `window.craftRecipe`, розширення `useItem` та `processCombatTurn` для пасток (`deploy_trap`) і спорядження.
- `src/03_passages/intro.twee` — `:: Prologue`, `:: Start`.
- `src/03_passages/town_and_forest.twee` — `:: Town_Square`, `:: Forest_Edge`.
- `src/03_passages/tavern_and_craft.twee` — `:: Tavern_Main`, `:: NPC_Marta`, `:: Tavern_Room`, `:: Crafting_Station`.
- `src/03_passages/market_guard_chapel.twee` — `:: Market_Stall`, `:: NPC_Marek`, `:: Chapel_Altar`.
- `src/03_passages/combat.twee` — `:: Combat_Encounter` (компактні картки ворогів 1–3 шт., Фаза 1: 3 вкладки в стилі *Karryn's Prison* `combat`/`seduce`/`control`, Фаза 2: 8-слотовий інспектор тіла та 4 кольорові тактики в стилі *Degrees of Lewdity*, 5 варіантів завершення бою).
- `src/03_passages/menus_and_debug.twee` — `:: Disciplines`, `:: Inventory`, `:: Passive`, `:: Debug_Console`.
- `src/04_styles/main.css` — усі CSS-стилі інтерфейсу, карток ворогів, вкладок бою, 8-слотового клінчу та мобільної адаптації.

## 2. Глобальні змінні стану (`State.variables` / `$`)
- **Профіль:** `$playerName`, `$age`, `$gender` (`"Male"|"Female"|"Futanari"`), `$body` (`{ penis, vagina, breasts, anus, parts }` — зарезервовано суворо під анатомію та 8 слотів!), `$money`.
- **Два базові стовпи прокачки:**
  - `$physique`: `{ level, xp, nextXp, points, might, grace, grit }`
  - `$mind`: `{ level, xp, nextXp, points, influence, craft, will }`
- **Ресурси:** `$health`, `$maxHealth`, `$mana` (Willpower), `$maxMana`, `$stamina`, `$maxStamina`.
- **Потреби (0–100):** `$hunger`, `$thirst`, `$sleep`, `$hygiene` (100 = ситий/чистий); `$bladder`, `$arousal`, `$pain`, `$lewdness`, `$parasiteLoad`, `$worldFleshCorruption` (0 = норма).
- **Одяг:** `$clothes` (`{ upper, lower, under }`: `"dressed"|"displaced"|"stripped"`).
- **Час і світ:** `$timeInMinutes`, `$gameDay`, `$gameHour`, `$gameMinute`, `$dayPhase` (`"Day"|"Evening"|"Night"`), `$inCombat`, `$combat`, `$regionThreat` (`{ town, forest, ruins }`), `$isEnslaved`, `$slaveCaptor`, `$scavengedToday`, `$hasInnRoom`, `$innRoomPaidDay`.
- **Стан бою (`$combat`):**
  - `enemies`: масив об'єктів ворогів (1–3 шт.), кожен має `{ id, name, desc, gender, orientation, trait, intent, lustThreshold, packSize, attraction, isBoss, level, tier, baseXp, dmgMult, hp, maxHp, guard, maxGuard, arousal, lustStunned, anger, lustGain, roughness, difficulty, lootCoins, staggered }`.
  - `targetIndex`, `enemy`, `enemyId`, `attraction`: синхронізуються через `window.syncCombatTarget($combat)`.
  - Гібридні фази: `range` (`"distant"` = Фаза 1 KP | `"clinch"` = Фаза 2 DoL), `phase1Tab` (`"combat"|"seduce"|"control"`), `slots` (8 слотів: `mouth`, `chest`, `left_arm`, `right_arm`, `pelvis`, `penis`, `vagina`, `anus`), `selectedSlot`, `guardAlert`, `stunned`, `outcome` (`"victory"|"fled"|"guard_rescue"|"enslaved"|"defeat_robbed"|"corrupted_defeat"|"death"`).
- **Інвентар і прогрес:** `$inventory`, `$gear` (`{ weapon, armor }`), `$unlockedSkills` (`[]`), `$activeBranchTree`, `$selectedSkill`, `$passives` (`[]`), `$stats`.

## 3. Правила балансу та архітектурні обмеження
1. **Єдиний Рівень Героя (`HeroLevel`):** Обчислюється динамічно через `window.getHeroLevel()` (`Math.max($physique.level, $mind.level)`).
2. **Анти-грінд у бою:** Якщо `getHeroLevel() - enemy.level >= 3` в одиночному бою проти не-боса, бойовий досвід ріжеться на `-80%` (`mult = 0.20`), і стає доступною швидка зачистка (`Quick Dispatch`).
3. **Гібридний перехід у клінч (Фаза 1 -> Фаза 2):** Вороги не переходять у 8-слотовий клінч одразу з першого ходу, доки не виконано одну з умов: `enemy.arousal >= enemy.lustThreshold`, гравець виснажений (`$stamina <= 0` або `$mana <= 0`), броня гравця оголена або гравець сам натиснув `Invite Clinch`.
4. **Наслідки поразки (`LonaRPG`-логіка):** Падіння `HP <= 0` викликає `death` лише проти ворогів з `intent === "lethal"`; інші типи ворогів (`predator`, `slaver`, `bandit`, `corruptor`) застосовують нелетальні сценарії поразки (`enslaved`, `defeat_robbed`, `corrupted_defeat`).
5. **Обмеження карток ворогів і розкриття інфи:** У бою одночасно відображається не більше 3 карток ворогів. Деталі ворога в дужках приховані як `(???)`, доки `window.canAnalyzeEnemy()` не поверне `true`.
6. **Заборонений технічний борг:** У новому коді заборонено використовувати `$strength`, `$agility`, `$intelligence`, `$charisma`, `$disciplines`, `getStat()`, `skillCheck()` та `gainDisciplineXP()`.
