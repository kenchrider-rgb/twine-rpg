if (!Math.clamp) {
  Math.clamp = function(val, min, max) {
    return Math.min(Math.max(val, min), max);
  };
}

window.hasSkill = function(skillId) {
  if (typeof window.isSkillUnlocked === "function") {
    return window.isSkillUnlocked(skillId);
  }
  var list = State.variables.unlockedSkills;
  return Array.isArray(list) && list.includes(skillId);
};

window.getCombatStat = function(branch) {
  var sv = State.variables;
  var base = 1;
  if (branch === "might" || branch === "grace" || branch === "grit") {
    base = (sv.physique && typeof sv.physique[branch] === "number") ? sv.physique[branch] : 1;
  } else if (branch === "influence" || branch === "craft" || branch === "will") {
    base = (sv.mind && typeof sv.mind[branch] === "number") ? sv.mind[branch] : 1;
  }
  var bonus = (typeof window.getSkillStatBonus === "function") ? (window.getSkillStatBonus(branch) || 0) : 0;
  return base + bonus;
};

/* Lewdness / Corruption Gate for proactive Pink (DoL) actions:
   0 = Pure/Innocent (cannot initiate lewd moves)
   1 = Basic teasing (Lewd >= 15% OR Corruption >= 5 OR Seduction skill)
   2 = Explicit intimate moves (Lewd >= 35% OR Corruption >= 12 OR Tier 2+ Lust skill) */
window.getLewdActionTier = function() {
  var sv = State.variables;
  var lewd = Math.round(sv.lewdness || 0);
  var corr = (sv.stats && sv.stats.corruption) ? Math.round(sv.stats.corruption.corruptionLevel || 0) : 0;

  if (lewd >= 35 || corr >= 12 || window.hasSkill("lst_t2_siphon") || window.hasSkill("lst_t3_rhythm")) {
    return 2;
  }
  if (lewd >= 15 || corr >= 5 || window.hasSkill("lst_t1_sed")) {
    return 1;
  }
  return 0;
};

window.canAnalyzeEnemy = function() {
  var sv = State.variables;
  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  if (passives.includes("carnal_intuition")) return true;
  if (window.hasSkill("lst_t1_sed")) return true;
  if (window.getCombatStat("influence") >= 4 || window.getCombatStat("will") >= 4) return true;
  return false;
};

window.getEnemyStatus = function(e) {
  if (!e) return { key: "guarded", label: "READY" };
  if (e.lustStunned || e.arousal >= 100) return { key: "aroused", label: "LUST-STUNNED" };
  if (e.staggered > 0) return { key: "staggered", label: "STAGGERED" };
  if (e.guard <= 0) return { key: "broken", label: "WINDED" };
  if (e.arousal >= 55) return { key: "aroused", label: "HORNY" };
  if (e.anger >= 65) return { key: "aggressive", label: "AGGRESSIVE" };
  return { key: "guarded", label: "READY" };
};

window.isEnemyDefeated = function(e) {
  return !e || e.hp <= 0 || e.arousal >= 100 || !!e.lustStunned;
};

window.syncCombatTarget = function(c) {
  if (!c || !Array.isArray(c.enemies) || c.enemies.length === 0) return;
  if (typeof c.targetIndex !== "number" || !c.enemies[c.targetIndex] || window.isEnemyDefeated(c.enemies[c.targetIndex])) {
    var nextIdx = -1;
    for (var i = 0; i < c.enemies.length; i++) {
      if (!window.isEnemyDefeated(c.enemies[i])) {
        nextIdx = i;
        break;
      }
    }
    c.targetIndex = (nextIdx !== -1) ? nextIdx : 0;
  }
  c.enemy = c.enemies[c.targetIndex];
  c.enemyId = c.enemy.id;
  c.attraction = c.enemy.attraction;
};

window.selectCombatTarget = function(index) {
  var c = State.variables.combat;
  if (!c || !Array.isArray(c.enemies) || !c.enemies[index]) return;
  if (window.isEnemyDefeated(c.enemies[index])) return;
  c.targetIndex = index;
  window.syncCombatTarget(c);
};

window.ensureCombatStats = function() {
  var sv = State.variables;
  sv.maxArousal = Math.round(sv.maxArousal || 100);
  sv.arousal = Math.round(sv.arousal || 0);
  sv.pain = Math.round(sv.pain || 0);
  sv.lewdness = Math.round(sv.lewdness || 0);
  sv.health = Math.round(sv.health || 0);
  sv.stamina = Math.round(sv.stamina || 0);
  sv.mana = Math.round(sv.mana || 0);

  if (!sv.stats) sv.stats = {};
  if (!sv.stats.combat) sv.stats.combat = {};
  if (!sv.stats.adult) sv.stats.adult = {};
  if (!sv.stats.corruption) sv.stats.corruption = {};
  if (!sv.stats.trauma) sv.stats.trauma = {};
  if (!sv.stats.morality) sv.stats.morality = {};

  var defaults = {
    combat: ["combatsWon", "kills", "criticalHits", "attacksMade", "dodges", "hitsTaken", "damageTaken"],
    adult: ["seductionsUsed", "orgasmCount", "sexCount", "submissionCount", "dominationCount", "creampiesReceived"],
    corruption: ["spellsCast", "bloodMagicCast", "corruptionLevel"],
    trauma: ["nearDeathEvents", "scarsAcquired"],
    morality: ["sanityLossEvents"]
  };

  Object.keys(defaults).forEach(function(cat) {
    defaults[cat].forEach(function(key) {
      if (typeof sv.stats[cat][key] !== "number") sv.stats[cat][key] = 0;
    });
  });
};

window.awardCombatPillarXP = function(pillar, amount) {
  var cleanAmt = Math.round(amount);
  if (typeof window.gainPillarXP === "function") {
    return window.gainPillarXP(pillar, cleanAmt);
  }
  var sv = State.variables;
  var target = sv[pillar];
  if (target && typeof target.xp === "number") {
    target.xp += cleanAmt;
  }
  return cleanAmt;
};

window.calcAttraction = function(enemy) {
  var sv = State.variables;
  if (typeof window.syncGenderFromBody === "function") {
    window.syncGenderFromBody();
  }
  var b = sv.body || { penis: false, vagina: true, breasts: "medium", anus: true };
  var hasBreasts = Boolean(b.breasts && b.breasts !== "flat" && b.breasts !== "none");
  var hasFemTraits = Boolean(b.vagina || hasBreasts);
  var hasMascTraits = Boolean(b.penis);

  var mult = 0;
  if (enemy.orientation === "bi" || enemy.orientation === "predator") {
    mult = 1.0;
  } else if (enemy.orientation === "straight") {
    if (enemy.gender === "male") mult = hasFemTraits ? 1.15 : 0.0;
    if (enemy.gender === "female") mult = hasMascTraits ? 1.15 : 0.0;
  } else if (enemy.orientation === "gay") {
    if (enemy.gender === "male") mult = hasMascTraits ? 1.15 : 0.0;
    if (enemy.gender === "female") mult = hasFemTraits ? 1.15 : 0.0;
  }

  if (mult > 0 && (b.breasts === "medium" || b.breasts === "large")) {
    mult += 0.15;
  }
  if (mult > 0 && (sv.hygiene !== undefined && sv.hygiene <= 25) && enemy.orientation !== "predator") {
    mult *= 0.6;
  }
  return mult;
};

window.restoreClothes = function() {
  State.variables.clothes = {
    upper: "dressed",
    lower: "dressed",
    under: "dressed"
  };
};

/* =========================================================================
   8-SLOT BODY CLINCH HELPERS (DoL Radio-Dot Multi-Part Queuing)
   ========================================================================= */
window.BODY_SLOT_KEYS = ["left_arm", "right_arm", "legs", "chest", "mouth", "penis", "vagina", "anus"];

