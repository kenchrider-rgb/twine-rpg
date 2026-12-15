if (!Math.clamp) {
  Math.clamp = function(val, min, max) {
    return Math.min(Math.max(val, min), max);
  };
}

window.SLOT_KEYS = ["rightHand", "leftHand", "mouth", "breasts", "vagina", "anal", "legs"];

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

window.ensureCombatStats = function() {
  var sv = State.variables;
  if (!sv.stats) sv.stats = {};
  if (!sv.stats.combat) sv.stats.combat = {};
  if (!sv.stats.adult) sv.stats.adult = {};
  if (!sv.stats.corruption) sv.stats.corruption = {};
  if (!sv.stats.trauma) sv.stats.trauma = {};
  if (!sv.stats.morality) sv.stats.morality = {};

  var defaults = {
    combat: ["combatsWon", "kills", "criticalHits", "attacksMade", "dodges", "hitsTaken", "damageTaken", "grapplesEscaped"],
    adult: ["seductionsUsed", "orgasmCount", "sexCount", "submissionCount", "dominationCount", "creampiesReceived", "lewdActionsUsed"],
    corruption: ["spellsCast", "bloodMagicCast", "corruptionLevel"],
    trauma: ["nearDeathEvents"],
    morality: ["sanityLossEvents"]
  };

  Object.keys(defaults).forEach(function(cat) {
    defaults[cat].forEach(function(key) {
      if (typeof sv.stats[cat][key] !== "number") sv.stats[cat][key] = 0;
    });
  });

  if (typeof window.ensureBodyMastery === "function") {
    window.ensureBodyMastery();
  }
};

