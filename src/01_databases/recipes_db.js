window.RecipeDB = {
  "boil_bandage": {
    name: "Clean Linen Bandage",
    ingredients: { old_rags: 2, waterskin: 1 },
    output: { id: "bandage", qty: 2 },
    reqSkill: null,
    statKey: "itemsCrafted",
    xp: { craft: 12 }
  },
  "brew_healing": {
    name: "Crimson Healing Tonic",
    ingredients: { blood_herb: 2, empty_vial: 1 },
    output: { id: "healing_potion", qty: 1 },
    reqSkill: null,
    statKey: "potionsBrewed",
    xp: { craft: 18 }
  },
  "brew_stamina": {
    name: "Bitter Vigour Draught",
    ingredients: { bitter_root: 2, empty_vial: 1 },
    output: { id: "stamina_tonic", qty: 1 },
    reqSkill: null,
    statKey: "potionsBrewed",
    xp: { craft: 18 }
  },
  "brew_antidote": {
    name: "Purging Parasite Antidote",
    ingredients: { blood_herb: 1, bitter_root: 1, empty_vial: 1 },
    output: { id: "parasite_antidote", qty: 1 },
    reqSkill: "crf_t1_alch",
    statKey: "potionsBrewed",
    xp: { craft: 25 }
  },
  "craft_trap": {
    name: "Salvaged Spring-Trap",
    ingredients: { scrap_metal: 2, old_rags: 1 },
    output: { id: "spring_trap", qty: 1 },
    reqSkill: "crf_t1_trap",
    statKey: "itemsCrafted",
    xp: { craft: 20, survival: 8 }
  },
  "craft_shiv": {
    name: "Forged Scrap Shiv",
    ingredients: { scrap_metal: 2, old_rags: 1 },
    output: { id: "iron_shiv", qty: 1 },
    reqSkill: "crf_t1_tink",
    statKey: "itemsCrafted",
    xp: { craft: 22 }
  },
  "craft_jerkin": {
    name: "Scrap-Plated Jerkin",
    ingredients: { scrap_metal: 3, old_rags: 2 },
    output: { id: "scrap_jerkin", qty: 1 },
    reqSkill: "crf_t1_tink",
    statKey: "itemsCrafted",
    xp: { craft: 28 }
  }
};