window.buildCombatSlots = function() {
  var sv = State.variables;
  var parts = (typeof window.ensureBodyParts === "function") ? window.ensureBodyParts() : (sv.body && sv.body.parts) || {};
  var slots = {};

  window.BODY_SLOT_KEYS.forEach(function(k) {
    var p = parts[k] || { name: k, status: "ok", enabled: (k !== "penis") };
    slots[k] = {
      key: k,
      name: p.name,
      enabled: !!p.enabled && p.status !== "severed",
      injured: (p.status === "injured"),
      grabbedBy: null,
      state: "free",
      shielded: false
    };
  });
  return slots;
};

window.createClinchSlots = window.buildCombatSlots;

window.getActiveBodySlots = function(c) {
  if (!c || !c.slots) return [];
  return window.BODY_SLOT_KEYS
    .map(function(k) { return c.slots[k]; })
    .filter(function(s) { return s && s.enabled; });
};

window.isSlotCoveredByClothes = function(slotKey) {
  var cl = State.variables.clothes || { upper: "dressed", lower: "dressed", under: "dressed" };
  if (slotKey === "chest") {
    return cl.upper === "dressed";
  }
  if (slotKey === "penis" || slotKey === "vagina" || slotKey === "anus") {
    return (cl.lower === "dressed" || cl.under === "dressed");
  }
  return false;
};

window.getSlotClothingLabel = function(slotKey) {
  var cl = State.variables.clothes || { upper: "dressed", lower: "dressed", under: "dressed" };
  if (slotKey === "chest") {
    return (cl.upper === "dressed") ? "Top" : "Bare";
  }
  if (slotKey === "penis" || slotKey === "vagina" || slotKey === "anus") {
    if (cl.lower === "dressed") return "Bottom+Under";
    if (cl.under === "dressed") return "Underwear";
    return "Bare";
  }
  return "—";
};

window.countEnemyOccupiedSlots = function(c, enemyIdx) {
  var count = 0;
  window.BODY_SLOT_KEYS.forEach(function(k) {
    if (c.slots[k] && c.slots[k].grabbedBy === enemyIdx) count += 1;
  });
  return count;
};

window.releaseEnemySlots = function(c, enemyIdx) {
  window.BODY_SLOT_KEYS.forEach(function(k) {
    var s = c.slots[k];
    if (s && s.grabbedBy === enemyIdx) {
      s.grabbedBy = null;
      s.state = "free";
    }
  });
};

window.clearAllClinchSlots = function(c) {
  window.BODY_SLOT_KEYS.forEach(function(k) {
    var s = c.slots[k];
    if (s) {
      s.grabbedBy = null;
      s.state = "free";
      s.shielded = false;
    }
  });
  c.queuedActions = {};
  c.queuedLabels = {};
};

window.selectPhase1Tab = function(tabName) {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  var c = scState.variables.combat;
  if (!c) return;
  c.phase1Tab = tabName;
  scEngine.play("Combat_Encounter");
};

/* Pure-DOM Accordion Toggle — NO page reload */
window.handleDolHeaderClick = function(headerEl) {
  var itemEl = headerEl && headerEl.parentElement;
  if (!itemEl) return;
  var slotKey = itemEl.getAttribute("data-slot");
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var c = scState.variables.combat;
  if (c && slotKey) c.selectedSlot = slotKey;
  itemEl.classList.toggle("is-open");
};

/* Pure-DOM Radio-Dot Action Queuing — NO page reload */
window.handleDolChoiceClick = function(btnEl) {
  if (!btnEl || btnEl.classList.contains("is-disabled")) return;
  var slotKey = btnEl.getAttribute("data-slot");
  var actId = btnEl.getAttribute("data-act");
  var actLabel = btnEl.getAttribute("data-label") || "";
  if (!slotKey || !actId) return;

  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var c = scState.variables.combat;
  if (!c) return;
  if (!c.queuedActions) c.queuedActions = {};
  if (!c.queuedLabels) c.queuedLabels = {};

  var alreadySelected = (c.queuedActions[slotKey] === actId);
  if (alreadySelected) {
    delete c.queuedActions[slotKey];
    delete c.queuedLabels[slotKey];
  } else {
    c.queuedActions[slotKey] = actId;
    c.queuedLabels[slotKey] = actLabel;
  }

  /* Update radio dots inside this body part container */
  var itemEl = document.querySelector('.dol-part-item[data-slot="' + slotKey + '"]');
  if (itemEl) {
    var choices = itemEl.querySelectorAll(".dol-choice");
    for (var i = 0; i < choices.length; i++) {
      var ch = choices[i];
      if (!alreadySelected && ch.getAttribute("data-act") === actId) {
        ch.classList.add("is-selected");
      } else {
        ch.classList.remove("is-selected");
      }
    }
    var badgeEl = itemEl.querySelector(".dol-queued-tag");
    if (badgeEl) {
      if (alreadySelected) {
        badgeEl.textContent = "";
        badgeEl.style.display = "none";
      } else {
        badgeEl.textContent = actLabel;
        badgeEl.style.display = "inline-block";
      }
    }
  }
};

window.enterClinchPhase = function(c, initiatorIdx, initialSlotKey) {
  c.range = "clinch";
  c.phase1Tab = "combat";
  if (!c.queuedActions) c.queuedActions = {};
  if (!c.queuedLabels) c.queuedLabels = {};
  var slot = c.slots[initialSlotKey] || c.slots.left_arm;
  if (slot && slot.enabled && slot.grabbedBy === null) {
    slot.grabbedBy = initiatorIdx;
    slot.state = (slot.key === "left_arm" || slot.key === "right_arm" || slot.key === "legs") ? "held" : "groped";
    c.selectedSlot = slot.key;
  }
};

window.buildCombatEnemy = function(enemyId, tier, milestoneLootMult) {
  var tpl = (window.EnemyDB && (window.EnemyDB[enemyId] || window.EnemyDB["cutthroat"])) || {
    name: "Alley Cutthroat",
    desc: "A street thug with a dagger.",
    gender: "male",
    orientation: "straight",
    trait: "Standard",
    intent: "slaver",
    tags: ["human"],
    level: 1,
    baseXp: 35,
    zone: "town",
    maxHp: 65,
    maxGuard: 45,
    anger: 20,
    lustGain: 15,
    roughness: 1.0,
    difficulty: 5,
    lootCoins: 10,
    isBoss: false
  };

  var prefix = (tier === 2) ? "Elite " : (tier === 1 ? "Veteran " : "");
  var hpMult = (tier === 2) ? 1.6 : (tier === 1 ? 1.25 : 1.0);
  var dmgMult = (tier === 2) ? 1.35 : (tier === 1 ? 1.15 : 1.0);
  var lvlBonus = (tier === 2) ? 4 : (tier === 1 ? 2 : 0);
  var xpMult = (tier === 2) ? 1.75 : (tier === 1 ? 1.3 : 1.0);
  var lootMult = (tier === 2) ? 2.0 : (tier === 1 ? 1.4 : 1.0);

  var finalLevel = (tpl.level || 1) + lvlBonus;
  var finalMaxHp = Math.round(tpl.maxHp * hpMult);
  var finalXp = Math.round((tpl.baseXp || 40) * xpMult);
  var finalCoins = Math.round(tpl.lootCoins * lootMult * milestoneLootMult);
  var att = window.calcAttraction(tpl);

  return {
    id: enemyId,
    rawName: prefix + tpl.name,
    name: prefix + tpl.name,
    desc: tpl.desc,
    gender: tpl.gender,
    orientation: tpl.orientation,
    trait: tpl.trait || "Standard",
    intent: tpl.intent || "predator",
    tags: Array.isArray(tpl.tags) ? tpl.tags.slice() : ["human"],
    preferredSlots: Array.isArray(tpl.preferredSlots) ? tpl.preferredSlots.slice() : null,
    packSize: tpl.packSize || 1,
    attraction: att,
    isBoss: !!tpl.isBoss,
    level: finalLevel,
    tier: tier,
    baseXp: finalXp,
    dmgMult: dmgMult,
    hp: finalMaxHp,
    maxHp: finalMaxHp,
    guard: tpl.maxGuard,
    maxGuard: tpl.maxGuard,
    arousal: 5,
    anger: tpl.anger,
    lustGain: tpl.lustGain,
    roughness: tpl.roughness,
    difficulty: tpl.difficulty + tier,
    lootCoins: finalCoins,
    staggered: 0,
    lustStunned: false
  };
};

