/* =========================================================================
   ITEMS DATABASE (All Consumables, Materials, Traps & Gear)
   ========================================================================= */
window.ItemDB = {
  "waterskin": {
    name: "Clean Water",
    icon: "💧",
    usable: true,
    desc: "Restores +35 Thirst and +5 Stamina (increases Bladder +15)."
  },
  "bread": {
    name: "Fresh Bread",
    icon: "🍞",
    usable: true,
    desc: "Restores +35 Hunger and +10 Stamina."
  },
  "wild_berries": {
    name: "Wild Forest Berries",
    icon: "🫐",
    usable: true,
    desc: "Restores +15 Hunger and +10 Thirst."
  },
  "bandage": {
    name: "Linen Bandage",
    icon: "🩹",
    usable: true,
    desc: "Restores +25 Health, lowers Pain -20, and increments treated injuries."
  },
  "soap": {
    name: "Herbal Soap",
    icon: "🧼",
    usable: true,
    desc: "Restores +50 Hygiene."
  },
  "crimson_vial": {
    name: "Crimson Vial",
    icon: "🧪",
    usable: true,
    desc: "Restores +40 Mana, costs -10 HP, adds +2 Corruption, +15 Arousal, and +15 Mind XP."
  },
  "blood_herb": {
    name: "Crimson Blood-Herb",
    icon: "🌿",
    usable: true,
    desc: "A bitter medicinal leaf. Can be chewed raw (+12 HP, +5 Pain) or brewed into healing potions."
  },
  "bitter_root": {
    name: "Bitter Stamina Root",
    icon: "🌱",
    usable: true,
    desc: "Chewing it restores +18 Stamina (-8 Thirst). Used in alchemy tonics."
  },
  "scrap_metal": {
    name: "Salvaged Scrap Metal",
    icon: "⚙️",
    usable: false,
    desc: "Bent iron plates and nails scavenged from alleys. Used to craft traps and repair gear."
  },
  "empty_vial": {
    name: "Empty Glass Vial",
    icon: "🫙",
    usable: false,
    desc: "A slightly cracked glass bottle. Essential container for brewing potions."
  },
  "old_rags": {
    name: "Torn Cloth Rags",
    icon: "🧵",
    usable: false,
    desc: "Dirty fabric strips. Can be boiled into bandages or used in trap-making."
  }
};

Object.assign(window.ItemDB, {
  "healing_potion": {
    name: "Crimson Healing Tonic",
    icon: "🍷",
    usable: true,
    desc: "Restores +45 HP (+60 HP with Potent Distiller) and lowers Pain -25."
  },
  "stamina_tonic": {
    name: "Bitter Vigour Draught",
    icon: "⚡",
    usable: true,
    desc: "Restores +50 Stamina (+68 with Potent Distiller) and +15 Thirst."
  },
  "parasite_antidote": {
    name: "Purging Parasite Antidote",
    icon: "🧪",
    usable: true,
    desc: "Purges -35% Parasite Load (-48% with Potent Distiller) and -1 Corruption (-5 HP)."
  },
  "spring_trap": {
    name: "Salvaged Spring-Trap",
    icon: "🪤",
    usable: false,
    desc: "Deploy at Distant range in combat to deal heavy damage, shatter Guard, and stagger the foe."
  },
  "iron_shiv": {
    name: "Forged Scrap Shiv",
    icon: "🗡️",
    usable: true,
    desc: "Equip to boost melee damage by +4."
  },
  "scrap_jerkin": {
    name: "Scrap-Plated Jerkin",
    icon: "🛡️",
    usable: true,
    desc: "Equip to reduce incoming physical damage by 2."
  }
});
