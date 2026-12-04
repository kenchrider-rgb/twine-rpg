window.PerkDB = {
  "iron_muscle": {
    name: "Iron Muscle",
    desc: "+5 to Strength.",
    icon: "🏋️",
    stats: { strength: 5 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 5; }
  },
  "iron_skin": {
    name: "Iron Skin",
    desc: "-5 Physical damage taken.",
    icon: "🛡️",
    stats: { damageReduce: 5 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 10; }
  },
  "efficient_metabolism": {
    name: "Efficient Metabolism",
    desc: "-50% Energy drain per action.",
    icon: "🍖",
    stats: { energyDrainMult: 0.5 },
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
    desc: "Dark power sharpens your mind (+3 Intelligence), but mortals recoil (-3 Charisma) and Light Altars reject you.",
    icon: "🩸",
    stats: { intelligence: 3, charisma: -3 },
    check: function() { return State.variables.stats.corruption.corruptionLevel >= 10; }
  }
};