window.startEncounter = function(enemyIds, returnPassage, inTown, zoneOverride) {
  var sv = State.variables;
  window.ensureCombatStats();
  if (typeof window.ensureBodyParts === "function") window.ensureBodyParts();
  if (!sv.clothes) window.restoreClothes();

  var idList = Array.isArray(enemyIds) ? enemyIds.slice(0, 3) : [enemyIds || "cutthroat"];
  var firstTpl = (window.EnemyDB && window.EnemyDB[idList[0]]) || { zone: "town" };
  var zone = zoneOverride || firstTpl.zone || (inTown ? "town" : "forest");

  if (!sv.regionThreat) sv.regionThreat = { town: 0, forest: 0, ruins: 0 };
  var threat = sv.regionThreat[zone] || 0;
  var tier = (threat >= 71) ? 2 : (threat >= 31 ? 1 : 0);

  var heroLv = (typeof window.getHeroLevel === "function")
    ? window.getHeroLevel()
    : Math.max((sv.physique ? sv.physique.level : 1), (sv.mind ? sv.mind.level : 1));
  var milestoneTier = (typeof window.getHeroMilestoneTier === "function")
    ? window.getHeroMilestoneTier()
    : Math.floor(heroLv / 5);
  var milestoneLootMult = 1 + (milestoneTier * 0.10);

  var enemies = [];
  var nameCounts = {};
  for (var i = 0; i < idList.length; i++) {
    var built = window.buildCombatEnemy(idList[i], tier, milestoneLootMult);
    nameCounts[built.rawName] = (nameCounts[built.rawName] || 0) + 1;
    enemies.push(built);
  }

  var seenNames = {};
  enemies.forEach(function(en) {
    if (nameCounts[en.rawName] > 1) {
      seenNames[en.rawName] = (seenNames[en.rawName] || 0) + 1;
      en.name = en.rawName + " #" + seenNames[en.rawName];
    }
  });

  var primary = enemies[0];
  var canQuickDispatch = (enemies.length === 1) && !primary.isBoss && ((heroLv - primary.level) >= 3);
  var introLine = (enemies.length === 1)
    ? (primary.name + " (Lv." + primary.level + ") steps into your path, eyes sizing you up!")
    : ("Hostiles surround you (" + enemies.map(function(x) { return x.name; }).join(", ") + ")!");

  sv.inCombat = true;
  sv.combat = {
    enemyId: primary.id,
    returnPassage: returnPassage || "Town_Square",
    inTown: !!inTown,
    zone: zone,
    range: "distant",
    phase1Tab: "combat",
    selectedSlot: "left_arm",
    queuedActions: {},
    queuedLabels: {},
    turn: 1,
    outcome: null,
    outcomeText: "",
    enemies: enemies,
    targetIndex: 0,
    enemy: primary,
    attraction: primary.attraction,
    canQuickDispatch: canQuickDispatch,
    submissiveActs: 0,
    dominantActs: 0,
    evading: false,
    slots: window.buildCombatSlots(),
    stunned: 0,
    screamProgress: 0,
    log: [introLine]
  };
};

window.quickDispatchEncounter = function() {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome || !c.canQuickDispatch) return;

  window.ensureCombatStats();
  window.syncCombatTarget(c);
  var e = c.enemy;
  var grit = window.getCombatStat("grit");
  var stamCost = (grit >= 6) ? 4 : 8;
  sv.stamina = Math.max(0, Math.round((sv.stamina || 0) - stamCost));
  sv.money = Math.round((sv.money || 0) + e.lootCoins);
  sv.stats.combat.combatsWon += 1;
  sv.stats.combat.kills += 1;

  if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
    sv.regionThreat[c.zone] = Math.clamp(Math.round(sv.regionThreat[c.zone] + 3), 0, 100);
  }

  var scaledXp = (typeof window.calcScaledCombatXP === "function")
    ? window.calcScaledCombatXP(e.baseXp, e.level)
    : Math.max(1, Math.round(e.baseXp * 0.20));
  var gainedXp = window.awardCombatPillarXP("physique", scaledXp);

  c.outcome = "victory";
  c.outcomeText = "Overwhelmingly outmatched, " + e.name + " falls in seconds without landing a scratch. You recover " + e.lootCoins + " coins and +" + gainedXp + " Physique XP.";
  c.log = ["⚡ Quick Dispatch: You dismantle " + e.name + " effortlessly (-" + stamCost + " Stamina)."];
};

window.endEncounter = function() {
  var sv = State.variables;
  sv.inCombat = false;
  sv.combat = null;
  if (typeof window.checkPassives === "function") {
    window.checkPassives();
  }
};

window.applyEnemyArousal = function(enemyObj, baseLust, isPhysicalContact) {
  var sv = State.variables;
  var att = (typeof enemyObj.attraction === "number") ? enemyObj.attraction : 0;
  if (att <= 0 && !isPhysicalContact) {
    return 0;
  }
  var attMult = (att > 0) ? att : 0.30;
  var staminaFactor = (enemyObj.guard > 60) ? 0.40 : (enemyObj.guard > 30 ? 0.75 : 1.20);
  var expBonus = 1.0;
  if (sv.clothes.upper !== "dressed") expBonus += 0.15;
  if (sv.clothes.lower !== "dressed") expBonus += 0.20;
  if (sv.clothes.under !== "dressed") expBonus += 0.20;
  if (window.hasSkill("lst_t2_night") && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    expBonus += 0.25;
  }

  var finalGain = Math.max(1, Math.round(baseLust * attMult * staminaFactor * expBonus));
  enemyObj.arousal = Math.clamp(Math.round(enemyObj.arousal + finalGain), 0, 100);
  return finalGain;
};

/* =========================================================================
   DEFEAT & LONA-RPG HARDCORE CONSEQUENCE RESOLVER
   ========================================================================= */
window.resolveHardcoreDefeat = function(c, log, forcedDeath) {
  var sv = State.variables;
  sv.stats.trauma.nearDeathEvents += 1;
  sv.stats.morality.sanityLossEvents += 1;

  if (forcedDeath || sv.health <= 0) {
    sv.health = 0;
    c.outcome = "death";
    c.outcomeText = "Your vision fades into cold darkness as fatal wounds claim your life. In this unforgiving world, not every traveler wakes up.";
    c.log = log;
    return;
  }

  var activeFoes = c.enemies.filter(function(foe) { return foe.hp > 0; });
  var mainFoe = activeFoes[0] || c.enemy;
  var intent = mainFoe ? (mainFoe.intent || "predator") : "predator";

  sv.health = Math.max(5, Math.round(sv.health));
  sv.stamina = 10;
  sv.mana = Math.max(5, Math.round(sv.mana));
  sv.lewdness = Math.clamp(Math.round(sv.lewdness + 6), 0, 100);

  if (intent === "slaver") {
    var stolenAll = Math.round(sv.money || 0);
    sv.money = 0;
    sv.isEnslaved = true;
    sv.slaveCaptor = mainFoe.id;
    sv.clothes = { upper: "stripped", lower: "stripped", under: "stripped" };
    c.outcome = "enslaved";
    c.outcomeText = "Broken and helpless, heavy iron shackles and a cold slave collar are locked around your neck by " + mainFoe.name + ". All " + stolenAll + " coins and your dignity are stripped away as you are dragged into captivity.";
  } else if (intent === "lethal" || intent === "corruptor") {
    sv.parasiteLoad = Math.clamp(Math.round((sv.parasiteLoad || 0) + 35), 0, 100);
    sv.worldFleshCorruption = Math.clamp(Math.round((sv.worldFleshCorruption || 5) + 4), 0, 100);
    sv.stats.trauma.scarsAcquired += 1;
    c.outcome = "corrupted_defeat";
    c.outcomeText = "Left for dead in the filth after " + mainFoe.name + " finishes with you, dark blight festers in your veins (+35% Parasite Load, +4% World Corruption).";
  } else {
    var stolen = Math.min(Math.round(sv.money || 0), 15);
    sv.money = Math.round((sv.money || 0) - stolen);
    if (sv.clothes.upper === "dressed") sv.clothes.upper = "displaced";
    if (sv.clothes.lower === "dressed") sv.clothes.lower = "displaced";
    c.outcome = "defeat_robbed";
    c.outcomeText = "Exhausted and overwhelmed, you collapse as your attackers take their pleasure and rifle through your belongings" + (stolen > 0 ? " (-" + stolen + " coins)." : ".");
  }
  c.log = log;
};

