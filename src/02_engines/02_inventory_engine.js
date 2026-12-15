window.addItem = function(id, qty) {
  qty = qty || 1;
  if (!State.variables.inventory) {
    State.variables.inventory = {};
  }
  if (!State.variables.inventory[id]) {
    State.variables.inventory[id] = 0;
  }
  State.variables.inventory[id] += qty;
};

window.useItem = function(id) {
  var sv = State.variables;
  if (!sv.inventory) sv.inventory = {};
  var inv = sv.inventory;
  if (!inv[id] || inv[id] <= 0) return "You don't have that item.";

  inv[id] -= 1;
  var maxArousal = sv.maxArousal || 100;

  if (id === "waterskin") {
    sv.thirst = Math.clamp(sv.thirst + 35, 0, 100);
    sv.stamina = Math.clamp(sv.stamina + 5, 0, sv.maxStamina);
    sv.bladder = Math.clamp(sv.bladder + 15, 0, 100);
    return "You drink the cool water. Your thirst subsides.";
  }
  if (id === "bread") {
    sv.hunger = Math.clamp(sv.hunger + 35, 0, 100);
    sv.stamina = Math.clamp(sv.stamina + 10, 0, sv.maxStamina);
    return "You eat the crusty loaf, easing your hunger.";
  }
  if (id === "wild_berries") {
    sv.hunger = Math.clamp(sv.hunger + 15, 0, 100);
    sv.thirst = Math.clamp(sv.thirst + 10, 0, 100);
    return "You eat a handful of tart wild berries (+15 Hunger, +10 Thirst).";
  }
  if (id === "bandage") {
    sv.health = Math.clamp(sv.health + 25, 0, sv.maxHealth);
    sv.pain = Math.clamp((sv.pain || 0) - 20, 0, 100);
    sv.stats.survival.injuriesTreated += 1;
    window.gainPillarXP("physique", 6);
    window.checkPassives();
    return "You bind your wounds tightly with clean linen. (+25 HP, -20 Pain)";
  }
  if (id === "soap") {
    sv.hygiene = Math.clamp(sv.hygiene + 50, 0, 100);
    return "You scrub off dirt and grime with fragrant soap. (+50 Hygiene)";
  }
  if (id === "blood_herb") {
    sv.health = Math.clamp(sv.health + 12, 0, sv.maxHealth);
    sv.pain = Math.clamp((sv.pain || 0) + 5, 0, 100);
    return "You chew the bitter crimson leaf. Your wounds clot faster (+12 HP, +5 Pain).";
  }
  if (id === "bitter_root") {
    sv.stamina = Math.clamp(sv.stamina + 18, 0, sv.maxStamina);
    sv.thirst = Math.max(0, sv.thirst - 8);
    return "The sharp root jolts your nerves awake (+18 Stamina, -8 Thirst).";
  }
  if (id === "crimson_vial") {
    sv.health = Math.max(1, sv.health - 10);
    sv.mana = Math.clamp(sv.mana + 40, 0, sv.maxMana);
    sv.arousal = Math.clamp(sv.arousal + 15, 0, maxArousal);
    sv.stats.corruption.corruptionLevel += 2;
    window.gainPillarXP("mind", 15);
    window.checkPassives();
    return "The thick crimson liquid burns like fire, flooding your veins with dark mana and heat.";
  }
  return "Item used.";
};

window.scavengeSpot = function(spotType) {
  var sv = State.variables;
  var hasSk = function(id) {
    return typeof window.isSkillUnlocked === "function" ? window.isSkillUnlocked(id) : false;
  };
  var bonusQty = hasSk("srv_t2_yield") ? 1 : 0;
  var found = [];

  if (spotType === "town_alley") {
    var trashBonus = hasSk("srv_t1_scav") ? 1 : 0;
    var r = Math.random();
    if (r < 0.35) {
      var coins = 2 + Math.floor(Math.random() * 4) + trashBonus;
      sv.money += coins;
      found.push(coins + " dropped copper coins");
    }
    if (Math.random() < (0.55 + trashBonus * 0.2)) {
      var rags = 1 + bonusQty;
      window.addItem("old_rags", rags);
      found.push(rags + "x Torn Cloth Rags");
    }
    if (Math.random() < (0.45 + trashBonus * 0.2)) {
      var scrap = 1 + bonusQty;
      window.addItem("scrap_metal", scrap);
      found.push(scrap + "x Salvaged Scrap Metal");
    }
    if (Math.random() < (0.30 + trashBonus * 0.2)) {
      window.addItem("empty_vial", 1);
      found.push("1x Empty Glass Vial");
    }
    if (found.length === 0) {
      return "You dig through the foul-smelling crates and refuse (-12 Hygiene), finding nothing worth keeping.";
    }
    return "Rummaging through the alley refuse (-12 Hygiene), you salvage: " + found.join(", ") + ".";
  }

  if (spotType === "forest_herbs") {
    var herbBonus = hasSk("srv_t1_herb") ? 1 : 0;
    var hQty = 1 + herbBonus + bonusQty;
    window.addItem("blood_herb", hQty);
    sv.stats.survival.herbsGathered += hQty;
    found.push(hQty + "x Crimson Blood-Herb");

    if (Math.random() < (0.65 + herbBonus * 0.2)) {
      var rQty = 1 + bonusQty;
      window.addItem("bitter_root", rQty);
      sv.stats.survival.herbsGathered += rQty;
      found.push(rQty + "x Bitter Stamina Root");
    }
    if (Math.random() < 0.60) {
      var bQty = 1 + bonusQty;
      window.addItem("wild_berries", bQty);
      found.push(bQty + "x Wild Forest Berries");
    }
    return "Searching the damp moss and undergrowth, you gather: " + found.join(", ") + ".";
  }
  return "You search the area.";
};
