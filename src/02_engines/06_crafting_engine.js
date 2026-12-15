window.canCraftRecipe = function(recipeId) {
  var sv = State.variables;
  var rec = window.RecipeDB[recipeId];
  if (!rec) return false;
  if (rec.reqSkill && !window.hasSkill(rec.reqSkill)) return false;
  var keys = Object.keys(rec.ingredients);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if ((sv.inventory[k] || 0) < rec.ingredients[k]) return false;
  }
  return true;
};

window.craftRecipe = function(recipeId) {
  var sv = State.variables;
  if (!sv.gear) sv.gear = { weapon: null, armor: null };
  var rec = window.RecipeDB[recipeId];
  if (!rec || !window.canCraftRecipe(recipeId)) return "Missing required materials or skill.";

  var keys = Object.keys(rec.ingredients);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    sv.inventory[k] -= rec.ingredients[k];
  }

  window.addItem(rec.output.id, rec.output.qty);
  if (rec.statKey && sv.stats.craft[rec.statKey] !== undefined) {
    sv.stats.craft[rec.statKey] += 1;
  }
  if (rec.xp && typeof window.gainPillarXP === "function") {
    var xpKeys = Object.keys(rec.xp);
    for (var j = 0; j < xpKeys.length; j++) {
      var tag = xpKeys[j];
      var pillar = (tag === "craft" || tag === "mind") ? "mind" : "physique";
      window.gainPillarXP(pillar, rec.xp[tag], tag);
    }
  }

  if (rec.output.id === "iron_shiv" && !sv.gear.weapon) {
    sv.gear.weapon = "iron_shiv";
    sv.inventory["iron_shiv"] -= 1;
    window.checkPassives();
    return "Forged and equipped Forged Scrap Shiv (+4 Melee Damage)!";
  }
  if (rec.output.id === "scrap_jerkin" && !sv.gear.armor) {
    sv.gear.armor = "scrap_jerkin";
    sv.inventory["scrap_jerkin"] -= 1;
    window.checkPassives();
    return "Crafted and equipped Scrap-Plated Jerkin (+2 Armor)!";
  }

  window.checkPassives();
  return "Crafted " + rec.output.qty + "x " + window.ItemDB[rec.output.id].name + "!";
};

/* Extend useItem for new potions and equippable gear */
var _origUseItem = window.useItem;
window.useItem = function(id) {
  var sv = State.variables;
  if (!sv.gear) sv.gear = { weapon: null, armor: null };
  var inv = sv.inventory;
  if (!inv[id] || inv[id] <= 0) return "You don't have that item.";

  var potMult = window.hasSkill("crf_t2_elixir") ? 1.35 : 1.0;

  if (id === "healing_potion") {
    inv[id] -= 1;
    var heal = Math.round(45 * potMult);
    sv.health = Math.clamp(sv.health + heal, 0, sv.maxHealth);
    sv.pain = Math.clamp((sv.pain || 0) - 25, 0, 100);
    sv.stats.survival.injuriesTreated += 1;
    return "You drink the Crimson Healing Tonic (+" + heal + " HP, -25 Pain).";
  }
  if (id === "stamina_tonic") {
    inv[id] -= 1;
    var stam = Math.round(50 * potMult);
    sv.stamina = Math.clamp(sv.stamina + stam, 0, sv.maxStamina);
    sv.thirst = Math.clamp(sv.thirst + 15, 0, 100);
    return "The Bitter Vigour Draught surges through your muscles (+" + stam + " Stamina, +15 Thirst).";
  }
  if (id === "parasite_antidote") {
    inv[id] -= 1;
    var purge = Math.round(35 * potMult);
    sv.parasiteLoad = Math.max(0, (sv.parasiteLoad || 0) - purge);
    sv.stats.corruption.corruptionLevel = Math.max(0, sv.stats.corruption.corruptionLevel - 1);
    sv.health = Math.max(1, sv.health - 5);
    return "Violent chills wrack your body as the elixir burns out parasites (-" + purge + "% Parasite Load, -1 Corruption, -5 HP).";
  }
  if (id === "iron_shiv") {
    inv[id] -= 1;
    if (sv.gear.weapon) window.addItem(sv.gear.weapon, 1);
    sv.gear.weapon = "iron_shiv";
    return "Equipped Forged Scrap Shiv (+4 Melee Damage).";
  }
  if (id === "scrap_jerkin") {
    inv[id] -= 1;
    if (sv.gear.armor) window.addItem(sv.gear.armor, 1);
    sv.gear.armor = "scrap_jerkin";
    return "Equipped Scrap-Plated Jerkin (+2 Armor).";
  }

  return _origUseItem(id);
};

