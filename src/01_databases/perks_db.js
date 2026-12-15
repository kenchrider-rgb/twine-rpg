window.PerkDB = {
  "iron_muscle": {
    name: "Iron Muscle",
    desc: "Hardened fibers grant +2 Might.",
    icon: "🏋️",
    stats: { might: 2 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 5; }
  },
  "iron_skin": {
    name: "Iron Skin",
    desc: "Calloused flesh reduces incoming physical damage by 3.",
    icon: "🛡️",
    stats: { damageReduce: 3 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 10; }
  },
  "efficient_metabolism": {
    name: "Efficient Metabolism",
    desc: "+1 Grit and -25% combat stamina drain.",
    icon: "🍖",
    stats: { grit: 1, energyDrainMult: 0.75 },
    check: function() { return State.variables.stats.survival.exhaustionCount >= 2; }
  },
  "frugal_trader": {
    name: "Frugal Trader",
    desc: "-20% Price discount at all market stalls.",
    icon: "🪙",
    stats: { priceMult: 0.8 },
    check: function() { return State.variables.stats.social.itemsBought >= 3; }
  },
  "abyssal_taint": {
    name: "Abyssal Taint",
    desc: "Dark power sharpens your arcane focus (+2 Will), but mortals recoil (-2 Influence) and Light Altars reject you.",
    icon: "🩸",
    stats: { will: 2, influence: -2 },
    check: function() { return State.variables.stats.corruption.corruptionLevel >= 10; }
  }
};