/* Helper: Execute one body part's queued action during Phase 2 Continue */
window.executeSinglePartAction = function(c, slotKey, command, ctx) {
  var sv = State.variables;
  var slot = c.slots[slotKey];
  if (!slot || !slot.enabled) return;

  var holderIdx = slot.grabbedBy;
  var holder = (holderIdx !== null && c.enemies[holderIdx] && !window.isEnemyDefeated(c.enemies[holderIdx]))
    ? c.enemies[holderIdx]
    : c.enemy;
  if (!holder || window.isEnemyDefeated(holder)) return;

  var isExhausted = (sv.stamina <= 0);
  var isMindBroken = (sv.mana <= 0);

  if (command === "part_wrench" || command === "part_strike" || command === "part_bite" || command === "part_buck") {
    if (isExhausted || isMindBroken) {
      ctx.log.push("[" + slot.name + "] Too exhausted to resist.");
      return;
    }
    sv.stamina = Math.max(0, Math.round(sv.stamina - Math.max(2, Math.round(3 * ctx.drainMult))));
    c.dominantActs += 1;

    if (slot.grabbedBy !== null && command !== "part_bite") {
      var heldLimbs = 0;
      if (c.slots.left_arm.grabbedBy !== null) heldLimbs++;
      if (c.slots.right_arm.grabbedBy !== null) heldLimbs++;
      if (c.slots.legs.grabbedBy !== null) heldLimbs++;

      var limbPenalty = Math.max(0, heldLimbs - 1) * 2;
      var breakRoll = ctx.might + ctx.grace + Math.floor(Math.random() * 7) - ctx.painPenalty - limbPenalty;
      if (breakRoll >= holder.difficulty * 2 - 1) {
        slot.grabbedBy = null;
        slot.state = "free";
        window.awardCombatPillarXP("physique", 3);
        ctx.log.push("[" + slot.name + "] You wrench your " + slot.name.toLowerCase() + " free from " + holder.name + "!");
      } else {
        holder.anger = Math.clamp(Math.round(holder.anger + 5), 0, 100);
        ctx.log.push("[" + slot.name + "] You strain against " + holder.name + "'s grip, but stay pinned.");
      }
    } else {
      var isKickOrBite = (slot.key === "legs" || slot.key === "mouth");
      var rDmg = Math.max(3, Math.round((ctx.might + (isKickOrBite ? 3 : 1) + Math.floor(Math.random() * 4) - ctx.painPenalty) * 0.75));
      holder.hp = Math.max(0, Math.round(holder.hp - rDmg));
      holder.anger = Math.clamp(Math.round(holder.anger + 10), 0, 100);
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 2);
      if (slot.key === "mouth") {
        holder.staggered = 1;
        ctx.log.push("[Mouth] You bite down on " + holder.name + " (-" + rDmg + " HP, Staggered)!");
      } else if (slot.key === "legs") {
        ctx.log.push("[Legs] You kick " + holder.name + " (-" + rDmg + " HP)!");
      } else {
        ctx.log.push("[" + slot.name + "] You strike " + holder.name + " (-" + rDmg + " HP).");
      }
    }
  }
  else if (command === "part_endure" || command === "part_cover" || command === "part_clothes") {
    slot.shielded = true;
    sv.pain = Math.max(0, Math.round(sv.pain - 3));
    window.awardCombatPillarXP("physique", 1);

    if (command === "part_cover") {
      c.slots.chest.shielded = true;
      c.slots.vagina.shielded = true;
      c.slots.penis.shielded = true;
      c.slots.anus.shielded = true;
      ctx.log.push("[" + slot.name + "] You shield your chest and groin.");
    } else if (command === "part_clothes") {
      var canFixLower = (c.slots.penis.state !== "penetrated" && c.slots.vagina.state !== "penetrated" && c.slots.anus.state !== "penetrated");
      if (sv.clothes.under === "displaced" && canFixLower) {
        sv.clothes.under = "dressed";
        ctx.log.push("[" + slot.name + "] You pull your underwear back into place.");
      } else if (sv.clothes.lower === "displaced" && canFixLower) {
        sv.clothes.lower = "dressed";
        ctx.log.push("[" + slot.name + "] You tug your lower clothes back up.");
      } else if (sv.clothes.upper === "displaced") {
        sv.clothes.upper = "dressed";
        ctx.log.push("[" + slot.name + "] You fix your upper clothes.");
      } else {
        ctx.log.push("[" + slot.name + "] You brace tightly (-3% Pain).");
      }
    } else {
      ctx.log.push("[" + slot.name + "] You clench and endure (-3% Pain, +Shielded).");
    }
  }
  else if (command === "part_tease" || command === "part_kiss" || command === "part_grind") {
    var reqTier = (slot.key === "left_arm" || slot.key === "right_arm" || slot.key === "mouth") ? 1 : 2;
    if (ctx.lewdTier < reqTier) return;

    sv.stats.adult.seductionsUsed += 1;
    c.dominantActs += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 1), 0, 100);
    window.awardCombatPillarXP("mind", 2);

    var lustPower = 11 + ctx.influence * 2;
    if (slot.key === "mouth" && window.hasSkill("lst_t2_siphon")) {
      var siph = window.applyEnemyArousal(holder, lustPower + 3, true);
      sv.mana = Math.clamp(Math.round(sv.mana + 12), 0, sv.maxMana);
      sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
      ctx.log.push("[Mouth] Essence Kiss drains " + holder.name + " (+12 Will, +" + siph + "% Lust).");
    } else {
      var gained = window.applyEnemyArousal(holder, lustPower, true);
      holder.anger = Math.clamp(Math.round(holder.anger - 6), 0, 100);
      sv.arousal = Math.clamp(Math.round(sv.arousal + Math.max(2, 7 - ctx.willArousalResist)), 0, ctx.maxArousal);
      ctx.log.push("[" + slot.name + "] You actively tease " + holder.name + " (+" + gained + "% Enemy Lust).");
    }
  }
  else if (command === "part_submit") {
    c.submissiveActs += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 1), 0, 100);
    window.awardCombatPillarXP("mind", 2);
    var subLust = window.applyEnemyArousal(holder, 10 + ctx.influence, true);
    holder.anger = Math.clamp(Math.round(holder.anger - 8), 0, 100);
    sv.pain = Math.max(0, Math.round(sv.pain - 4));
    var selfRise = Math.max(3, 10 - ctx.willArousalResist);
    if (isMindBroken) selfRise *= 2;
    sv.arousal = Math.clamp(Math.round(sv.arousal + selfRise), 0, ctx.maxArousal);
    ctx.log.push("[" + slot.name + "] You relax and yield to " + holder.name + " (+" + subLust + "% Enemy Lust, +" + selfRise + "% Arousal).");
  }
};

/* =========================================================================
   MAIN COMBAT TURN PROCESSOR (Phase 1 KP + Phase 2 DoL Multi-Part Queue)
   ========================================================================= */
