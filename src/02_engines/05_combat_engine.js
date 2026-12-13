if (!Math.clamp) {
  Math.clamp = function(val, min, max) {
    return Math.min(Math.max(val, min), max);
  };
}

/* Сумісність зі старими викликами window.hasSkill у .twee-пасажах */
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

/* Перевірка, чи бачить гравець орієнтацію, привабливість та особливість ворога в дужках */
window.canAnalyzeEnemy = function() {
  var sv = State.variables;
  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  if (passives.includes("carnal_intuition")) return true;
  if (window.isSkillUnlocked("lst_t1_sed")) return true;
  if (window.getCombatStat("influence") >= 4 || window.getCombatStat("will") >= 4) return true;
  return false;
};

/* Визначення кольорового бейджа стану ворога */
window.getEnemyStatus = function(e) {
  if (!e) return { key: "guarded", label: "GUARDED" };
  if (e.staggered > 0) return { key: "staggered", label: "STAGGERED" };
  if (e.guard <= 0) return { key: "broken", label: "BROKEN" };
  if (e.arousal >= 50) return { key: "aroused", label: "AROUSED" };
  if (e.anger >= 65) return { key: "aggressive", label: "AGGRESSIVE" };
  return { key: "guarded", label: "GUARDED" };
};

window.isEnemyDefeated = function(e) {
  return !e || e.hp <= 0 || e.arousal >= 100;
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
    trauma: ["nearDeathEvents"],
    morality: ["sanityLossEvents"]
  };

  Object.keys(defaults).forEach(function(cat) {
    defaults[cat].forEach(function(key) {
      if (typeof sv.stats[cat][key] !== "number") sv.stats[cat][key] = 0;
    });
  });
};

window.awardCombatPillarXP = function(pillar, amount) {
  if (typeof window.gainPillarXP === "function") {
    return window.gainPillarXP(pillar, amount);
  }
  var sv = State.variables;
  var target = sv[pillar];
  if (target && typeof target.xp === "number") {
    target.xp += amount;
  }
  return amount;
};

window.calcAttraction = function(enemy) {
  var sv = State.variables;
  var b = sv.body || { penis: true, vagina: false, breasts: "flat", anus: true };
  var hasBreasts = Boolean(b.breasts && b.breasts !== "flat" && b.breasts !== "none");
  var hasFemTraits = Boolean(b.vagina || hasBreasts || sv.gender === "Female");
  var hasMascTraits = Boolean(b.penis || sv.gender === "Male");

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

window.syncDefaultActions = function(c) {
  var sv = State.variables;
  var p = c.player;
  if (!p.leftGrip || !p.rightGrip) {
    if (!["strike", "caress", "fix_clothes", "cover", "point_blank_bolt"].includes(c.actions.hands)) {
      c.actions.hands = "strike";
    }
    if (c.actions.hands === "point_blank_bolt" && (sv.mana || 0) < 15) {
      c.actions.hands = "strike";
    }
  } else {
    if (!["struggle", "submit"].includes(c.actions.hands)) c.actions.hands = "struggle";
  }

  if (!p.legsGrip) {
    if (!["kick", "tease", "escape"].includes(c.actions.legs)) c.actions.legs = "kick";
  } else {
    if (!["struggle", "spread"].includes(c.actions.legs)) c.actions.legs = "struggle";
  }

  if (p.mouthState === "free") {
    if (!["scream", "soothe", "bite", "kiss", "siphon_kiss"].includes(c.actions.mouth)) c.actions.mouth = "soothe";
  } else if (p.mouthState === "covered") {
    if (!["struggle", "bite"].includes(c.actions.mouth)) c.actions.mouth = "struggle";
  } else {
    if (!["pull_away", "service", "siphon_kiss"].includes(c.actions.mouth)) c.actions.mouth = "pull_away";
  }

  var penetrated = (p.groinState === "penetrated" || p.rearState === "penetrated");
  if (!penetrated) {
    if (!["squirm", "grind", "endure"].includes(c.actions.body)) c.actions.body = "squirm";
  } else {
    if (!["pull_off", "move_hips", "take_it", "serpent_rhythm"].includes(c.actions.body)) c.actions.body = "pull_off";
  }
};

window.buildCombatEnemy = function(enemyId, tier, milestoneLootMult) {
  var tpl = (window.EnemyDB && (window.EnemyDB[enemyId] || window.EnemyDB["cutthroat"])) || {
    name: "Alley Cutthroat",
    desc: "A street thug with a dagger.",
    gender: "male",
    orientation: "straight",
    trait: "Standard",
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
    name: prefix + tpl.name,
    desc: tpl.desc,
    gender: tpl.gender,
    orientation: tpl.orientation,
    trait: tpl.trait || "Standard",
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
    staggered: 0
  };
};

/* Підтримує 1 ворога ("drunk_patron") або масив до 3 ворогів (["drunk_patron", "cutthroat"]) */
window.startEncounter = function(enemyIds, returnPassage, inTown, zoneOverride) {
  var sv = State.variables;
  window.ensureCombatStats();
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
  for (var i = 0; i < idList.length; i++) {
    enemies.push(window.buildCombatEnemy(idList[i], tier, milestoneLootMult));
  }

  var primary = enemies[0];
  var canQuickDispatch = (enemies.length === 1) && !primary.isBoss && ((heroLv - primary.level) >= 3);
  var introLine = (enemies.length === 1)
    ? (primary.name + " (Lv." + primary.level + ") steps into your path, weapon ready and eyes sizing you up!")
    : ("Hostiles block your path (" + enemies.map(function(x) { return x.name; }).join(", ") + ")!");

  sv.inCombat = true;
  sv.combat = {
    enemyId: primary.id,
    returnPassage: returnPassage || "Town_Square",
    inTown: !!inTown,
    zone: zone,
    range: "distant", /* "distant" | "grapple" | "pinned" */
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
    player: {
      leftGrip: null,
      rightGrip: null,
      legsGrip: null,
      mouthState: "free",
      chestState: (sv.clothes.upper === "stripped") ? "exposed" : "covered",
      groinState: (sv.clothes.lower === "stripped" && sv.clothes.under === "stripped") ? "exposed" : "covered",
      rearState: (sv.clothes.lower === "stripped" && sv.clothes.under === "stripped") ? "exposed" : "covered",
      stunned: 0,
      screamProgress: 0
    },
    actions: {
      hands: "strike",
      legs: "kick",
      mouth: "soothe",
      body: "squirm"
    },
    log: [introLine]
  };
};

/* Instant Auto-Resolve for enemies >= 3 levels weaker than HeroLv */
window.quickDispatchEncounter = function() {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome || !c.canQuickDispatch) return;

  window.ensureCombatStats();
  window.syncCombatTarget(c);
  var e = c.enemy;
  var grit = window.getCombatStat("grit");
  var stamCost = (grit >= 6) ? 4 : 8;
  sv.stamina = Math.max(0, (sv.stamina || 0) - stamCost);
  sv.money = (sv.money || 0) + e.lootCoins;
  sv.stats.combat.combatsWon += 1;
  sv.stats.combat.kills += 1;

  if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
    sv.regionThreat[c.zone] = Math.clamp(sv.regionThreat[c.zone] + 3, 0, 100);
  }

  var scaledXp = (typeof window.calcScaledCombatXP === "function")
    ? window.calcScaledCombatXP(e.baseXp, e.level, "physique")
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

