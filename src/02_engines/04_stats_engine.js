/* Unified Hero Level = highest of Physique or Mind */
window.getHeroLevel = function() {
  var sv = State.variables;
  var pLv = (sv.physique && sv.physique.level) ? sv.physique.level : 1;
  var mLv = (sv.mind && sv.mind.level) ? sv.mind.level : 1;
  return Math.max(pLv, mLv);
};

/* Milestone tier every 5 Hero Levels (0 at Lv.1-4, 1 at Lv.5-9, 2 at Lv.10-14...) */
window.getHeroMilestoneTier = function() {
  return Math.floor(window.getHeroLevel() / 5);
};

/* Sync resource caps from Physique, Mind & Hero Milestones */
window.syncCoreStats = function() {
  var sv = State.variables;
  if (!sv.physique || !sv.mind) return;

  var p = sv.physique;
  var m = sv.mind;
  var milestone = window.getHeroMilestoneTier();

  var oldMaxHp = sv.maxHealth || 100;
  var oldMaxStam = sv.maxStamina || 100;
  var oldMaxMana = sv.maxMana || 100;

  var milestoneCapBonus = milestone * 15;
  sv.maxHealth  = 85 + (p.level * 5) + (p.grit * 10) + milestoneCapBonus;
  sv.maxStamina = 85 + (p.level * 5) + (p.grit * 10) + milestoneCapBonus;
  sv.maxMana    = 85 + (m.level * 5) + (m.will * 10) + milestoneCapBonus;

  if (sv.maxHealth > oldMaxHp)   sv.health  = Math.min(sv.maxHealth, sv.health + (sv.maxHealth - oldMaxHp));
  if (sv.maxStamina > oldMaxStam) sv.stamina = Math.min(sv.maxStamina, sv.stamina + (sv.maxStamina - oldMaxStam));
  if (sv.maxMana > oldMaxMana)   sv.mana    = Math.min(sv.maxMana, sv.mana + (sv.maxMana - oldMaxMana));
};

/* Award XP to Physique or Mind (Direct progression, no focus mechanic) */
window.gainPillarXP = function(pillar, amount) {
  var sv = State.variables;
  var p = sv[pillar];
  if (!p || amount <= 0) return 0;

  var finalAmount = Math.max(1, Math.round(amount));
  p.xp += finalAmount;
  var leveledUp = false;

  while (p.xp >= p.nextXp) {
    p.xp -= p.nextXp;
    p.level += 1;
    p.points += 1;
    p.nextXp = Math.floor(100 * Math.pow(p.level, 1.55));
    leveledUp = true;

    var label = (pillar === "physique") ? "💪 Physique" : "🧠 Mind";
    if (Array.isArray(sv.perkAlerts)) {
      sv.perkAlerts.push(label + " reached Level " + p.level + "! (+1 Specialization Point)");
    }
  }

  if (leveledUp) {
    window.syncCoreStats();
  }
  return finalAmount;
};

/* Spend an unspent specialization point into one of the 3 sub-branches */
window.investBranchPoint = function(pillar, branch) {
  var sv = State.variables;
  var p = sv[pillar];
  if (!p || p.points <= 0) return "No unspent points available.";
  if (p[branch] === undefined) return "Invalid specialization.";

  p[branch] += 1;
  p.points -= 1;
  window.syncCoreStats();

  var branchNames = {
    might: "Might", grace: "Grace", grit: "Grit",
    influence: "Influence", craft: "Craft", will: "Will"
  };
  return "Allocated +1 point to " + (branchNames[branch] || branch) + " (Rank " + p[branch] + ")!";
};

/* =========================================================================
   BODY PART MASTERY (Unified "hands" track distributes buffs per hand slot)
   ========================================================================= */
window.ensureBodyMastery = function() {
  var sv = State.variables;
  if (!sv.bodyMastery) sv.bodyMastery = {};
  var tracks = ["hands", "mouth", "breasts", "vagina", "anal", "legs"];
  tracks.forEach(function(t) {
    if (!sv.bodyMastery[t]) {
      sv.bodyMastery[t] = { level: 1, xp: 0, nextXp: 50 };
    }
  });
  if (!sv.bodyParts) {
    sv.bodyParts = {
      head: "healthy", torso: "healthy",
      leftArm: "healthy", rightArm: "healthy",
      leftLeg: "healthy", rightLeg: "healthy"
    };
  }
};

window.slotToMasteryTrack = function(slotKey) {
  if (slotKey === "leftHand" || slotKey === "rightHand") return "hands";
  return slotKey;
};

window.gainBodyMasteryXP = function(slotOrTrack, amount) {
  var sv = State.variables;
  window.ensureBodyMastery();
  var track = window.slotToMasteryTrack(slotOrTrack);
  var m = sv.bodyMastery[track];
  if (!m || amount <= 0) return 0;

  var gained = Math.max(1, Math.round(amount));
  m.xp += gained;

  while (m.xp >= m.nextXp) {
    m.xp -= m.nextXp;
    m.level += 1;
    m.nextXp = Math.floor(50 * Math.pow(m.level, 1.45));
    if (Array.isArray(sv.perkAlerts)) {
      var names = {
        hands: "Hands (Both)", mouth: "Mouth", breasts: "Breasts",
        vagina: "Vagina", anal: "Anal", legs: "Legs"
      };
      sv.perkAlerts.push("🔥 Body Mastery: " + (names[track] || track) + " reached Lv." + m.level + "!");
    }
  }
  return gained;
};

