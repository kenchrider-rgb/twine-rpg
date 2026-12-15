# PROJECT CONTRACT — Twine SugarCube 2.37.3 RPG

> **Інструкція для ШІ (Gemini):** При редагуванні будь-якого окремого файлу проєкту суворо дотримуйся назв змінних, функцій, параграфів та баз даних, зафіксованих у цьому контракті. Не вигадуй дублікати змінних, не використовуй застарілі характеристики (`strength`, `agility`, `intelligence`, `charisma`, `disciplines`, `focus`) і не додавай чоловічу стать стартового героя.

## 1. Структура репозиторію (`src/`)
- `src/00_core/story_meta.twee` — `:: StoryTitle`, `:: StoryData` (IFID: `87D22B4D-8584-4F91-9223-6C08238274B5`, SugarCube `2.37.3`, start: `Prologue`).
- `src/00_core/story_init.twee` — `:: StoryInit` (ініціалізація всіх `$змінних`, включно з `$physique`, `$mind`, `$bodyParts` та `$bodyMastery`).
- `src/00_core/widgets.twee` — `:: Widgets [widget]` (`<<advanceTime mins isSleeping>>`).
- `src/00_core/ui_layout.twee` — `:: PassageHeader`, `:: StoryCaption` (бічна панель із динамічним `Hero Lv.`, шкалами `Physique` та `Mind`, авто-ініціалізацією для старих сейвів).
- `src/01_databases/items_db.js` — `window.ItemDB` (предмети, їжа, ресурси, пастки, спорядження).
- `src/01_databases/disciplines_db.js` — `window.BranchDB` (6 підгілок: `might`, `grace`, `grit`, `influence`, `craft`, `will`), `window.SkillDB` (дерева навичок).
- `src/01_databases/perks_db.js` — `window.PerkDB` (віхові пасивні риси).
- `src/01_databases/enemies_db.js` — `window.EnemyDB` (вороги, рівень `level`, орієнтація, складність, лут).
- `src/01_databases/recipes_db.js` — `window.RecipeDB` (рецепти крафту та алхімії).
- `src/02_engines/01_anatomy_ui.js` — `window.applyGenderAnatomy`, `window.applyFutanariStage`, `window.openBranchTree`, `window.closeBranchTree`, `window.selectSkillNode`.
- `src/02_engines/02_inventory_engine.js` — `window.addItem`, `window.useItem`, `window.scavengeSpot`.
- `src/02_engines/03_disciplines_engine.js` — `window.getBranchRank`, `window.getSkillsInBranch`, `window.getFirstSkillInBranch`, `window.getStatByPath`, `window.isSkillUnlocked`, `window.canUnlockSkill`, `window.unlockSkill`, `window.getSkillStatBonus`.
- `src/02_engines/04_stats_engine.js` — `window.getHeroLevel`, `window.getHeroMilestoneTier`, `window.syncCoreStats`, `window.calcScaledCombatXP`, `window.gainPillarXP`, `window.investBranchPoint`, `window.gainBodyMasteryXP`, `window.getBodySlotBuff`, `window.rollCheck`, `window.getStatMult`, `window.checkPassives`.
- `src/02_engines/05_combat_engine.js` — `window.calcAttraction`, `window.restoreClothes`, `window.canUseLewdSlotActions`, `window.syncDefaultActions`, `window.startEncounter`, `window.quickDispatchEncounter`, `window.endEncounter`, `window.applyEnemyArousal`, `window.processCombatTurn`.
- `src/02_engines/06_crafting_engine.js` — `window.canCraftRecipe`, `window.craftRecipe`, розширення `useItem` та бойових пасток/спорядження.
- `src/03_passages/intro.twee` — `:: Prologue`, `:: Start`.
- `src/03_passages/town_and_forest.twee` — `:: Town_Square`, `:: Forest_Edge`.
- `src/03_passages/tavern_and_craft.twee` — `:: Tavern_Main`, `:: NPC_Marta`, `:: Tavern_Room`, `:: Crafting_Station`.
- `src/03_passages/market_guard_chapel.twee` — `:: Market_Stall`, `:: NPC_Marek`, `:: Chapel_Altar`.
- `src/03_passages/combat.twee` — `:: Combat_Encounter` (2-фазний бій: Стійка та 7-слотове Захоплення проти 1–3 ворогів).
- `src/03_passages/menus_and_debug.twee` — `:: Disciplines` (`Body & Mind Progression` + прогресія частин тіла), `:: Inventory`, `:: Passive`, `:: Debug_Console`.
- `src/04_styles/main.css` — усі CSS-стилі інтерфейсу.