window.calcAttraction = function(enemy) {
  var sv = State.variables;
  var b = sv.body || { vagina: true, breasts: "medium", anus: true, penis: false };
  var hasBreasts = Boolean(b.breasts && b.breasts !== "flat" && b.breasts !== "none");
  var hasFemTraits = Boolean(b.vagina || hasBreasts || sv.gender === "Female" || sv.gender === "Futanari");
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

/* Corruption & Mastery Gate: Unlocks conscious lewd slot usage progressively */
window.canUseLewdSlotActions = function(slotKey) {
  var sv = State.variables;
  if ((sv.lewdness || 0) >= 20) return true;
  if (sv.stats && sv.stats.corruption && (sv.stats.corruption.corruptionLevel || 0) >= 10) return true;
  if (window.hasSkill("lst_t1_sed")) return true;

  if (slotKey && sv.bodyMastery) {
    var track = (slotKey === "leftHand" || slotKey === "rightHand") ? "hands" : slotKey;
    if (sv.bodyMastery[track] && sv.bodyMastery[track].level >= 2) return true;
  }
  return false;
};

window.isEnemyActive = function(e) {
  return Boolean(e && e.hp > 0 && e.arousal < 100);
};

window.getFirstActiveEnemyIdx = function(c) {
  for (var i = 0; i < c.enemies.length; i++) {
    if (window.isEnemyActive(c.enemies[i])) return i;
  }
  return 0;
};

window.countOccupiedSlots = function(c) {
  var count = 0;
  window.SLOT_KEYS.forEach(function(k) {
    if (c.slots[k] && c.slots[k].occupiedBy !== null) count += 1;
  });
  return count;
};

window.freeEnemySlots = function(c, enemyIdx) {
  window.SLOT_KEYS.forEach(function(k) {
    if (c.slots[k] && c.slots[k].occupiedBy === enemyIdx) {
      c.slots[k].occupiedBy = null;
      c.slots[k].state = "free";
    }
  });
};

window.updateCombatPose = function(c) {
  if (c.phase === "stance") {
    c.pose = "standing";
    return;
  }
  var occ = window.countOccupiedSlots(c);
  if (c.slots.legs.occupiedBy !== null || occ >= 3) {
    c.pose = "pinned";
  } else {
    c.pose = "kneeling";
  }
};

window.syncDefaultActions = function(c) {
  var sv = State.variables;
  if (!window.isEnemyActive(c.enemies[c.targetIdx])) {
    c.targetIdx = window.getFirstActiveEnemyIdx(c);
  }

  ["rightHand", "leftHand"].forEach(function(hKey) {
    var s = c.slots[hKey];
    var buff = (typeof window.getBodySlotBuff === "function") ? window.getBodySlotBuff(hKey) : { disabled: false };
    if (buff.disabled) {
      s.action = "disabled";
    } else if (s.occupiedBy === null) {
      var validFree = ["strike", "caress", "fix_clothes", "cover", "point_blank_bolt"];
      if (!validFree.includes(s.action)) s.action = "strike";
      if (s.action === "point_blank_bolt" && (sv.mana || 0) < 15) s.action = "strike";
      if (s.action === "caress" && !window.canUseLewdSlotActions(hKey)) s.action = "strike";
    } else {
      var validOcc = ["struggle", "caress", "endure"];
      if (!validOcc.includes(s.action)) s.action = "struggle";
      if (s.action === "caress" && !window.canUseLewdSlotActions(hKey)) s.action = "struggle";
    }
  });

  /* Mouth */
  var m = c.slots.mouth;
  if (m.occupiedBy === null) {
    if (!["soothe", "scream", "bite", "kiss", "siphon_kiss"].includes(m.action)) m.action = "soothe";
    if ((m.action === "kiss" || m.action === "siphon_kiss") && !window.canUseLewdSlotActions("mouth")) m.action = "soothe";
  } else if (m.state === "covered") {
    if (!["struggle", "bite"].includes(m.action)) m.action = "struggle";
  } else {
    if (!["pull_away", "service", "siphon_kiss"].includes(m.action)) m.action = "pull_away";
    if ((m.action === "service" || m.action === "siphon_kiss") && !window.canUseLewdSlotActions("mouth")) m.action = "pull_away";
  }

  /* Breasts */
  var b = c.slots.breasts;
  if (b.occupiedBy === null) {
    if (!["endure", "press_chest"].includes(b.action)) b.action = "endure";
    if (b.action === "press_chest" && !window.canUseLewdSlotActions("breasts")) b.action = "endure";
  } else {
    if (!["struggle", "milk_tease", "endure"].includes(b.action)) b.action = "struggle";
    if (b.action === "milk_tease" && !window.canUseLewdSlotActions("breasts")) b.action = "struggle";
  }

  /* Vagina */
  var v = c.slots.vagina;
  if (v.occupiedBy === null) {
    if (!["endure", "grind"].includes(v.action)) v.action = "endure";
    if (v.action === "grind" && !window.canUseLewdSlotActions("vagina")) v.action = "endure";
  } else {
    if (!["pull_off", "squeeze_vagina", "serpent_rhythm", "endure"].includes(v.action)) v.action = "pull_off";
    if (["squeeze_vagina", "serpent_rhythm"].includes(v.action) && !window.canUseLewdSlotActions("vagina")) v.action = "pull_off";
  }

  /* Anal */
  var a = c.slots.anal;
  if (a.occupiedBy === null) {
    if (!["endure"].includes(a.action)) a.action = "endure";
  } else {
    if (!["pull_off", "squeeze_anal", "endure"].includes(a.action)) a.action = "pull_off";
    if (a.action === "squeeze_anal" && !window.canUseLewdSlotActions("anal")) a.action = "pull_off";
  }

  /* Legs */
  var l = c.slots.legs;
  if (l.occupiedBy === null) {
    if (!["kick", "entwine_legs", "escape"].includes(l.action)) l.action = "kick";
    if (l.action === "entwine_legs" && !window.canUseLewdSlotActions("legs")) l.action = "kick";
  } else {
    if (!["struggle", "leg_lock", "endure"].includes(l.action)) l.action = "struggle";
    if (l.action === "leg_lock" && !window.canUseLewdSlotActions("legs")) l.action = "struggle";
  }
};

/* Accepts single enemyId string OR array of 1..3 enemyIds */
window.startEncounter = function(enemyIds, returnPassage, inTown, zoneOverride) {
  var sv = State.variables;
  window.ensureCombatStats();
  if (!sv.clothes) window.restoreClothes();

  var idList = Array.isArray(enemyIds) ? enemyIds.slice(0, 3) : [enemyIds || "cutthroat"];
  if (idList.length === 0) idList = ["cutthroat"];

  var firstTpl = (window.EnemyDB && (window.EnemyDB[idList[0]] || window.EnemyDB["cutthroat"])) || {
    zone: "town", isBoss: false
  };
  var zone = zoneOverride || firstTpl.zone || (inTown ? "town" : "forest");
  if (!sv.regionThreat) sv.regionThreat = { town: 0, forest: 0, ruins: 0 };
  var threat = sv.regionThreat[zone] || 0;

  var tier = (threat >= 71) ? 2 : (threat >= 31 ? 1 : 0);
  var prefix = (tier === 2) ? "Elite " : (tier === 1 ? "Veteran " : "");
  var hpMult = (tier === 2) ? 1.6 : (tier === 1 ? 1.25 : 1.0);
  var dmgMult = (tier === 2) ? 1.35 : (tier === 1 ? 1.15 : 1.0);
  var lvlBonus = (tier === 2) ? 4 : (tier === 1 ? 2 : 0);
  var xpMult = (tier === 2) ? 1.75 : (tier === 1 ? 1.3 : 1.0);
  var lootMult = (tier === 2) ? 2.0 : (tier === 1 ? 1.4 : 1.0);

  var heroLv = (typeof window.getHeroLevel === "function") ? window.getHeroLevel() : 1;
  var milestoneTier = (typeof window.getHeroMilestoneTier === "function") ? window.getHeroMilestoneTier() : 0;
  var milestoneLootMult = 1 + (milestoneTier * 0.10);

  var nameCounts = {};
  var enemies = [];
  var hasBoss = false;
  var maxEnemyLv = 1;

  for (var i = 0; i < idList.length; i++) {
    var eid = idList[i];
    var tpl = (window.EnemyDB && (window.EnemyDB[eid] || window.EnemyDB["cutthroat"])) || {
      name: "Alley Cutthroat",
      desc: "A street thug with a dagger.",
      gender: "male",
      orientation: "straight",
      tags: ["human"],
      preferredSlots: ["leftHand", "rightHand", "vagina", "mouth"],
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

    var finalLevel = (tpl.level || 1) + lvlBonus;
    if (finalLevel > maxEnemyLv) maxEnemyLv = finalLevel;
    if (tpl.isBoss) hasBoss = true;

    var baseName = prefix + tpl.name;
    nameCounts[baseName] = (nameCounts[baseName] || 0) + 1;

    enemies.push({
      id: eid,
      rawName: baseName,
      name: baseName,
      desc: tpl.desc,
      gender: tpl.gender,
      orientation: tpl.orientation,
      tags: Array.isArray(tpl.tags) ? tpl.tags.slice() : ["human"],
      preferredSlots: Array.isArray(tpl.preferredSlots) ? tpl.preferredSlots.slice() : ["leftHand", "rightHand", "legs", "breasts", "mouth", "vagina", "anal"],
      level: finalLevel,
      tier: tier,
      baseXp: Math.round((tpl.baseXp || 40) * xpMult),
      dmgMult: dmgMult,
      hp: Math.round(tpl.maxHp * hpMult),
      maxHp: Math.round(tpl.maxHp * hpMult),
      guard: tpl.maxGuard,
      maxGuard: tpl.maxGuard,
      arousal: 5,
      anger: tpl.anger,
      lustGain: tpl.lustGain,
      roughness: tpl.roughness,
      difficulty: tpl.difficulty + tier,
      lootCoins: Math.round(tpl.lootCoins * lootMult * milestoneLootMult),
      attraction: window.calcAttraction(tpl),
      staggered: 0
    });
  }

  /* Number duplicate names (#1, #2, #3) */
  var seenNames = {};
  enemies.forEach(function(en) {
    if (nameCounts[en.rawName] > 1) {
      seenNames[en.rawName] = (seenNames[en.rawName] || 0) + 1;
      en.name = en.rawName + " #" + seenNames[en.rawName];
    }
  });

  var grit = window.getCombatStat("grit");
  var grace = window.getCombatStat("grace");
  var maxPlayerGuard = 40 + (grit * 8) + (grace * 4) + (milestoneTier * 10);
  var canQuickDispatch = !hasBoss && ((heroLv - maxEnemyLv) >= 3);

  var introLog = (enemies.length === 1)
    ? (enemies[0].name + " (Lv." + enemies[0].level + ") steps into your path, weapon ready!")
    : ("⚔️ " + enemies.length + " foes corner you at once: " + enemies.map(function(x) { return x.name + " (Lv." + x.level + ")"; }).join(", ") + "!");

  sv.inCombat = true;
  sv.combat = {
    returnPassage: returnPassage || "Town_Square",
    inTown: !!inTown,
    zone: zone,
    phase: "stance",     /* "stance" | "grapple" */
    pose: "standing",    /* "standing" | "kneeling" | "pinned" (for pixel-art layer) */
    turn: 1,
    targetIdx: 0,
    outcome: null,
    outcomeText: "",
    canQuickDispatch: canQuickDispatch,
    playerGuard: maxPlayerGuard,
    playerMaxGuard: maxPlayerGuard,
    submissiveActs: 0,
    dominantActs: 0,
    evading: false,
    stunned: 0,
    screamProgress: 0,
    enemies: enemies,
    slots: {
      rightHand: { occupiedBy: null, state: "free", action: "strike" },
      leftHand:  { occupiedBy: null, state: "free", action: "strike" },
      mouth:     { occupiedBy: null, state: "free", action: "soothe" },
      breasts:   { occupiedBy: null, state: "free", action: "endure" },
      vagina:    { occupiedBy: null, state: "free", action: "endure" },
      anal:      { occupiedBy: null, state: "free", action: "endure" },
      legs:      { occupiedBy: null, state: "free", action: "kick" }
    },
    log: [introLog]
  };
};

window.quickDispatchEncounter = function() {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome || !c.canQuickDispatch) return;

  window.ensureCombatStats();
  var grit = window.getCombatStat("grit");
  var stamCost = ((grit >= 6) ? 4 : 8) * c.enemies.length;
  sv.stamina = Math.max(0, (sv.stamina || 0) - stamCost);

  var totalCoins = 0;
  var totalXp = 0;
  c.enemies.forEach(function(e) {
    totalCoins += e.lootCoins;
    sv.stats.combat.kills += 1;
    var scaled = (typeof window.calcScaledCombatXP === "function")
      ? window.calcScaledCombatXP(e.baseXp, e.level)
      : Math.max(1, Math.round(e.baseXp * 0.20));
    totalXp += window.gainPillarXP("physique", scaled);
  });

  sv.money = (sv.money || 0) + totalCoins;
  sv.stats.combat.combatsWon += 1;
  if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
    sv.regionThreat[c.zone] = Math.clamp(sv.regionThreat[c.zone] + (3 * c.enemies.length), 0, 100);
  }

  c.outcome = "victory";
  c.outcomeText = "Overwhelmingly outmatched, your foes fall in seconds. Recovered " + totalCoins + " coins and +" + totalXp + " Physique XP.";
  c.log = ["⚡ Quick Dispatch: You dismantle all " + c.enemies.length + " enemies effortlessly (-" + stamCost + " Stamina)."];
};

