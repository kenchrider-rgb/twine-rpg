window.getStat = function(statName) {
  var sv = State.variables;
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