## 2. Глобальні змінні стану (`State.variables` / `$`)
- **Профіль та Анатомія (Female + Futanari Evolution):**
  - `$playerName`, `$age`, `$gender` (`"Female"` базово; `"Futanari"` відкривається пізніше через гілку трансформації).
  - `$body`: `{ vagina: true, breasts: "small"|"medium"|"large", anus: true, penis: false, futanariStage: 0 }` (`penis: true` та `futanariStage >= 1` активуються тільки при трансформації).
  - `$bodyParts` (цілісність кінцівок та протези): `{ head: "healthy", torso: "healthy", leftArm: "healthy", rightArm: "healthy", leftLeg: "healthy", rightLeg: "healthy" }` (`"healthy" | "injured" | "missing" | "prosthetic"`).
  - `$money`.
- **Два базові стовпи прокачки (`$physique` та `$mind`):**
  - `$physique`: `{ level, xp, nextXp, points, might, grace, grit }`
    - `might` — ближній бій, фізична сила, силовий розрив захвату.
    - `grace` — рефлекси, ухилення, скритність, обшук, вислизання.
    - `grit` — витривалість, HP/Stamina/Guard, опір болю та мутаціям.
  - `$mind`: `{ level, xp, nextXp, points, influence, craft, will }`
    - `influence` — спокуса, харизма, оголення, ефективність секс-дій проти ворогів.
    - `craft` — алхімія, пастки, ремесло, спорядження, пошук вразливостей.
    - `will` — магія, концентрація, контроль власного збудження, ментальні скіли в захваті.
- **Прокачка частин тіла (`$bodyMastery` — 6 треків на 7 бойових слотів):**
  - `hands`: `{ level, xp, nextXp }` — **єдиний трек прокачки для обох рук**, бафи якого розподіляються індивідуально на кожен функціональний слот (`leftHand` та `rightHand`).
  - `mouth`: `{ level, xp, nextXp }` — оральні дії, опір перекриттю рота, висмоктування енергії.
  - `breasts`: `{ level, xp, nextXp }` — чутливість та виснаження ворога при контакті з грудьми.
  - `vagina`: `{ level, xp, nextXp }` — контроль м'язів та виснаження ворога при вагінальному контакті.
  - `anal`: `{ level, xp, nextXp }` — витривалість та виснаження ворога при анальному контакті.
  - `legs`: `{ level, xp, nextXp }` — удари ногами, захват ногами (leg-lock), опір розведенню стегон.
- **Ресурси:** `$health`, `$maxHealth`, `$mana`, `$maxMana`, `$stamina`, `$maxStamina`.
- **Потреби (0–100):** `$hunger`, `$thirst`, `$sleep`, `$hygiene` (100 = норма); `$bladder`, `$arousal`, `$maxArousal` (100), `$pain`, `$lewdness`, `$parasiteLoad`, `$worldFleshCorruption` (0 = норма).
- **Одяг:** `$clothes` (`{ upper, lower, under }`: `"dressed" | "displaced" | "stripped"`).
- **Час і світ:** `$timeInMinutes`, `$gameDay`, `$gameHour`, `$gameMinute`, `$dayPhase` (`"Day" | "Evening" | "Night"`), `$inCombat`, `$combat`, `$scavengedToday`, `$hasInnRoom`, `$innRoomPaidDay`.
- **Інвентар і прогрес:** `$inventory` (`{ itemId: qty }`), `$gear` (`{ weapon, armor }`), `$unlockedSkills` (`[]`), `$activeBranchTree` (`null | "might" | "grace" | "grit" | "influence" | "craft" | "will"`), `$selectedSkill` (`null | skillId`), `$passives` (`[]`), `$stats` (категорії: `combat, survival, craft, trauma, adult, morality, faith, corruption, crime, social`).

