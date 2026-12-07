window.gainDisciplineXP = function(discKey, amount) {
  var sv = State.variables;
  var d = sv.disciplines[discKey];
  if (d) {
    d.xp += amount;
    while (d.xp >= d.nextXp) {
      d.xp -= d.nextXp;
      d.level += 1;
      d.nextXp = Math.round(d.nextXp * 1.45);
      var meta = window.DisciplineDB[discKey];
      sv.perkAlerts.push(meta.icon + " " + meta.name + " reached Tier Lv." + d.level + "!");
    }
  }

  /* Route action XP into Core Pillars (Physique or Mind) */
  if (window.gainCoreXP) {
    var routeMap = {
      body:     { pillar: "physique", sub: "might" },
      survival: { pillar: "physique", sub: "grace" },
      lust:     { pillar: "mind",     sub: "influence" },
      craft:    { pillar: "mind",     sub: "craft" },
      mind:     { pillar: "mind",     sub: "craft" },
      soul:     { pillar: "mind",     sub: "will" }
    };
    var target = routeMap[discKey];
    if (target) {
      window.gainCoreXP(target.pillar, amount, target.sub);
    }
  }
};

window.hasSkill = function(skillId) {
  return (State.variables.unlockedSkills || []).includes(skillId);
};

window.getStatCounterValue = function(statPath) {
  var parts = statPath.split(".");
  var obj = State.variables.stats;
  for (var i = 0; i < parts.length; i++) {
    if (!obj) return 0;
    obj = obj[parts[i]];
  }
  return obj || 0;
};

window.getSkillState = function(skillId) {
  if (window.hasSkill(skillId)) return "unlocked";
  var sk = window.SkillDB[skillId];
  if (!sk) return "locked";

  /* Secret Parasite branch check */
  if (sk.secretParasite && (State.variables.parasiteLoad || 0) < 100) {
    return "secret_locked";
  }

  var d = State.variables.disciplines[sk.discipline];
  var parentOk = !sk.parent || window.hasSkill(sk.parent);
  var levelOk = d && d.level >= sk.reqLevel;
  var countOk = window.getStatCounterValue(sk.statPath) >= sk.reqCount;

  if (parentOk && levelOk && countOk) return "available";
  if (parentOk && levelOk) return "partial";
  return "locked";
};

window.unlockSkill = function(skillId) {
  if (window.getSkillState(skillId) !== "available") return "Requirements not yet met.";
  State.variables.unlockedSkills.push(skillId);
  var sk = window.SkillDB[skillId];
  return "Awakened '" + sk.name + "'!";
};

window.getSkillNode = function(discKey, tier, col) {
  for (var id in window.SkillDB) {
    var sk = window.SkillDB[id];
    if (sk.discipline === discKey && sk.tier === tier && sk.col === col) return sk;
  }
  return null;
};

window.getFirstSkillInDiscipline = function(discKey) {
  for (var id in window.SkillDB) {
    if (window.SkillDB[id].discipline === discKey) return window.SkillDB[id];
  }
  return window.SkillDB["srv_t1_scav"];
};

window.renderDisciplineStats = function(discKey) {
  var s = State.variables.stats;
  if (discKey === "lust") {
    return "• <b>Intimate Encounters:</b> " + s.adult.sexCount +
           " &nbsp;|&nbsp; <b>Orgasms:</b> " + s.adult.orgasmCount +
           " &nbsp;|&nbsp; <b>Seductions:</b> " + s.adult.seductionsUsed + "<br>" +
           "• <b>Public Exposures:</b> " + s.adult.publicExposures +
           " &nbsp;|&nbsp; <b>Night Semi-Nude Walks:</b> " + s.adult.nightExposedWalks + "<br>" +
           "• <b>Submissive Acts:</b> " + s.adult.submissionCount +
           " &nbsp;|&nbsp; <b>Dominant Acts:</b> " + s.adult.dominationCount +
           " &nbsp;|&nbsp; <b>Creampies:</b> " + s.adult.creampiesReceived;
  }
  if (discKey === "survival") {
    return "• <b>Spots Scavenged:</b> " + s.survival.spotsScavenged +
           " &nbsp;|&nbsp; <b>Herbs Gathered:</b> " + s.survival.herbsGathered +
           " &nbsp;|&nbsp; <b>Dodges:</b> " + s.combat.dodges + "<br>" +
           "• <b>Traps Set:</b> " + s.survival.trapsSet +
           " &nbsp;|&nbsp; <b>Pockets Picked:</b> " + s.crime.pocketsPicked;
  }
  if (discKey === "soul") {
    return "• <b>Prayers Offered:</b> " + s.faith.prayersOffered +
           " &nbsp;|&nbsp; <b>Sacred Offerings:</b> " + s.faith.sacredOfferings + "<br>" +
           "• <b>Abyssal Corruption:</b> " + s.corruption.corruptionLevel +
           " &nbsp;|&nbsp; <b>Parasite Load:</b> " + State.variables.parasiteLoad + "%";
  }
  if (discKey === "craft") {
    return "• <b>Potions Brewed:</b> " + s.craft.potionsBrewed +
           " &nbsp;|&nbsp; <b>Items Crafted:</b> " + s.craft.itemsCrafted +
           " &nbsp;|&nbsp; <b>Gear Repaired:</b> " + s.craft.gearRepaired;
  }
  if (discKey === "body") {
    return "• <b>Combats Won:</b> " + s.combat.combatsWon +
           " &nbsp;|&nbsp; <b>Attacks Made:</b> " + s.combat.attacksMade +
           " &nbsp;|&nbsp; <b>Hits Taken:</b> " + s.combat.hitsTaken + "<br>" +
           "• <b>Damage Taken:</b> " + s.combat.damageTaken +
           " &nbsp;|&nbsp; <b>Wounds Treated:</b> " + s.survival.injuriesTreated +
           " &nbsp;|&nbsp; <b>Scars:</b> " + s.trauma.scarsAcquired;
  }
  return "• <b>Combat Spells Cast:</b> " + s.corruption.spellsCast +
         " &nbsp;|&nbsp; <b>Blood Rituals:</b> " + s.corruption.bloodMagicCast + "<br>" +
         "• <b>Items Bought:</b> " + s.social.itemsBought +
         " &nbsp;|&nbsp; <b>Haggles:</b> " + s.social.successfulHaggles +
         " &nbsp;|&nbsp; <b>Persuasions:</b> " + s.social.persuasions;
};