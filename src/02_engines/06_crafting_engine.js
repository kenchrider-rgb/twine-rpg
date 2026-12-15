window.canCraftRecipe = function(recipeId) {
  var sv = State.variables;
  var rec = window.RecipeDB && window.RecipeDB[recipeId];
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
  var rec = window.RecipeDB && window.RecipeDB[recipeId];
  if (!rec || !window.canCraftRecipe(recipeId)) return "Missing required materials or skill.";

  var keys = Object.keys(rec.ingredients);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    sv.inventory[k] -= rec.ingredients[k];
  }

  window.addItem(rec.output.id, rec.output.qty);
  if (rec.statKey && sv.stats && sv.stats.craft && sv.stats.craft[rec.statKey] !== undefined) {
    sv.stats.craft[rec.statKey] += 1;
  }

  if (rec.xp && typeof window.gainPillarXP === "function") {
    var xpKeys = Object.keys(rec.xp);
    for (var j = 0; j < xpKeys.length; j++) {
      var tag = xpKeys[j];
      var amt = Math.max(1, Math.round(rec.xp[tag] * 0.5));
      var pillar = (tag === "body" || tag === "survival" || tag === "physique") ? "physique" : "mind";
      window.gainPillarXP(pillar, amt);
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

/* Extend multi-enemy combat engine for Spring-Traps and Gear bonuses */
var _origProcessCombatTurn = window.processCombatTurn;
window.processCombatTurn = function(command) {
  var sv = State.variables;
  if (!sv.gear) sv.gear = { weapon: null, armor: null };
  var c = sv.combat;
  if (!c || c.outcome) return;

  var tIdx = c.targetIdx || 0;
  var target = c.enemies && c.enemies[tIdx];

  if (command === "deploy_trap" && c.phase === "stance" && target && (sv.inventory["spring_trap"] || 0) > 0) {
    sv.inventory["spring_trap"] -= 1;
    var grace = window.getCombatStat("grace");
    var craft = window.getCombatStat("craft");
    var trapDmg = 14 + grace + craft;
    var guardBreak = window.hasSkill("crf_t2_ambush") ? 60 : 30;
    target.hp = Math.max(0, target.hp - trapDmg);
    target.guard = Math.max(0, target.guard - guardBreak);
    target.staggered = 1;
    sv.stats.survival.trapsSet += 1;
    window.gainPillarXP("mind", 6);
    window.gainPillarXP("physique", 6);
    c.log = ["🪤 SNAP! " + target.name + " steps straight into your spring-trap (-" + trapDmg + " HP, -" + guardBreak + " Guard, Staggered)!"];

    if (target.hp <= 0) {
      target.defeatedLogged = true;
      if (typeof window.freeEnemySlots === "function") window.freeEnemySlots(c, tIdx);
      sv.stats.combat.kills += 1;
      sv.money = (sv.money || 0) + target.lootCoins;
      c.log.push("💀 " + target.name + " collapses in the bloodied jaws of your trap! (+" + target.lootCoins + " coins)");
      var anyLeft = c.enemies.some(function(en) { return en.hp > 0 && en.arousal < 100; });
      if (!anyLeft) {
        c.outcome = "victory";
        c.outcomeText = "Your spring-trap finishes off the last attacker!";
        sv.stats.combat.combatsWon += 1;
      }
    }
    return;
  }

  var prevHp = target ? target.hp : 0;
  var prevPlayerHp = sv.health;
  _origProcessCombatTurn(command);

  /* Apply Forged Scrap Shiv (+4 melee damage on Stance strikes) */
  if (sv.gear.weapon === "iron_shiv" && target && (command === "heavy_strike" || command === "feint_jab") && target.hp < prevHp && !target.defeatedLogged) {
    target.hp = Math.max(0, target.hp - 4);
    c.log.push("🗡️ Your Forged Scrap Shiv bites deeper (-4 bonus HP).");
    if (target.hp <= 0) {
      target.defeatedLogged = true;
      if (typeof window.freeEnemySlots === "function") window.freeEnemySlots(c, tIdx);
      sv.stats.combat.kills += 1;
      sv.money = (sv.money || 0) + target.lootCoins;
      c.log.push("💀 Your blade finishes off " + target.name + "! (+" + target.lootCoins + " coins)");
      var stillActive = c.enemies.some(function(en) { return en.hp > 0 && en.arousal < 100; });
      if (!stillActive && !c.outcome) {
        c.outcome = "victory";
        c.outcomeText = "Your blade finishes off the last attacker, securing the area!";
        sv.stats.combat.combatsWon += 1;
      }
    }
  }

  /* Apply Scrap-Plated Jerkin (+2 damage reduction) */
  if (sv.gear.armor === "scrap_jerkin" && sv.health < prevPlayerHp) {
    var mitigated = Math.min(2, prevPlayerHp - sv.health);
    sv.health = Math.min(sv.maxHealth, sv.health + mitigated);
    c.log.push("🛡️ Your Scrap-Plated Jerkin deflects " + mitigated + " physical damage.");
  }
};
