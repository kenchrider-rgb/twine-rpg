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

/* Sync derived attributes & resource caps from Physique, Mind & Hero Milestones */
window.syncCoreStats = function() {
  var sv = State.variables;
  if (typeof window.ensureBodyParts === "function") {
    window.ensureBodyParts();
  }
  if (!sv.physique || !sv.mind) return;

  var p = sv.physique;
  var m = sv.mind;
  var milestone = window.getHeroMilestoneTier();

  sv.strength     = 3 + p.level + p.might;
  sv.agility      = 3 + p.level + p.grace;
  sv.intelligence = 3 + m.level + m.craft;
  sv.charisma     = 3 + m.level + m.influence;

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

/* Award XP to Physique or Mind with +25% Active Focus bonus & uncapped scaling */
window.gainCoreXP = function(pillar, amount, subTag) {
  var sv = State.variables;
  var p = sv[pillar];
  if (!p || amount <= 0) return 0;

  var finalAmount = amount;
  if (subTag && p.focus === subTag) {
    finalAmount = Math.max(1, Math.round(amount * 1.25));
  }

  p.xp += finalAmount;
  var leveledUp = false;

  while (p.xp >= p.nextXp) {
    p.xp -= p.nextXp;
    p.level += 1;
    p.points += 1;
    p.nextXp = Math.floor(100 * Math.pow(p.level, 1.55));
    leveledUp = true;

    var label = (pillar === "physique") ? "💪 Physique" : "🧠 Mind";
    sv.perkAlerts.push(label + " reached Level " + p.level + "! (+1 Specialization Point)");
  }

  if (leveledUp) {
    window.syncCoreStats();
  }
  return finalAmount;
};

/* Alias used across combat & debug passages */
window.gainPillarXP = window.gainCoreXP;

/* Spend an unspent specialization point into one of the 3 sub-branches */
window.investCorePoint = function(pillar, branch) {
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

/* Set active training focus (+25% XP gain for matching actions) */
window.setCoreFocus = function(pillar, branch) {
  var sv = State.variables;
  if (sv[pillar] && sv[pillar][branch] !== undefined) {
    sv[pillar].focus = branch;
  }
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
  var rawChance = (p.level * 2) + (rank * 8) + 25 - (difficulty || 0);
  var chance = Math.clamp(rawChance, 5, 95);
  var roll = Math.floor(Math.random() * 100) + 1;
  return {
    success: roll <= chance,
    roll: roll,
    chance: chance
  };
};

window.getStat = function(statName) {
  var sv = State.variables;
  window.syncCoreStats();
  var base = sv[statName] || 0;
  var passives = sv.passives || [];
  var skills = sv.unlockedSkills || [];

  for (var i = 0; i < passives.length; i++) {
    var perk = window.PerkDB[passives[i]];
    if (perk && perk.stats && perk.stats[statName] !== undefined) {
      base += perk.stats[statName];
    }
  }
  for (var j = 0; j < skills.length; j++) {
    var sk = window.SkillDB[skills[j]];
    if (sk && sk.stats && sk.stats[statName] !== undefined) {
      base += sk.stats[statName];
    }
  }

  /* Survival penalties when physiological needs reach critical levels */
  if (statName === "strength" || statName === "agility") {
    if (sv.thirst <= 25) base -= 2;
    if (sv.hunger <= 25) base -= 2;
  }
  if (statName === "intelligence" || statName === "charisma") {
    if (sv.sleep <= 25) base -= 2;
    if (sv.arousal >= 80 && !window.hasSkill("sol_t2_ascetic")) base -= 2;
  }
  if (statName === "agility" || statName === "charisma") {
    if (sv.bladder >= 85) base -= 2;
  }

  return Math.max(1, base);
};

window.skillCheck = function(statName, difficulty) {
  return window.getStat(statName) >= difficulty;
};

window.getStatMult = function(statName) {
  var sv = State.variables;
  var mult = 1.0;
  var passives = sv.passives || [];
  var skills = sv.unlockedSkills || [];

  for (var i = 0; i < passives.length; i++) {
    var perk = window.PerkDB[passives[i]];
    if (perk && perk.stats && perk.stats[statName] !== undefined) {
      mult *= perk.stats[statName];
    }
  }
  for (var j = 0; j < skills.length; j++) {
    var sk = window.SkillDB[skills[j]];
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