window.processCombatTurn = function(command, extraArg) {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome) return;

  window.ensureCombatStats();
  if (!sv.clothes) window.restoreClothes();
  window.syncCombatTarget(c);

  var maxArousal = Math.round(sv.maxArousal || 100);
  var lewdTier = window.getLewdActionTier();
  var e = c.enemy;
  var log = [];
  c.evading = false;

  /* Reset per-turn slot shields */
  window.BODY_SLOT_KEYS.forEach(function(k) {
    if (c.slots[k]) c.slots[k].shielded = false;
  });

  var might = window.getCombatStat("might");
  var grace = window.getCombatStat("grace");
  var grit = window.getCombatStat("grit");
  var influence = window.getCombatStat("influence");
  var will = window.getCombatStat("will");

  var milestoneTier = (typeof window.getHeroMilestoneTier === "function") ? window.getHeroMilestoneTier() : 0;

  var dmgReduce = Math.floor(grit / 3) + milestoneTier;
  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  for (var pkIdx = 0; pkIdx < passives.length; pkIdx++) {
    var pk = window.PerkDB && window.PerkDB[passives[pkIdx]];
    if (pk && pk.stats && pk.stats.damageReduce) dmgReduce += pk.stats.damageReduce;
  }
  var unlocked = Array.isArray(sv.unlockedSkills) ? sv.unlockedSkills : [];
  for (var skIdx = 0; skIdx < unlocked.length; skIdx++) {
    var sk = window.SkillDB && window.SkillDB[unlocked[skIdx]];
    if (sk && sk.stats && sk.stats.damageReduce) dmgReduce += sk.stats.damageReduce;
  }

  var willArousalResist = Math.floor(will / 3) + milestoneTier;
  var isExhausted = (sv.stamina <= 0);
  var isMindBroken = (sv.mana <= 0);

  var drainMult = (typeof window.getStatMult === "function") ? window.getStatMult("energyDrainMult") : 1;
  var painPenalty = (sv.pain >= 70) ? 3 : (sv.pain >= 35 ? 1 : 0);
  var isMagicFinish = ["arcane_bolt", "blood_lash", "dawn_smite"].includes(command);

  /* Passive Aura: Avatar of Temptation */
  if (window.hasSkill("lst_t3_shameless") && e.attraction > 0 && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    e.guard = Math.max(0, Math.round(e.guard - 12));
    log.push("👑 Your shameless aura drains " + e.name + "'s composure (-12 Stamina).");
  }

  /* =====================================================================
     1. PLAYER ACTION RESOLUTION
     ===================================================================== */
  if (command === "stunned" || c.stunned > 0) {
    if (c.stunned > 0) c.stunned -= 1;
    log.push("Aftershocks of climax tremble through your limbs, leaving you defenseless this turn.");
  }
  /* ---------------------------------------------------------------------
     PHASE 1: KARRYN'S PRISON TACTICAL STANCE (3 TABS)
     --------------------------------------------------------------------- */
  else if (c.range === "distant") {
    if (command === "heavy_strike") {
      if (isExhausted) {
        log.push("⚠️ Exhausted (0 Stamina)! Your swing lacks force and deals minimal damage.");
      }
      var bonusDmg = window.hasSkill("bdy_t1_atk") ? 4 : 0;
      var crit = (!isExhausted && window.hasSkill("bdy_t2_war") && Math.random() < 0.25);
      var dmg = isExhausted
        ? Math.max(2, Math.floor(might * 0.8))
        : Math.max(5, (might * 2) + bonusDmg + Math.floor(Math.random() * 6) - painPenalty);
      if (crit) {
        dmg = Math.round(dmg * 1.5);
        sv.stats.combat.criticalHits += 1;
      }
      var stamDrain = isExhausted ? 5 : (14 + might);
      e.hp = Math.max(0, Math.round(e.hp - dmg));
      e.guard = Math.max(0, Math.round(e.guard - stamDrain));
      e.anger = Math.clamp(Math.round(e.anger + 10), 0, 100);
      sv.stamina = Math.max(0, Math.round(sv.stamina - (6 * drainMult)));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 3);
      log.push((crit ? "💥 CRITICAL! " : "⚔️ ") + "You strike " + e.name + " (-" + dmg + " HP, -" + stamDrain + " Stamina).");
    }
    else if (command === "feint_jab") {
      var jDmg = Math.max(2, might + Math.floor(Math.random() * 4) - (isExhausted ? 2 : 0));
      var jStam = isExhausted ? 10 : (22 + grace * 2);
      e.hp = Math.max(0, Math.round(e.hp - jDmg));
      e.guard = Math.max(0, Math.round(e.guard - jStam));
      if (!isExhausted) c.evading = true;
      sv.stamina = Math.max(0, Math.round(sv.stamina - (4 * drainMult)));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 4);
      log.push("🗡️ Quick feint against " + e.name + " (-" + jDmg + " HP, -" + jStam + " Stamina" + (!isExhausted ? ", +Evasion" : "") + ").");
    }
    else if (command === "evade") {
      if (!isExhausted) c.evading = true;
      var stamRec = 14 + grit;
      sv.stamina = Math.clamp(Math.round(sv.stamina + stamRec), 0, sv.maxStamina);
      window.awardCombatPillarXP("physique", 3);
      log.push("🛡️ You raise your guard and steady your breathing (+" + stamRec + " Stamina, +Evasion).");
    }
    else if (command === "calm_mind") {
      if (sv.mana >= 12) {
        sv.mana = Math.max(0, Math.round(sv.mana - 12));
        var arousalDrop = 22 + will * 3;
        var painDrop = 10 + will;
        sv.arousal = Math.max(0, Math.round(sv.arousal - arousalDrop));
        sv.pain = Math.max(0, Math.round(sv.pain - painDrop));
        window.awardCombatPillarXP("mind", 4);
        log.push("🧘 You focus your Will, suppressing bodily heat and agony (-12 Will, -" + arousalDrop + "% Arousal, -" + painDrop + "% Pain).");
      } else {
        log.push("⚠️ Not enough Will (12 required) to steady your mind!");
      }
    }
    else if (command === "flee") {
      if (isExhausted) {
        log.push("⚠️ Your legs are too exhausted (0 Stamina) to outrun them!");
      } else {
        var fleeBonus = window.hasSkill("srv_t2_vanish") ? 5 : 0;
        if (grace + fleeBonus + Math.floor(Math.random() * 6) >= e.difficulty + 2) {
          sv.stats.combat.dodges += 1;
          window.awardCombatPillarXP("physique", 5);
          c.outcome = "escaped";
          c.outcomeText = "You outmaneuver your foes and vanish from sight before they can close in!";
          c.log = log;
          return;
        } else {
          sv.stamina = Math.max(0, Math.round(sv.stamina - 5));
          log.push("🏃 You try to break away, but " + e.name + " cuts off your escape (-5 Stamina)!");
        }
      }
    }
    else if (command === "arcane_bolt") {
      if (sv.mana >= 15) {
        sv.mana = Math.max(0, Math.round(sv.mana - 15));
        var mBonus = window.hasSkill("mnd_t1_bolt") ? 6 : 0;
        var mDmg = Math.max(7, (will * 2) + mBonus + Math.floor(Math.random() * 7));
        e.hp = Math.max(0, Math.round(e.hp - mDmg));
        e.guard = Math.max(0, Math.round(e.guard - 15));
        e.anger = Math.clamp(Math.round(e.anger + 8), 0, 100);
        sv.stats.corruption.spellsCast += 1;
        window.awardCombatPillarXP("mind", 4);
        if (window.hasSkill("mnd_t2_storm") && Math.random() < 0.30) {
          e.staggered = 1;
          log.push("⚡ Arcane Overload! Your bolt staggers " + e.name + " (-" + mDmg + " HP)!");
        } else {
          log.push("🔮 You hurl a crackling Arcane Bolt into " + e.name + " (-" + mDmg + " HP, -15 Stamina).");
        }
      }
    }
    else if (command === "charm_mist") {
      if (sv.mana >= 20) {
        sv.mana = Math.max(0, Math.round(sv.mana - 20));
        var gDrop = (window.hasSkill("mnd_t1_glam") ? 45 : 30) + will * 2;
        e.guard = Math.max(0, Math.round(e.guard - gDrop));
        e.anger = Math.clamp(Math.round(e.anger - 12), 0, 100);
        sv.stats.corruption.spellsCast += 1;
        window.awardCombatPillarXP("mind", 4);
        var baseCharmLust = window.hasSkill("mnd_t1_glam") ? 20 : 12;
        var gainedLust = window.applyEnemyArousal(e, baseCharmLust, false);
        if (e.attraction > 0) {
          log.push("🌫️ Pink glamour mist clouds " + e.name + "'s senses (-" + gDrop + " Stamina, +" + gainedLust + "% Lust).");
        } else {
          log.push("🌫️ Glamour mist drains " + e.name + "'s stamina (-" + gDrop + " Stamina), though their orientation resists the charm.");
        }
      }
    }
    else if (command === "blood_lash") {
      sv.health = Math.max(1, Math.round(sv.health - 10));
      var bDmg = Math.max(13, (will * 3) + 8);
      e.hp = Math.max(0, Math.round(e.hp - bDmg));
      e.guard = Math.max(0, Math.round(e.guard - 20));
      sv.stats.corruption.bloodMagicCast += 1;
      sv.stats.corruption.spellsCast += 1;
      sv.stats.corruption.corruptionLevel += 1;
      window.awardCombatPillarXP("mind", 6);
      log.push("💉 You slice your palm and lash " + e.name + " with boiling blood (-10 HP, -" + bDmg + " Enemy HP)!");
    }
    else if (command === "dawn_smite") {
      if (sv.mana >= 15) {
        sv.mana = Math.max(0, Math.round(sv.mana - 15));
        var hasEvilTag = Array.isArray(e.tags) && (e.tags.includes("orc") || e.tags.includes("flesh") || e.tags.includes("corrupted"));
        var vsEvil = (hasEvilTag || e.id === "orc_scout" || e.id === "corrupted_knight") ? 14 : 0;
        var sDmg = Math.max(9, might + will + 6 + vsEvil);
        e.hp = Math.max(0, Math.round(e.hp - sDmg));
        e.guard = Math.max(0, Math.round(e.guard - 25));
        window.awardCombatPillarXP("mind", 5);
        log.push("☀️ Radiant light sears " + e.name + " (-" + sDmg + " HP, -25 Stamina)!");
      }
    }
    else if (command === "flash_clothes") {
      if (sv.clothes.upper === "dressed") {
        sv.clothes.upper = "displaced";
      } else if (sv.clothes.lower === "dressed") {
        sv.clothes.lower = "displaced";
      } else if (sv.clothes.under === "dressed") {
        sv.clothes.under = "displaced";
      }
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);

      if (e.attraction > 0) {
        var gLoss = (window.hasSkill("lst_t1_exh") ? 28 : 18) + influence;
        e.guard = Math.max(0, Math.round(e.guard - gLoss));
        var lust = window.applyEnemyArousal(e, 18, false);
        log.push("👁️ You pull your clothes aside, baring skin! " + e.name + " stares hungrily (-" + gLoss + " Stamina, +" + lust + "% Lust).");
      } else {
        e.anger = Math.clamp(Math.round(e.anger + 15), 0, 100);
        log.push("👁️ You bare your skin, but " + e.name + " scowls at the provocation (+15 Anger)!");
      }
    }
    else if (command === "sultry_taunt") {
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);
      if (e.attraction > 0) {
        var tStam = 18 + influence * 2;
        e.guard = Math.max(0, Math.round(e.guard - tStam));
        e.anger = Math.clamp(Math.round(e.anger - 10), 0, 100);
        var tLust = window.applyEnemyArousal(e, 16 + influence, false);
        log.push("💋 You trace a hand down your body with an inviting smirk (-" + tStam + " Stamina, +" + tLust + "% Lust).");
      } else {
        e.anger = Math.clamp(Math.round(e.anger + 12), 0, 100);
        log.push("💋 Your seductive taunt falls flat against " + e.name + "'s preferences (+12 Anger).");
      }
    }
    else if (command === "invite_clinch") {
      window.enterClinchPhase(c, c.targetIndex, "left_arm");
      e.guard = Math.max(0, Math.round(e.guard - 25));
      e.anger = Math.clamp(Math.round(e.anger - 15), 0, 100);
      c.submissiveActs += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);
      log.push("⛓️ You lower your guard and step into " + e.name + "'s reach, shifting into a Clinch!");
    }
  }
  /* ---------------------------------------------------------------------
     PHASE 2: DEGREES OF LEWDITY MULTI-PART QUEUED EXECUTION
     --------------------------------------------------------------------- */
  else {
    var heldLimbs = 0;
    if (c.slots.left_arm.grabbedBy !== null) heldLimbs++;
    if (c.slots.right_arm.grabbedBy !== null) heldLimbs++;
    if (c.slots.legs.grabbedBy !== null) heldLimbs++;

    if (command === "break_clinch") {
      var anyPen = ["penis", "vagina", "anus"].some(function(zk) {
        return c.slots[zk] && c.slots[zk].enabled && c.slots[zk].state === "penetrated";
      });
      if (isExhausted) {
        log.push("⚠️ You have 0 Stamina and cannot push yourself up!");
      } else if (heldLimbs > 0 || anyPen) {
        log.push("⚠️ You cannot break free while your limbs or lower body are still pinned!");
      } else {
        var escRoll = grace + Math.floor(Math.random() * 6) - painPenalty;
        sv.stamina = Math.max(0, Math.round(sv.stamina - 6));
        if (escRoll >= e.difficulty) {
          window.clearAllClinchSlots(c);
          c.range = "distant";
          sv.stats.combat.dodges += 1;
          window.awardCombatPillarXP("physique", 5);
          log.push("💨 You shove back and leap out of the clinch, restoring tactical distance!");
        } else {
          log.push("You try to scramble back, but " + e.name + " blocks your retreat!");
        }
      }
    }
    else if (command === "clinch_calm") {
      if (sv.mana >= 12) {
        sv.mana = Math.max(0, Math.round(sv.mana - 12));
        var cDrop = 20 + will * 3;
        sv.arousal = Math.max(0, Math.round(sv.arousal - cDrop));
        sv.pain = Math.max(0, Math.round(sv.pain - 8));
        log.push("🧘 Amid the struggle, you center your Will (-12 Will, -" + cDrop + "% Arousal).");
      } else {
        log.push("⚠️ Not enough Will (12 required)!");
      }
    }
    else if (command === "scream_help") {
      c.screamProgress = Math.clamp(Math.round((c.screamProgress || 0) + 35), 0, 100);
      e.anger = Math.clamp(Math.round(e.anger + 10), 0, 100);
      log.push("🗣️ You cry out loudly for the Town Watch! (" + c.screamProgress + "% Guard Alert)");
    }
    else if (command === "execute_clinch") {
      var q = c.queuedActions || {};
      var execCtx = {
        might: might,
        grace: grace,
        influence: influence,
        willArousalResist: willArousalResist,
        drainMult: drainMult,
        painPenalty: painPenalty,
        lewdTier: lewdTier,
        maxArousal: maxArousal,
        log: log
      };
      var actedAny = false;
      for (var kIdx = 0; kIdx < window.BODY_SLOT_KEYS.length; kIdx++) {
        var skKey = window.BODY_SLOT_KEYS[kIdx];
        if (q[skKey] && c.slots[skKey] && c.slots[skKey].enabled) {
          actedAny = true;
          window.executeSinglePartAction(c, skKey, q[skKey], execCtx);
        }
      }
      if (!actedAny) {
        log.push("You hold your breath and brace yourself as the struggle continues.");
      }
    }
  }

  /* =====================================================================
     2. CHECK ENEMY DEFEATS (HP <= 0 OR LUST >= 100%)
     ===================================================================== */
  for (var idx = 0; idx < c.enemies.length; idx++) {
    var foe = c.enemies[idx];
    if (!foe._countedDefeat && (foe.hp <= 0 || foe.arousal >= 100)) {
      foe._countedDefeat = true;
      sv.money = Math.round((sv.money || 0) + foe.lootCoins);
      window.releaseEnemySlots(c, idx);

      if (foe.arousal >= 100 && foe.hp > 0) {
        foe.lustStunned = true;
        sv.stats.adult.sexCount += 1;
        sv.lewdness = Math.clamp(Math.round(sv.lewdness + 3), 0, 100);
        if (c.submissiveActs >= c.dominantActs) {
          sv.stats.adult.submissionCount += 1;
        } else {
          sv.stats.adult.dominationCount += 1;
        }
        var hadPen = ["vagina", "anus"].some(function(zk) {
          return c.slots[zk] && c.slots[zk].enabled && c.slots[zk].state === "penetrated";
        });
        if (foe.gender !== "female" && hadPen) {
          sv.stats.adult.creampiesReceived += 1;
          log.push("💦 " + foe.name + " shudders violently, climaxes deep inside you, and collapses in a daze!");
        } else {
          log.push("💦 " + foe.name + " groans uncontrollably, hits climax, and drops out of the fight (LUST-STUNNED)!");
        }
      } else {
        sv.stats.combat.kills += 1;
        log.push("💀 " + foe.name + " collapses onto the ground, defeated!");
      }
    }
  }

  var remaining = c.enemies.filter(function(foe) { return !window.isEnemyDefeated(foe); });
  if (remaining.length === 0) {
    window.clearAllClinchSlots(c);
    sv.stats.combat.combatsWon += 1;
    var anyLustWin = c.enemies.some(function(foe) { return foe.lustStunned; });
    if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
      sv.regionThreat[c.zone] = Math.clamp(Math.round(sv.regionThreat[c.zone] + (anyLustWin ? 3 : 5)), 0, 100);
    }

    var totalCoins = 0;
    var totalBaseXp = 0;
    var maxEnemyLv = 1;
    for (var j = 0; j < c.enemies.length; j++) {
      totalCoins += c.enemies[j].lootCoins;
      totalBaseXp += c.enemies[j].baseXp;
      if (c.enemies[j].level > maxEnemyLv) maxEnemyLv = c.enemies[j].level;
    }

    var winPillar = (anyLustWin || isMagicFinish) ? "mind" : "physique";
    var scaledWinXp = (typeof window.calcScaledCombatXP === "function")
      ? window.calcScaledCombatXP(totalBaseXp, maxEnemyLv)
      : totalBaseXp;
    var gainedWinXp = window.awardCombatPillarXP(winPillar, scaledWinXp);
    var pillarLabel = (winPillar === "mind") ? "Mind XP" : "Physique XP";

    c.outcome = anyLustWin ? "npc_climax" : "victory";
    c.outcomeText = "All opponents are incapacitated! You recover " + Math.round(totalCoins) + " coins and +" + gainedWinXp + " " + pillarLabel + ".";
    c.log = log;
    return;
  }

  window.syncCombatTarget(c);

  if (c.inTown && c.screamProgress >= 100) {
    window.clearAllClinchSlots(c);
    c.outcome = "rescued";
    c.outcomeText = "Town Watchmen round the corner with raised halberds! Your attackers curse and scatter into the alleys.";
    c.log = log;
    return;
  }

  /* =====================================================================
     3. ENEMY AI TURN (MULTI-ENEMY COORDINATION)
     ===================================================================== */
  for (var aiIdx = 0; aiIdx < c.enemies.length; aiIdx++) {
    var aiFoe = c.enemies[aiIdx];
    if (window.isEnemyDefeated(aiFoe)) continue;

    if (aiFoe.staggered > 0) {
      aiFoe.staggered -= 1;
      log.push("💫 " + aiFoe.name + " reels from your strike and recovers their balance.");
      continue;
    }

    /* --- PHASE 1 AI (DISTANT) --- */
    if (c.range === "distant") {
      if (c.evading && !isExhausted && Math.random() < (0.45 + grace * 0.03)) {
        sv.stats.combat.dodges += 1;
        window.awardCombatPillarXP("physique", 2);
        log.push("💨 You sidestep " + aiFoe.name + "'s attack!");
        continue;
      }

      /* Clinch ONLY happens when player is weakened/exhausted, heavily aroused, or enemy is aroused & closing in */
      var playerWeakened = (sv.stamina <= 25 || sv.health <= Math.round(sv.maxHealth * 0.30));
      var playerAroused = (sv.arousal >= 50);
      var enemyHornyAndClose = (aiFoe.arousal >= 50 && (aiFoe.guard <= Math.round(aiFoe.maxGuard * 0.5) || aiFoe.anger < 40));
      var wantsGrapple = (aiFoe.intent !== "lethal" || aiFoe.arousal >= 50) &&
                         (playerWeakened || playerAroused || enemyHornyAndClose);

      if (wantsGrapple && Math.random() < (playerWeakened ? 0.75 : 0.45)) {
        var entryLimb = !c.slots.left_arm.grabbedBy ? "left_arm" : (!c.slots.right_arm.grabbedBy ? "right_arm" : "legs");
        window.enterClinchPhase(c, aiIdx, entryLimb);
        log.push("⛓️ " + aiFoe.name + " lunges inside your guard, seizing your " + c.slots[entryLimb].name.toLowerCase() + " and dragging you into a Clinch!");
      } else {
        var nonLethalCap = (aiFoe.intent !== "lethal" && sv.health <= Math.round(sv.maxHealth * 0.25));
        var rDmg = Math.max(1, Math.round((8 + Math.floor(Math.random() * 6)) * aiFoe.roughness * (aiFoe.dmgMult || 1)) - dmgReduce);
        if (nonLethalCap) {
          rDmg = Math.min(rDmg, Math.max(0, sv.health - 5));
          sv.stamina = Math.max(0, Math.round(sv.stamina - 14));
          log.push("🔨 " + aiFoe.name + " strikes to subdue you rather than kill (-" + rDmg + " HP, -14 Stamina)!");
        } else {
          sv.health = Math.max(0, Math.round(sv.health - rDmg));
          log.push("⚔️ " + aiFoe.name + " slashes at you (-" + rDmg + " HP, +Pain)!");
        }
        sv.pain = Math.clamp(Math.round(sv.pain + (10 * aiFoe.roughness)), 0, 100);
        sv.stats.combat.hitsTaken += 1;
        sv.stats.combat.damageTaken += rDmg;
        if (window.hasSkill("lst_t2_maso")) {
          sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
          sv.arousal = Math.clamp(Math.round(sv.arousal + 10), 0, maxArousal);
        }
      }
    }
    /* --- PHASE 2 AI (8-SLOT GROUP CLINCH) --- */
    else {
      if (aiFoe.intent === "lethal" && aiFoe.anger >= 75 && Math.random() < 0.45) {
        var cRaw = Math.round((7 + Math.floor(Math.random() * 5)) * aiFoe.roughness * (aiFoe.dmgMult || 1));
        var cFinal = Math.max(1, cRaw - dmgReduce);
        sv.health = Math.max(0, Math.round(sv.health - cFinal));
        sv.pain = Math.clamp(Math.round(sv.pain + 10), 0, 100);
        if (window.hasSkill("lst_t2_maso")) {
          sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
          sv.arousal = Math.clamp(Math.round(sv.arousal + 10), 0, maxArousal);
        }
        log.push("⚔️ Enraged, " + aiFoe.name + " batters you brutally (-" + cFinal + " HP, +Pain)!");
        continue;
      }

      var occupiedCount = window.countEnemyOccupiedSlots(c, aiIdx);

      /* Priority 1: Pin free control limbs (left_arm, right_arm, legs) */
      if (occupiedCount < 2) {
        var freeControl = ["left_arm", "right_arm", "legs"].filter(function(lk) {
          return c.slots[lk] && c.slots[lk].enabled && c.slots[lk].grabbedBy === null;
        });
        if (freeControl.length > 0 && Math.random() < 0.55) {
          var pickLimb = freeControl[0];
          c.slots[pickLimb].grabbedBy = aiIdx;
          c.slots[pickLimb].state = "held";
          log.push("🔒 " + aiFoe.name + " pins your " + c.slots[pickLimb].name.toLowerCase() + " in an iron grip!");
          continue;
        }
      }

      /* Priority 2: Displace / Strip clothing layers */
      var lowerShielded = (c.slots.penis.shielded || c.slots.vagina.shielded || c.slots.anus.shielded);
      if (sv.clothes.upper === "dressed" && Math.random() < (c.slots.chest.shielded ? 0.25 : 0.65)) {
        sv.clothes.upper = "displaced";
        log.push("👕 " + aiFoe.name + " yanks your upper clothes aside, baring your chest!");
        continue;
      }
      if (sv.clothes.lower === "dressed" && Math.random() < (lowerShielded ? 0.25 : 0.65)) {
        sv.clothes.lower = "displaced";
        log.push("👖 " + aiFoe.name + " tugs your lower clothes down past your hips!");
        continue;
      }
      if (sv.clothes.lower === "displaced" && sv.clothes.under === "dressed" && Math.random() < (lowerShielded ? 0.25 : 0.65)) {
        sv.clothes.under = "displaced";
        log.push("🩲 " + aiFoe.name + " pulls your underwear aside, leaving your groin and rear exposed!");
        continue;
      }

      /* Priority 3: Engage Vulnerable Slots (chest, mouth, penis, vagina, anus) */
      var targetSlot = null;
      var slotOrder = ["vagina", "penis", "anus", "chest", "mouth"];
      if (Array.isArray(aiFoe.preferredSlots)) {
        var mapped = aiFoe.preferredSlots.map(function(pk) {
          if (pk === "breasts") return "chest";
          if (pk === "anal") return "anus";
          return pk;
        }).filter(function(pk) { return slotOrder.includes(pk); });
        slotOrder.forEach(function(sk) { if (!mapped.includes(sk)) mapped.push(sk); });
        slotOrder = mapped;
      }

      slotOrder.forEach(function(vk) {
        if (!targetSlot && c.slots[vk] && c.slots[vk].enabled && c.slots[vk].grabbedBy === aiIdx) {
          targetSlot = c.slots[vk];
        }
      });

      if (!targetSlot && occupiedCount < 2) {
        var candidates = slotOrder.filter(function(vk) {
          var s = c.slots[vk];
          if (!s || !s.enabled || s.grabbedBy !== null) return false;
          if (window.isSlotCoveredByClothes(vk)) return false;
          if ((vk === "penis" || vk === "vagina" || vk === "anus") && aiFoe.attraction <= 0) return false;
          return true;
        });
        if (candidates.length > 0) {
          targetSlot = c.slots[candidates[0]];
          targetSlot.grabbedBy = aiIdx;
        }
      }

      if (targetSlot) {
        var baseRise = targetSlot.shielded ? 7 : 13;
        if (window.hasSkill("sol_t1_will")) baseRise = Math.round(baseRise * 0.75);
        baseRise = Math.max(3, Math.round(baseRise - willArousalResist));
        if (isMindBroken) baseRise *= 2;

        sv.arousal = Math.clamp(Math.round(sv.arousal + baseRise), 0, maxArousal);
        var eLust = window.applyEnemyArousal(aiFoe, aiFoe.lustGain + 4, true);

        if (targetSlot.key === "mouth") {
          targetSlot.state = "kissed";
          log.push("👄 " + aiFoe.name + " forces a heated kiss onto your lips (+" + baseRise + "% Arousal, +" + eLust + "% Enemy Lust).");
        } else if (targetSlot.key === "chest") {
          targetSlot.state = "groped";
          log.push("🤲 " + aiFoe.name + " kneads and teases your bare chest (+" + baseRise + "% Arousal, +" + eLust + "% Enemy Lust).");
        } else {
          if (targetSlot.state !== "penetrated" && aiFoe.arousal >= 35 && !targetSlot.shielded) {
            targetSlot.state = "penetrated";
            var entryPain = (aiFoe.gender !== "female" && targetSlot.key !== "penis") ? Math.round(9 * aiFoe.roughness) : 0;
            sv.pain = Math.clamp(Math.round(sv.pain + entryPain), 0, 100);
            if (targetSlot.key === "penis" || aiFoe.gender === "female") {
              log.push("🔥 " + aiFoe.name + " mounts and engulfs your " + targetSlot.name.toLowerCase() + "! (+" + baseRise + "% Arousal, +" + eLust + "% Enemy Lust)");
            } else {
              log.push("🔥 " + aiFoe.name + " presses forward and penetrates your " + targetSlot.name.toLowerCase() + "! (+" + baseRise + "% Arousal, +" + entryPain + "% Pain)");
            }
          } else if (targetSlot.state === "penetrated") {
            var thrustPain = (aiFoe.anger >= 55 && targetSlot.key !== "penis") ? Math.round(6 * aiFoe.roughness) : 0;
            sv.pain = Math.clamp(Math.round(sv.pain + thrustPain), 0, 100);
            log.push("🔥 " + aiFoe.name + " thrusts relentlessly against your " + targetSlot.name.toLowerCase() + " (+" + baseRise + "% Arousal, +" + eLust + "% Enemy Lust).");
          } else {
            targetSlot.state = "groped";
            log.push("🖐️ " + aiFoe.name + " strokes and stimulates your exposed " + targetSlot.name.toLowerCase() + " (+" + baseRise + "% Arousal, +" + eLust + "% Enemy Lust).");
          }
        }
      } else {
        var crowdArousal = Math.max(2, Math.round(6 - willArousalResist));
        sv.arousal = Math.clamp(Math.round(sv.arousal + crowdArousal), 0, maxArousal);
        log.push("👥 " + aiFoe.name + " presses in close, keeping you surrounded (+" + crowdArousal + "% Arousal).");
      }
    }
  }

  /* =====================================================================
     4. ORGASM, DEATH & HARDCORE DEFEAT CHECKS
     ===================================================================== */
  if (sv.arousal >= maxArousal) {
    sv.arousal = 25;
    sv.stats.adult.orgasmCount += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 4), 0, 100);
    window.awardCombatPillarXP("mind", 4);

    for (var m = 0; m < c.enemies.length; m++) {
      if (!window.isEnemyDefeated(c.enemies[m])) {
        c.enemies[m].arousal = Math.clamp(Math.round(c.enemies[m].arousal + 14), 0, 100);
      }
    }

    if (window.hasSkill("lst_t3_resilient")) {
      sv.mana = Math.clamp(Math.round(sv.mana + 25), 0, sv.maxMana);
      sv.health = Math.clamp(Math.round(sv.health + 15), 0, sv.maxHealth);
      log.push("♾️ Endless Stamina! You climax in a wave of dark euphoria without losing focus (+1 Orgasm, +25 Will, +15 HP)!");
    } else {
      sv.stamina = Math.max(0, Math.round(sv.stamina - 18));
      sv.mana = Math.max(0, Math.round(sv.mana - 12));
      c.stunned = 1;
      log.push("🔥 Overwhelmed by stimulation, you climax involuntarily! (-18 Stamina, -12 Will, Stunned 1 turn).");
    }
  }

  if (sv.health <= 0) {
    window.clearAllClinchSlots(c);
    window.resolveHardcoreDefeat(c, log, true);
    return;
  }

  if ((sv.stamina <= 0 && sv.mana <= 0) || (sv.stamina <= 0 && sv.pain >= 85)) {
    window.clearAllClinchSlots(c);
    window.resolveHardcoreDefeat(c, log, false);
    return;
  }

  c.turn += 1;
  c.log = log;
};