## 3. Архітектура бойової системи (`$combat`)
1. **Кількість ворогів:** Від **1 до 3 ворогів** одночасно у масиві `$combat.enemies` (індекси `0..2`). Гравець обирає активну ціль `$combat.targetIdx` для атак і вільних слотів.
2. **Дві фази бою (`$combat.phase`):**
   - `"stance"` (Стійка, аналог *Karryn's Prison*): у гравця є шкала балансу `playerGuard / playerMaxGuard`. Поки `playerGuard > 0` і `arousal < 100`, вороги не можуть насильно взяти в захват (окрім добровільного `invite_clinch`).
   - `"grapple"` (Захоплення / Секс-батл, аналог *Degrees of Lewdity* на 7 слотах): активується при пробитті `playerGuard <= 0`, досягненні `arousal >= 100` або добровільному зближенні.
3. **7 слотів тіла у фазі `"grapple"` (`$combat.slots`):**
   - Ключі: `rightHand`, `leftHand`, `mouth`, `breasts`, `vagina`, `anal`, `legs`.
   - Поля кожного слоту: `{ occupiedBy: null | enemyIndex, state: "free" | "grabbed" | "groped" | "covered" | "oral" | "penetrated", action: string }`.
   - **Поріг розбещеності (Corruption Gate):** На старті гри активні секс-дії у слотах (для спалювання `Lust/Stamina` ворога) заблоковані; гравець може лише опиратися, терпіти або вириватися. Вони відкриваються з ростом `$lewdness`, `$stats.corruption.corruptionLevel` або рівня відповідної частини тіла в `$bodyMastery`.
   - **Поступове звільнення:** Вдале виривання звільняє **конкретний зайнятий слот** (`occupiedBy = null`). Коли всі 7 слотів знову вільні, бій автоматично повертається у фазу `"stance"`.
4. **Підготовка під піксель-арт:** Стан бою зберігає візуальні ключі (`phase`, `pose`: `"standing" | "kneeling" | "pinned"`, `slots`, `clothes`, `bodyParts`), щоб майбутній верхній блок піксельної графіки рендерився напряму зі стану `$combat` без зміни логіки.

## 4. Правила балансу та технічні обмеження
1. **Єдиний Рівень Героя (`HeroLevel`):** Завжди обчислюється динамічно через `window.getHeroLevel()` (`Math.max($physique.level, $mind.level)`).
2. **Віхи Рівнів Героя (`getHeroMilestoneTier`):** Кожні 5 рівнів героя (`Math.floor(getHeroLevel() / 5)`) дають `+15` до `maxHealth`/`maxStamina`/`maxMana`, `+10` до `playerMaxGuard`, `+10%` до монет із луту, `+1` до фіз. захисту та опору збудженню.
3. **Анти-грінд у бою:** Якщо `getHeroLevel() - enemy.level >= 3`, бойовий досвід ріжеться на `-80%` (`mult = 0.20`), і стає доступною швидка зачистка (`Quick Dispatch`) для груп без босів.
4. **Заборонений технічний борг:** У новому коді заборонено використовувати `$strength`, `$agility`, `$intelligence`, `$charisma`, `$disciplines`, `focus`, `getStat()`, `skillCheck()` та `gainCoreXP()`.