/* Returns per-slot buffs; for leftHand/rightHand distributes unified hands level per hand */
window.getBodySlotBuff = function(slotKey) {
  var sv = State.variables;
  window.ensureBodyMastery();
  var track = window.slotToMasteryTrack(slotKey);
  var m = sv.bodyMastery[track] || { level: 1 };
  var lv = m.level || 1;

  var partStatus = "healthy";
  if (slotKey === "leftHand") partStatus = sv.bodyParts.leftArm;
  else if (slotKey === "rightHand") partStatus = sv.bodyParts.rightArm;
  else if (slotKey === "legs") {
    if (sv.bodyParts.leftLeg === "missing" || sv.bodyParts.rightLeg === "missing") partStatus = "injured";
    else if (sv.bodyParts.leftLeg === "prosthetic" || sv.bodyParts.rightLeg === "prosthetic") partStatus = "prosthetic";
  }

  if (partStatus === "missing") {
    return {
      track: track, level: lv, status: "missing", disabled: true,
      lustBonus: 0, breakBonus: -99, strikeBonus: -99
    };
  }

  if (partStatus === "prosthetic") {
    return {
      track: track, level: lv, status: "prosthetic", disabled: false,
      lustBonus: 0,
      breakBonus: 2 + Math.floor((lv - 1) / 2),
      strikeBonus: 3 + Math.floor((lv - 1) / 2)
    };
  }

  var injuryPenalty = (partStatus === "injured") ? 2 : 0;
  return {
    track: track,
    level: lv,
    status: partStatus,
    disabled: false,
    /* Distributed per hand when slotKey is leftHand or rightHand */
    lustBonus: Math.max(0, (lv - 1) * 2 - injuryPenalty),
    breakBonus: Math.max(0, Math.floor((lv - 1) / 2) - injuryPenalty),
    strikeBonus: Math.max(0, Math.floor((lv - 1) / 3) - injuryPenalty)
  };
};

/* Combat XP scaling: uses unified Hero Level (-80% when 3+ levels above enemy) */
window.calcScaledCombatXP = function(baseXp, enemyLevel) {
  var heroLv = window.getHeroLevel();
  var diff = heroLv - (enemyLevel || 1);

  var mult = 1.0;
  if (diff >= 3) {
    mult = 0.20;
  } else if (diff < 0) {
    mult = 1.0 + Math.min(1.0, Math.abs(diff) * 0.20);
  }

  return Math.max(1, Math.round(baseXp * mult));
};

/* Universal d100 Roll-Under Check using Pillar Level + Branch Rank */
window.rollCheck = function(pillar, branch, difficulty) {
  var sv = State.variables;
  var p = sv[pillar] || { level: 1 };
  var rank = p[branch] || 1;
  var bonus = (typeof window.getSkillStatBonus === "function") ? (window.getSkillStatBonus(branch) || 0) : 0;
  var rawChance = (p.level * 2) + ((rank + bonus) * 8) + 25 - (difficulty || 0);
  var chance = Math.clamp(rawChance, 5, 95);
  var roll = Math.floor(Math.random() * 100) + 1;
  return {
    success: roll <= chance,
    roll: roll,
    chance: chance
  };
};

window.getStatMult = function(statName) {
  var sv = State.variables;
  var mult = 1.0;
  var passives = sv.passives || [];
  var skills = sv.unlockedSkills || [];

  for (var i = 0; i < passives.length; i++) {
    var perk = window.PerkDB && window.PerkDB[passives[i]];
    if (perk && perk.stats && perk.stats[statName] !== undefined) {
      mult *= perk.stats[statName];
    }
  }
  for (var j = 0; j < skills.length; j++) {
    var sk = window.SkillDB && window.SkillDB[skills[j]];
    if (sk && sk.stats && sk.stats[statName] !== undefined) {
      mult *= sk.stats[statName];
    }
  }
  return mult;
};

window.checkPassives = function() {
  var newlyUnlocked = [];
  var passives = State.variables.passives || [];
  var alerts = State.variables.perkAlerts || [];

  for (var id in window.PerkDB) {
    var perk = window.PerkDB[id];
    if (!passives.includes(id) && perk.check()) {
      passives.push(id);
      newlyUnlocked.push(perk.name);
      alerts.push(perk.icon + " " + perk.name + " (" + perk.desc + ")");
    }
  }
  State.variables.perkAlerts = alerts;
  return newlyUnlocked;
};

/* @deprecated Temporary shims for unmigrated passages */
window.gainCoreXP = function(pillar, amount) { return window.gainPillarXP(pillar, amount); };
window.investCorePoint = function(pillar, branch) { return window.investBranchPoint(pillar, branch); };