/* Extend combat engine for Spring-Traps and Gear bonuses */
var _origProcessCombatTurn = window.processCombatTurn;
window.processCombatTurn = function(command, extraArg) {
  var sv = State.variables;
  if (!sv.gear) sv.gear = { weapon: null, armor: null };
  var c = sv.combat;
  if (!c || c.outcome) return;

  if (typeof window.syncCombatTarget === "function") {
    window.syncCombatTarget(c);
  }

  if (command === "deploy_trap" && c.range === "distant" && (sv.inventory["spring_trap"] || 0) > 0) {
    sv.inventory["spring_trap"] -= 1;
    var grace = (typeof window.getCombatStat === "function") ? window.getCombatStat("grace") : 1;
    var trapDmg = 14 + (grace * 3);
    var guardBreak = window.hasSkill("crf_t2_ambush") ? 60 : 30;
    var target = c.enemy;

    target.hp = Math.max(0, target.hp - trapDmg);
    target.guard = Math.max(0, target.guard - guardBreak);
    target.staggered = 1;
    sv.stats.survival.trapsSet += 1;

    if (typeof window.gainPillarXP === "function") {
      window.gainPillarXP("mind", 8, "craft");
      window.gainPillarXP("physique", 6, "grace");
    }

    var trapLog = ["🪤 SNAP! " + target.name + " steps straight into your spring-trap (-" + trapDmg + " HP, -" + guardBreak + " Guard, Staggered)!"];

    if (target.hp <= 0 && !target._countedDefeat) {
      target._countedDefeat = true;
      sv.money = (sv.money || 0) + target.lootCoins;
      sv.stats.combat.kills += 1;
      if (typeof window.releaseEnemySlots === "function") {
        window.releaseEnemySlots(c, c.targetIndex);
      }
      trapLog.push("💀 " + target.name + " collapses in the bloodied jaws of your trap!");
    }

    var remaining = Array.isArray(c.enemies)
      ? c.enemies.filter(function(foe) { return !(typeof window.isEnemyDefeated === "function" ? window.isEnemyDefeated(foe) : foe.hp <= 0); })
      : (target.hp > 0 ? [target] : []);

    if (remaining.length === 0) {
      sv.stats.combat.combatsWon += 1;
      if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
        sv.regionThreat[c.zone] = Math.clamp(sv.regionThreat[c.zone] + 4, 0, 100);
      }
      c.outcome = "victory";
      c.outcomeText = "Your spring-trap finishes off the last threat!";
    } else if (typeof window.syncCombatTarget === "function") {
      window.syncCombatTarget(c);
    }

    c.turn += 1;
    c.log = trapLog;
    return;
  }

  var struckEnemy = c.enemy;
  var prevHp = struckEnemy ? struckEnemy.hp : 0;
  var prevPlayerHp = sv.health;
  _origProcessCombatTurn(command, extraArg);

  /* Apply Forged Scrap Shiv (+4 melee damage) */
  if (sv.gear.weapon === "iron_shiv" && (command === "heavy_strike" || command === "feint_jab") && struckEnemy && struckEnemy.hp < prevHp) {
    struckEnemy.hp = Math.max(0, struckEnemy.hp - 4);
    c.log.push("🗡️ Your Forged Scrap Shiv bites deeper (-4 bonus HP).");

    if (struckEnemy.hp <= 0 && !struckEnemy._countedDefeat) {
      struckEnemy._countedDefeat = true;
      sv.money = (sv.money || 0) + struckEnemy.lootCoins;
      sv.stats.combat.kills += 1;
      c.log.push("💀 " + struckEnemy.name + " collapses from the deep blade wound!");
    }

    var stillAlive = Array.isArray(c.enemies)
      ? c.enemies.filter(function(foe) { return !(typeof window.isEnemyDefeated === "function" ? window.isEnemyDefeated(foe) : foe.hp <= 0); })
      : (struckEnemy.hp > 0 ? [struckEnemy] : []);

    if (stillAlive.length === 0 && !c.outcome) {
      sv.stats.combat.combatsWon += 1;
      c.outcome = "victory";
      c.outcomeText = "Your blade finishes off " + struckEnemy.name + ", forcing the last foe to collapse!";
    } else if (typeof window.syncCombatTarget === "function") {
      window.syncCombatTarget(c);
    }
  }

  /* Apply Scrap-Plated Jerkin (+2 damage reduction) */
  if (sv.gear.armor === "scrap_jerkin" && sv.health < prevPlayerHp && sv.health > 0) {
    var mitigated = Math.min(2, prevPlayerHp - sv.health);
    sv.health = Math.min(sv.maxHealth, sv.health + mitigated);
    c.log.push("🛡️ Your Scrap-Plated Jerkin deflects " + mitigated + " physical damage.");
  }
};