window.endEncounter = function() {
  var sv = State.variables;
  sv.inCombat = false;
  sv.combat = null;
  if (typeof window.checkPassives === "function") {
    window.checkPassives();
  }
};

window.applyEnemyArousal = function(e, baseLust, isPhysicalContact) {
  var sv = State.variables;
  var att = (e.attraction !== undefined) ? e.attraction : window.calcAttraction(e);
  if (att <= 0 && !isPhysicalContact) return 0;

  var attMult = (att > 0) ? att : 0.25;
  var guardFactor = (e.guard > 60) ? 0.40 : (e.guard > 30 ? 0.75 : 1.15);
  var expBonus = 1.0;
  if (sv.clothes.upper !== "dressed") expBonus += 0.15;
  if (sv.clothes.lower !== "dressed") expBonus += 0.20;
  if (window.hasSkill("lst_t2_night") && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    expBonus += 0.25;
  }

  var finalGain = Math.max(1, Math.round(baseLust * attMult * guardFactor * expBonus));
  e.arousal = Math.clamp(e.arousal + finalGain, 0, 100);
  return finalGain;
};

/* Helper: Initiate grapple phase and grab an initial free slot */
window.enterGrapplePhase = function(c, enemyIdx, preferredSlot, log, reasonText) {
  c.phase = "grapple";
  var order = preferredSlot
    ? [preferredSlot, "leftHand", "rightHand", "legs", "breasts"]
    : ["leftHand", "rightHand", "legs", "breasts"];
  var grabbedSlot = null;
  for (var i = 0; i < order.length; i++) {
    var k = order[i];
    if (c.slots[k] && c.slots[k].occupiedBy === null) {
      c.slots[k].occupiedBy = enemyIdx;
      c.slots[k].state = "grabbed";
      grabbedSlot = k;
      break;
    }
  }
  window.updateCombatPose(c);
  if (reasonText) {
    log.push(reasonText + (grabbedSlot ? " [" + grabbedSlot + " locked]" : ""));
  }
};