/* Helper: Compute realistic arousal gain factoring Attraction + Guard + Exposure */
window.applyEnemyArousal = function(c, baseLust, isPhysicalContact) {
  var sv = State.variables;
  var e = c.enemy;
  var att = (typeof e.attraction === "number") ? e.attraction : c.attraction;
  if (att <= 0 && !isPhysicalContact) {
    return 0;
  }
  var attMult = (att > 0) ? att : 0.25;
  var guardFactor = (e.guard > 60) ? 0.35 : (e.guard > 30 ? 0.70 : 1.15);
  var expBonus = 1.0;
  if (sv.clothes.upper !== "dressed") expBonus += 0.15;
  if (sv.clothes.lower !== "dressed") expBonus += 0.20;
  if (window.isSkillUnlocked("lst_t2_night") && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    expBonus += 0.25;
  }

  var finalGain = Math.max(1, Math.round(baseLust * attMult * guardFactor * expBonus));
  e.arousal = Math.clamp(e.arousal + finalGain, 0, 100);
  return finalGain;
};

window.processCombatTurn = function(command) {
  var sv = State.variables;
  var c = sv.combat;
  if (!c || c.outcome) return;

  window.ensureCombatStats();
  if (!sv.clothes) window.restoreClothes();
  window.syncCombatTarget(c);

  var p = c.player;
  var e = c.enemy;
  var act = c.actions;
  var log = [];
  c.evading = false;

  var might = window.getCombatStat("might");
  var grace = window.getCombatStat("grace");
  var grit = window.getCombatStat("grit");
  var influence = window.getCombatStat("influence");
  var will = window.getCombatStat("will");

  var heroLv = (typeof window.getHeroLevel === "function")
    ? window.getHeroLevel()
    : Math.max((sv.physique ? sv.physique.level : 1), (sv.mind ? sv.mind.level : 1));
  var milestoneTier = (typeof window.getHeroMilestoneTier === "function")
    ? window.getHeroMilestoneTier()
    : Math.floor(heroLv / 5);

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
  var isMagicFinish = ["arcane_bolt", "blood_lash", "dawn_smite", "point_blank_bolt"].includes(command);

  /* Passive Aura: Avatar of Temptation */
  if (window.isSkillUnlocked("lst_t3_shameless") && e.attraction > 0 && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    e.guard = Math.max(0, e.guard - 12);
    log.push("👑 Your shameless aura erodes " + e.name + "'s composure (-12 Guard).");
  }

  /* =====================================================================
     1. PLAYER ACTION RESOLUTION
     ===================================================================== */
  if (command === "stunned" || p.stunned > 0) {
    if (p.stunned > 0) p.stunned -= 1;
    log.push("Your body shudders uncontrollably from climax tremors, leaving you defenseless this turn.");
  }
  else if (c.range === "distant") {
    if (command === "heavy_strike") {
      var bonusDmg = window.isSkillUnlocked("bdy_t1_atk") ? 4 : 0;
      var crit = (window.isSkillUnlocked("bdy_t2_war") && Math.random() < 0.25);
      var dmg = Math.max(4, (might * 2) + bonusDmg + Math.floor(Math.random() * 6) - painPenalty);
      if (crit) {
        dmg = Math.round(dmg * 1.5);
        sv.stats.combat.criticalHits += 1;
      }
      var gBreak = 12 + might;
      e.hp = Math.max(0, e.hp - dmg);
      e.guard = Math.max(0, e.guard - gBreak);
      e.anger = Math.clamp(e.anger + 10, 0, 100);
      sv.stamina = Math.max(0, sv.stamina - Math.round(5 * drainMult));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 3);
      log.push((crit ? "💥 CRITICAL! " : "⚔️ ") + "You strike " + e.name + " with a heavy blow (-" + dmg + " HP, -" + gBreak + " Guard).");
    }
    else if (command === "feint_jab") {
      var jDmg = Math.max(2, might + Math.floor(Math.random() * 4));
      var jGuard = 20 + grace * 2;
      e.hp = Math.max(0, e.hp - jDmg);
      e.guard = Math.max(0, e.guard - jGuard);
      c.evading = true;
      sv.stamina = Math.max(0, sv.stamina - Math.round(3 * drainMult));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 4);
      log.push("🗡️ You land a fast feint jab, throwing " + e.name + " off balance (-" + jDmg + " HP, -" + jGuard + " Guard, +Evasion).");
    }
    else if (command === "evade") {
      c.evading = true;
      sv.stamina = Math.clamp(sv.stamina + 8, 0, sv.maxStamina);
      window.awardCombatPillarXP("physique", 3);
      log.push("💨 You take a defensive stance, watching " + e.name + "'s footwork (+Evasion, +8 Stamina).");
    }
    else if (command === "flee") {
      var fleeBonus = window.isSkillUnlocked("srv_t2_vanish") ? 5 : 0;
      if (grace + fleeBonus + Math.floor(Math.random() * 6) >= e.difficulty + 2) {
        sv.stats.combat.dodges += 1;
        window.awardCombatPillarXP("physique", 5);
        c.outcome = "escaped";
        c.outcomeText = "You outmaneuver " + e.name + " and slip away before they can close the distance!";
        c.log = log;
        return;
      } else {
        log.push("You try to break away, but " + e.name + " blocks your escape route!");
      }
    }
    else if (command === "arcane_bolt") {
      sv.mana = Math.max(0, sv.mana - 15);
      var mBonus = window.isSkillUnlocked("mnd_t1_bolt") ? 6 : 0;
      var mDmg = Math.max(6, (will * 2) + mBonus + Math.floor(Math.random() * 7));
      e.hp = Math.max(0, e.hp - mDmg);
      e.guard = Math.max(0, e.guard - 15);
      e.anger = Math.clamp(e.anger + 8, 0, 100);
      sv.stats.corruption.spellsCast += 1;
      window.awardCombatPillarXP("mind", 4);
      if (window.isSkillUnlocked("mnd_t2_storm") && Math.random() < 0.30) {
        e.staggered = 1;
        log.push("⚡ Arcane Overload! Your bolt slams into " + e.name + ", staggering them (-" + mDmg + " HP)!");
      } else {
        log.push("🔮 You hurl a crackling Arcane Bolt into " + e.name + " (-" + mDmg + " HP, -15 Guard).");
      }
    }
    else if (command === "charm_mist") {
      sv.mana = Math.max(0, sv.mana - 20);
      var gDrop = (window.isSkillUnlocked("mnd_t1_glam") ? 45 : 30) + will * 2;
      e.guard = Math.max(0, e.guard - gDrop);
      e.anger = Math.clamp(e.anger - 12, 0, 100);
      sv.stats.corruption.spellsCast += 1;
      window.awardCombatPillarXP("mind", 4);
      var baseCharmLust = window.isSkillUnlocked("mnd_t1_glam") ? 18 : 10;
      var gainedLust = window.applyEnemyArousal(c, baseCharmLust, false);
      if (e.attraction > 0) {
        log.push("🌫️ Pink glamour mist clouds " + e.name + "'s senses (-" + gDrop + " Guard, +" + gainedLust + " Enemy Arousal).");
      } else {
        log.push("🌫️ Glamour mist clouds " + e.name + "'s focus (-" + gDrop + " Guard), though their orientation resists the lust.");
      }
    }
    else if (command === "blood_lash") {
      sv.health = Math.max(1, sv.health - 10);
      var bDmg = Math.max(12, (will * 3) + 8);
      e.hp = Math.max(0, e.hp - bDmg);
      e.guard = Math.max(0, e.guard - 20);
      sv.stats.corruption.bloodMagicCast += 1;
      sv.stats.corruption.spellsCast += 1;
      sv.stats.corruption.corruptionLevel += 1;
      window.awardCombatPillarXP("mind", 6);
      log.push("💉 You slice your palm and whip a lance of boiling blood into " + e.name + " (-10 HP, -" + bDmg + " Enemy HP)!");
    }
    else if (command === "dawn_smite") {
      sv.mana = Math.max(0, sv.mana - 15);
      var vsEvil = (e.id === "orc_scout" || e.id === "corrupted_knight") ? 12 : 0;
      var sDmg = Math.max(8, might + will + 6 + vsEvil);
      e.hp = Math.max(0, e.hp - sDmg);
      e.guard = Math.max(0, e.guard - 25);
      window.awardCombatPillarXP("mind", 5);
      log.push("☀️ Radiant light erupts from your strike, searing " + e.name + " (-" + sDmg + " HP, -25 Guard)!");
    }
    else if (command === "flash_clothes") {
      if (sv.clothes.upper === "dressed") {
        sv.clothes.upper = "displaced";
        p.chestState = "exposed";
      } else if (sv.clothes.lower === "dressed") {
        sv.clothes.lower = "displaced";
        if (sv.clothes.under !== "dressed") {
          p.groinState = "exposed";
          p.rearState = "exposed";
        }
      } else if (sv.clothes.under === "dressed") {
        sv.clothes.under = "displaced";
        p.groinState = "exposed";
        p.rearState = "exposed";
      }
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.awardCombatPillarXP("mind", 4);

      if (e.attraction > 0) {
        var gLoss = (window.isSkillUnlocked("lst_t1_exh") ? 28 : 18) + influence;
        e.guard = Math.max(0, e.guard - gLoss);
        var lust = window.applyEnemyArousal(c, 16, false);
        log.push("👁️ You deliberately pull your clothing aside, baring your skin! " + e.name + " stares hungrily (-" + gLoss + " Guard, +" + lust + " Arousal).");
      } else {
        e.anger = Math.clamp(e.anger + 15, 0, 100);
        log.push("👁️ You bare your skin, but " + e.name + " is completely unimpressed and takes it as an insult (+15 Anger)!");
      }
    }
    else if (command === "sultry_taunt") {
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.awardCombatPillarXP("mind", 4);
      if (e.attraction > 0) {
        var tGuard = 16 + influence * 2;
        e.guard = Math.max(0, e.guard - tGuard);
        e.anger = Math.clamp(e.anger - 10, 0, 100);
        var tLust = window.applyEnemyArousal(c, 14 + influence, false);
        log.push("💋 You trace a hand down your body with a slow, inviting smile (-" + tGuard + " Guard, +" + tLust + " Enemy Arousal).");
      } else {
        e.anger = Math.clamp(e.anger + 12, 0, 100);
        log.push("💋 Your seductive taunt falls flat against " + e.name + "'s preferences (+12 Anger).");
      }
    }
    else if (command === "invite_clinch") {
      c.range = "grapple";
      e.guard = Math.max(0, e.guard - 25);
      e.anger = Math.clamp(e.anger - 15, 0, 100);
      c.submissiveActs += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 2, 0, 100);
      window.awardCombatPillarXP("mind", 4);
      log.push("⛓️ You lower your guard and step straight into " + e.name + "'s reach, shifting the fight into a close clinch (-25 Guard)!");
    }
  }
  else {
    /* --- CLINCH / GROUND MULTI-LIMB TURN --- */
    var didCover = false;
    var didSquirm = false;

    if (!p.leftGrip || !p.rightGrip) {
      if (act.hands === "strike") {
        var cDmg = Math.max(3, might + Math.floor(Math.random() * 5) - painPenalty);
        e.hp = Math.max(0, e.hp - cDmg);
        e.guard = Math.max(0, e.guard - 10);
        e.anger = Math.clamp(e.anger + 8, 0, 100);
        sv.stamina = Math.max(0, sv.stamina - Math.round(3 * drainMult));
        sv.stats.combat.attacksMade += 1;
        c.dominantActs += 1;
        window.awardCombatPillarXP("physique", 3);
        log.push("You drive a close-range strike into " + e.name + " (-" + cDmg + " HP, +Anger).");
      } else if (act.hands === "caress") {
        sv.stats.adult.seductionsUsed += 1;
        c.dominantActs += 1;
        window.awardCombatPillarXP("mind", 3);
        var cLust = window.applyEnemyArousal(c, 12 + influence, true);
        e.anger = Math.clamp(e.anger - 6, 0, 100);
        log.push("You stroke and caress " + e.name + "'s body at close quarters (+" + cLust + " Enemy Arousal).");
      } else if (act.hands === "fix_clothes") {
        var isCurrentlyPenetrated = (p.groinState === "penetrated" || p.rearState === "penetrated");
        if (sv.clothes.under === "displaced") {
          if (isCurrentlyPenetrated) {
            log.push("You cannot pull your underwear back up while pinned in place!");
          } else {
            sv.clothes.under = "dressed";
            p.groinState = "covered";
            p.rearState = "covered";
            log.push("You hastily pull your underwear back into place.");
          }
        } else if (sv.clothes.lower === "displaced") {
          if (isCurrentlyPenetrated) {
            log.push("You cannot tug your trousers up right now!");
          } else {
            sv.clothes.lower = "dressed";
            log.push("You tug your trousers back up.");
          }
        } else if (sv.clothes.upper === "displaced") {
          sv.clothes.upper = "dressed";
          p.chestState = "covered";
          log.push("You pull your tunic back over your chest.");
        } else {
          log.push("Your clothes are already adjusted.");
        }
      } else if (act.hands === "cover") {
        didCover = true;
        log.push("You use your free arm to shield your exposed body.");
      } else if (act.hands === "point_blank_bolt") {
        if ((sv.mana || 0) >= 15) {
          sv.mana -= 15;
          isMagicFinish = true;
          var pbDmg = Math.max(7, (will * 2) + 4);
          e.hp = Math.max(0, e.hp - pbDmg);
          e.guard = Math.max(0, e.guard - 18);
          e.anger = Math.clamp(e.anger + 12, 0, 100);
          sv.stats.corruption.spellsCast += 1;
          window.awardCombatPillarXP("mind", 4);
          log.push("⚡ You detonate an Arcane Bolt point-blank into " + e.name + "'s chest (-" + pbDmg + " HP)!");
        } else {
          log.push("You try to gather mana at point-blank range, but your reserves are too low!");
        }
      }
    } else {
      if (act.hands === "struggle") {
        var roll = might + grace + Math.floor(Math.random() * 6) - painPenalty;
        sv.stamina = Math.max(0, sv.stamina - Math.round(4 * drainMult));
        e.anger = Math.clamp(e.anger + 5, 0, 100);
        if (roll >= e.difficulty * 2) {
          p.leftGrip = null;
          p.rightGrip = null;
          window.awardCombatPillarXP("physique", 3);
          log.push("You wrench your wrists free from " + e.name + "'s grasp!");
        } else {
          log.push("You strain against their iron grip, but your arms remain pinned.");
        }
      } else {
        c.submissiveActs += 1;
        e.anger = Math.clamp(e.anger - 4, 0, 100);
        window.awardCombatPillarXP("mind", 2);
        log.push("You stop fighting the grip on your wrists, letting tension ease.");
      }
    }

    if (!p.legsGrip) {
      if (act.legs === "kick") {
        var kDmg = Math.max(4, might + 3 + Math.floor(Math.random() * 5) - painPenalty);
        e.hp = Math.max(0, e.hp - kDmg);
        e.anger = Math.clamp(e.anger + 10, 0, 100);
        sv.stamina = Math.max(0, sv.stamina - Math.round(5 * drainMult));
        sv.stats.combat.attacksMade += 1;
        window.awardCombatPillarXP("physique", 3);
        if (Math.random() < 0.28) {
          e.staggered = 1;
          log.push("You drive a knee into " + e.name + ", staggering them (-" + kDmg + " HP)!");
        } else {
          log.push("You kick hard at " + e.name + " (-" + kDmg + " HP).");
        }
      } else if (act.legs === "tease") {
        var lLust = window.applyEnemyArousal(c, 10 + influence, true);
        e.anger = Math.clamp(e.anger - 5, 0, 100);
        window.awardCombatPillarXP("mind", 3);
        log.push("You hook your leg around " + e.name + "'s hip, pressing close (+" + lLust + " Enemy Arousal).");
      } else if (act.legs === "escape") {
        if (!p.leftGrip && !p.rightGrip && p.groinState !== "penetrated" && p.rearState !== "penetrated") {
          var escRoll = grace + Math.floor(Math.random() * 6) - painPenalty;
          if (escRoll >= e.difficulty) {
            c.range = "distant";
            sv.stats.combat.dodges += 1;
            window.awardCombatPillarXP("physique", 4);
            log.push("💨 You shove back and leap out of the clinch, restoring distance!");
          } else {
            log.push("You try to break out of the clinch, but " + e.name + " keeps you cornered!");
          }
        } else {
          log.push("You cannot break away while your arms or body are held!");
        }
      }
    } else {
      if (act.legs === "struggle") {
        var legRoll = might + grace + Math.floor(Math.random() * 6) - painPenalty;
        sv.stamina = Math.max(0, sv.stamina - Math.round(5 * drainMult));
        if (legRoll >= e.difficulty * 2) {
          p.legsGrip = null;
          if (c.range === "pinned") c.range = "grapple";
          window.awardCombatPillarXP("physique", 3);
          log.push("You thrash your legs free from " + e.name + "'s hold!");
        } else {
          log.push("You kick against their weight, failing to free your legs.");
        }
      } else {
        c.submissiveActs += 1;
        e.anger = Math.clamp(e.anger - 5, 0, 100);
        var spLust = window.applyEnemyArousal(c, 10, true);
        window.awardCombatPillarXP("mind", 3);
        log.push("You part your thighs submissively (+" + spLust + " Enemy Arousal).");
      }
    }

    if (p.mouthState === "free") {
      if (act.mouth === "scream") {
        e.anger = Math.clamp(e.anger + 12, 0, 100);
        if (c.inTown) {
          p.screamProgress = Math.clamp(p.screamProgress + 40, 0, 100);
          log.push("You cry out for help! Distant boots echo on the stones (Guard Alert: " + p.screamProgress + "%).");
        } else {
          log.push("You scream into the dark, but no guards are near.");
        }
      } else if (act.mouth === "soothe") {
        var calm = Math.max(6, influence * 2 + 4);
        e.anger = Math.clamp(e.anger - calm, 0, 100);
        c.submissiveActs += 1;
        log.push("You speak softly to calm " + e.name + " (-" + calm + " Anger).");
      } else if (act.mouth === "bite") {
        var bteDmg = Math.max(6, might + 4);
        e.hp = Math.max(0, e.hp - bteDmg);
        e.anger = Math.clamp(e.anger + 20, 0, 100);
        e.staggered = 1;
        log.push("You bite down hard on " + e.name + "! They howl in pain (-" + bteDmg + " HP, ++Anger).");
      } else if (act.mouth === "kiss") {
        var kLust = window.applyEnemyArousal(c, 14 + influence * 2, true);
        e.anger = Math.clamp(e.anger - 8, 0, 100);
        p.mouthState = "kissed";
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 8 - willArousalResist), 0, sv.maxArousal);
        window.awardCombatPillarXP("mind", 3);
        log.push("You press a heated kiss against " + e.name + "'s lips (+" + kLust + " Enemy Arousal).");
      } else if (act.mouth === "siphon_kiss") {
        var siphLust = window.applyEnemyArousal(c, 16 + influence * 2, true);
        sv.mana = Math.clamp(sv.mana + 18, 0, sv.maxMana);
        sv.stamina = Math.clamp(sv.stamina + 10, 0, sv.maxStamina);
        window.awardCombatPillarXP("mind", 4);
        log.push("🔮 Essence Kiss! You draw warm arcane energy from " + e.name + "'s breath (+18 Mana, +10 Stamina, +" + siphLust + " Enemy Arousal)!");
      }
    } else if (p.mouthState === "covered") {
      if (act.mouth === "bite") {
        var hbDmg = Math.max(5, might + 3);
        e.hp = Math.max(0, e.hp - hbDmg);
        e.anger = Math.clamp(e.anger + 18, 0, 100);
        p.mouthState = "free";
        log.push("You bite the palm over your mouth, forcing " + e.name + " to jerk back!");
      } else {
        if (might + grace + Math.floor(Math.random() * 5) >= e.difficulty * 2) {
          p.mouthState = "free";
          log.push("You twist your head free from " + e.name + "'s hand.");
        } else {
          log.push("Your muffled sounds are smothered against their palm.");
        }
      }
    } else {
      if (act.mouth === "pull_away") {
        if (might + grace + Math.floor(Math.random() * 5) >= e.difficulty * 2) {
          p.mouthState = "free";
          log.push("You wrench your head back, breaking contact.");
        } else {
          log.push("You try to pull away, but " + e.name + " holds your nape steady.");
        }
      } else if (act.mouth === "siphon_kiss") {
        var siph2 = window.applyEnemyArousal(c, 18 + influence * 2, true);
        sv.mana = Math.clamp(sv.mana + 18, 0, sv.maxMana);
        sv.stamina = Math.clamp(sv.stamina + 10, 0, sv.maxStamina);
        window.awardCombatPillarXP("mind", 4);
        log.push("🔮 You drain essence directly through the kiss (+18 Mana, +10 Stamina, +" + siph2 + " Enemy Arousal)!");
      } else {
        var sLust = window.applyEnemyArousal(c, 16 + influence * 2, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 10 - willArousalResist), 0, sv.maxArousal);
        c.submissiveActs += 1;
        window.awardCombatPillarXP("mind", 3);
        log.push("You comply with your mouth, driving " + e.name + "'s arousal sharply higher (+" + sLust + ").");
      }
    }

    var isPen = (p.groinState === "penetrated" || p.rearState === "penetrated");
    if (!isPen) {
      if (act.body === "squirm") {
        didSquirm = true;
        log.push("You twist and squirm your hips to keep " + e.name + " off balance.");
      } else if (act.body === "grind") {
        var gLust = window.applyEnemyArousal(c, 14, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 9 - willArousalResist), 0, sv.maxArousal);
        window.awardCombatPillarXP("mind", 3);
        log.push("You grind your hips against " + e.name + " (+" + gLust + " Enemy Arousal).");
      }
    } else {
      if (act.body === "pull_off") {
        if (!p.legsGrip && (might + grace + Math.floor(Math.random() * 6) >= e.difficulty * 2 + 2)) {
          p.groinState = "exposed";
          p.rearState = "exposed";
          log.push("You heave your hips back and slip free of " + e.name + "'s hold!");
        } else {
          sv.pain = Math.clamp(sv.pain + 5, 0, 100);
          log.push("You try to pull free, but " + e.name + " holds your hips pinned.");
        }
      } else if (act.body === "serpent_rhythm") {
        var srLust = window.applyEnemyArousal(c, 26 + influence * 2, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 7 - willArousalResist), 0, sv.maxArousal);
        c.dominantActs += 1;
        window.awardCombatPillarXP("mind", 5);
        log.push("🐍 Serpent's Rhythm! You roll your hips with practiced control, pushing " + e.name + " toward the edge (+" + srLust + " Enemy Arousal)!");
      } else if (act.body === "move_hips") {
        var hLust = window.applyEnemyArousal(c, 18 + influence * 2, true);
        sv.arousal = Math.clamp(sv.arousal + Math.max(3, 15 - willArousalResist), 0, sv.maxArousal);
        c.submissiveActs += 1;
        window.awardCombatPillarXP("mind", 4);
        log.push("You move your hips in rhythm with " + e.name + " (+" + hLust + " Enemy Arousal).");
      } else {
        sv.pain = Math.clamp(sv.pain - 4, 0, 100);
        sv.arousal = Math.clamp(sv.arousal + Math.max(2, 10 - willArousalResist), 0, sv.maxArousal);
        c.submissiveActs += 1;
        log.push("You breathe steadily and endure the rhythm.");
      }
    }
  }

  /* =====================================================================
     2. CHECK TARGET DEFEAT / GUARD RESCUE / FULL ENCOUNTER VICTORY
     ===================================================================== */
  if (e.hp <= 0 || e.arousal >= 100) {
    var defeatedByLust = (e.arousal >= 100 && e.hp > 0);
    sv.money = (sv.money || 0) + e.lootCoins;

    if (defeatedByLust) {
      sv.stats.adult.sexCount += 1;
      sv.lewdness = Math.clamp(sv.lewdness + 3, 0, 100);
      if (c.submissiveActs >= c.dominantActs) {
        sv.stats.adult.submissionCount += 1;
      } else {
        sv.stats.adult.dominationCount += 1;
      }
      if (e.gender !== "female" && (p.groinState === "penetrated" || p.rearState === "penetrated")) {
        sv.stats.adult.creampiesReceived += 1;
        log.push("💦 " + e.name + " shudders violently and climaxes deep inside you!");
      } else {
        log.push("💦 " + e.name + " groans loudly, reaches climax, and drops out of the fight!");
      }
    } else {
      sv.stats.combat.kills += 1;
      log.push("💀 " + e.name + " collapses onto the ground, defeated!");
    }

    var remaining = c.enemies.filter(function(foe) { return !window.isEnemyDefeated(foe); });
    if (remaining.length > 0) {
      c.range = "distant";
      p.leftGrip = null;
      p.rightGrip = null;
      p.legsGrip = null;
      window.syncCombatTarget(c);
      log.push("⚔️ You shift your focus to " + c.enemy.name + "!");
    } else {
      sv.stats.combat.combatsWon += 1;
      if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
        sv.regionThreat[c.zone] = Math.clamp(sv.regionThreat[c.zone] + (defeatedByLust ? 3 : 5), 0, 100);
      }

      var totalCoins = 0;
      var totalBaseXp = 0;
      var maxEnemyLv = 1;
      for (var j = 0; j < c.enemies.length; j++) {
        totalCoins += c.enemies[j].lootCoins;
        totalBaseXp += c.enemies[j].baseXp;
        if (c.enemies[j].level > maxEnemyLv) maxEnemyLv = c.enemies[j].level;
      }

      var winPillar = (defeatedByLust || isMagicFinish) ? "mind" : "physique";
      var scaledWinXp = (typeof window.calcScaledCombatXP === "function")
        ? window.calcScaledCombatXP(totalBaseXp, maxEnemyLv, winPillar)
        : totalBaseXp;
      var gainedWinXp = window.awardCombatPillarXP(winPillar, scaledWinXp);
      var pillarLabel = (winPillar === "mind") ? "Mind XP" : "Physique XP";

      c.outcome = defeatedByLust ? "npc_climax" : "victory";
      c.outcomeText = "All opponents are defeated! You recover " + totalCoins + " coins and +" + gainedWinXp + " " + pillarLabel + ".";
      c.log = log;
      return;
    }
  }

  if (c.inTown && p.screamProgress >= 100) {
    c.outcome = "rescued";
    c.outcomeText = "Watchman Marek rounds the corner with a raised halberd! Your attackers curse and flee into the shadows.";
    c.log = log;
    return;
  }

  /* =====================================================================
     3. ENEMY AI TURN
     ===================================================================== */
  window.syncCombatTarget(c);
  e = c.enemy;

  if (e.staggered > 0) {
    e.staggered -= 1;
    log.push(e.name + " reels from your blow and recovers their footing.");
  } else if (c.range === "distant") {
    if (c.evading && Math.random() < (0.45 + grace * 0.03)) {
      sv.stats.combat.dodges += 1;
      window.awardCombatPillarXP("physique", 3);
      log.push("💨 You nimbly sidestep " + e.name + "'s lunge!");
    } else if (e.anger >= 65 || (e.attraction <= 0 && e.arousal < 30)) {
      var rDmg = Math.max(1, Math.round((9 + Math.floor(Math.random() * 6)) * e.roughness * (e.dmgMult || 1)) - dmgReduce);
      sv.health = Math.max(0, sv.health - rDmg);
      sv.pain = Math.clamp(sv.pain + Math.round(10 * e.roughness), 0, 100);
      sv.stats.combat.hitsTaken += 1;
      sv.stats.combat.damageTaken += rDmg;
      if (window.isSkillUnlocked("lst_t2_maso")) {
        sv.stamina = Math.clamp(sv.stamina + 6, 0, sv.maxStamina);
        sv.arousal = Math.clamp(sv.arousal + 10, 0, sv.maxArousal);
      }
      log.push("⚔️ " + e.name + " slashes at you (-" + rDmg + " HP, +Pain)!");
    } else {
      c.range = "grapple";
      p.leftGrip = "grabbed";
      log.push(e.name + " lunges inside your guard, seizing your left wrist and pulling you into a clinch!");
    }
  } else {
    if (e.anger >= 70 && Math.random() < 0.50) {
      var rawDmg = Math.round((8 + Math.floor(Math.random() * 6)) * e.roughness * (e.dmgMult || 1));
      var finalDmg = Math.max(1, rawDmg - dmgReduce);
      sv.health = Math.max(0, sv.health - finalDmg);
      sv.pain = Math.clamp(sv.pain + Math.round(12 * e.roughness), 0, 100);
      sv.stats.combat.hitsTaken += 1;
      sv.stats.combat.damageTaken += finalDmg;
      if (window.isSkillUnlocked("lst_t2_maso")) {
        sv.stamina = Math.clamp(sv.stamina + 6, 0, sv.maxStamina);
        sv.arousal = Math.clamp(sv.arousal + 12, 0, sv.maxArousal);
      }
      log.push("Enraged, " + e.name + " strikes you brutally (-" + finalDmg + " HP, +Pain)!");
    } else {
      if (c.inTown && p.screamProgress > 0 && p.mouthState === "free" && Math.random() < 0.6) {
        p.mouthState = "covered";
        log.push(e.name + " clamps a rough hand over your mouth to muffle your screams!");
      }
      else if (!p.leftGrip && Math.random() < 0.45) {
        p.leftGrip = "grabbed";
        log.push(e.name + " seizes your left wrist in a tight grip!");
      } else if (!p.rightGrip && Math.random() < 0.45) {
        p.rightGrip = "grabbed";
        log.push(e.name + " pins your right wrist!");
      } else if (c.range === "grapple" && (p.leftGrip || p.rightGrip) && Math.random() < 0.5) {
        c.range = "pinned";
        log.push(e.name + " slams you back against the wall, pinning your shoulders!");
      }
      else if (sv.clothes.upper === "dressed" && Math.random() < (didCover ? 0.3 : 0.65)) {
        sv.clothes.upper = "displaced";
        p.chestState = "exposed";
        log.push(e.name + " yanks your tunic aside, baring your chest!");
      } else if (sv.clothes.lower === "dressed" && Math.random() < (didSquirm ? 0.3 : 0.65)) {
        sv.clothes.lower = "displaced";
        log.push(e.name + " tugs your trousers down past your hips!");
      } else if (sv.clothes.lower === "displaced" && sv.clothes.under === "dressed" && Math.random() < (didSquirm ? 0.3 : 0.65)) {
        sv.clothes.under = "displaced";
        p.groinState = "exposed";
        p.rearState = "exposed";
        log.push(e.name + " pulls your underwear aside, leaving your lower body exposed!");
      }
      else if (!p.legsGrip && p.groinState === "exposed" && Math.random() < 0.6) {
        p.legsGrip = "spread";
        c.range = "pinned";
        log.push(e.name + " forces your thighs apart and pins your legs!");
      }
      else if ((p.groinState === "exposed" || p.rearState === "exposed") && (p.legsGrip || c.range === "pinned") && p.groinState !== "penetrated" && e.attraction > 0) {
        p.groinState = "penetrated";
        var pSelfArousal = Math.max(3, (window.isSkillUnlocked("sol_t1_will") ? 10 : 14) - willArousalResist);
        sv.arousal = Math.clamp(sv.arousal + pSelfArousal, 0, sv.maxArousal);
        window.applyEnemyArousal(c, e.lustGain + 6, true);
        if (e.gender === "female") {
          log.push(e.name + " straddles your hips and presses her body flush against yours! (+" + pSelfArousal + " Arousal)");
        } else {
          var entryPain = Math.round(10 * e.roughness);
          sv.pain = Math.clamp(sv.pain + entryPain, 0, 100);
          log.push(e.name + " presses forward and penetrates you! (+" + pSelfArousal + " Arousal, +" + entryPain + " Pain)");
        }
      } else if (p.groinState === "penetrated" || p.rearState === "penetrated") {
        var thrustArousal = didCover ? 10 : 15;
        if (window.isSkillUnlocked("sol_t1_will")) thrustArousal = Math.round(thrustArousal * 0.75);
        thrustArousal = Math.max(3, thrustArousal - willArousalResist);
        var thrustPain = (e.gender !== "female" && e.anger >= 50) ? Math.round(7 * e.roughness) : 0;
        sv.arousal = Math.clamp(sv.arousal + thrustArousal, 0, sv.maxArousal);
        sv.pain = Math.clamp(sv.pain + thrustPain, 0, 100);
        var tEnemyLust = window.applyEnemyArousal(c, e.lustGain + 6, true);
        if (e.gender === "female") {
          log.push(e.name + " grinds her hips relentlessly against you (+" + thrustArousal + " Your Arousal, +" + tEnemyLust + " Enemy Arousal).");
        } else {
          log.push(e.name + " thrusts relentlessly against you (+" + thrustArousal + " Your Arousal, +" + tEnemyLust + " Enemy Arousal).");
        }
      } else {
        var caressArousal = didCover ? 7 : 13;
        if (window.isSkillUnlocked("sol_t1_will")) caressArousal = Math.round(caressArousal * 0.75);
        caressArousal = Math.max(2, caressArousal - willArousalResist);
        sv.arousal = Math.clamp(sv.arousal + caressArousal, 0, sv.maxArousal);
        var fEnemyLust = window.applyEnemyArousal(c, e.lustGain, true);
        if (p.mouthState === "free" && e.attraction > 0 && Math.random() < 0.35) {
          p.mouthState = "kissed";
          log.push(e.name + " captures your lips in a forceful kiss while roaming hands over your body (+" + caressArousal + " Arousal, +" + fEnemyLust + " Enemy Arousal).");
        } else {
          log.push(e.name + " gropes and presses against your body (+" + caressArousal + " Arousal, +" + fEnemyLust + " Enemy Arousal).");
        }
      }
    }
  }

  /* =====================================================================
     4. ORGASM & DEFEAT CHECKS
     ===================================================================== */
  if (sv.arousal >= sv.maxArousal) {
    sv.arousal = 25;
    sv.stats.adult.orgasmCount += 1;
    sv.lewdness = Math.clamp(sv.lewdness + 4, 0, 100);
    window.awardCombatPillarXP("mind", 4);
    e.arousal = Math.clamp(e.arousal + 14, 0, 100);

    if (window.isSkillUnlocked("lst_t3_resilient")) {
      sv.mana = Math.clamp(sv.mana + 25, 0, sv.maxMana);
      sv.health = Math.clamp(sv.health + 20, 0, sv.maxHealth);
      log.push("♾️ Endless Stamina! You climax in a wave of dark euphoria without losing your footing (+1 Orgasm, +25 Mana, +20 HP)!");
    } else {
      sv.stamina = Math.max(0, sv.stamina - 15);
      p.stunned = 1;
      log.push("🔥 Overwhelmed by stimulation, you climax involuntarily! Your knees buckle (+1 Orgasm, Stunned 1 turn).");
    }
  }

  if (sv.health <= 0 || (sv.stamina <= 0 && sv.pain >= 90)) {
    sv.health = Math.max(5, sv.health);
    sv.stats.trauma.nearDeathEvents += 1;
    sv.stats.morality.sanityLossEvents += 1;
    var stolen = Math.min(sv.money || 0, 10);
    sv.money = (sv.money || 0) - stolen;
    c.outcome = "defeat";
    c.outcomeText = "Exhausted and battered, you black out. When you come to, your attackers are gone" + (stolen > 0 ? " along with " + stolen + " coins." : ".");
    c.log = log;
    return;
  }

  c.turn += 1;
  if (c.range !== "distant") {
    window.syncDefaultActions(c);
  }
  c.log = log;
};