window.processCombatTurn = function(command) {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome) return;

  window.ensureCombatStats();
  if (!sv.clothes) window.restoreClothes();

  if (!window.isEnemyActive(c.enemies[c.targetIdx])) {
    c.targetIdx = window.getFirstActiveEnemyIdx(c);
  }
  var target = c.enemies[c.targetIdx];
  var log = [];
  c.evading = false;

  var might = window.getCombatStat("might");
  var grace = window.getCombatStat("grace");
  var grit = window.getCombatStat("grit");
  var influence = window.getCombatStat("influence");
  var craft = window.getCombatStat("craft");
  var will = window.getCombatStat("will");

  var milestoneTier = (typeof window.getHeroMilestoneTier === "function") ? window.getHeroMilestoneTier() : 0;
  var dmgReduce = Math.floor(grit / 3) + milestoneTier;
  var willArousalResist = Math.floor(will / 3) + milestoneTier;

  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  for (var k = 0; k < passives.length; k++) {
    var pk = window.PerkDB && window.PerkDB[passives[k]];
    if (pk && pk.stats && pk.stats.damageReduce) dmgReduce += pk.stats.damageReduce;
  }
  var unlocked = Array.isArray(sv.unlockedSkills) ? sv.unlockedSkills : [];
  for (var m = 0; m < unlocked.length; m++) {
    var sk = window.SkillDB && window.SkillDB[unlocked[m]];
    if (sk && sk.stats && sk.stats.damageReduce) dmgReduce += sk.stats.damageReduce;
  }

  var drainMult = (typeof window.getStatMult === "function") ? window.getStatMult("energyDrainMult") : 1;
  var painPenalty = (sv.pain >= 70) ? 2 : (sv.pain >= 35 ? 1 : 0);
  var isMagicFinish = ["arcane_bolt", "blood_lash", "dawn_smite"].includes(command);

  /* Passive Aura: Avatar of Temptation */
  if (window.hasSkill("lst_t3_shameless") && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    c.enemies.forEach(function(en) {
      if (window.isEnemyActive(en) && en.attraction > 0) {
        en.guard = Math.max(0, en.guard - 10);
      }
    });
    log.push("👑 Your shameless aura erodes attentive foes' guard (-10 Guard).");
  }

  /* =====================================================================
     1. PLAYER ACTION RESOLUTION
     ===================================================================== */
  if (command === "stunned" || c.stunned > 0) {
    if (c.stunned > 0) c.stunned -= 1;
    log.push("Climax tremors leave you defenseless this turn.");
  }
  else if (c.phase === "stance") {
    /* --- PHASE A: STANCE (Karryn's Prison Style) --- */
    if (command === "heavy_strike") {
      var bonusDmg = window.hasSkill("bdy_t1_atk") ? 4 : 0;
      var crit = (window.hasSkill("bdy_t2_war") && Math.random() < 0.25);
      var dmg = Math.max(4, (might * 2) + bonusDmg + Math.floor(Math.random() * 6) - painPenalty);
      if (crit) {
        dmg = Math.round(dmg * 1.5);
        sv.stats.combat.criticalHits += 1;
      }
      var gBreak = 14 + might;
      target.hp = Math.max(0, target.hp - dmg);
      target.guard = Math.max(0, target.guard - gBreak);
      target.anger = Math.clamp(target.anger + 10, 0, 100);
      sv.stamina = Math.max(0, sv.stamina - Math.round(5 * drainMult));
      sv.stats.combat.attacksMade += 1;
      window.gainPillarXP("physique", 3);
      log.push((crit ? "💥 CRITICAL! " : "⚔️ ") + "You cleave " + target.name + " (-" + dmg + " HP, -" + gBreak + " Guard).");
    }
    else if (command === "feint_jab") {
      var jDmg = Math.max(2, might + Math.floor(Math.random() * 4));
      var jGuard = 22 + grace * 2;
      target.hp = Math.max(0, target.hp - jDmg);
      target.guard = Math.max(0, target.guard - jGuard);
      c.evading = true;
      c.playerGuard = Math.min(c.playerMaxGuard, c.playerGuard + 6);
      sv.stamina = Math.max(0, sv.stamina - Math.round(3 * drainMult));
      sv.stats.combat.attacksMade += 1;
      window.gainPillarXP("physique", 4);
      log.push("🗡️ Feint strike against " + target.name + " (-" + jDmg + " HP, -" + jGuard + " Guard, +6 Balance).");
    }
    else if (command === "evade") {
      c.evading = true;
      c.playerGuard = Math.min(c.playerMaxGuard, c.playerGuard + 14 + grace * 2);
      sv.stamina = Math.clamp(sv.stamina + 8, 0, sv.maxStamina);
      window.gainPillarXP("physique", 3);
      log.push("💨 You steady your stance and watch their openings (+Balance, +8 Stamina).");
    }
    else if (command === "flee") {
      var maxDiff = 1;
      c.enemies.forEach(function(en) { if (window.isEnemyActive(en) && en.difficulty > maxDiff) maxDiff = en.difficulty; });
      var fleeBonus = window.hasSkill("srv_t2_vanish") ? 5 : 0;
      if (grace + fleeBonus + Math.floor(Math.random() * 6) >= maxDiff + 2) {
        sv.stats.combat.dodges += 1;
        window.gainPillarXP("physique", 5);
        c.outcome = "escaped";
        c.outcomeText = "You break line of sight and slip away from the fight!";
        c.log = log;
        return;
      } else {
        log.push("You attempt to disengage, but they cut off your escape!");
      }
    }
    else if (command === "arcane_bolt") {
      sv.mana = Math.max(0, sv.mana - 15);
      var mBonus = window.hasSkill("mnd_t1_bolt") ? 6 : 0;
      var mDmg = Math.max(6, (will * 2) + mBonus + Math.floor(Math.random() * 7));
      target.hp = Math.max(0, target.hp - mDmg);
      target.guard = Math.max(0, target.guard - 15);
      sv.stats.corruption.spellsCast += 1;
      window.gainPillarXP("mind", 4);
      if (window.hasSkill("mnd_t2_storm") && Math.random() < 0.30) {
        target.staggered = 1;
        log.push("⚡ Arcane Overload! Your bolt staggers " + target.name + " (-" + mDmg + " HP)!");
      } else {
        log.push("🔮 You hurl an Arcane Bolt into " + target.name + " (-" + mDmg + " HP, -15 Guard).");
      }
    }
    else if (command === "charm_mist") {
      sv.mana = Math.max(0, sv.mana - 20);
      var gDrop = (window.hasSkill("mnd_t1_glam") ? 40 : 25) + will * 2;
      var baseCharmLust = window.hasSkill("mnd_t1_glam") ? 16 : 10;
      sv.stats.corruption.spellsCast += 1;
      window.gainPillarXP("mind", 4);
      c.enemies.forEach(function(en) {
        if (window.isEnemyActive(en)) {
          en.guard = Math.max(0, en.guard - gDrop);
          window.applyEnemyArousal(en, baseCharmLust, false);
        }
      });
      log.push("🌫️ Pink glamour mist rolls over your foes (-" + gDrop + " Guard to all, +Arousal).");
    }
    else if (command === "blood_lash") {
      sv.health = Math.max(1, sv.health - 10);
      var bDmg = Math.max(12, (will * 3) + 8);
      target.hp = Math.max(0, target.hp - bDmg);
      target.guard = Math.max(0, target.guard - 20);
      sv.stats.corruption.bloodMagicCast += 1;
      sv.stats.corruption.spellsCast += 1;
      sv.stats.corruption.corruptionLevel += 1;
      window.gainPillarXP("mind", 6);
      log.push("💉 You lash " + target.name + " with boiling blood (-10 HP, -" + bDmg + " Enemy HP)!");
    }
    else if (command === "dawn_smite") {
      sv.mana = Math.max(0, sv.mana - 15);
      var hasEvilTag = Array.isArray(target.tags) && (target.tags.includes("orc") || target.tags.includes("flesh") || target.tags.includes("corrupted"));
      var vsEvil = (hasEvilTag || target.id === "orc_scout" || target.id === "corrupted_knight") ? 12 : 0;
      var sDmg = Math.max(8, might + will + 6 + vsEvil);
      target.hp = Math.max(0, target.hp - sDmg);
      target.guard = Math.max(0, target.guard - 25);
      window.gainPillarXP("mind", 5);
      log.push("☀️ Radiant light sears " + target.name + " (-" + sDmg + " HP, -25 Guard)!");
    }
    else if (command === "flash_clothes") {
      if (sv.clothes.upper === "dressed") sv.clothes.upper = "displaced";
      else if (sv.clothes.lower === "dressed") sv.clothes.lower = "displaced";
      else if (sv.clothes.under === "dressed") sv.clothes.under = "displaced";
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.gainPillarXP("mind", 4);
      var gLoss = (window.hasSkill("lst_t1_exh") ? 26 : 16) + influence;
      c.enemies.forEach(function(en) {
        if (window.isEnemyActive(en)) {
          if (en.attraction > 0) {
            en.guard = Math.max(0, en.guard - gLoss);
            window.applyEnemyArousal(en, 15, false);
          } else {
            en.anger = Math.clamp(en.anger + 12, 0, 100);
          }
        }
      });
      log.push("👁️ You deliberately bare your skin, rattling attracted foes (-" + gLoss + " Guard, +Arousal).");
    }
    else if (command === "sultry_taunt") {
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.gainPillarXP("mind", 4);
      if (target.attraction > 0) {
        var tGuard = 16 + influence * 2;
        target.guard = Math.max(0, target.guard - tGuard);
        var tLust = window.applyEnemyArousal(target, 14 + influence, false);
        log.push("💋 You tease " + target.name + " with a slow, inviting smile (-" + tGuard + " Guard, +" + tLust + " Lust).");
      } else {
        target.anger = Math.clamp(target.anger + 12, 0, 100);
        log.push("💋 " + target.name + " is unimpressed by your taunt (+12 Anger).");
      }
    }
    else if (command === "invite_clinch") {
      c.playerGuard = 0;
      c.submissiveActs += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.gainPillarXP("mind", 4);
      window.enterGrapplePhase(c, c.targetIdx, "leftHand", log, "⛓️ You drop your guard and step straight into " + target.name + "'s grasp!");
    }
  }
  else {
    /* =====================================================================
       PHASE B: 7-SLOT GRAPPLE / SEX-BATTLE TURN (DoL Multi-Slot Control)
       ===================================================================== */
    var didCover = false;

    /* 1 & 2. RIGHT HAND & LEFT HAND (Unified "hands" mastery distributes per-hand buff) */
    ["rightHand", "leftHand"].forEach(function(hKey) {
      var slot = c.slots[hKey];
      var hLabel = (hKey === "rightHand") ? "Right hand" : "Left hand";
      var buff = window.getBodySlotBuff(hKey);
      if (buff.disabled) return;

      if (slot.occupiedBy === null) {
        var fTarget = c.enemies[c.targetIdx];
        if (!window.isEnemyActive(fTarget)) return;

        if (slot.action === "strike") {
          var hDmg = Math.max(2, Math.round(might * 0.7) + buff.strikeBonus + Math.floor(Math.random() * 4) - painPenalty);
          fTarget.hp = Math.max(0, fTarget.hp - hDmg);
          fTarget.anger = Math.clamp(fTarget.anger + 6, 0, 100);
          sv.stamina = Math.max(0, sv.stamina - Math.round(2 * drainMult));
          c.dominantActs += 1;
          window.gainPillarXP("physique", 2);
          log.push("✊ " + hLabel + " strikes " + fTarget.name + " (-" + hDmg + " HP).");
        } else if (slot.action === "caress") {
          var hLust = window.applyEnemyArousal(fTarget, 9 + influence + buff.lustBonus, true);
          window.gainBodyMasteryXP("hands", 4);
          window.gainPillarXP("mind", 2);
          sv.stats.adult.lewdActionsUsed += 1;
          c.dominantActs += 1;
          log.push("🖐️ " + hLabel + " strokes " + fTarget.name + " (+" + hLust + " Lust, +" + buff.lustBonus + " Hand Mastery).");
        } else if (slot.action === "fix_clothes") {
          var blocked = (c.slots.vagina.state === "penetrated" || c.slots.anal.state === "penetrated");
          if (sv.clothes.under === "displaced" && !blocked) {
            sv.clothes.under = "dressed";
            log.push("👗 " + hLabel + " pulls your underwear back up.");
          } else if (sv.clothes.lower === "displaced" && !blocked) {
            sv.clothes.lower = "dressed";
            log.push("👖 " + hLabel + " tugs your trousers back up.");
          } else if (sv.clothes.upper === "displaced") {
            sv.clothes.upper = "dressed";
            log.push("👚 " + hLabel + " adjusts your top.");
          }
        } else if (slot.action === "cover") {
          didCover = true;
          log.push("🛡️ " + hLabel + " shields your body.");
        } else if (slot.action === "point_blank_bolt" && (sv.mana || 0) >= 15) {
          sv.mana -= 15;
          var pbDmg = Math.max(6, (will * 2) + 3);
          fTarget.hp = Math.max(0, fTarget.hp - pbDmg);
          sv.stats.corruption.spellsCast += 1;
          window.gainPillarXP("mind", 3);
          log.push("⚡ " + hLabel + " detonates a point-blank Bolt into " + fTarget.name + " (-" + pbDmg + " HP)!");
        }
      } else {
        var holder = c.enemies[slot.occupiedBy];
        if (!window.isEnemyActive(holder)) {
          slot.occupiedBy = null;
          slot.state = "free";
          return;
        }
        if (slot.action === "struggle") {
          var roll = might + grace + buff.breakBonus + Math.floor(Math.random() * 6) - painPenalty;
          sv.stamina = Math.max(0, sv.stamina - Math.round(3 * drainMult));
          if (roll >= holder.difficulty * 2) {
            slot.occupiedBy = null;
            slot.state = "free";
            sv.stats.combat.grapplesEscaped += 1;
            window.gainPillarXP("physique", 3);
            log.push("💪 You wrench your " + hLabel.toLowerCase() + " free from " + holder.name + "!");
          } else {
            log.push("You pull your " + hLabel.toLowerCase() + " against " + holder.name + "'s grip, still held.");
          }
        } else if (slot.action === "caress") {
          var occLust = window.applyEnemyArousal(holder, 11 + influence + buff.lustBonus, true);
          window.gainBodyMasteryXP("hands", 5);
          window.gainPillarXP("mind", 2);
          sv.stats.adult.lewdActionsUsed += 1;
          c.submissiveActs += 1;
          log.push("🖐️ " + hLabel + " caresses " + holder.name + " within their grip (+" + occLust + " Lust).");
        } else {
          c.submissiveActs += 1;
        }
      }
    });

    /* 3. MOUTH */
    var mSlot = c.slots.mouth;
    var mBuff = window.getBodySlotBuff("mouth");
    if (mSlot.occupiedBy === null) {
      if (mSlot.action === "scream") {
        if (c.inTown) {
          c.screamProgress = Math.clamp(c.screamProgress + 40, 0, 100);
          log.push("📢 You cry for help! Guard Alert: " + c.screamProgress + "%.");
        } else {
          log.push("📢 You scream into the wild, but no watchmen are near.");
        }
      } else if (mSlot.action === "soothe") {
        var calm = Math.max(5, influence * 2 + 3);
        target.anger = Math.clamp(target.anger - calm, 0, 100);
        log.push("🗣️ You speak calmly to " + target.name + " (-" + calm + " Anger).");
      } else if (mSlot.action === "bite") {
        var bDmg2 = Math.max(4, might + 2);
        target.hp = Math.max(0, target.hp - bDmg2);
        target.anger = Math.clamp(target.anger + 18, 0, 100);
        target.staggered = 1;
        log.push("🦷 You bite " + target.name + " viciously (-" + bDmg2 + " HP, Staggered)!");
      } else if (mSlot.action === "kiss" && window.isEnemyActive(target)) {
        var kLust = window.applyEnemyArousal(target, 12 + influence + mBuff.lustBonus, true);
        window.gainBodyMasteryXP("mouth", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("💋 You kiss " + target.name + " (+" + kLust + " Lust).");
      } else if (mSlot.action === "siphon_kiss" && window.isEnemyActive(target)) {
        var skLust = window.applyEnemyArousal(target, 15 + influence + mBuff.lustBonus, true);
        sv.mana = Math.clamp(sv.mana + 18, 0, sv.maxMana);
        sv.stamina = Math.clamp(sv.stamina + 10, 0, sv.maxStamina);
        window.gainBodyMasteryXP("mouth", 5);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🔮 Essence Kiss on " + target.name + " (+18 Mana, +10 Stamina, +" + skLust + " Lust)!");
      }
    } else {
      var mHolder = c.enemies[mSlot.occupiedBy];
      if (!window.isEnemyActive(mHolder)) {
        mSlot.occupiedBy = null;
        mSlot.state = "free";
      } else if (mSlot.action === "struggle" || mSlot.action === "pull_away") {
        if (might + grace + mBuff.breakBonus + Math.floor(Math.random() * 6) >= mHolder.difficulty * 2) {
          mSlot.occupiedBy = null;
          mSlot.state = "free";
          sv.stats.combat.grapplesEscaped += 1;
          log.push("💨 You wrench your head free from " + mHolder.name + "!");
        } else {
          log.push("You strain to pull your head back from " + mHolder.name + ", failing.");
        }
      } else if (mSlot.action === "bite") {
        var hbDmg = Math.max(5, might + 3);
        mHolder.hp = Math.max(0, mHolder.hp - hbDmg);
        mHolder.anger = Math.clamp(mHolder.anger + 20, 0, 100);
        mSlot.occupiedBy = null;
        mSlot.state = "free";
        sv.stats.combat.grapplesEscaped += 1;
        log.push("🦷 You sink your teeth into " + mHolder.name + ", forcing them back (-" + hbDmg + " HP)!");
      } else {
        var mLust = window.applyEnemyArousal(mHolder, 15 + influence * 2 + mBuff.lustBonus, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 8 - willArousalResist), 0, sv.maxArousal);
        window.gainBodyMasteryXP("mouth", 6);
        window.gainPillarXP("mind", 3);
        sv.stats.adult.lewdActionsUsed += 1;
        c.submissiveActs += 1;
        if (mSlot.action === "siphon_kiss") {
          sv.mana = Math.clamp(sv.mana + 18, 0, sv.maxMana);
          sv.stamina = Math.clamp(sv.stamina + 10, 0, sv.maxStamina);
        }
        log.push("👄 You use your mouth on " + mHolder.name + " (+" + mLust + " Lust).");
      }
    }

    /* 4. BREASTS */
    var bSlot = c.slots.breasts;
    var bBuff = window.getBodySlotBuff("breasts");
    if (bSlot.occupiedBy === null) {
      if (bSlot.action === "press_chest" && window.isEnemyActive(target)) {
        var pcLust = window.applyEnemyArousal(target, 10 + influence + bBuff.lustBonus, true);
        window.gainBodyMasteryXP("breasts", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🍒 You press your chest against " + target.name + " (+" + pcLust + " Lust).");
      }
    } else {
      var bHolder = c.enemies[bSlot.occupiedBy];
      if (!window.isEnemyActive(bHolder)) {
        bSlot.occupiedBy = null;
        bSlot.state = "free";
      } else if (bSlot.action === "struggle") {
        if (grace + bBuff.breakBonus + Math.floor(Math.random() * 6) >= bHolder.difficulty * 2) {
          bSlot.occupiedBy = null;
          bSlot.state = "free";
          sv.stats.combat.grapplesEscaped += 1;
          log.push("💨 You twist your torso away from " + bHolder.name + "'s hands!");
        }
      } else if (bSlot.action === "milk_tease") {
        var mtLust = window.applyEnemyArousal(bHolder, 14 + influence + bBuff.lustBonus, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 7 - willArousalResist), 0, sv.maxArousal);
        window.gainBodyMasteryXP("breasts", 5);
        window.gainPillarXP("mind", 2);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🍒 You arch into " + bHolder.name + "'s touch (+" + mtLust + " Lust).");
      }
    }

    /* 5. VAGINA */
    var vSlot = c.slots.vagina;
    var vBuff = window.getBodySlotBuff("vagina");
    if (vSlot.occupiedBy === null) {
      if (vSlot.action === "grind" && window.isEnemyActive(target)) {
        var vgLust = window.applyEnemyArousal(target, 12 + influence + vBuff.lustBonus, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 8 - willArousalResist), 0, sv.maxArousal);
        window.gainBodyMasteryXP("vagina", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🔥 You grind your hips against " + target.name + " (+" + vgLust + " Lust).");
      }
    } else {
      var vHolder = c.enemies[vSlot.occupiedBy];
      if (!window.isEnemyActive(vHolder)) {
        vSlot.occupiedBy = null;
        vSlot.state = "free";
      } else if (vSlot.action === "pull_off") {
        if (c.slots.legs.occupiedBy === null && (might + grace + vBuff.breakBonus + Math.floor(Math.random() * 6) >= vHolder.difficulty * 2 + 1)) {
          vSlot.occupiedBy = null;
          vSlot.state = "free";
          sv.stats.combat.grapplesEscaped += 1;
          log.push("💪 You heave your hips back and break free from " + vHolder.name + "!");
        } else {
          sv.pain = Math.clamp(sv.pain + 4, 0, 100);
          log.push("You try to pull your hips free from " + vHolder.name + ", but remain pinned.");
        }
      } else if (vSlot.action === "squeeze_vagina" || vSlot.action === "serpent_rhythm") {
        var isSerpent = (vSlot.action === "serpent_rhythm");
        var multBonus = isSerpent ? 24 : 16;
        var sqLust = window.applyEnemyArousal(vHolder, multBonus + influence * 2 + vBuff.lustBonus, true);
        var selfGain = isSerpent ? Math.max(1, Math.round((10 - willArousalResist) * 0.5)) : Math.max(2, 10 - willArousalResist);
        sv.arousal = Math.clamp(sv.arousal + selfGain, 0, sv.maxArousal);
        window.gainBodyMasteryXP("vagina", 6);
        window.gainPillarXP("mind", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        c.dominantActs += 1;
        log.push("🔥 You tighten and roll your hips around " + vHolder.name + " (+" + sqLust + " Lust)!");
      } else {
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 9 - willArousalResist), 0, sv.maxArousal);
        c.submissiveActs += 1;
      }
    }

    /* 6. ANAL */
    var aSlot = c.slots.anal;
    var aBuff = window.getBodySlotBuff("anal");
    if (aSlot.occupiedBy !== null) {
      var aHolder = c.enemies[aSlot.occupiedBy];
      if (!window.isEnemyActive(aHolder)) {
        aSlot.occupiedBy = null;
        aSlot.state = "free";
      } else if (aSlot.action === "pull_off") {
        if (c.slots.legs.occupiedBy === null && (might + grace + aBuff.breakBonus + Math.floor(Math.random() * 6) >= aHolder.difficulty * 2 + 1)) {
          aSlot.occupiedBy = null;
          aSlot.state = "free";
          sv.stats.combat.grapplesEscaped += 1;
          log.push("💪 You wrench free from " + aHolder.name + "'s rear hold!");
        } else {
          sv.pain = Math.clamp(sv.pain + 5, 0, 100);
        }
      } else if (aSlot.action === "squeeze_anal") {
        var anLust = window.applyEnemyArousal(aHolder, 16 + influence * 2 + aBuff.lustBonus, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 10 - willArousalResist), 0, sv.maxArousal);
        window.gainBodyMasteryXP("anal", 6);
        window.gainPillarXP("mind", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🔥 You clench tightly around " + aHolder.name + " (+" + anLust + " Lust)!");
      }
    }

    /* 7. LEGS */
    var lSlot = c.slots.legs;
    var lBuff = window.getBodySlotBuff("legs");
    if (!lBuff.disabled && lSlot.occupiedBy === null) {
      if (lSlot.action === "kick" && window.isEnemyActive(target)) {
        var kDmg = Math.max(3, might + 2 + lBuff.strikeBonus + Math.floor(Math.random() * 5) - painPenalty);
        target.hp = Math.max(0, target.hp - kDmg);
        sv.stamina = Math.max(0, sv.stamina - Math.round(4 * drainMult));
        window.gainPillarXP("physique", 3);
        if (Math.random() < 0.25) {
          target.staggered = 1;
          log.push("🦵 Knee strike staggers " + target.name + " (-" + kDmg + " HP)!");
        } else {
          log.push("🦵 You kick " + target.name + " (-" + kDmg + " HP).");
        }
      } else if (lSlot.action === "entwine_legs" && window.isEnemyActive(target)) {
        var legLust = window.applyEnemyArousal(target, 11 + influence + lBuff.lustBonus, true);
        window.gainBodyMasteryXP("legs", 4);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🦵 You hook your legs around " + target.name + "'s waist (+" + legLust + " Lust).");
      } else if (lSlot.action === "escape") {
        if (window.countOccupiedSlots(c) === 0) {
          c.phase = "stance";
          c.playerGuard = Math.round(c.playerMaxGuard * 0.5);
          window.updateCombatPose(c);
          log.push("💨 With all holds broken, you spring back to your feet!");
        } else {
          log.push("You cannot stand up while parts of your body are still held!");
        }
      }
    } else if (lSlot.occupiedBy !== null) {
      var lHolder = c.enemies[lSlot.occupiedBy];
      if (!window.isEnemyActive(lHolder)) {
        lSlot.occupiedBy = null;
        lSlot.state = "free";
      } else if (lSlot.action === "struggle") {
        if (might + grace + lBuff.breakBonus + Math.floor(Math.random() * 6) >= lHolder.difficulty * 2) {
          lSlot.occupiedBy = null;
          lSlot.state = "free";
          sv.stats.combat.grapplesEscaped += 1;
          window.gainPillarXP("physique", 3);
          log.push("🦵 You kick your legs free from " + lHolder.name + "!");
        } else {
          log.push("You thrash against " + lHolder.name + ", legs still pinned.");
        }
      } else if (lSlot.action === "leg_lock") {
        var llLust = window.applyEnemyArousal(lHolder, 15 + influence + lBuff.lustBonus, true);
        window.gainBodyMasteryXP("legs", 5);
        window.gainPillarXP("mind", 3);
        sv.stats.adult.lewdActionsUsed += 1;
        log.push("🦵 You lock your ankles behind " + lHolder.name + ", pulling them deeper (+" + llLust + " Lust)!");
      }
    }
  }

  /* =====================================================================
     2. CHECK ENEMY DEFEATS & RESCUE
     ===================================================================== */
  c.enemies.forEach(function(en, idx) {
    if (en.hp <= 0 && !en.defeatedLogged) {
      en.defeatedLogged = true;
      window.freeEnemySlots(c, idx);
      sv.stats.combat.kills += 1;
      sv.money = (sv.money || 0) + en.lootCoins;
      var winPillar = isMagicFinish ? "mind" : "physique";
      var xp = window.calcScaledCombatXP(en.baseXp, en.level);
      var gained = window.gainPillarXP(winPillar, xp);
      log.push("💀 " + en.name + " collapses defeated! (+" + en.lootCoins + " coins, +" + gained + " " + (winPillar === "mind" ? "Mind" : "Physique") + " XP)");
    } else if (en.arousal >= 100 && !en.defeatedLogged) {
      en.defeatedLogged = true;
      window.freeEnemySlots(c, idx);
      sv.stats.adult.sexCount += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 3, 0, 100);
      var lXp = window.calcScaledCombatXP(en.baseXp, en.level);
      var lGained = window.gainPillarXP("mind", lXp);
      log.push("💦 " + en.name + " climaxes and slumps back exhausted! (+" + lGained + " Mind XP)");
    }
  });

  /* Check if all enemies are neutralized */
  var activeEnemies = c.enemies.filter(window.isEnemyActive);
  if (activeEnemies.length === 0) {
    sv.stats.combat.combatsWon += 1;
    if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
      sv.regionThreat[c.zone] = Math.clamp(sv.regionThreat[c.zone] + (4 * c.enemies.length), 0, 100);
    }
    c.outcome = "victory";
    c.outcomeText = "All enemies have been defeated or exhausted! You catch your breath and secure the area.";
    c.log = log;
    return;
  }

  if (c.inTown && c.screamProgress >= 100) {
    c.outcome = "rescued";
    c.outcomeText = "Watchman Marek arrives with raised halberd! Your attackers curse and scatter.";
    c.log = log;
    return;
  }

  /* Gradual Release Check: if all 7 slots are now free during grapple, stand back up */
  if (c.phase === "grapple" && window.countOccupiedSlots(c) === 0) {
    c.phase = "stance";
    c.playerGuard = Math.round(c.playerMaxGuard * 0.5);
    window.updateCombatPose(c);
    log.push("✨ All holds broken! You regain your footing and return to Stance.");
  }

  /* =====================================================================
     3. ENEMY AI TURN (Up to 3 active enemies)
     ===================================================================== */
  var activeTurnIndex = 0;
  for (var ei = 0; ei < c.enemies.length; ei++) {
    var enemy = c.enemies[ei];
    if (!window.isEnemyActive(enemy)) continue;

    if (enemy.staggered > 0) {
      enemy.staggered -= 1;
      log.push(enemy.name + " reels and recovers their footing.");
      continue;
    }

    var multiScale = (activeTurnIndex === 0) ? 1.0 : 0.65;
    activeTurnIndex += 1;

    if (c.phase === "stance") {
      if (c.evading && Math.random() < (0.42 + grace * 0.03)) {
        sv.stats.combat.dodges += 1;
        window.gainPillarXP("physique", 2);
        log.push("💨 You sidestep " + enemy.name + "'s attack!");
        continue;
      }

      var guardDmg = Math.round((12 + Math.floor(Math.random() * 8)) * enemy.roughness * (enemy.dmgMult || 1));
      if (c.playerGuard > 0 && enemy.anger < 75) {
        c.playerGuard = Math.max(0, c.playerGuard - guardDmg);
        var chipHp = Math.max(1, Math.round(guardDmg * 0.35) - dmgReduce);
        sv.health = Math.max(0, sv.health - chipHp);
        log.push("⚔️ " + enemy.name + " presses your guard (-" + guardDmg + " Balance, -" + chipHp + " HP).");
        if (c.playerGuard === 0) {
          window.enterGrapplePhase(c, ei, "leftHand", log, "⛓️ Your guard breaks! " + enemy.name + " lunges in and grabs your arm!");
        }
      } else if (c.playerGuard === 0 && enemy.attraction > 0 && enemy.anger < 70) {
        window.enterGrapplePhase(c, ei, "rightHand", log, "⛓️ " + enemy.name + " closes in and seizes you!");
      } else {
        var rDmg = Math.max(1, Math.round((9 + Math.floor(Math.random() * 6)) * enemy.roughness * (enemy.dmgMult || 1)) - dmgReduce);
        sv.health = Math.max(0, sv.health - rDmg);
        sv.pain = Math.clamp(sv.pain + Math.round(10 * enemy.roughness), 0, 100);
        sv.stats.combat.hitsTaken += 1;
        sv.stats.combat.damageTaken += rDmg;
        if (window.hasSkill("lst_t2_maso")) {
          sv.stamina = Math.clamp(sv.stamina + 6, 0, sv.maxStamina);
          sv.arousal = Math.clamp(sv.arousal + 5, 0, sv.maxArousal);
        }
        log.push("⚔️ " + enemy.name + " slashes you cleanly (-" + rDmg + " HP, +Pain)!");
      }
    } else {
      /* Grapple AI: Escalate occupied slots or claim a preferred free slot */
      var mySlots = window.SLOT_KEYS.filter(function(k) { return c.slots[k].occupiedBy === ei; });

      if (enemy.anger >= 75 && Math.random() < 0.45) {
        var gHp = Math.max(1, Math.round((8 + Math.floor(Math.random() * 5)) * enemy.roughness) - dmgReduce);
        sv.health = Math.max(0, sv.health - gHp);
        sv.pain = Math.clamp(sv.pain + 10, 0, 100);
        if (window.hasSkill("lst_t2_maso")) {
          sv.stamina = Math.clamp(sv.stamina + 6, 0, sv.maxStamina);
          sv.arousal = Math.clamp(sv.arousal + 5, 0, sv.maxArousal);
        }
        log.push("💢 Enraged, " + enemy.name + " strikes you brutally (-" + gHp + " HP)!");
        continue;
      }

      /* Try to claim an additional slot if holding < 2 slots */
      if (mySlots.length < 2 && Math.random() < 0.55) {
        var baseOrder = ["leftHand", "rightHand", "legs", "breasts", "mouth", "vagina", "anal"];
        var candidates = Array.isArray(enemy.preferredSlots) ? enemy.preferredSlots.slice() : [];
        baseOrder.forEach(function(bk) { if (!candidates.includes(bk)) candidates.push(bk); });

        var claimed = false;
        for (var ci = 0; ci < candidates.length; ci++) {
          var ck = candidates[ci];
          if (!c.slots[ck] || c.slots[ck].occupiedBy !== null) continue;
          if (ck === "breasts" && sv.clothes.upper === "dressed") continue;
          if ((ck === "vagina" || ck === "anal") && (sv.clothes.lower === "dressed" || sv.clothes.under === "dressed")) continue;

          c.slots[ck].occupiedBy = ei;
          c.slots[ck].state = (ck === "vagina" || ck === "anal") ? "penetrated" : ((ck === "mouth") ? "oral" : "grabbed");
          log.push("⛓️ " + enemy.name + " takes hold of your " + ck + " (" + c.slots[ck].state + ")!");
          claimed = true;
          break;
        }
        if (claimed) continue;
      }

      /* Displace clothing if holding player */
      if (sv.clothes.upper === "dressed" && Math.random() < 0.5) {
        sv.clothes.upper = "displaced";
        log.push("👕 " + enemy.name + " yanks your top aside, baring your breasts!");
      } else if (sv.clothes.lower === "dressed" && Math.random() < 0.5) {
        sv.clothes.lower = "displaced";
        log.push("👖 " + enemy.name + " tugs your trousers down past your hips!");
      } else if (sv.clothes.lower === "displaced" && sv.clothes.under === "dressed" && Math.random() < 0.55) {
        sv.clothes.under = "displaced";
        log.push("👙 " + enemy.name + " pulls your underwear aside, leaving you exposed!");
      } else {
        /* Stimulate occupied slots */
        var rawArousal = Math.round((12 * multiScale) - willArousalResist);
        if (window.hasSkill("sol_t1_will")) rawArousal = Math.round(rawArousal * 0.75);
        var addArousal = Math.max(2, rawArousal);
        sv.arousal = Math.clamp(sv.arousal + addArousal, 0, sv.maxArousal);
        var eGain = window.applyEnemyArousal(enemy, enemy.lustGain, true);
        log.push("🔥 " + enemy.name + " presses against your body (+" + addArousal + " Your Arousal, +" + eGain + " Enemy Lust).");
      }
    }
  }

  window.updateCombatPose(c);

  /* =====================================================================
     4. ORGASM & DEFEAT CHECKS
     ===================================================================== */
  if (sv.arousal >= sv.maxArousal) {
    sv.arousal = 25;
    sv.stats.adult.orgasmCount += 1;
    sv.lewdness = Math.clamp(sv.lewdness + 4, 0, 100);
    window.gainPillarXP("mind", 4);

    if (c.phase === "stance") {
      window.enterGrapplePhase(c, c.targetIdx, "legs", log, "🔥 Overwhelmed by arousal, your knees buckle and " + target.name + " catches you!");
    }

    if (window.hasSkill("lst_t3_resilient")) {
      sv.mana = Math.clamp(sv.mana + 25, 0, sv.maxMana);
      sv.health = Math.clamp(sv.health + 20, 0, sv.maxHealth);
      log.push("♾️ Endless Stamina! You climax without losing focus (+25 Mana, +20 HP)!");
    } else {
      sv.stamina = Math.max(0, sv.stamina - 15);
      c.stunned = 1;
      log.push("🔥 You climax uncontrollably! Tremors leave you stunned for 1 turn (+1 Orgasm).");
    }
  }

  if (sv.health <= 0 || (sv.stamina <= 0 && sv.pain >= 90)) {
    sv.health = Math.max(5, sv.health);
    sv.stats.trauma.nearDeathEvents += 1;
    sv.stats.morality.sanityLossEvents += 1;
    var stolen = Math.min(sv.money || 0, 10);
    sv.money = (sv.money || 0) - stolen;
    c.outcome = "defeat";
    c.outcomeText = "Exhausted and battered, you black out. When you wake, your attackers are gone" + (stolen > 0 ? " along with " + stolen + " coins." : ".");
    c.log = log;
    return;
  }

  c.turn += 1;
  if (c.phase === "grapple") {
    window.syncDefaultActions(c);
  }
  c.log = log;
};
